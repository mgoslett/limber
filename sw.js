// Stores the app itself for offline use. Change VERSION whenever a file listed here changes.
// The clips live in their own cache, managed by app.js.
const VERSION = "limber-app-17";
importScripts("exercises.js");
const FILES = ["./", "index.html", "style.css", "start.js", "exercises.js", "dial.js", "plan.js", "backup.js", "app.js", "manifest.webmanifest", "icons/swoosh-180.png", "icons/swoosh-192.png", "icons/swoosh-512.png",
  "fonts/shippori.woff", "img/swoosh.webp", "img/swoosh-glow.webp", "img/tick.webp", ...["count", "go", "ten", "end", "done"].map(f => `audio/${f}.m4a`),
  ...Object.keys(EX).map(k => `thumbs/${k}.jpg`)];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSION)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith("limber-app-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
