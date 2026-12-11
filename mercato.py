import asyncio, json, os
from datetime import datetime
from playwright.async_api import async_playwright

# On utilise l'API gratuite Football-Live-API (qui ne bloque pas)
URL = "https://football-live-api.vercel.app/api/transfers/latest?limit=50"

async def scraper_mercato():
    transferts = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            page = await browser.new_page()
            # On va sur l'API (qui renvoie du JSON)
            await page.goto(URL, wait_until="networkidle", timeout=60000)
            
            # On récupère le contenu JSON
            contenu = await page.content()
            # On essaie de parser le JSON (il peut être dans une balise <pre>)
            import re
            match = re.search(r'\{.*\}', contenu, re.DOTALL)
            if match:
                data = json.loads(match.group(0))
                transferts = data.get("data", [])
                print(f"{len(transferts)} transferts trouvés via l'API.")
            else:
                print("Impossible de parser le JSON.")
        except Exception as e:
            print(f"Erreur: {e}")
        finally:
            await browser.close()
    
    return transferts

def formater(transferts):
    resultat = []
    for t in transferts[:30]:
        joueur = t.get("playerName") or t.get("player", {}).get("name") or "Joueur"
        de = t.get("fromTeamName") or t.get("fromTeam", {}).get("name") or "?"
        vers = t.get("toTeamName") or t.get("toTeam", {}).get("name") or "?"
        montant = t.get("transferFeeDescription") or ""
        date = t.get("transferDate") or ""
        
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

async def main():
    print("=== SCRAPING MERCATO ===")
    brut = await scraper_mercato()
    formates = formater(brut)
    os.makedirs("docs", exist_ok=True)
    with open("docs/mercato.json", "w", encoding="utf-8") as f:
        json.dump({"maj": datetime.now().isoformat(), "transferts": formates}, f, ensure_ascii=False, indent=2)
    print(f"{len(formates)} transferts sauvegardés.")

if __name__ == "__main__":
    asyncio.run(main())
