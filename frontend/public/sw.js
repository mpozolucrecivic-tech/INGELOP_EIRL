/* Service worker de la app INGELOP.
 * - Guarda solo la «cáscara» de la app (HTML, JS, CSS, íconos) para que abra rápido.
 * - NUNCA guarda respuestas de la API (/api/): los datos siempre vienen del servidor
 *   y nada privado queda copiado en el dispositivo.
 * - Al publicar una versión nueva, se activa sola en la siguiente apertura.
 */
const CACHE = 'ingelop-app-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Páginas: primero la red (siempre la última versión); sin conexión, la última copia
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { const copia = res.clone(); caches.open(CACHE).then((c) => c.put('/', copia)); return res; })
        .catch(() => caches.match('/').then((r) => r || new Response('Sin conexión. Vuelve a intentarlo cuando tengas internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))),
    );
    return;
  }

  // Archivos de la app con nombre versionado (/assets/…) e íconos: de la copia, si existe
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/iconos/')) {
    event.respondWith(
      caches.match(req).then((guardado) => guardado || fetch(req).then((res) => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return res;
      })),
    );
  }
});
