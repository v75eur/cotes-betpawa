# Fait defiler la page jusqu'a ce qu'aucun nouveau match n'apparaisse (5 tours de suite).
# Cumule les matchs vus a chaque etape, meme si la liste se recycle en defilant.
async def defiler(page, js, max_tours=150, stable=5, pause=700):
    vus = {}
    sans_nouveau = 0
    await page.mouse.move(400, 400)
    for _ in range(max_tours):
        nouveau = False
        for m in await page.evaluate(js):
            k = (m.get("date"), m.get("heure"), m.get("equipe1"), m.get("equipe2"))
            if k not in vus:
                vus[k] = m
                nouveau = True
        sans_nouveau = 0 if nouveau else sans_nouveau + 1
        if sans_nouveau >= stable:
            break
        await page.mouse.wheel(0, 700)
        await page.wait_for_timeout(pause)
    print("Defilement: matchs cumules =", len(vus))
    return list(vus.values())
