// Offline cache.
// Hashed build files (assets/): cache first, because their names change when their content does.
// Everything else (the page, icons, manifest): network first, so a new version always arrives,
// with the cache as the offline fallback.
const CACHE = 'fretboard-memory-v3';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg'];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache, so a stale copy can't get pinned here.
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

function save(key, res) {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(key, copy));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then((res) => save('./index.html', res)).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.pathname.includes('/assets/')) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => save(req, res))));
    return;
  }
  event.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => save(req, res)).catch(() => caches.match(req)));
});
