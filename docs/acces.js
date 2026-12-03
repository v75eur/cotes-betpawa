/* Radar BetPawa - acces administrateur (verrou cote serveur) + engrenage grise quand bloque */
(function () {
  var URL = "https://ppxpygseziruhcjujhqi.supabase.co", KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBweHB5Z3NlemlydWhjanVqaHFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjIxNDMsImV4cCI6MjExMTczODE0M30.WZuX33gLshRlh03fQ-qpwNiRxZWheEYvMncYOXUdMAU", R = window.Radar;
  if (!R) return;
  async function appel(nom, args) {
    try {
      var r = await fetch(URL + "/rest/v1/rpc/" + nom, { method: "POST", headers: { "apikey": KEY, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
      return await r.json();
    } catch (e) { return null; }
  }
  R.etatAdmin = function () { return appel("admin_etat"); };
  R.debloquerAdmin = function (m) { return appel("admin_debloquer", { mdp: m }); };
  R.ouvrirAdmin = async function (m) {
    var d = await appel("admin_ouvrir", { mdp: m });
    if (!d) return { ok: false, erreur: "Pas de connexion internet. Réessaie." };
    if (!d.ok) return d;
    var c = await R.connecter("admin", d.cle);
    return c.ok ? { ok: true } : { ok: false, erreur: c.erreur };
  };
  var g = document.querySelectorAll("a.gear");
  if (!g.length) return;
  var st = document.createElement("style");
  st.textContent = "a.gear.off{opacity:.3;filter:grayscale(1);position:relative}a.gear.off::after{content:'🔒';position:absolute;right:-3px;bottom:-3px;font-size:12px}";
  document.head.appendChild(st);
  R.etatAdmin().then(function (e) {
    if (e && e.bloque) g.forEach(function (a) { a.classList.add("off"); a.title = "Accès bloqué"; });
  });
})();
