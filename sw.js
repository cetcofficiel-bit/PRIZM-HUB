// PRIZM-HUB service worker : hors-ligne basique + notifications push
const CACHE = "prizm-hub-v35";
const IMG_CACHE = "prizm-img-v1";
const SHELL = ["./", "index.html", "styles.css", "mobile.css", "app.js", "bg.js", "config.js", "manifest.webmanifest",
  "assets/logo.png", "assets/badge-96.png", "assets/icon-192.png", "assets/icon-512.png", "assets/favicon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Stratégie de cache :
//  • page HTML : réseau d'abord (toujours la dernière version), cache si hors-ligne
//  • fichiers versionnés (?v=…) et images : cache d'abord (instantané), réseau sinon
//  • images Valorant (agents, maps, rangs) : cache d'abord, gardées entre les visites
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isGameImg = url.hostname === "media.valorant-api.com" || url.hostname === "wsrv.nl";
  if (!sameOrigin && !isGameImg) return;

  const cacheFirst = isGameImg || url.search.includes("v=") || url.pathname.includes("/assets/");
  if (cacheFirst) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(isGameImg ? IMG_CACHE : CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(
    fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("./")))
  );
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "PRIZM", {
    body: d.body || "",
    icon: "assets/icon-192.png",
    badge: "assets/badge-96.png",
    tag: d.tag,
    renotify: !!d.tag,
    vibrate: [80, 40, 80],
    actions: (d.actions || []).slice(0, 2),
    data: { url: d.url || "./" },
  }));
});

// Clic sur la notification (ou sur un de ses boutons : Présent, Absent, Prêt, En retard)
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let url = (e.notification.data && e.notification.data.url) || "./";
  if (e.action) url += (url.includes("?") ? "&" : "?") + "do=" + encodeURIComponent(e.action);
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if ("focus" in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
