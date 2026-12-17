// Play Now service worker. Needed so Android offers "Install app".
// It passes every request straight to the network (no caching), so users always get the latest version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { e.respondWith(fetch(e.request)); });

// Notifications sent by the Play Now notification worker (see push-worker/).
self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data ? e.data.json() : {}; } catch { n = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(n.title || 'Play Now', {
    body: n.body || '', tag: n.tag, icon: n.icon || '/play-now/notify/result.png', badge: n.badge || '/play-now/notify/badge-96.png',
    image: n.image, data: { url: n.url || '/play-now/' }, renotify: !!n.tag,
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/play-now/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes('/play-now') && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
