// Cache offline di Tipo. Incrementare VERSION a ogni rilascio.
const VERSION = 'tipo-v1';
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icons/apple-touch-icon.png',
  './icons/icon-512.png',
  './ui-fonts/doto-800.woff2',
  './ui-fonts/jbmono-400.woff2',
  './ui-fonts/jbmono-600.woff2',
  './vendor/fontkit.mjs',
  './js/app.js',
  './js/calibration.js',
  './js/readability.js',
  './js/font-metrics.js',
  './js/weights.js',
  './js/dial-model.js',
  './js/image-scale.js',
  './js/backup.js',
  './js/db.js',
  './js/state.js',
  './js/ui/warnings.js',
  './js/ui/dial.js',
  './js/ui/drawer.js',
  './js/ui/preview.js',
  './js/ui/fonts-panel.js',
  './js/ui/image-flow.js',
  './js/ui/presets-panel.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache-first; in background aggiorna la copia in cache quando c'è rete.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok && new URL(e.request.url).origin === location.origin) cache.put(e.request, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
