/* EFIS · funcionamiento sin conexión. Todo se guarda al instalar y se sirve siempre desde el teléfono.
   Para publicar una versión nueva basta con cambiar VERSION: se descarga en segundo plano
   y se usa la próxima vez que se abra la app (nunca recarga en pleno vuelo). */
const VERSION = 'efis-1.8';
const MAPAS = 'efis-mapas-v1'; // mapas descargados: no se borran al actualizar la app
const HOST_MAPA = ['www.ign.es', 's3.amazonaws.com'];
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-512.png'];
const DATOS = ['./espacios.json', './vrp.json']; // si falta alguno, la app se actualiza igual (antes, un archivo que faltaba bloqueaba la actualización)
self.addEventListener('install', e => {
  // cache: 'reload' → baja siempre la versión nueva del servidor, nunca una copia vieja guardada por el navegador
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))
    .then(() => Promise.all(DATOS.map(u => fetch(new Request(u, {cache: 'reload'})).then(r => r.ok && c.put(u, r)).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== MAPAS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (HOST_MAPA.includes(url.host)) { // teselas del mapa y del relieve: primero las guardadas; si no, de internet (y se guardan las de poco zoom)
    e.respondWith(caches.open(MAPAS).then(c => c.match(r.url).then(m => m || fetch(r).then(res => {
      const z = +(url.searchParams.get('TileMatrix') || (url.pathname.match(/terrarium\/(\d+)\//) || [])[1] || 99);
      if (res.ok && res.type !== 'opaque' && z <= 12) c.put(r.url, res.clone());
      return res; }))));
    return; }
  if (url.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('./index.html').then(c => c || fetch(r))); return; }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(c => c || fetch(r)));
});
