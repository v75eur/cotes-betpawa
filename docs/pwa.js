/* Radar BetPawa - Installation + Mise à jour forcée (PWA) */

(function () {
  // 1. Enregistrer le Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }

  // 2. Gérer la mise à jour
  var verEnCours = false;
  var derniereVersion = null;

  // Fonction pour afficher l'écran de mise à jour avec le ballon
  function afficherEcranMiseAJour() {
    if (document.getElementById("maj-overlay")) return;

    var overlay = document.createElement("div");
    overlay.id = "maj-overlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(10,17,32,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:16px system-ui,sans-serif;";

    // CSS pour le ballon qui tourne
    var style = document.createElement("style");
    style.textContent = `
      @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-15px); } }
      .ball-spin { font-size: 60px; display: inline-block; animation: spin 1.5s linear infinite, bounce 0.8s ease-in-out infinite; }
      .maj-texte { margin-top: 20px; font-size: 18px; font-weight: bold; color: #13a54a; }
      .maj-pourcent { margin-top: 10px; font-size: 28px; font-weight: 900; }
      .maj-bar-container { width: 80%; max-width: 300px; height: 8px; background: rgba(255,255,255,.2); border-radius: 4px; margin-top: 15px; overflow: hidden; }
      .maj-bar { height: 100%; background: #13a54a; width: 0%; transition: width 0.3s; }
    `;
    document.head.appendChild(style);

    overlay.innerHTML = `
      <div class="ball-spin">⚽</div>
      <div class="maj-texte">Mise à jour en cours...</div>
      <div class="maj-pourcent" id="maj-pourcent">0%</div>
      <div class="maj-bar-container"><div class="maj-bar" id="maj-bar"></div></div>
    `;
    document.body.appendChild(overlay);
  }

  // Fonction pour mettre à jour le pourcentage
  function updatePourcent(p) {
    var pct = document.getElementById("maj-pourcent");
    var bar = document.getElementById("maj-bar");
    if (pct && bar) {
      pct.textContent = p + "%";
      bar.style.width = p + "%";
    }
  }

  // Fonction pour forcer la mise à jour (vide le cache et recharge)
  async function forcerMiseAJour() {
    if (verEnCours) return;
    verEnCours = true;
    afficherEcranMiseAJour();

    var etapes = [10, 25, 45, 65, 80, 95, 100];
    for (var i = 0; i < etapes.length; i++) {
      await new Promise(function (r) { setTimeout(r, 300); });
      updatePourcent(etapes[i]);
    }

    // On vide tous les caches
    try {
      if (window.caches && caches.keys) {
        var keys = await caches.keys();
        await Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }
    } catch (e) {}

    // On force le Service Worker à se mettre à jour
    try {
      if (navigator.serviceWorker) {
        var reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
    } catch (e) {}

    // On recharge la page en ignorant le cache
    setTimeout(function () {
      location.reload(true);
    }, 800);
  }

  // Vérifier les mises à jour toutes les 5 minutes
  function verifierVersion() {
    if (verEnCours) return;
    fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.v) return;
        var derniere = localStorage.getItem("radar_ver");
        if (!derniere) {
          localStorage.setItem("radar_ver", d.v);
          return;
        }
        if (derniere !== d.v) {
          // Nouvelle version détectée !
          derniereVersion = d;
          afficherBoutonMiseAJour();
        }
      })
      .catch(function () {});
  }

  // Afficher le bouton clignotant
  function afficherBoutonMiseAJour() {
    if (document.getElementById("btn-maj")) return;

    var style = document.createElement("style");
    style.textContent = `
      @keyframes clignote-rouge { 0% { opacity: 1; background: #e53e3e; } 50% { opacity: 0.6; background: #c53030; } 100% { opacity: 1; background: #e53e3e; } }
      #btn-maj { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 99999; border: 0; border-radius: 999px; padding: 12px 24px; font: 800 15px system-ui, sans-serif; color: #fff; cursor: pointer; box-shadow: 0 6px 20px rgba(0,0,0,.4); animation: clignote-rouge 1.5s infinite; display: flex; align-items: center; gap: 8px; }
    `;
    document.head.appendChild(style);

    var btn = document.createElement("button");
    btn.id = "btn-maj";
    btn.innerHTML = "⚽ Mettre à jour l'application";
    btn.onclick = forcerMiseAJour;
    document.body.appendChild(btn);
  }

  // Lancer la vérification au démarrage et toutes les 5 minutes
  setTimeout(verifierVersion, 3000);
  setInterval(verifierVersion, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) verifierVersion(); });

  // 3. Installation PWA
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;
  try { if (localStorage.getItem("pwa_non") === "1") return; } catch (e) {}
  var ev = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); ev = e;
    var b = document.createElement("div");
    b.style.cssText = "position:fixed;left:12px;right:12px;top:12px;z-index:9500;background:#14203a;color:#fff;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)";
    b.innerHTML = '<span style="flex:1">📲 Installe Radar BetPawa sur ton téléphone</span><button type="button" id="pwa-ok" style="border:0;border-radius:10px;background:#13a54a;color:#04210f;font:800 14px system-ui;padding:8px 12px">Installer</button><button type="button" id="pwa-x" aria-label="Fermer" style="border:0;background:none;color:#fff;font-size:20px">✕</button>';
    document.body.appendChild(b);
    b.querySelector("#pwa-ok").onclick = function () { b.remove(); ev.prompt(); };
    b.querySelector("#pwa-x").onclick = function () { b.remove(); try { localStorage.setItem("pwa_non", "1"); } catch (e) {} };
  });
  window.addEventListener("appinstalled", function () { var x = document.getElementById("pwa-ok"); if (x) x.parentNode.remove(); });
})();
