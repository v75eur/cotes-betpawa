import asyncio, json, os
from datetime import datetime
from playwright.async_api import async_playwright

# On scrape la page des transferts de Transfermarkt (ou d'un site équivalent)
# On utilise une URL qui liste les transferts récents
URL = "https://www.transfermarkt.com/transfers/neuestetransfers/statistik?land_id=0&wettbewerb_id=alle&minMarktwert=0&maxMarktwert=1000000000&plus=1"

async def scraper_mercato():
    transferts = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            page = await browser.new_page()
            # On va sur la page
            await page.goto(URL, wait_until="networkidle", timeout=60000)
            await page.wait_for_timeout(3000)

            # On essaie de récupérer les lignes du tableau des transferts
            # La structure peut varier, on utilise plusieurs sélecteurs au cas où
            lignes = await page.query_selector_all("table.items tbody tr")
            
            if not lignes:
                # Fallback : on cherche n'importe quel tableau
                lignes = await page.query_selector_all("table tbody tr")

            for ligne in lignes[:50]:  # On garde les 50 premiers
                try:
                    # On récupère le texte de la ligne
                    texte = await ligne.inner_text()
                    # On essaie de découper les infos (joueur, clubs, montant)
                    # C'est une heuristique, on s'adapte à ce qu'on trouve
                    parts = [p.strip() for p in texte.split("\n") if p.strip()]
                    
                    if len(parts) >= 3:
                        # On suppose que le joueur est le premier élément, le club de départ le 2e, le club d'arrivée le 3e
                        # (à ajuster selon la vraie structure)
                        transferts.append({
                            "joueur": parts[0],
                            "de": parts[1] if len(parts) > 1 else "?",
                            "vers": parts[2] if len(parts) > 2 else "?",
                            "montant": parts[3] if len(parts) > 3 else "",
                            "date": "",
                            "type": "officiel"  # Par défaut
                        })
                except Exception:
                    continue

            print(f"{len(transferts)} transferts trouvés.")

        except Exception as e:
            print(f"Erreur scraping: {e}")
        finally:
            await browser.close()
    
    return transferts

async def main():
    print("=== SCRAPING MERCATO ===")
    transferts = await scraper_mercato()
    
    os.makedirs("docs", exist_ok=True)
    with open("docs/mercato.json", "w", encoding="utf-8") as f:
        json.dump({"maj": datetime.now().isoformat(), "transferts": transferts}, f, ensure_ascii=False, indent=2)
    print(f"Sauvegardé dans docs/mercato.json")

if __name__ == "__main__":
    asyncio.run(main())
