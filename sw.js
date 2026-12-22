const CACHE_NAME = 'workspace-pro-v5.5-pwa';
const ASSETS_TO_CACHE = [
    './', './index.html', './style.css', './device-layout.js', './script.js', './manifest.json',
    './lib/js-yaml.min.js', './lib/i18n.js', './lib/sql-formatter.js',
    './lib/format-detector.js', './lib/workflows.js', './lib/workspace-enhancements.js'
];
self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys().then((keyList) => Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) return caches.delete(key);
    }))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cachedResponse = await cache.match(event.request);
            const fetchPromise = fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) cache.put(event.request, networkResponse.clone());
                return networkResponse;
            }).catch(() => cachedResponse);
            return cachedResponse || fetchPromise;
        })
    );
});