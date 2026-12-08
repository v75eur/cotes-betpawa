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

  /* inviter : bouton de partage du lien du site (sur toutes les pages) */
  (function () {
    var lien = new URL("./", location.href).href;
    var txt = "⚽ Radar BetPawa : les cotes betPawa Bénin, le calcul de ta mise et des analyses automatiques. Inscris-toi gratuitement (réservé aux 18 ans et plus) :";
    var enc = encodeURIComponent;
    var CH = [
      ["WhatsApp", "https://wa.me/?text=" + enc(txt + " " + lien)],
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(lien)],
      ["Telegram", "https://t.me/share/url?url=" + enc(lien) + "&text=" + enc(txt)],
      ["X (Twitter)", "https://twitter.com/intent/tweet?text=" + enc(txt) + "&url=" + enc(lien)],
      ["SMS", "sms:?&body=" + enc(txt + " " + lien)]
    ];
    var STYLE = "display:block;box-sizing:border-box;text-align:center;border:0;border-radius:12px;background:#1d2c4d;color:#fff;text-decoration:none;font:700 14px system-ui,sans-serif;padding:13px 8px";
    function copier(btn) {
      function fait() { btn.textContent = "✅ Lien copié"; setTimeout(function () { btn.textContent = "📋 Copier le lien"; }, 2000); }
      function repli() {
        var t = document.createElement("textarea");
        t.value = lien; t.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); fait(); } catch (e) {}
        t.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lien).then(fait).catch(repli); else repli();
    }
    function ouvrir() {
      if (document.getElementById("inv-feuille")) return;
      var fond = document.createElement("div");
      fond.id = "inv-feuille";
      fond.style.cssText = "position:fixed;left:0;right:0;top:0;bottom:0;z-index:9700;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
      var f = document.createElement("div");
      f.style.cssText = "width:100%;max-width:520px;box-sizing:border-box;background:#14203a;color:#fff;border-radius:18px 18px 0 0;padding:16px 16px 22px;font:600 15px system-ui,sans-serif;box-shadow:0 -8px 30px rgba(0,0,0,.4)";
      f.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><b style="font-size:17px">📤 Inviter un ami</b><button type="button" id="inv-x" aria-label="Fermer" style="border:0;background:none;color:#fff;font-size:22px">✕</button></div><p style="margin:0 0 12px;color:#b9c4dd;font-weight:500;font-size:13.5px">Partage le lien de Radar BetPawa. Réservé aux personnes de 18 ans et plus.</p>';
      var g = document.createElement("div");
      g.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px";
      CH.forEach(function (c) {
        var a = document.createElement("a");
        a.href = c[1]; a.target = "_blank"; a.rel = "noopener"; a.style.cssText = STYLE; a.textContent = c[0];
        a.onclick = function () { setTimeout(fermer, 300); };
        g.appendChild(a);
      });
      var cp = document.createElement("button");
      cp.type = "button"; cp.style.cssText = STYLE + ";background:#13a54a;color:#04210f"; cp.textContent = "📋 Copier le lien";
      cp.onclick = function () { copier(cp); };
      g.appendChild(cp);
      if (navigator.share) {
        var pl = document.createElement("button");
        pl.type = "button"; pl.style.cssText = STYLE; pl.textContent = "➕ Autres applis";
        pl.onclick = function () { navigator.share({ title: "Radar BetPawa", text: txt, url: lien }).catch(function () {}); };
        g.appendChild(pl);
      }
      f.appendChild(g);
      fond.appendChild(f);
      document.body.appendChild(fond);
      function fermer() { fond.remove(); }
      fond.onclick = function (e) { if (e.target === fond) fermer(); };
      f.querySelector("#inv-x").onclick = fermer;
    }
    var b = document.createElement("button");
    b.id = "inv-btn"; b.type = "button"; b.setAttribute("aria-label", "Inviter un ami");
    b.textContent = "📤";
    b.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:9000;width:52px;height:52px;border-radius:50%;border:0;background:#13a54a;color:#04210f;font-size:24px;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer";
    b.onclick = ouvrir;
    function poser() { if (document.body && !document.getElementById("inv-btn")) document.body.appendChild(b); }
    if (document.body) poser(); else document.addEventListener("DOMContentLoaded", poser);
  })();


  /* communaute : bouton 💬 (pastille = messages prives non lus) */
  (function () {
    if (/communaute\.html$/.test(location.pathname)) return;
    function poser() {
      if (!window.Radar || !Radar.connecte() || !document.body || document.getElementById("com-btn")) return;
      var a = document.createElement("a");
      a.id = "com-btn"; a.href = "communaute.html"; a.setAttribute("aria-label", "Communauté");
      a.style.cssText = "position:fixed;left:14px;bottom:76px;z-index:9000;width:52px;height:52px;border-radius:50%;background:#1d2c4d;color:#fff;border:2px solid #13a54a;display:flex;align-items:center;justify-content:center;font-size:24px;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.35)";
      a.textContent = "💬";
      var n = document.createElement("span");
      n.style.cssText = "position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#e53e3e;color:#fff;font:800 12px system-ui,sans-serif;display:none;align-items:center;justify-content:center;padding:0 5px;box-sizing:border-box";
      a.appendChild(n);
      document.body.appendChild(a);
      function maj() {
        Radar.rpc("msg_non_lus").then(function (r) {
          var k = r && r.ok ? Number(r.data) || 0 : 0;
          n.textContent = k > 99 ? "99+" : String(k);
          n.style.display = k > 0 ? "flex" : "none";
        }).catch(function () {});
      }
      maj();
      document.addEventListener("visibilitychange", function () { if (!document.hidden) maj(); });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poser); else poser();
  })();

  /* Installation manuelle supprimée à la demande de l'admin */

  /* inviter : bouton de partage du lien du site (sur toutes les pages) */
  (function () {
    var lien = new URL("./", location.href).href;
    var txt = "⚽ Radar BetPawa : les cotes betPawa Bénin, le calcul de ta mise et des analyses automatiques. Inscris-toi gratuitement (réservé aux 18 ans et plus) :";
    var enc = encodeURIComponent;
    var CH = [
      ["WhatsApp", "https://wa.me/?text=" + enc(txt + " " + lien)],
      ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(lien)],
      ["Telegram", "https://t.me/share/url?url=" + enc(lien) + "&text=" + enc(txt)],
      ["X (Twitter)", "https://twitter.com/intent/tweet?text=" + enc(txt) + "&url=" + enc(lien)],
      ["SMS", "sms:?&body=" + enc(txt + " " + lien)]
    ];
    var STYLE = "display:block;box-sizing:border-box;text-align:center;border:0;border-radius:12px;background:#1d2c4d;color:#fff;text-decoration:none;font:700 14px system-ui,sans-serif;padding:13px 8px";
    function copier(btn) {
      function fait() { btn.textContent = "✅ Lien copié"; setTimeout(function () { btn.textContent = "📋 Copier le lien"; }, 2000); }
      function repli() {
        var t = document.createElement("textarea");
        t.value = lien; t.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); fait(); } catch (e) {}
        t.remove();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lien).then(fait).catch(repli); else repli();
    }
    function ouvrir() {
      if (document.getElementById("inv-feuille")) return;
      var fond = document.createElement("div");
      fond.id = "inv-feuille";
      fond.style.cssText = "position:fixed;left:0;right:0;top:0;bottom:0;z-index:9700;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
      var f = document.createElement("div");
      f.style.cssText = "width:100%;max-width:520px;box-sizing:border-box;background:#14203a;color:#fff;border-radius:18px 18px 0 0;padding:16px 16px 22px;font:600 15px system-ui,sans-serif;box-shadow:0 -8px 30px rgba(0,0,0,.4)";
      f.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><b style="font-size:17px">📤 Inviter un ami</b><button type="button" id="inv-x" aria-label="Fermer" style="border:0;background:none;color:#fff;font-size:22px">✕</button></div><p style="margin:0 0 12px;color:#b9c4dd;font-weight:500;font-size:13.5px">Partage le lien de Radar BetPawa. Réservé aux personnes de 18 ans et plus.</p>';
      var g = document.createElement("div");
      g.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px";
      CH.forEach(function (c) {
        var a = document.createElement("a");
        a.href = c[1]; a.target = "_blank"; a.rel = "noopener"; a.style.cssText = STYLE; a.textContent = c[0];
        a.onclick = function () { setTimeout(fermer, 300); };
        g.appendChild(a);
      });
      var cp = document.createElement("button");
      cp.type = "button"; cp.style.cssText = STYLE + ";background:#13a54a;color:#04210f"; cp.textContent = "📋 Copier le lien";
      cp.onclick = function () { copier(cp); };
      g.appendChild(cp);
      if (navigator.share) {
        var pl = document.createElement("button");
        pl.type = "button"; pl.style.cssText = STYLE; pl.textContent = "➕ Autres applis";
        pl.onclick = function () { navigator.share({ title: "Radar BetPawa", text: txt, url: lien }).catch(function () {}); };
        g.appendChild(pl);
      }
      f.appendChild(g);
      fond.appendChild(f);
      document.body.appendChild(fond);
      function fermer() { fond.remove(); }
      fond.onclick = function (e) { if (e.target === fond) fermer(); };
      f.querySelector("#inv-x").onclick = fermer;
    }
    var b = document.createElement("button");
    b.id = "inv-btn"; b.type = "button"; b.setAttribute("aria-label", "Inviter un ami");
    b.textContent = "📤";
    b.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:9000;width:52px;height:52px;border-radius:50%;border:0;background:#13a54a;color:#04210f;font-size:24px;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer";
    b.onclick = ouvrir;
    function poser() { if (document.body && !document.getElementById("inv-btn")) document.body.appendChild(b); }
    if (document.body) poser(); else document.addEventListener("DOMContentLoaded", poser);
  })();


  /* communaute : bouton 💬 (pastille = messages prives non lus) */
  (function () {
    if (/communaute\.html$/.test(location.pathname)) return;
    function poser() {
      if (!window.Radar || !Radar.connecte() || !document.body || document.getElementById("com-btn")) return;
      var a = document.createElement("a");
      a.id = "com-btn"; a.href = "communaute.html"; a.setAttribute("aria-label", "Communauté");
      a.style.cssText = "position:fixed;left:14px;bottom:76px;z-index:9000;width:52px;height:52px;border-radius:50%;background:#1d2c4d;color:#fff;border:2px solid #13a54a;display:flex;align-items:center;justify-content:center;font-size:24px;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.35)";
      a.textContent = "💬";
      var n = document.createElement("span");
      n.style.cssText = "position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#e53e3e;color:#fff;font:800 12px system-ui,sans-serif;display:none;align-items:center;justify-content:center;padding:0 5px;box-sizing:border-box";
      a.appendChild(n);
      document.body.appendChild(a);
      function maj() {
        Radar.rpc("msg_non_lus").then(function (r) {
          var k = r && r.ok ? Number(r.data) || 0 : 0;
          n.textContent = k > 99 ? "99+" : String(k);
          n.style.display = k > 0 ? "flex" : "none";
        }).catch(function () {});
      }
      maj();
      document.addEventListener("visibilitychange", function () { if (!document.hidden) maj(); });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poser); else poser();
  })();

  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (!standalone) {
    try { if (localStorage.getItem("pwa_non") === "1") { /* deja refuse, on ne force pas */ } } catch (e) {}
    var ev = null;
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      ev = e;
      poserBouton();
    });
    window.addEventListener("appinstalled", function () {
      var b = document.getElementById("pwa-install-btn");
      if (b) b.remove();
    });

    function poserBouton() {
      if (document.getElementById("pwa-install-btn")) return;
      if (!document.body) { document.addEventListener("DOMContentLoaded", poserBouton); return; }
      var b = document.createElement("button");
      b.id = "pwa-install-btn"; b.type = "button"; b.setAttribute("aria-label", "Installer l'application");
      b.textContent = "📲";
      b.style.cssText = "position:fixed;right:14px;top:70px;z-index:9000;width:44px;height:44px;border-radius:50%;border:0;background:#14203a;color:#fff;font-size:20px;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer";
      b.onclick = function () {
        if (ev) { ev.prompt(); ev = null; b.remove(); }
        else {
          alert("📲 Pour installer Radar BetPawa :\n\n1. Touche ⋮ (en haut à droite de Chrome)\n2. Touche « Ajouter à l'écran d'accueil »\n3. Confirme avec « Ajouter »");
        }
      };
      document.body.appendChild(b);
    }
    // On affiche le bouton apres un petit delai, meme si beforeinstallprompt ne se declenche pas
    setTimeout(poserBouton, 3000);
  }

})();
