import json, urllib.request, os
from datetime import datetime

# API gratuite Football-Live-API (sans clé)
URL = "https://football-live-api.vercel.app/api/transfers/latest?limit=50"

def recuperer():
    try:
        req = urllib.request.Request(URL, headers={"User-Agent": "RadarBetPawa/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read().decode())
            return data.get("data", [])
    except Exception as e:
        print(f"Erreur API: {e}")
        return []

def formater(transferts):
    resultat = []
    for t in transferts[:30]:  # On garde les 30 derniers
        # On essaie d'extraire les infos (la structure peut varier)
        joueur = t.get("playerName") or t.get("player", {}).get("name") or "Joueur"
        de = t.get("fromTeamName") or t.get("fromTeam", {}).get("name") or "?"
        vers = t.get("toTeamName") or t.get("toTeam", {}).get("name") or "?"
        montant = t.get("transferFeeDescription") or ""
        date = t.get("transferDate") or ""
        
        # Déterminer le type
        type_t = "officiel"
        if t.get("type") == "rumour" or "rumour" in str(t).lower():
            type_t = "rumeur"
        elif not montant or montant == "Free":
            type_t = "libre"
        
        resultat.append({
            "joueur": joueur,
            "de": de,
            "vers": vers,
            "montant": montant,
            "date": date,
            "type": type_t
        })
    return resultat

if __name__ == "__main__":
    print("Récupération du mercato...")
    brut = recuperer()
    print(f"{len(brut)} transferts récupérés")
    formates = formater(brut)
    os.makedirs("docs", exist_ok=True)
    with open("docs/mercato.json", "w", encoding="utf-8") as f:
        json.dump({"maj": datetime.now().isoformat(), "transferts": formates}, f, ensure_ascii=False, indent=2)
    print(f"{len(formates)} transferts sauvegardés dans docs/mercato.json")
