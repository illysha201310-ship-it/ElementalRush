// Офлайн-кэш: сначала сеть (игроки всегда получают свежую версию), без интернета — сохранённая копия.
const CACHE = "stihii-v1.0";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.png", "icon-192.png", "icon-512.png", "js/ads.js?v=0.9", "js/data.js?v=0.9", "js/content.js?v=0.9", "js/core.js?v=0.9", "js/icons.js?v=0.9", "js/mobs.js?v=0.9", "js/mobs2.js?v=0.9", "js/art.js?v=0.9", "js/balance.js?v=0.9", "js/game.js?v=0.9", "js/mastery.js?v=0.9", "js/isaac.js?v=0.9", "js/dungeon.js?v=0.9", "js/ui.js?v=0.9", "js/meta.js?v=0.9"];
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
