// Cache the app shell for offline visits. Online navigation always checks for updates.
const prefix = `wifi-dashboard-${self.registration.scope}-`;
const cacheName = `${prefix}v13`;
const assetPaths = ['./public/styles.css?v=13', './public/app.js?v=13',
  './public/metrics.js', './public/workspace.js?v=13', './public/assistant.js?v=13',
  './public/arctic-motion.js?v=13', './public/lecture-reader.js?v=13', './public/vendor/pdf.mjs', './public/vendor/pdf.worker.mjs', './public/chat-budget.js', './public/guardian-mark.png'];
const scope = self.registration.scope;
const indexUrl = new URL('./index.html', scope).href;
const assetUrls = assetPaths.map(path => new URL(path, scope).href);
const runtimeUrls = ['./public/vendor/web-llm.js', './public/ai-worker.js']
  .map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // Fetch a fresh document and assets before replacing the previous worker.
    const page = await fetch(new URL('./index.html?release=13', scope), { cache: 'reload' });
    if (!page.ok) throw new Error('Could not cache the dashboard.');
    await cache.put(indexUrl, page);
    await cache.addAll(assetUrls.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate' && new URL(event.request.url).pathname.startsWith(new URL(scope).pathname)) {
    event.respondWith((async () => {
      try {
        return await fetch(new Request(event.request, { cache: 'no-cache' }));
      } catch {
        return (await caches.open(cacheName)).match(indexUrl);
      }
    })());
    return;
  }
  if (assetUrls.includes(event.request.url)) {
    event.respondWith((async () =>
      (await (await caches.open(cacheName)).match(event.request)) || fetch(event.request)
    )());
  }
  if (runtimeUrls.includes(event.request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(`wifi-ai-runtime-${scope}`);
      return (await cache.match(event.request)) || fetch(event.request);
    })());
  }
  // Speed-test samples always go to the network.
});
