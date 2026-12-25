// Bump the version when changing the app shell so browsers receive the update.
const prefix = `wifi-dashboard-${self.registration.scope}-`;
const cacheName = `${prefix}v3`;
const shell = ['./', './index.html', './public/styles.css?v=3', './public/app.js?v=3',
  './public/metrics.js', './public/workspace.js?v=3'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(
    names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const shellUrls = shell.map(path => new URL(path, self.registration.scope).href);
  if (event.request.method !== 'GET' || !shellUrls.includes(url.href)) return;
  // The shell is cached. Speed-test samples are deliberately never cached.
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(event.request)) || fetch(event.request)
  ));
});
