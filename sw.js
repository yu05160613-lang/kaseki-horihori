// 一度開けばオフラインでも遊べる(つながるときは最新版を優先)
const V = 'kaseki-9', FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon.png', 'models/spino.dat', 'models/tricera.dat', 'models/stego.dat', ...['main', 'gl', 'models', 'data', 'fx', 'clean', 'battle', 'story'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('kaseki-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(q => q.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
