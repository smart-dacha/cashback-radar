const CACHE_NAME = 'cashback-radar-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './data/bank-rules.js',
  './data/shops.js',
  './js/storage.js',
  './js/matcher.js',
  './js/voice.js',
  './js/ai-vision.js',
  './js/app-1.js',
  './js/app-2.js',
  './js/app-3.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
