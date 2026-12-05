/* Shape GOAT offline support.
   Everything the app loads (the page, which carries three.js and its fonts, the manual, icons) is kept in a cache as it's fetched.
   Online, the newest version is always fetched first; offline, the cached copy is used. */
const CACHE = 'shape-goat-v6';
const CORE = ['deck-shaper.html', 'manual.html', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u =>
    fetch(u, {mode: 'same-origin', cache: 'no-cache'}).then(r => c.put(u, r)).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;   // the app loads nothing from other sites
  // Our own files are always checked with the server (no stale browser-cache copies), so updates show at once.
  const get = fetch(r.url, {cache: 'no-cache', credentials: 'same-origin'});
  e.respondWith(get.then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('deck-shaper.html') : Response.error()))));
});
