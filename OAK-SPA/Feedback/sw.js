/* OAK Serinity SPA â€” offline-capable service worker (network-first, no stale UI) */
const CACHE = 'oak-serinity-pwa-v3';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './Admin/',
  './Admin/index.html',
  './Admin/manifest.webmanifest',
  './css/tailwind.css',
  './css/styles.css',
  './js/config.js',
  './js/i18n.js',
  './js/icons.js',
  './js/utils.js',
  './js/photos.js',
  './js/client.js',
  './js/form.js',
  './js/admin.js',
  './assets/images/logo.png',
  './assets/images/favicon.png',
  './assets/images/icons/guest-192.png',
  './assets/images/icons/guest-512.png',
  './assets/images/icons/guest-maskable-512.png',
  './assets/images/icons/admin-192.png',
  './assets/images/icons/admin-512.png',
  './assets/images/icons/admin-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first: always serve the latest HTML/CSS/JS when online, cache fallback offline.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const admin = url.pathname.replace(/\/+$/, '').endsWith('/Admin');
          return (await caches.match(admin ? './Admin/index.html' : './index.html')) || Response.error();
        }
        return Response.error();
      })
  );
});
