// Bump version to clear all stale caches
const CACHE_NAME = 'finset-v5';

// Only truly static assets that never change filenames
const STATIC_ASSETS = [
  '/manifest.json',
  '/favicon.ico',
  '/icon-192.svg',
  '/icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== self.location.origin) return;

  // Skip Supabase/API calls — never intercept
  if (
    url.pathname.includes('/rest/') ||
    url.pathname.includes('/auth/') ||
    url.pathname.includes('/storage/') ||
    url.hostname.includes('supabase')
  ) return;

  // Skip Vite dev server internals
  if (
    url.pathname.includes('/node_modules/.vite/') ||
    url.pathname.includes('/@vite/') ||
    url.pathname.includes('/@react-refresh') ||
    url.pathname.includes('/@fs/')
  ) {
    event.respondWith(fetch(request));
    return;
  }

  // ─────────────────────────────────────────────────────────────────
  // JS & CSS chunks (lazy-loaded pages): NETWORK-FIRST
  // Critical: must always get the latest version to avoid black screens
  // after a new build invalidates chunk hashes.
  // ─────────────────────────────────────────────────────────────────
  const isJsOrCss =
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.mjs') ||
    url.pathname.endsWith('.css') ||
    url.pathname.includes('/assets/');

  if (isJsOrCss) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // ─────────────────────────────────────────────────────────────────
  // HTML (index.html / navigation): NETWORK-FIRST
  // Always serve fresh HTML so the browser loads the correct chunk manifest
  // ─────────────────────────────────────────────────────────────────
  if (
    request.headers.get('accept')?.includes('text/html') ||
    url.pathname === '/' ||
    !url.pathname.includes('.')
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // ─────────────────────────────────────────────────────────────────
  // Static assets (icons, fonts, images): CACHE-FIRST
  // These have stable filenames and rarely change.
  // ─────────────────────────────────────────────────────────────────
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
