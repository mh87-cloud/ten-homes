// Keeps a copy of the page, so it also opens without internet after the first visit. With internet, the newest version wins.
const NAME = 'ten-homes', FILES = ['./', 'index.html', 'style.css', 'kibera.js', 'results.js', 'core.js', 'test.js', 'app.js']
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(NAME).then(c => c.put(e.request, copy)) }
    return r
  }).catch(() => caches.match(e.request, { ignoreSearch: true })))
})
