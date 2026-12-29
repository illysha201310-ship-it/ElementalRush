// Офлайн-кэш: сначала сеть (игроки всегда получают свежую версию), без интернета — сохранённая копия.
const CACHE = "stihii-v1.2";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png", "icon-192.png", "icon-512.png", "js/ads.js?v=1.1", "js/data.js?v=1.1", "js/content.js?v=1.1", "js/core.js?v=1.1", "js/icons.js?v=1.1", "js/mobs.js?v=1.1", "js/mobs2.js?v=1.1", "js/art.js?v=1.1", "js/balance.js?v=1.1", "js/game.js?v=1.1", "js/mastery.js?v=1.1", "js/spectacle.js?v=1.1", "js/isaac.js?v=1.1", "js/dungeon.js?v=1.1", "js/ui.js?v=1.1", "js/meta.js?v=1.1"];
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
