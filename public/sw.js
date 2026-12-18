// Play Now service worker: install prompt, notifications, and caching so the app opens fast and works offline.
//  - The page itself (HTML): opened from the phone at once and refreshed in the background, so a new version
//    shows up the next time the app is opened. With no saved copy yet, it comes from the network.
//  - Code, fonts and pictures with a fingerprint in the name (/_expo/static/, /assets/): saved once, then read
//    straight from the phone. A new version has new names, so nothing goes stale.
//  - Other files of ours (icons, notification pictures, manifest): shown from the phone, refreshed in the background.
//  - Results data from GitHub isn't touched here; the app keeps its own copy.
const PAGES = 'pn-pages-v1', STATIC = 'pn-static-v1', OTHER = 'pn-other-v1';
const BASE = '/play-now/';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGES).then((c) => c.add(BASE)).catch(() => {}));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const keep = [PAGES, STATIC, OTHER, 'pn-data'];
  for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

async function appPage(e) {
  const cache = await caches.open(PAGES);
  const hit = await cache.match(BASE); // every route serves the same app page
  const fresh = fetch(e.request, { cache: 'no-cache' }).then((res) => { if (res.ok) cache.put(BASE, res.clone()); return res; });
  if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
  return fresh.catch(() => Response.error());
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    // Drop the older copy of the same bundle (entry-xxxx.js, __common-xxxx.js) so space doesn't pile up.
    const m = /\/(entry|__common|index)-[0-9a-f]+\.js$/.exec(new URL(req.url).pathname);
    if (m) for (const k of await cache.keys()) if (k.url.includes('/' + m[1] + '-') && k.url !== req.url) cache.delete(k);
    cache.put(req, res.clone());
  }
  return res;
}

async function staleWhileRevalidate(e) {
  const cache = await caches.open(OTHER);
  const hit = await cache.match(e.request);
  const fresh = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; });
  if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
  return fresh;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return; // GitHub data, notification server: straight to network
  if (req.mode === 'navigate') return e.respondWith(appPage(e));
  if (url.pathname.includes('/_expo/static/') || url.pathname.includes('/assets/')) return e.respondWith(cacheFirst(req));
  if (/\.(json)$/.test(url.pathname)) return; // data files: always fresh
  e.respondWith(staleWhileRevalidate(e));
});

// Notifications sent by the Play Now notification worker (see push-worker/).
const MARKS = ['', 'Centipede', 'Old Lady', 'Carriage', 'Dead Man', 'Parson Man', 'Belly', 'Hog', 'Tiger', 'Cattle', 'Monkey', 'Corbeau', 'King', 'Crapaud', 'Money', 'Sick Woman', 'Jamette', 'Pigeon', 'Water Boat', 'Horse', 'Dog', 'Mouth', 'Rat', 'House', 'Queen', 'Morocoy', 'Fowl', 'Little Snake', 'Red Fish', 'Opium Man', 'House Cat', 'Parson Wife', 'Shrimps', 'Spider', 'Blind Man', 'Big Snake', 'Donkey'];
const MEGA = { MB: 'Mega Ball', MU: 'Mega Ultra', MX: 'Mega Xtreme' };
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');

// A Play Whe result: check the tickets the app left in Cache Storage (see src/lib/watch.ts).
async function ticketCheck(n) {
  const m = /^res-pw-(\d{4}-\d{2}-\d{2})\|(\d)$/.exec(n.tag || '');
  if (!m) return n;
  const d = m[1], t = Number(m[2]);
  let watch = [];
  try { const r = await (await caches.open('pn-data')).match('/play-now/__watch'); if (r) watch = await r.json(); } catch {}
  const mine = watch.filter((w) => w.d === d && w.t === t);
  if (!mine.length) return n;
  let draw;
  try {
    const data = await (await fetch('https://raw.githubusercontent.com/paradiseprintstt/play-now/main/public/draws.json?m=' + Date.now())).json();
    draw = data.draws.find((x) => x[0] === d && x[1] === t);
  } catch {}
  if (!draw) return n;
  const [, , num, codes = ''] = draw;
  let won = 0, hits = [];
  for (const w of mine) if (w.n === num) {
    won += w.base;
    for (const k of Object.keys(w.megas)) if (codes.includes(k)) { won += w.megas[k]; hits.push(k); }
  }
  const base = n.url ? n.url : '/play-now/';
  if (won > 0) return { ...n, title: 'You won about ' + money(won) + '!', body: num + ' ' + MARKS[num] + ' played' + (hits.length ? ' with ' + [...new Set(hits)].map((k) => MEGA[k]).join(', ') : '') + '. Approx winnings - tax may apply.', icon: '/play-now/notify/won.png', image: '/play-now/notify/won-banner.jpg', url: '/play-now/tickets' };
  return { ...n, body: num + ' ' + MARKS[num] + '. Your ' + (mine.length > 1 ? 'tickets' : 'ticket') + ' didn\'t play this time.', icon: '/play-now/notify/not-won.png', image: '/play-now/notify/not-won-banner.jpg', url: base };
}

self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data ? e.data.json() : {}; } catch { n = { body: e.data && e.data.text() }; }
  e.waitUntil(ticketCheck(n).catch(() => n).then((x) => self.registration.showNotification(x.title || 'Play Now', {
    body: x.body || '', tag: x.tag, icon: x.icon || '/play-now/notify/result.png', badge: x.badge || '/play-now/notify/badge-96.png',
    image: x.image, data: { url: x.url || '/play-now/' }, renotify: !!x.tag,
  })));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/play-now/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes('/play-now') && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
