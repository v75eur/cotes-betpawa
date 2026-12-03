/* Radar BetPawa - installation comme application (Android) */
(function () {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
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
