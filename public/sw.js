/* Fleet Manager SW — cache-first para shell, network-first para API/navegação com fallback offline. */
const CACHE = 'fleet-v1';
const CORE = ['/', '/dashboard', '/manifest.json'];

self.addEventListener('install', (event) => {
  // @ts-ignore
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // @ts-ignore
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // API Supabase / IA: network-first com fallback para cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }
  // Navegação: network-first, fallback offline
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/dashboard').then((r) => r || Response.error())));
    return;
  }
  // Estáticos: cache-first
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        }),
    ),
  );
});
