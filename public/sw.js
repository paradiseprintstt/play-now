// Play Now service worker. Needed so Android offers "Install app".
// It passes every request straight to the network (no caching), so users always get the latest version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { e.respondWith(fetch(e.request)); });
