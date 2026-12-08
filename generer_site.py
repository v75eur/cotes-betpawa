import asyncio, json, os, re
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo

# Les anciens scrapers servent ici de bibliotheque (lecture des pages, mises, analyse du modele).
# Plus aucune notification n'est envoyee: les noms de topic ci-dessous sont des valeurs bidon.
for k in ("NTFY_TOPIC", "NTFY_TOPIC_2", "NTFY_TOPIC_3"):
    os.environ.setdefault(k, "inutilise")

from playwright.async_api import async_playwright
import scraper as S1      # lecture de la page double chance
import scraper2 as S2     # lecture de la page 1X2 + repartition des mises
import scraper3 as S3     # analyse detaillee du modele
import valeur
from proba import CODES, proba
from defil import defiler

FUSEAU = ZoneInfo("Africa/Porto-Novo")

JS_LIVE = r"""() => {
  const results = [];
  const seen = new Set();
  document.querySelectorAll('div').forEach(div => {
    const text = div.innerText || '';
    if ((text.match(/Football \//g) || []).length !== 1) return;
    const lines = text.split('\n').map(l => l.replace('🔥','').trim()).filter(Boolean);
    if (lines.length < 6 || lines.length > 25) return;
    
    // On cherche le temps (ex: 1H | 3' ou 2H | 71')
    const tempsMatch = lines[0].match(/(\d+[H]?\s*\|\s*\d+\+?\d*')/);
    if (!tempsMatch) return;
    
    const ligue = lines[3].replace('Football / ', '');
    const d = text.match(/(\d{2}\/\d{2})/);
    
    // On ne garde que les matchs des 7 competitions
    const LIGUES_CIBLES = ["Premier League", "Liga", "Serie A", "Bundesliga", "Ligue 1", "Champions League", "Europa League"];
    const estCible = LIGUES_CIBLES.some(l => ligue.toLowerCase().includes(l.toLowerCase()));
    if (!estCible) return;
    
    const rest = lines.slice(4);
    const val = (label) => {
      const i = rest.indexOf(label);
      return i >= 0 ? rest[i + 1] : '';
    };
    
    const m = {
      temps: tempsMatch[1],
      date: d ? d[1] : '',
      equipe1: lines[1],
      equipe2: lines[2],
      ligue: ligue,
      score: lines[4] || '',
      c1: val('1'), cX: val('X'), c2: val('2')
    };
    const key = m.date + m.equipe1 + m.equipe2;
    if (!seen.has(key)) { seen.add(key); results.push(m); }
  });
  return results;
}"""

SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs", "data.json")
URL_1X2 = "https://www.betpawa.bj/events?categoryId=2&marketId=1X2"
URL_LIVE = "https://www.betpawa.bj/events/live?categoryId=2&marketId=1X2&sorting=competitionPriority_DESC"
URL_DC = "https://www.betpawa.bj/events?categoryId=2&marketId=Double%20Chance"
ORDRE = ["England", "Spain", "Italy", "Germany", "France"]
URL_EUROPE_1X2 = "https://www.betpawa.bj/events?categoryId=2&marketId=1X2&day=all&competitions=12541,12546"
URL_EUROPE_DC = "https://www.betpawa.bj/events?categoryId=2&marketId=Double%20Chance&day=all&competitions=12541,12546"
ECART_MAX = 0.35   # au-dela, le modele est ecarte (equipe probablement mal reconnue)

DRAPEAUX = dict(S1.PAYS)
DRAPEAUX.update({
    "Europe": "🇪🇺", "Portugal": "🇵🇹", "Netherlands": "🇳🇱", "Belgium": "🇧🇪", "Turkey": "🇹🇷",
    "Scotland": "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "Brazil": "🇧🇷", "Argentina": "🇦🇷", "USA": "🇺🇸", "Mexico": "🇲🇽",
    "Greece": "🇬🇷", "Russia": "🇷🇺", "Ukraine": "🇺🇦", "Egypt": "🇪🇬", "Morocco": "🇲🇦",
    "Nigeria": "🇳🇬", "South Africa": "🇿🇦", "Japan": "🇯🇵", "South Korea": "🇰🇷",
    "China": "🇨🇳", "Australia": "🇦🇺", "Saudi Arabia": "🇸🇦", "Switzerland": "🇨🇭",
    "Austria": "🇦🇹", "Denmark": "🇩🇰", "Sweden": "🇸🇪", "Norway": "🇳🇴", "Poland": "🇵🇱",
    "Czech Republic": "🇨🇿", "Croatia": "🇭🇷", "Serbia": "🇷🇸", "Romania": "🇷🇴",
    "Colombia": "🇨🇴", "Chile": "🇨🇱", "Tunisia": "🇹🇳", "Algeria": "🇩🇿",
})

# Championnats ou le modele n'est PAS applique (divisions inferieures, coupes, jeunes, femmes...)
EXCLUS = re.compile(
    r"(\b[2-9]\b|\bii\b|\bu-?\d{2}\b|women|femin|youth|reserve|cup|copa|coupe|pokal|trophy|"
    r"championship|league (one|two)|segunda|hypermotion|smartbank|serie [bc]\b|ligue 2|"
    r"national|regionalliga|primavera|friendly|amical)", re.I)

BANDES = [
    (1.05, "quasi certain pour le bookmaker, gain minuscule"),
    (1.10, "ultra favori"),
    (1.20, "très gros favori"),
    (1.30, "gros favori"),
    (1.50, "net favori"),
    (1.75, "favori"),
    (2.00, "léger favori"),
    (2.50, "résultat incertain"),
    (3.00, "outsider"),
]
NOMS_DC = {"1X": ("1", "X"), "X2": ("X", "2"), "12": ("1", "2")}


def cote(x):
    try:
        v = float(str(x).replace(",", "."))
    except (ValueError, TypeError):
        return None
    return v if v > 1 else None


def pct(x):
    return f"{round(x * 100)} %"


def bande(o):
    for lim, txt in BANDES:
        if o < lim:
            return txt
    return "peu probable selon le bookmaker"


def iso_jour(ddmm, auj):
    """'25/11' -> date complete. Renvoie None si le match est deja passe (jour anterieur)."""
    if not ddmm:
        return auj
    try:
        j, mo = int(ddmm[:2]), int(ddmm[3:5])
        d = date(auj.year, mo, j)
        if d < auj - timedelta(days=60):
            d = date(auj.year + 1, mo, j)
    except ValueError:
        return None
    return d if d >= auj else None


PREMIERES_DIVISIONS = {
    "England": {"premier league"}, "Spain": {"laliga", "la liga"}, "Italy": {"serie a"},
    "Germany": {"bundesliga"}, "France": {"ligue 1"}}


def code_modele(ligue):
    pays, _, nom = ligue.partition(" / ")
    code = CODES.get(pays)
    if code and nom.strip().lower() in PREMIERES_DIVISIONS.get(pays, ()):
        return code
    return None


def probas_marche(c, dcf):
    """Probabilites 1/X/2 sans la marge: depuis le 1X2, sinon depuis la double chance."""
    if c:
        inv = {k: 1 / c[k] for k in ("1", "X", "2")}
        t = sum(inv.values())
        return {k: v / t for k, v in inv.items()}, t - 1, "1X2"
    if dcf:
        q = valeur.marche([dcf["1X"], dcf["X2"], dcf["12"]])
        p = {"1": 1 - q[1], "X": 1 - q[2], "2": 1 - q[0]}
        p = {k: max(v, 0.001) for k, v in p.items()}
        t = sum(p.values())
        return {k: v / t for k, v in p.items()}, None, "DC"
    return None, None, None


def analyse_cotes(n, c, dcf, p):
    """Analyse basee sur les cotes betPawa: disponible pour TOUS les matchs."""
    pn, marge, src = probas_marche(c, dcf)
    if not pn:
        return []
    n1, n2 = n["equipe1"], n["equipe2"]
    out = []

    l = [f"{n1} gagne : {pct(pn['1'])}" + (f" (cote {c['1']:.2f})" if c else ""),
         f"Match nul : {pct(pn['X'])}" + (f" (cote {c['X']:.2f})" if c else ""),
         f"{n2} gagne : {pct(pn['2'])}" + (f" (cote {c['2']:.2f})" if c else "")]
    if marge is not None:
        l.append(f"Marge du bookmaker sur ce match : {marge * 100:.1f} %")
    else:
        l.append("Probabilités déduites de la double chance (cotes 1X2 indisponibles).")
    out.append({"titre": "📊 PROBABILITÉS DÉDUITES DES COTES", "lignes": l})

    if dcf and src == "1X2":
        l = []
        for k, (a, b) in NOMS_DC.items():
            P = pn[a] + pn[b]
            juste = 1 / P
            off = dcf[k]
            l.append(f"{k} : probabilité {pct(P)} · cote juste {juste:.2f} · cote betPawa {off:.2f} ({(off / juste - 1) * 100:+.0f} %)")
        l.append("Cote betPawa au-dessus de la cote juste : prix plus généreux. En dessous : le bookmaker garde sa marge.")
        out.append({"titre": "🔁 DOUBLE CHANCE ET COTE JUSTE", "lignes": l})

    fav = "1" if pn["1"] >= pn["2"] else "2"
    nom = n1 if fav == "1" else n2
    o = c[fav] if c else 1 / pn[fav]
    l = []
    if abs(pn["1"] - pn["2"]) < 0.08:
        l.append("Match très équilibré : aucune équipe ne se détache nettement.")
    elif o >= 2.0:
        l.append(f"{nom} légèrement devant (cote {o:.2f} : {bande(o)}).")
    else:
        l.append(f"{nom} favori (cote {o:.2f} : {bande(o)}).")
    if pn["X"] >= 0.30:
        l.append("Nul à surveiller (30 % ou plus).")
    elif pn["X"] < 0.22:
        l.append("Nul peu probable (moins de 22 %).")
    else:
        l.append("Probabilité de nul dans la moyenne.")
    l.append("Lecture basée uniquement sur les cotes : elle ignore blessures, compositions et enjeu du match.")
    out.append({"titre": "🧭 LECTURE DES COTES", "lignes": l})

    if p:
        l = []
        for k, nomk, mk in (("H", f"{n1} gagne", "1"), ("D", "Match nul", "X"), ("A", f"{n2} gagne", "2")):
            l.append(f"{nomk} : modèle {pct(p[k])} · cotes {pct(pn[mk])}")
        if dcf:
            q = valeur.marche([dcf["1X"], dcf["X2"], dcf["12"]])
            for k, qm in zip(("1X", "X2", "12"), q):
                pm = valeur.calibrer(p[k])
                pf = valeur.POIDS_MODELE * pm + (1 - valeur.POIDS_MODELE) * qm
                edge = pf * dcf[k] - 1
                l.append(f"{k} : estimation combinée {pct(pf)} · avantage {edge * 100:+.0f} %"
                         + (" ⭐" if edge >= valeur.SEUIL_EDGE else ""))
            l.append(f"Estimation combinée = {valeur.POIDS_MODELE:.0%} modèle + {1 - valeur.POIDS_MODELE:.0%} cotes. Un avantage positif ne garantit rien.")
        out.append({"titre": "🤖 MODÈLE ET COTES", "lignes": l})
    return out


def paires(n, c, p):
    out = []
    for x, y, nom in S2.PAIRES:
        r = S2.repartir(c[x], c[y])
        if r is None:
            continue
        m1, m2, tot, g = r
        z = [k for k in "1X2" if k not in (x, y)][0]
        r1, r2 = m1 * c[x], m2 * c[y]
        out.append({
            "paire": nom, "total": tot, "gain_min": round(g, 1),
            "comptes": [
                {"compte": 1, "mise": m1, "sur": S2.nom_res(n, x), "cote": c[x],
                 "recu": round(r1, 1), "gain": round(r1 - tot, 1)},
                {"compte": 2, "mise": m2, "sur": S2.nom_res(n, y), "cote": c[y],
                 "recu": round(r2, 1), "gain": round(r2 - tot, 1)},
            ],
            "perte_si": S2.nom_res(n, z), "perte": tot,
            "proba": round(S2.calibrer(p[nom]) * 100) if p else None,
        })
    return out


def double_chance(dcf, p):
    return [{"pari": k, "cote": dcf[k], "feu": dcf[k] <= S1.SEUIL,
             "modele": round(p[k] * 100) if p else None} for k in ("1X", "X2", "12")]


def analyse_modele(n, jour):
    try:
        sections = S3.sections(n, jour)
    except Exception as ex:
        print("Erreur analyse:", n["equipe1"], n["equipe2"], ex)
        return []
    out = []
    for s in sections:
        lignes = [x.strip() for x in s.split("\n") if x.strip()]
        if len(lignes) > 1:
            out.append({"titre": lignes[0], "lignes": lignes[1:]})
        elif lignes:
            out.append({"titre": "Analyse", "lignes": lignes})
    return out


def nom_coupe(m):
    if not m.get("coupe"):
        return m["ligue"]
    l = m["ligue"].lower()
    if "europa" in l:
        return "Europe / UEFA Europa League"
    if "champions" in l:
        return "Europe / UEFA Champions League"
    return "Europe / " + (m["ligue"].partition(" / ")[2] or m["ligue"])


def construire(dc_list, x12_list, maintenant):
    auj = maintenant.date()
    base = {}

    def noeud(m):
        d = iso_jour(m.get("date", ""), auj)
        if d is None:
            return None
        cle = (d.isoformat(), m["heure"], m["equipe1"], m["equipe2"])
        nd = base.setdefault(cle, {
            "iso": d.isoformat(), "date": d.strftime("%d/%m"), "heure": m["heure"],
            "ligue": nom_coupe(m), "coupe": bool(m.get("coupe")),
            "equipe1": m["equipe1"], "equipe2": m["equipe2"]})
        if m.get("coupe"):
            nd["coupe"] = True
            nd["ligue"] = nom_coupe(m)
        return nd

    for m in x12_list:
        n = noeud(m)
        if n is None:
            continue
        a, b, c = cote(m.get("c1")), cote(m.get("cX")), cote(m.get("c2"))
        if a and b and c:
            n["c"] = {"1": a, "X": b, "2": c}
    for m in dc_list:
        n = noeud(m)
        if n is None:
            continue
        a, b, c = cote(m.get("c1X")), cote(m.get("cX2")), cote(m.get("c12"))
        if a and b and c:
            n["dc"] = {"1X": a, "X2": b, "12": c}
    print("DBG base:", len(base), "| coupes:", sum(1 for v in base.values() if v.get("coupe")), "| coupes avec cotes:", sum(1 for v in base.values() if v.get("coupe") and ("c" in v or "dc" in v)))
    gardes = [v for v in base.values() if "c" in v or "dc" in v]
    ecartes = sorted({v["ligue"] for v in gardes if not code_modele(v["ligue"]) and not v.get("coupe")})
    gardes_5 = [v for v in gardes if code_modele(v["ligue"]) or v.get("coupe")]
    print("Ligues ecartees (hors 5 grands championnats):", len(ecartes))
    for nom in ecartes[:60]:
        print("   ecartee:", nom)
    if gardes and not any(code_modele(v["ligue"]) for v in gardes_5):
        raise SystemExit("Aucun match des 5 grands championnats reconnu: le site garde sa derniere version.")
    print("DBG gardes_5:", len(gardes_5), "| dont coupes:", sum(1 for v in gardes_5 if v.get("coupe")))
    gardes = gardes_5

    def tri(n):
        pays, _, nom = n["ligue"].partition(" / ")
        rang = ORDRE.index(pays) if code_modele(n["ligue"]) and pays in ORDRE else (50 if n.get("coupe") else 99)
        return (n["iso"], rang, pays, nom, n["heure"])

    matchs, ligues = [], {}
    for n in sorted(gardes, key=tri):
        c, dcf = n.get("c"), n.get("dc")
        pn, _, _ = probas_marche(c, dcf)
        p = None
        if code_modele(n["ligue"]):
            try:
                p = proba(n["ligue"], n["equipe1"], n["equipe2"])
            except Exception as ex:
                print("Erreur modele:", n["equipe1"], n["equipe2"], str(ex)[:60])
                p = None
            if p and pn and max(abs(p["H"] - pn["1"]), abs(p["D"] - pn["X"]), abs(p["A"] - pn["2"])) > ECART_MAX:
                print("Modele ecarte (ecart trop grand):", n["ligue"], n["equipe1"], "-", n["equipe2"])
                p = None
        pays, _, nom = n["ligue"].partition(" / ")
        e = ligues.setdefault(n["ligue"], [0, False])
        e[0] += 1
        e[1] = e[1] or bool(p)
        matchs.append({
            "iso": n["iso"], "date": n["date"], "heure": n["heure"],
            "pays": pays, "drapeau": DRAPEAUX.get(pays, "🌍"), "ligue": nom or n["ligue"],
            "equipe1": n["equipe1"], "equipe2": n["equipe2"],
            "cotes_1x2": c,
            "double_chance": double_chance(dcf, p) if dcf else None,
            "paires": paires(n, c, p) if c else [],
            "analyse_cotes": analyse_cotes(n, c, dcf, p),
            "analyse": analyse_modele(n, auj) if p else [],
            "modele": bool(p),
        })
    data = {
        "source": "betPawa Bénin",
        "aujourdhui": auj.isoformat(),
        "maj": maintenant.isoformat(timespec="minutes"),
        "mise": [S2.MISE_MIN, S2.MISE_MAX], "gain_min": S2.GAIN_MIN, "seuil_feu": S1.SEUIL,
        "matchs": matchs,
    }
    return data, ligues


def ecrire_version(dossier):
    import hashlib
    fich = sorted(f for f in os.listdir(dossier)
                  if f.endswith((".html", ".js", ".css", ".webmanifest", ".png")) and f != "version.json")
    h = hashlib.sha1()
    for f in fich:
        h.update(f.encode())
        h.update(open(os.path.join(dossier, f), "rb").read())
    v = h.hexdigest()[:12]
    with open(os.path.join(dossier, "version.json"), "w", encoding="utf-8") as fh:
        json.dump({"v": v, "fichiers": fich}, fh, separators=(",", ":"))
    print("Version du site:", v, "-", len(fich), "fichiers")


async def lire(page, url, js, defilements):
    await page.goto(url, wait_until="networkidle", timeout=60000)
    await page.wait_for_timeout(5000)
    await page.mouse.move(400, 500)
    stable, dernier = 0, -1
    liens = page.locator('a[href*="/event/"]')
    for _ in range(defilements):
        if await liens.count():
            await liens.last.scroll_into_view_if_needed()
        await page.keyboard.press("End")
        await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        await page.mouse.wheel(0, 3000)
        plus = page.locator("button:has-text('Show more'), button:has-text('Load more'), button:has-text('Voir plus')")
        if await plus.count():
            try:
                await plus.first.click(timeout=3000)
            except Exception:
                pass
        await page.wait_for_timeout(1500)
        n = await liens.count()
        stable = stable + 1 if n == dernier else 0
        dernier = n
        if stable >= 6:
            break
    print("Cartes chargees:", dernier)
    print("Hauteur page:", await page.evaluate("document.body.scrollHeight"))
    print("Boutons:", await page.evaluate("[...document.querySelectorAll('button')].map(b => b.innerText.trim()).filter(Boolean).slice(0, 40)"))
    return await page.evaluate(js)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            # 1. Scraper les matchs a venir
            x12 = await lire(await browser.new_page(), S2.URL, S2.JS, 250)
            dc = await lire(await browser.new_page(), S1.URL, S1.JS, 250)
            
            # 2. Scraper les matchs en direct (Live)
            print("=== SCRAPING LIVE ===")
            live = await lire(await browser.new_page(), URL_LIVE, JS_LIVE, 50)
            print(f"Matchs Live trouves dans les 7 competitions: {len(live)}")
            
            # Sauvegarder le live
            os.makedirs("docs", exist_ok=True)
            with open("docs/live.json", "w", encoding="utf-8") as f:
                json.dump({"maj": datetime.now(FUSEAU).isoformat(timespec="minutes"), "matchs": live}, f, ensure_ascii=False, separators=(",", ":"))
            print("Fichier docs/live.json cree.")

            for u, js, dest in ((URL_EUROPE_1X2, S2.JS, x12), (URL_EUROPE_DC, S1.JS, dc)):
                try:
                    lus = await lire(await browser.new_page(), u, js, 120)
                except Exception as ex:
                    print("Coupes d'Europe indisponibles:", str(ex)[:80])
                    lus = []
                for m in lus:
                    m["coupe"] = True
                print("Coupes d'Europe lues:", len(lus))
                for m in lus[:40]:
                    print("   EU:", m.get("date"), m.get("heure"), m.get("ligue"), "|", m.get("equipe1"), "-", m.get("equipe2"), "|", m.get("c1", m.get("c1X")))
                dest.extend(lus)
        finally:
            await browser.close()
    print("1X2 lus:", len(x12), "| Double chance lus:", len(dc))
    if not x12 and not dc:
        raise SystemExit("Aucun match lu: le site garde sa derniere version.")
    data, ligues = construire(dc, x12, datetime.now(FUSEAU))
    print("Matchs publies sur le site:", len(data["matchs"]))
    for nom, (nb, avec) in sorted(ligues.items()):
        print(f"  {nom}: {nb} match(s)" + (" [modele]" if avec else ""))
    os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
    with open(SORTIE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    ecrire_version(os.path.dirname(SORTIE))


if __name__ == "__main__":
    asyncio.run(main())
