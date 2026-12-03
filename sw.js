/* EFIS · funcionamiento sin conexión. Todo se guarda al instalar y se sirve siempre desde el teléfono.
   Para publicar una versión nueva basta con cambiar VERSION: se descarga en segundo plano
   y se usa la próxima vez que se abra la app (nunca recarga en pleno vuelo). */
const VERSION = 'efis-2026-12-03f';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  // cache: 'reload' → baja siempre la versión nueva del servidor, nunca una copia vieja guardada por el navegador
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('./index.html').then(c => c || fetch(r))); return; }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(c => c || fetch(r)));
});
