// Play Now service worker. Needed so Android offers "Install app".
// It passes every request straight to the network (no caching), so users always get the latest version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => { e.respondWith(fetch(e.request)); });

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
