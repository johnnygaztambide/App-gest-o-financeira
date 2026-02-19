// Bump version to clear all stale Vite chunk caches from browser SW
const CACHE_NAME = 'finset-v3';
const STATIC_ASSETS = [
  '/',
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

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  
  // Skip API/supabase requests
  if (request.url.includes('/rest/') || request.url.includes('/auth/') || request.url.includes('/storage/')) return;

  // Never cache Vite dev server chunks — always fetch fresh to avoid stale React instances
  if (
    request.url.includes('/node_modules/.vite/') ||
    request.url.includes('/@vite/') ||
    request.url.includes('/@react-refresh') ||
    request.url.includes('.lovableproject.com/src/')
  ) {
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      }).catch(() => cached);
      
      return cached || fetchPromise;
    })
  );
});
