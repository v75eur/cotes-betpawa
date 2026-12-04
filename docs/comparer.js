/* Radar BetPawa - petit bouton "Comparer" ajoute sur la page Classements (n'altere rien d'autre) */
(function () {
  var a = document.createElement("a"); a.href = "comparer.html"; a.textContent = "⚖️ Comparer";
  a.style.cssText = "position:fixed;left:16px;bottom:18px;z-index:8000;background:#14203a;color:#fff;text-decoration:none;border-radius:999px;padding:13px 18px;font:800 15px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)";
  document.body.appendChild(a);
})();
