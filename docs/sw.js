
/* Radar BetPawa - service worker : reseau d'abord, copie locale hors ligne, notifications avec son */
var V = "radar-v2";
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  
  // On ne met pas en cache les icones (pour forcer le rechargement)
  if (r.url.includes('icon-')) return;
  e.respondWith(fetch(r).then(function (res) {
    var c = res.clone(); caches.open(V).then(function (ca) { ca.put(r, c); }); return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match("index.html"); }); }));
});
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { titre: "Radar BetPawa", texte: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titre || "Radar BetPawa", {
    body: d.texte || "", icon: "icon-192.png", badge: "icon-192.png", tag: "radar-msg", renotify: true,
    vibrate: [200, 100, 200], data: { url: d.url || "index.html" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var u = new URL((e.notification.data && e.notification.data.url) || "index.html", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (l) {
    for (var i = 0; i < l.length; i++) { if (l[i].url.indexOf(self.registration.scope) === 0 && "focus" in l[i]) { l[i].navigate(u); return l[i].focus(); } }
    return self.clients.openWindow(u);
  }));
});
