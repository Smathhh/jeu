const CACHE_NAME = "kalimaplay-mobile-v20";
const ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/words.js",
  "/cloud-sync.js",
  "/three.min.js",
  "/asset-manager.js",
  "/mission-system.js",
  "/runner.js",
  "/math-sudoku.js",
  "/app.js",
  "/manifest.json",
  "/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (
    event.request.method !== "GET" ||
    event.request.url.includes("/socket.io/") ||
    event.request.url.includes("/api/")
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request, { cache: "no-cache" }).catch(() => caches.match(event.request))
  );
});
