/* Radar BetPawa - bandeau publicitaire defilant (visible par tous, gere depuis l'admin) */
(function () {
  if (/admin\.html$/.test(location.pathname)) return;
  try { if (sessionStorage.getItem("bn_off") === "1") return; } catch (e) {}
  var URL = "https://ppxpygseziruhcjujhqi.supabase.co", KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBweHB5Z3NlemlydWhjanVqaHFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjIxNDMsImV4cCI6MjExMTczODE0M30.WZuX33gLshRlh03fQ-qpwNiRxZWheEYvMncYOXUdMAU";
  var css = ".bn{position:relative;height:104px;overflow:hidden;background:#14203a;margin:0 0 6px}" +
    ".bn-s{position:absolute;inset:0;display:flex;align-items:center;opacity:0;transition:opacity .6s;text-decoration:none;color:#fff;background-size:cover;background-position:center}" +
    ".bn-s.on{opacity:1;z-index:1}" +
    ".bn-s.sim{background:linear-gradient(120deg,#0e7a37,#13a54a 55%,#0b5a2a)}" +
    ".bn-s.img::before{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.65),rgba(0,0,0,.05) 60%)}" +
    ".bn-t{position:relative;flex:1;overflow:hidden;white-space:nowrap;font:800 19px system-ui,sans-serif;padding:0 40px 0 16px;text-shadow:0 1px 4px rgba(0,0,0,.5)}" +
    ".bn-s.img .bn-t{align-self:flex-end;padding-bottom:12px;font-size:16px}" +
    ".bn-t span{display:inline-block}.bn-t.mq span{padding-left:100%;animation:bn-m 14s linear infinite}" +
    "@keyframes bn-m{to{transform:translateX(-100%)}}" +
    ".bn-d{position:absolute;left:0;right:0;bottom:5px;z-index:3;display:flex;justify-content:center;gap:6px;pointer-events:none}" +
    ".bn-d i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.45)}.bn-d i.on{background:#fff}" +
    ".bn-x{position:absolute;top:6px;right:8px;z-index:4;border:0;border-radius:50%;width:26px;height:26px;background:rgba(0,0,0,.45);color:#fff;font-size:14px;cursor:pointer}" +
    "@media (min-width:700px){.bn{height:130px}}";
  function afficher(L) {
    if (!L || !L.length || !document.body) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement("div"); box.className = "bn"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "Publicité");
    var dots = document.createElement("div"), slides = [], pts = [], k = 0, tm = null; dots.className = "bn-d";
    L.forEach(function (b) {
      var ok = b.lien && /^https?:\/\//i.test(b.lien);
      var s = document.createElement(ok ? "a" : "div"); s.className = "bn-s " + (b.image ? "img" : "sim");
      if (ok) { s.href = b.lien; s.target = "_blank"; s.rel = "noopener noreferrer sponsored"; }
      if (b.image && /^data:image\//.test(b.image)) s.style.backgroundImage = "url(" + b.image + ")";
      var t = document.createElement("div"); t.className = "bn-t" + ((b.texte || "").length > 26 ? " mq" : "");
      var sp = document.createElement("span"); sp.textContent = b.texte || ""; t.appendChild(sp); s.appendChild(t);
      box.appendChild(s); slides.push(s);
      var p = document.createElement("i"); dots.appendChild(p); pts.push(p);
    });
    var x = document.createElement("button"); x.type = "button"; x.className = "bn-x"; x.setAttribute("aria-label", "Fermer"); x.textContent = "✕";
    x.onclick = function () { box.remove(); clearInterval(tm); try { sessionStorage.setItem("bn_off", "1"); } catch (e) {} };
    box.appendChild(x); if (L.length > 1) box.appendChild(dots);
    function voir(i) { slides.forEach(function (s, j) { s.classList.toggle("on", j === i); if (pts[j]) pts[j].classList.toggle("on", j === i); }); k = i; }
    voir(0);
    if (L.length > 1) tm = setInterval(function () { voir((k + 1) % slides.length); }, 5000);
    document.body.insertBefore(box, document.body.firstChild);
  }
  var c = null; try { c = JSON.parse(sessionStorage.getItem("bn_c") || "null"); } catch (e) {}
  if (c && Date.now() - c.t < 60000) { afficher(c.d); return; }
  fetch(URL + "/rest/v1/rpc/bandeaux_actifs", { method: "POST", headers: { "apikey": KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function (r) { return r.json(); })
    .then(function (L) { if (!Array.isArray(L)) return; try { sessionStorage.setItem("bn_c", JSON.stringify({ t: Date.now(), d: L })); } catch (e) {} afficher(L); })
    .catch(function () {});
})();
