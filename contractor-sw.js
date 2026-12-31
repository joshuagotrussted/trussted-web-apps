/* TRUSSTED Contractor Hours v4 Service Worker — bypasses script.google.com */
const CACHE_NAME = 'trussted-contractor-v4';
const SHELL_ASSETS = [
  './contractor-hours.html',
  './contractor-manifest.json',
  './contractor-icon-192.png',
  './contractor-icon-512.png',
  './contractor-icon-maskable-512.png',
  './contractor-apple-touch-icon.png'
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
          .filter((k) => k.startsWith('trussted-contractor-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Always bypass Google Apps Script & Drive downloads
  if (url.hostname === 'script.google.com' || url.hostname.endsWith('.googleusercontent.com')) {
    return;
  }
  if (url.origin !== self.location.origin) {
    return;
  }
  // Only handle contractor-hours assets
  const p = url.pathname;
  if (!p.includes('contractor-hours.html') && !p.includes('contractor-manifest.json') && !p.includes('contractor-icon-') && !p.includes('contractor-apple-touch-icon.png')) {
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
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./contractor-hours.html')))
  );
});
