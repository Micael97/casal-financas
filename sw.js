/* Service Worker — Finanças do Casal (PWA) */
const CACHE_VERSION = 'financas-casal-v2027-19';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest?v=2027-19',
  './brasao-casal.png',
  './icon-192.png?v=2027-19',
  './icon-512.png?v=2027-19',
  './css/styles.css?v=2027-19',
  './js/finance.js?v=2027-19',
  './js/data.js?v=2027-19',
  './js/charts.js?v=2027-19',
  './js/ui.js?v=2027-19',
  './js/app.js?v=2027-19',
  './js/firebase.js?v=2027-19'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Nunca interceptar Firebase, Firestore, Google Auth ou outras origens externas
  if (url.origin !== self.location.origin) {
    return;
  }

  // Rede primeiro (para sempre pegar atualizações), com fallback no cache offline
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html').then((fallback) =>
              fallback || new Response('Offline — recarregue quando a conexão voltar.', {
                status: 503,
                headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              })
            );
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        })
      )
  );
});
