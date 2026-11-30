import csv, io, json, os
from datetime import datetime
from data import DOSSIER, SAISON_EN_COURS

LIGUES = [("E0", "Angleterre", "Premier League", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"), ("SP1", "Espagne", "Liga", "🇪🇸"),
          ("I1", "Italie", "Serie A", "🇮🇹"), ("D1", "Allemagne", "Bundesliga", "🇩🇪"),
          ("F1", "France", "Ligue 1", "🇫🇷")]


def date(s):
    for f in ("%d/%m/%Y", "%d/%m/%y"):
        try:
            return datetime.strptime(s.strip(), f)
        except Exception:
            pass
    return datetime.min


def table(code):
    chemin = os.path.join(DOSSIER, f"{code}_{SAISON_EN_COURS}.csv")
    if not os.path.exists(chemin):
        return None
    rows = []
    for r in csv.DictReader(io.StringIO(open(chemin, encoding="utf-8-sig", errors="ignore").read())):
        try:
            rows.append((date(r["Date"]), r["HomeTeam"].strip(), r["AwayTeam"].strip(), int(r["FTHG"]), int(r["FTAG"])))
        except Exception:
            continue
    if not rows:
        return None
    rows.sort(key=lambda x: x[0])
    t = {}
    def eq(n):
        return t.setdefault(n, {"club": n, "j": 0, "v": 0, "n": 0, "d": 0, "bm": 0, "be": 0, "pts": 0, "forme": []})
    for _, h, a, gh, ga in rows:
        for n, bm, be in ((h, gh, ga), (a, ga, gh)):
            e = eq(n); e["j"] += 1; e["bm"] += bm; e["be"] += be
            if bm > be: e["v"] += 1; e["pts"] += 3; e["forme"].append("V")
            elif bm == be: e["n"] += 1; e["pts"] += 1; e["forme"].append("N")
            else: e["d"] += 1; e["forme"].append("D")
    L = sorted(t.values(), key=lambda e: (-e["pts"], -(e["bm"] - e["be"]), -e["bm"], e["club"]))
    for i, e in enumerate(L, 1):
        e["rang"] = i; e["diff"] = e["bm"] - e["be"]
        e["ppm"] = round(e["pts"] / e["j"], 2) if e["j"] else 0
        e["forme"] = e["forme"][-5:]
    return {"nb_matchs": len(rows), "dernier": max(r[0] for r in rows).strftime("%Y-%m-%d"), "clubs": L}


def main():
    out = {"maj": datetime.now().isoformat(timespec="minutes"), "saison": f"20{SAISON_EN_COURS[:2]}-{SAISON_EN_COURS[2:]}", "ligues": []}
    for code, pays, nom, dr in LIGUES:
        t = table(code)
        if t:
            out["ligues"].append({"code": code, "pays": pays, "nom": nom, "drapeau": dr, **t})
            print(f"Classement {pays}: {len(t['clubs'])} clubs, {t['nb_matchs']} matchs")
        else:
            print(f"Classement {pays}: pas de donnees")
    os.makedirs("docs", exist_ok=True)
    with open("docs/classement.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
