// Офлайн-кэш: сначала сеть (игроки всегда получают свежую версию), без интернета — сохранённая копия.
const CACHE = "stihii-v2.0";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png", "icon-192.png", "icon-512.png", "js/ads.js?v=2.0", "js/data.js?v=2.0", "js/content.js?v=2.0", "js/core.js?v=2.0", "js/icons.js?v=2.0", "js/mobs.js?v=2.0", "js/mobs2.js?v=2.0", "js/art.js?v=2.0", "js/balance.js?v=2.0", "js/game.js?v=2.0", "js/mastery.js?v=2.0", "js/spectacle.js?v=2.0", "js/isaac.js?v=2.0", "js/dungeon.js?v=2.0", "js/ui.js?v=2.0", "js/meta.js?v=2.0", "js/worldgen.js?v=2.0", "js/arsenal.js?v=2.0", "js/saga.js?v=2.0", "js/fx.js?v=2.0", "js/worlddraw.js?v=2.0"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((r) => {
    const copy = r.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    return r;
  }).catch(() => caches.match(e.request)));
});
