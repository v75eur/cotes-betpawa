/* Radar BetPawa - installation comme application (Android) */
(function () {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});

  /* mise a jour : compare la version du site a celle deja appliquee sur cet appareil */
  var verEnCours = false;
  function appliquerMaj(d, b) {
    var ok = b.querySelector("#maj-ok");
    ok.textContent = "Mise à jour…"; ok.disabled = true;
    var t = [];
    if (window.caches && caches.keys) t.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    (d.fichiers || []).concat([location.pathname]).forEach(function (f) { t.push(fetch(f, { cache: "reload" }).catch(function () {})); });
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) t.push(navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}));
    Promise.all(t).catch(function () {}).then(function () {
      try { localStorage.setItem("radar_ver", d.v); } catch (e) {}
      location.reload();
    });
  }
  function banniereMaj(d) {
    if (document.getElementById("maj-bar") || !document.body) return;
    var b = document.createElement("div");
    b.id = "maj-bar";
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:14px;z-index:9600;background:#13a54a;color:#04210f;border-radius:14px;padding:11px 12px;display:flex;gap:10px;align-items:center;font:700 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35)";
    b.innerHTML = '<span style="flex:1">🔄 Nouvelle version disponible</span><button type="button" id="maj-ok" style="border:0;border-radius:10px;background:#04210f;color:#fff;font:800 14px system-ui;padding:8px 12px">Mettre à jour</button><button type="button" id="maj-x" aria-label="Plus tard" style="border:0;background:none;color:#04210f;font-size:20px">✕</button>';
    document.body.appendChild(b);
    b.querySelector("#maj-x").onclick = function () { b.remove(); };
    b.querySelector("#maj-ok").onclick = function () { appliquerMaj(d, b); };
  }
  function verifier() {
    if (verEnCours) return;
    verEnCours = true;
    fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      verEnCours = false;
      if (!d || !d.v) return;
      var cur = null;
      try { cur = localStorage.getItem("radar_ver"); } catch (e) {}
      if (!cur) { try { localStorage.setItem("radar_ver", d.v); } catch (e) {} return; }
      if (cur !== d.v) banniereMaj(d);
    }).catch(function () { verEnCours = false; });
  }
  verifier();
  setInterval(verifier, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) verifier(); });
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
