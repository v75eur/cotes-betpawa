/* Radar BetPawa - comptes (Supabase). La cle ci-dessous est la cle PUBLIQUE (anon) : elle est faite pour etre visible.
   La securite repose sur les regles de la base (RLS), pas sur le secret de cette cle. */
(function () {
  var URL = "https://ppxpygseziruhcjujhqi.supabase.co", KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBweHB5Z3NlemlydWhjanVqaHFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjIxNDMsImV4cCI6MjExMTczODE0M30.WZuX33gLshRlh03fQ-qpwNiRxZWheEYvMncYOXUdMAU", CLE = "radar_session", DOM = "@radar-betpawa.app";

  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || "null"); } catch (e) { return null; } }
  function ecrire(s) {
    try { if (s) localStorage.setItem(CLE, JSON.stringify(s)); else localStorage.removeItem(CLE); } catch (e) {}
  }
  function session(d) {
    return { access_token: d.access_token, refresh_token: d.refresh_token,
             expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
             user_id: (d.user && d.user.id) || null };
  }
  async function http(chemin, methode, corps, jeton, extra) {
    var h = { "apikey": KEY, "Content-Type": "application/json" };
    if (jeton) h["Authorization"] = "Bearer " + jeton;
    if (extra) for (var k in extra) h[k] = extra[k];
    var r;
    try {
      r = await fetch(URL + chemin, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    } catch (e) { return { ok: false, status: 0, data: { message: "reseau" } }; }
    var d = null, t = "";
    try { t = await r.text(); d = t ? JSON.parse(t) : null; } catch (e) { d = { message: t.slice(0, 200) }; }
    return { ok: r.ok, status: r.status, data: d };
  }
  function message(r) {
    var d = r.data || {}, m = String(d.error_description || d.msg || d.message || d.error || "");
    if (r.status === 0) return "Pas de connexion internet. Réessaie.";
    if (r.status === 429) return "Trop de tentatives. Réessaie dans quelques minutes.";
    if (/already registered|already been registered|exists/i.test(m)) return "Ce pseudo est déjà pris. Choisis-en un autre.";
    if (/Invalid login/i.test(m)) return "Pseudo ou mot de passe incorrect.";
    if (/Password should|at least/i.test(m)) return "Mot de passe trop court (8 caractères minimum).";
    if (/Database error|saving new user/i.test(m)) return "Inscription refusée : vérifie tes informations (pseudo : lettres minuscules, chiffres et _, de 3 à 20 caractères).";
    if (/acces refuse/i.test(m)) return "Accès refusé.";
    return "Une erreur est survenue (" + (r.status || "?") + "). Réessaie.";
  }
  async function jeton() {
    var s = lire();
    if (!s) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    var r = await http("/auth/v1/token?grant_type=refresh_token", "POST", { refresh_token: s.refresh_token });
    if (!r.ok || !r.data || !r.data.access_token) { if (r.status && r.status < 500) ecrire(null); return null; }
    var n = session(r.data); if (!n.user_id) n.user_id = s.user_id;
    ecrire(n);
    return n.access_token;
  }
  async function rest(chemin, methode, corps, extra) {
    var t = await jeton();
    if (!t) return { ok: false, status: 401, data: { message: "non connecte" } };
    return http(chemin, methode || "GET", corps, t, extra);
  }
  async function rpc(nom, args) { return rest("/rest/v1/rpc/" + nom, "POST", args || {}); }
  async function ping(connexion) { try { return await rpc("ping", { connexion: !!connexion }); } catch (e) { return null; } }

  async function connecter(pseudo, mdp) {
    var r = await http("/auth/v1/token?grant_type=password", "POST", { email: String(pseudo).toLowerCase() + DOM, password: mdp });
    if (!r.ok || !r.data || !r.data.access_token) return { ok: false, erreur: message(r) };
    ecrire(session(r.data));
    await ping(true);
    return { ok: true };
  }
  async function inscrire(c) {
    var pseudo = String(c.pseudo).toLowerCase();
    var r = await http("/auth/v1/signup", "POST", {
      email: pseudo + DOM, password: c.mdp,
      data: { pseudo: pseudo, nom: c.nom, prenom: c.prenom, telephone: c.telephone, nationalite: c.nationalite, majeur: true }
    });
    if (!r.ok) return { ok: false, erreur: message(r) };
    if (r.data && r.data.access_token) { ecrire(session(r.data)); await ping(true); return { ok: true }; }
    return connecter(pseudo, c.mdp);
  }
  async function profil() {
    var s = lire();
    if (!s || !s.user_id) return null;
    var r = await rest("/rest/v1/profiles?select=pseudo,prenom,nom,statut,is_admin&id=eq." + encodeURIComponent(s.user_id));
    return r.ok && r.data && r.data[0] ? r.data[0] : null;
  }
  async function deconnecter() {
    try { await rest("/auth/v1/logout", "POST", {}); } catch (e) {}
    ecrire(null);
  }
  var minuteur = null;
  function suivi() {
    if (minuteur || !lire()) return;
    setTimeout(function () { ping(false); }, 2500);
    minuteur = setInterval(function () { if (document.visibilityState !== "hidden" && lire()) ping(false); }, 60000);
  }
  window.Radar = { lire: lire, connecter: connecter, inscrire: inscrire, profil: profil, deconnecter: deconnecter,
                   rest: rest, rpc: rpc, ping: ping, suivi: suivi, message: message,
                   connecte: function () { return !!lire(); } };
  suivi();
})();
