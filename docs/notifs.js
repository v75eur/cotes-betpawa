/* Radar BetPawa - messages de l'administrateur (cloche). Lecture seule : pas de reponse possible. */
(function () {
  var R = window.Radar;
  if (!R || !R.connecte()) return;
  var css = ".nt-b{position:fixed;right:16px;bottom:18px;z-index:9000;width:52px;height:52px;border-radius:50%;border:0;background:#13a54a;color:#04210f;font-size:24px;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:pointer}" +
    ".nt-n{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#e53e3e;color:#fff;font:700 12px/22px system-ui,sans-serif;text-align:center;padding:0 5px}" +
    ".nt-b.ring{animation:nt-r 1.6s ease-in-out infinite}@keyframes nt-r{0%,60%,100%{transform:rotate(0)}65%{transform:rotate(-14deg)}75%{transform:rotate(12deg)}85%{transform:rotate(-8deg)}}" +
    ".nt-t{position:fixed;left:16px;right:84px;bottom:22px;z-index:9000;background:#14203a;color:#fff;border-radius:14px;padding:12px 14px;font:600 14px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:pointer}" +
    ".nt-p{position:fixed;inset:0;z-index:9001;background:rgba(0,0,0,.45);display:none;align-items:flex-end;justify-content:center}.nt-p.on{display:flex}" +
    ".nt-c{background:#fff;color:#14203a;width:100%;max-width:560px;max-height:80vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;font:15px/1.45 system-ui,sans-serif}" +
    "@media (prefers-color-scheme:dark){.nt-c{background:#121b2e;color:#e9eef9}.nt-i{border-color:#243251!important}}" +
    ".nt-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:800;font-size:17px}.nt-h button{border:0;background:none;color:inherit;font-size:22px;cursor:pointer}" +
    ".nt-i{border-top:1px solid #dde4f0;padding:10px 0}.nt-i b{display:block}.nt-i small{opacity:.65}.nt-i p{margin:4px 0 0;white-space:pre-wrap}.nt-d{display:inline-block;width:9px;height:9px;border-radius:50%;background:#13a54a;margin-right:6px}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var liste = [], btn, badge, panel, corps, toast = null;
  btn = document.createElement("button"); btn.type = "button"; btn.className = "nt-b"; btn.setAttribute("aria-label", "Messages"); btn.textContent = "🔔";
  badge = document.createElement("span"); badge.className = "nt-n"; badge.style.display = "none"; btn.appendChild(badge);
  panel = document.createElement("div"); panel.className = "nt-p";
  panel.innerHTML = '<div class="nt-c"><div class="nt-h"><span>🔔 Messages</span><button type="button" aria-label="Fermer">✕</button></div><div class="nt-l"></div></div>';
  corps = panel.querySelector(".nt-l");
  document.body.appendChild(btn); document.body.appendChild(panel);
  function nonLus() { return liste.filter(function (n) { return !n.lu; }); }
  function maj() { var k = nonLus().length; badge.textContent = k; badge.style.display = k ? "block" : "none"; btn.classList.toggle("ring", k > 0); }
  function dateFR(iso) { var d = new Date(iso); return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
  function dessiner(avant) {
    corps.textContent = "";
    if (!liste.length) { var v = document.createElement("p"); v.textContent = "Aucun message pour le moment."; corps.appendChild(v); return; }
    liste.forEach(function (n) {
      var d = document.createElement("div"); d.className = "nt-i";
      var b = document.createElement("b"); if (avant[n.id]) { var p = document.createElement("span"); p.className = "nt-d"; b.appendChild(p); } b.appendChild(document.createTextNode(n.titre));
      var s = document.createElement("small"); s.textContent = dateFR(n.cree_le);
      var t = document.createElement("p"); t.textContent = n.texte;
      d.appendChild(b); d.appendChild(s); d.appendChild(t); corps.appendChild(d);
    });
  }
  async function ouvrir() {
    if (toast) { toast.remove(); toast = null; }
    var avant = {}, ids = [];
    nonLus().forEach(function (n) { avant[n.id] = 1; ids.push(n.id); });
    dessiner(avant); panel.classList.add("on");
    if (ids.length) { var r = await R.rpc("notifs_lire", { ids: ids }); if (r && r.ok) { liste.forEach(function (n) { if (avant[n.id]) n.lu = true; }); maj(); } }
  }
  btn.onclick = ouvrir;
  panel.onclick = function (e) { if (e.target === panel || e.target.tagName === "BUTTON") panel.classList.remove("on"); };
  async function charger() {
    var r = await R.rpc("mes_notifs");
    if (!r || !r.ok || !Array.isArray(r.data)) return;
    liste = r.data; maj();
    var k = nonLus().length, vu = 0;
    try { vu = +sessionStorage.getItem("nt_vu") || 0; } catch (e) {}
    if (k && k !== vu && !panel.classList.contains("on") && !toast) {
      try { sessionStorage.setItem("nt_vu", String(k)); } catch (e) {}
      toast = document.createElement("div"); toast.className = "nt-t";
      toast.textContent = "🔔 Tu as " + k + " nouveau" + (k > 1 ? "x" : "") + " message" + (k > 1 ? "s" : "") + ". Touche pour lire.";
      toast.onclick = ouvrir; document.body.appendChild(toast);
      setTimeout(function () { if (toast) { toast.remove(); toast = null; } }, 9000);
    }
  }
  setTimeout(charger, 1200);
  setInterval(function () { if (document.visibilityState !== "hidden") charger(); }, 60000);
})();
