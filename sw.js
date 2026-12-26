/* Service worker : réseau d'abord (toujours la dernière version en ligne), cache en secours (hors ligne). */
const CACHE = 'pyramide-v6';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'tree-en.js', 'tree-fr.js', 'mathlevels.js', 'engine.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', e => {
  // cache:'reload' : on ignore le cache HTTP de GitHub Pages (jusqu'à 10 min) pour ne jamais stocker de vieux fichiers
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r, { cache: 'no-cache' })
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }))
  );
});
