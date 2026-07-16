const CACHE_NAME = 'trading-journal-v3';
const ASSETS = [
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const isSameOrigin = req.url.startsWith(self.location.origin);

  if (!isSameOrigin) {
    // Firebase, Google auth, Firestore, Chart.js CDN: always live, never cached.
    event.respondWith(fetch(req));
    return;
  }

  if (req.mode === 'navigate' || req.url.endsWith('index.html') || req.url.endsWith('/')) {
    // The app itself: always try the network first so updates show up
    // immediately. Only fall back to the cached copy if fully offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          caches.open(CACHE_NAME).then((cache) => cache.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Icons, manifest: fine to serve from cache first.
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
