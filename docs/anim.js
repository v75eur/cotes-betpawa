/* Radar BetPawa - animation de chargement circulaire entre les pages */
(function () {
  var css = ".ra-ov{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(243,246,251,.94);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .25s}" +
    "@media (prefers-color-scheme:dark){.ra-ov{background:rgba(10,17,32,.94)}}" +
    ".ra-ov.on{opacity:1;pointer-events:all}" +
    ".ra-ring{position:relative;width:84px;height:84px;border-radius:50%;background:conic-gradient(from 0deg,rgba(19,165,74,0),#13a54a 70%,#6df0a0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));animation:ra-spin .9s linear infinite}" +
    ".ra-ring2{position:absolute;width:56px;height:56px;border-radius:50%;background:conic-gradient(from 180deg,rgba(255,255,255,0),#f6b93b);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));animation:ra-spin 1.4s linear infinite reverse}" +
    ".ra-box{position:relative;width:84px;height:84px;display:grid;place-items:center}" +
    ".ra-box .ra-ring{position:absolute;inset:0}.ra-ball{font-size:24px;animation:ra-pulse 1.2s ease-in-out infinite}" +
    ".ra-txt{font:600 14px system-ui,sans-serif;color:#5d6b86;letter-spacing:.3px}" +
    "@keyframes ra-spin{to{transform:rotate(360deg)}}@keyframes ra-pulse{50%{transform:scale(1.25)}}" +
    "@media (prefers-reduced-motion:reduce){.ra-ring,.ra-ring2,.ra-ball{animation-duration:3s}}";
  var ov = null, t0 = 0;
  function creer() {
    if (ov || !document.body) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement("div"); ov.className = "ra-ov"; ov.setAttribute("role", "status"); ov.setAttribute("aria-live", "polite");
    ov.innerHTML = '<div class="ra-box"><div class="ra-ring"></div><div class="ra-ring2"></div><div class="ra-ball">⚽</div></div><div class="ra-txt">Chargement…</div>';
    document.body.appendChild(ov);
  }
  function montrer(txt) { creer(); if (!ov) return; ov.querySelector(".ra-txt").textContent = txt || "Chargement…"; t0 = Date.now(); ov.classList.add("on"); }
  function cacher() { if (ov) ov.classList.remove("on"); }
  function marquer() { try { sessionStorage.setItem("ra_nav", "1"); } catch (e) {} }
  window.RadarAnim = { montrer: montrer, cacher: cacher };
  window.RadarAller = function (url, txt) { marquer(); montrer(txt || "Chargement…"); setTimeout(function () { location.replace(url); }, 650); };
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    var h = a.getAttribute("href");
    if (!h || h.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(h)) return;
    if (a.origin !== location.origin || (a.pathname === location.pathname && a.search === location.search)) return;
    marquer(); montrer();
  }, true);
  window.addEventListener("pageshow", function (e) { if (e.persisted) cacher(); });
  window.addEventListener("load", function () { setTimeout(cacher, 300); });
  /*ra_fix*/ window.addEventListener("beforeunload", function () { marquer(); montrer(); });
  var venu = !!document.referrer && document.referrer.indexOf(location.origin) === 0; try { venu = venu || sessionStorage.getItem("ra_nav") === "1"; sessionStorage.removeItem("ra_nav"); } catch (e) {}
  if (venu) {
    var go = function () { montrer(); setTimeout(cacher, 600); };
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  }
})();
