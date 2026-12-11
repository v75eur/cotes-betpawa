/* Radar BetPawa - Installation + Mise à jour forcée (PWA) */

(function () {
  // 1. Enregistrer le Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }

  // 2. Gérer la mise à jour
  var verEnCours = false;
  var derniereVersion = null;
  var dejaMisAJour = false; // Empêche le bouton de revenir

  function afficherEcranMiseAJour() {
    if (document.getElementById("maj-overlay")) return;
    var overlay = document.createElement("div");
    overlay.id = "maj-overlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(10,17,32,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font:16px system-ui,sans-serif;";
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
    overlay.innerHTML = `<div class="ball-spin">⚽</div><div class="maj-texte">Mise à jour en cours...</div><div class="maj-pourcent" id="maj-pourcent">0%</div><div class="maj-bar-container"><div class="maj-bar" id="maj-bar"></div></div>`;
    document.body.appendChild(overlay);
  }

  function updatePourcent(p) {
    var pct = document.getElementById("maj-pourcent");
    var bar = document.getElementById("maj-bar");
    if (pct && bar) { pct.textContent = p + "%"; bar.style.width = p + "%"; }
  }

  async function forcerMiseAJour() {
    if (verEnCours) return;
    verEnCours = true;
    dejaMisAJour = true;
    var btn = document.getElementById("btn-maj");
    if (btn) btn.style.display = "none";
    afficherEcranMiseAJour();
    var etapes = [20, 50, 80, 100];
    for (var i = 0; i < etapes.length; i++) {
      await new Promise(function (r) { setTimeout(r, 300); });
      updatePourcent(etapes[i]);
    }
    try {
      if (window.caches && caches.keys) {
        var keys = await caches.keys();
        await Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }
    } catch (e) {}
    try {
      if (navigator.serviceWorker) {
        var reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.update();
      }
    } catch (e) {}
    if (derniereVersion) {
      try { localStorage.setItem("radar_ver", derniereVersion.v); } catch (e) {}
    }
    setTimeout(function () {
      var ov = document.getElementById("maj-overlay");
      if (ov) ov.remove();
      location.reload(true);
    }, 800);
  }

  function verifierVersion() {
    // Si on a deja clique sur "Mettre a jour", on ne fait plus rien
    if (verEnCours || dejaMisAJour) return;
    
    // On verifie si on a deja la version la plus recente en cache local
    var versionLocale = null;
    try { versionLocale = localStorage.getItem("radar_ver"); } catch (e) {}
    
    // Si on a une version locale, on considere qu'on est a jour (on ne stresse pas l'utilisateur)
    if (versionLocale) return;
    
    // Sinon, on regarde la version sur le serveur
    fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.v) return;
        // On enregistre la version du serveur comme etant la notre
        try { localStorage.setItem("radar_ver", d.v); } catch (e) {}
      }).catch(function () {});
  }

  function afficherBoutonMiseAJour() {
    if (document.getElementById("btn-maj") || dejaMisAJour) return;
    var style = document.createElement("style");
    style.textContent = `@keyframes clignote-rouge { 0% { opacity: 1; background: #e53e3e; } 50% { opacity: 0.6; background: #c53030; } 100% { opacity: 1; background: #e53e3e; } } #btn-maj { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 99999; border: 0; border-radius: 999px; padding: 12px 24px; font: 800 15px system-ui, sans-serif; color: #fff; cursor: pointer; box-shadow: 0 6px 20px rgba(0,0,0,.4); animation: clignote-rouge 1.5s infinite; display: flex; align-items: center; gap: 8px; }`;
    document.head.appendChild(style);
    var btn = document.createElement("button");
    btn.id = "btn-maj";
    btn.innerHTML = "⚽ Mettre à jour l'application";
    btn.onclick = forcerMiseAJour;
    document.body.appendChild(btn);
  }

  setTimeout(verifierVersion, 3000);
  setInterval(verifierVersion, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) verifierVersion(); });

window.addEventListener("appinstalled", function () { var x = document.getElementById("pwa-ok"); if (x) x.parentNode.remove(); });
})();
