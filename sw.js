// Network first, saved copy when offline. Only the app's own files are stored.
const C = 'padi-6', F = ['./', 'index.html', 'style.css', 'demo.js', 'motion.js', 'shapes.js', 'wall.js', 'notes.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'fonts/geist.woff2', 'fonts/geist-mono.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('padi-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true }))) });
