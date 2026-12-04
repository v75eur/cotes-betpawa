
/* Radar BetPawa - bouton "Activer les notifications avec son" dans la cloche */
(function () {
  var R = window.Radar, c = document.querySelector(".nt-c");
  if (!R || !c || !R.connecte()) return;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
  var b = document.createElement("button"); b.type = "button";
  b.style.cssText = "width:100%;margin:0 0 8px;border:1px solid #dde4f0;border-radius:12px;padding:11px;font:700 14px system-ui,sans-serif;background:#eef2f9;color:#14203a;cursor:pointer";
  var h = c.querySelector(".nt-h"); h.parentNode.insertBefore(b, h.nextSibling);
  var info = document.createElement("div"); info.style.cssText = "font:12.5px system-ui,sans-serif;opacity:.75;margin:-2px 0 8px;display:none"; b.parentNode.insertBefore(info, b.nextSibling);
  function u8(s) { var p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  function msg(t) { info.textContent = t; info.style.display = t ? "block" : "none"; }
  async function sub() { var reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
  async function envoyer(s) { var j = s.toJSON(); return R.rpc("push_abonner", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); }
  async function etat() {
    if (Notification.permission === "denied") { b.textContent = "🔕 Notifications bloquées"; b.disabled = true; msg("Autorise-les dans Chrome : ⋮ puis Paramètres, Paramètres du site, Notifications."); return; }
    var s = await sub();
    b.disabled = false;
    if (s) { b.textContent = "🔔 Son activé · toucher pour désactiver"; b.dataset.on = "1"; envoyer(s).catch(function () {}); }
    else { b.textContent = "🔔 Activer les notifications avec son"; b.dataset.on = ""; }
  }
  b.addEventListener("click", function (e) { e.stopPropagation(); });
  b.onclick = async function () {
    b.disabled = true; msg("");
    try {
      if (b.dataset.on) { var s0 = await sub(); if (s0) { var ep = s0.endpoint; await s0.unsubscribe(); await R.rpc("push_desabonner", { p_endpoint: ep }); } }
      else {
        var p = await Notification.requestPermission();
        if (p !== "granted") { msg("Permission refusée."); b.disabled = false; return etat(); }
        var k = await R.rpc("push_cle_publique");
        if (!k || !k.ok || typeof k.data !== "string") { msg("Service pas encore prêt. Réessaie plus tard."); b.disabled = false; return; }
        var reg = await navigator.serviceWorker.ready;
        var s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k.data) });
        var r = await envoyer(s);
        if (!r || !r.ok) { msg("Activation impossible. Réessaie."); await s.unsubscribe(); }
        else msg("✅ C'est activé : tu recevras les messages avec un son.");
      }
    } catch (e) { msg("Impossible d'activer sur ce navigateur."); }
    b.disabled = false; if (!info.textContent) etat(); else { var s2 = await sub(); b.textContent = s2 ? "🔔 Son activé · toucher pour désactiver" : "🔔 Activer les notifications avec son"; b.dataset.on = s2 ? "1" : ""; }
  };
  etat().catch(function () {});
})();
