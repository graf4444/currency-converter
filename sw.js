// Bump CACHE_NAME on every release that changes any file in ASSETS
const CACHE_NAME = 'currency-converter-v118';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/constants.js',
  './js/pwa-init.js',
  './js/modules/state.js',
  './js/modules/utils.js',
  './js/modules/calculator.js',
  './js/modules/easter-eggs.js',
  './js/modules/rates.js',
  './js/modules/converter.js',
  './js/modules/custom-rates.js',
  './js/modules/keypad.js',
  './js/modules/chart.js',
  './js/modules/manage-list.js',
  './js/modules/ui.js',
  './js/modules/privacy-i18n.js',
  './js/modules/navigation.js',
  './js/modules/install.js',
  './js/modules/qr.js',
  './js/modules/share.js',
  './js/modules/shortcuts.js',
  './js/modules/clipboard.js',
  './js/modules/menu.js',
  './js/app.js',
  './manifest.json',
  './manifests/en.json',
  './manifests/ru.json',
  './manifests/es.json',
  './manifests/fr.json',
  './manifests/de.json',
  './manifests/it.json',
  './manifests/pt.json',
  './manifests/tr.json',
  './manifests/zh.json',
  './manifests/ja.json',
  './manifests/ko.json',
  './manifests/hi.json',
  './manifests/ar.json',
  './icons/favicon.ico',
  './icons/favicon-16x16.png',
  './icons/favicon-32x32.png',
  './icons/apple-touch-icon.png',
  './icons/android-chrome-192x192.png',
  './icons/android-chrome-512x512.png',
  './icons/shortcut-calc.png',
  './icons/shortcut-search.png',
  './icons/shortcut-usd-eur.png',
  './icons/shortcut-usd-rub.png',
  './icons/shortcut-eur-usd.png',
  './icons/shortcut-btc.png'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. Currency exchange rates API: Network-first with cache fallback
  const isApiRequest = url.hostname.includes('api.') || 
                       url.hostname.includes('coingecko.com') || 
                       url.hostname.includes('open.er-api.com') ||
                       url.hostname.includes('frankfurter.app');

  if (isApiRequest) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 2. Static Assets & App Shell: Cache-First strategy for instant launch
  e.respondWith((async () => {
    // 2.1 Navigation requests: ALWAYS serve the App Shell instantly
    // Seamlessly handles shortcuts, query params, clean URLs (e.g. /?action=calc) without redirects
    if (req.mode === 'navigate') {
      const shell = await caches.match('./') || await caches.match('./index.html');
      if (shell) {
        // Background check to keep shell fresh without delaying user navigation
        e.waitUntil(
          fetch('./').then(async (netRes) => {
            if (netRes && netRes.ok) {
              const cache = await caches.open(CACHE_NAME);
              await cache.put('./', netRes.clone());
              await cache.put('./index.html', netRes);
            }
          }).catch(() => {})
        );
        return shell;
      }
    }

    // 2.2 Try to get resource from cache
    const cachedResponse = await caches.match(req);
    if (cachedResponse) {
      // Stale-While-Revalidate background cache update for fresh assets on next boot
      e.waitUntil(
        fetch(req).then(async (networkResponse) => {
          if (networkResponse && networkResponse.ok && url.origin === self.location.origin) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(req, networkResponse);
          }
        }).catch(() => {/* Ignore background network failures */})
      );
      
      return cachedResponse;
    }

    // 2.3 Network fallback for new/uncached static resources
    try {
      const netRes = await fetch(req);
      if (netRes && netRes.ok && url.origin === self.location.origin) {
        const clone = netRes.clone();
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, clone).catch(() => {});
      }
      return netRes;
    } catch (err) {
      // Navigation fallback to app shell
      if (req.mode === 'navigate') {
        const shell = await caches.match('./') || await caches.match('./index.html');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});