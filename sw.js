/* Eckelbarger v4 Service Worker — network-first shell cache, bypasses script.google.com */
const CACHE_NAME = 'eckelbarger-v4-shell';
const SHELL_ASSETS = [
  './',
  './index.html',
  './eckelbarger.html',
  './app-field-hub.html',
  './app-balance-tracker.html',
  './manifest.json',
  './eckelbarger-icon-192.png',
  './eckelbarger-icon-512.png',
  './eckelbarger-icon-maskable-512.png',
  './eckelbarger-apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('eckelbarger-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Always bypass Google Apps Script & non-same-origin API calls
  if (url.hostname === 'script.google.com' || url.hostname.endsWith('.googleusercontent.com')) {
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }
  // Do not hijack contractor-hours or steadfast sub-apps
  if (url.pathname.includes('contractor-hours.html') || url.pathname.includes('/steadfast/')) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
