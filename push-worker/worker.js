// Play Now notifications: a Cloudflare Worker (free plan is enough).
//
// What it does
//  - POST /subscribe    saves a phone's push subscription and its choices (games, results, countdowns)
//  - POST /unsubscribe  removes it
//  - GET  /vapid        the public key phones need to subscribe (the worker makes its own keys on first use)
//  - Every minute (cron "* * * * *"):
//      * countdown alerts 1 hour and 30 minutes before draws, only for people who turned them on
//      * result alerts as soon as a new result lands in the Play Now data on GitHub
//
//  - POST /hit          anonymous visit count: a random id made on the phone, the day, phone type, installed or not
//  - POST /claim        once only: the owner's phone gets a private key (only a hash of it is stored here)
//  - GET  /stats        totals for the owner, needs that key (counts only, nothing about any one person)
//                       To move the owner to another phone, delete the KV key "owner" and claim again.
//
// Setup needs one KV namespace bound as SUBS, one D1 database bound as DB, and a cron trigger "* * * * *".
// No secrets to paste anywhere.
// Phones' choices are kept in each key's metadata so one list call reads everyone (fits the free plan limits).

const DATA = 'https://raw.githubusercontent.com/paradiseprintstt/play-now/main/public';
const APP = 'https://paradiseprintstt.github.io/play-now';
const CONTACT = 'https://paradiseprintstt.github.io/play-now/'; // VAPID "sub": who to contact about these pushes

const FOUR = [630, 780, 960, 1140];
const FOUR_NAMES = ['Morning', 'Midday', 'Afternoon', 'Evening'];
const DAILY = [0, 1, 2, 3, 4, 5, 6];
// Draw times in minutes after midnight, Trinidad time (UTC-4, no daylight saving).
const GAMES = {
  pw: { name: 'Play Whe', file: 'draws.json', times: FOUR, names: FOUR_NAMES, days: DAILY },
  p2: { name: 'Pick 2', file: 'games/pick2.json', times: FOUR, names: FOUR_NAMES, days: DAILY },
  p4: { name: 'Pick 4', file: 'games/pick4.json', times: FOUR, names: FOUR_NAMES, days: DAILY },
  cp: { name: 'Cash Pot', file: 'games/cashpot.json', times: [1140], names: ['Evening'], days: DAILY },
  lp: { name: 'Lotto Plus', file: 'games/lottoplus.json', times: [1230], names: ['Night'], days: [3, 6] },
  wl: { name: 'Win for Life', file: 'games/wfl.json', times: [1140], names: ['Evening'], days: [2, 5] },
};
const GAME_KEY = { pw: 'playwhe', p2: 'pick2', p4: 'pick4', cp: 'cashpot', lp: 'lottoplus', wl: 'wfl' };
// Days with no draws (religious holidays), so nobody gets a countdown for a draw that won't happen.
const NO_DRAW = ['2026-12-25', '2027-03-26', '2027-12-25'];
const MARKS = ['', 'Centipede', 'Old Lady', 'Carriage', 'Dead Man', 'Parson Man', 'Belly', 'Hog', 'Tiger', 'Cattle',
  'Monkey', 'Corbeau', 'King', 'Crapaud', 'Money', 'Sick Woman', 'Jamette', 'Pigeon', 'Water Boat', 'Horse',
  'Dog', 'Mouth', 'Rat', 'House', 'Queen', 'Morocoy', 'Fowl', 'Little Snake', 'Red Fish', 'Opium Man',
  'House Cat', 'Parson Wife', 'Shrimps', 'Spider', 'Blind Man', 'Big Snake', 'Donkey'];
const MEGA = { MB: 'Mega Ball', MU: 'Mega Ultra', MX: 'Mega Xtreme' };

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...cors } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    try {
      if (url.pathname === '/vapid') return json({ key: (await vapid(env)).pub });
      if (url.pathname === '/subscribe' && req.method === 'POST') {
        const b = await req.json();
        const s = b.subscription;
        if (!s?.endpoint?.startsWith('https://') || !s.keys?.p256dh || !s.keys?.auth) return json({ error: 'bad subscription' }, 400);
        const games = (b.games || []).filter((g) => GAMES[g]).join(',');
        const meta = { e: s.endpoint, p: s.keys.p256dh, a: s.keys.auth, g: games, r: b.results ? 1 : 0, h: b.hour ? 1 : 0, m: b.half ? 1 : 0 };
        if (JSON.stringify(meta).length > 1000) return json({ error: 'subscription too long' }, 400);
        await env.SUBS.put(await subKey(s.endpoint), '1', { metadata: meta });
        if (b.test) await send(env, meta, { title: 'Notifications are on', body: 'You will get the alerts you picked. You can change them any time in Settings.', icon: 'result', tag: 'welcome', url: '/' });
        return json({ ok: true });
      }
      if (url.pathname === '/unsubscribe' && req.method === 'POST') {
        const b = await req.json();
        if (b.endpoint) await env.SUBS.delete(await subKey(b.endpoint));
        return json({ ok: true });
      }
      if (url.pathname === '/hit' && req.method === 'POST') return json(await hit(env, await req.json()));
      if (url.pathname === '/claim' && req.method === 'POST') {
        if (await env.SUBS.get('owner')) return json({ error: 'owner already set' }, 403);
        const key = b64u(crypto.getRandomValues(new Uint8Array(32)));
        await env.SUBS.put('owner', await sha(key));
        return json({ key });
      }
      if (url.pathname === '/stats') {
        const owner = await env.SUBS.get('owner');
        const given = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        if (!owner || !given || (await sha(given)) !== owner) return json({ error: 'owner only' }, 403);
        return json(await stats(env));
      }
      if (url.pathname === '/') return json({ ok: true, app: 'Play Now notifications' });
      return json({ error: 'not found' }, 404);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  },

  async scheduled(_event, env, ctx) {
    ctx.waitUntil(tick(env));
  },
};

// ---------- anonymous usage counts (D1) ----------

let tablesReady = false;
async function tables(env) {
  if (tablesReady) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, first TEXT, last TEXT, os TEXT, installed INTEGER, version TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS visits (day TEXT, id TEXT, os TEXT, installed INTEGER, game TEXT, PRIMARY KEY (day, id))'),
  ]);
  tablesReady = true;
}

async function hit(env, b) {
  const id = String(b.id || '');
  if (!/^[a-z0-9-]{8,40}$/.test(id)) return { error: 'bad id' };
  const os = ['android', 'ios', 'desktop', 'other'].includes(b.os) ? b.os : 'other';
  const installed = b.installed ? 1 : 0;
  const game = String(b.game || '').slice(0, 12);
  const day = ttNow().date;
  await tables(env);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO devices (id, first, last, os, installed, version) VALUES (?1, ?2, ?2, ?3, ?4, ?5) ON CONFLICT(id) DO UPDATE SET last = ?2, os = ?3, installed = MAX(installed, ?4), version = ?5')
      .bind(id, day, os, installed, String(b.v || '').slice(0, 20)),
    env.DB.prepare('INSERT OR IGNORE INTO visits (day, id, os, installed, game) VALUES (?1, ?2, ?3, ?4, ?5)').bind(day, id, os, installed, game),
  ]);
  return { ok: true };
}

async function stats(env) {
  await tables(env);
  const day = (n) => new Date(Date.now() - 4 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  const [tot, daily, fresh, oses, games] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS devices, SUM(installed) AS installed, SUM(last >= ?1) AS week, SUM(last >= ?2) AS month FROM devices').bind(day(6), day(29)),
    env.DB.prepare('SELECT day, COUNT(*) AS users, SUM(installed) AS installed FROM visits WHERE day >= ?1 GROUP BY day ORDER BY day').bind(day(29)),
    env.DB.prepare('SELECT first AS day, COUNT(*) AS users FROM devices WHERE first >= ?1 GROUP BY first ORDER BY first').bind(day(29)),
    env.DB.prepare('SELECT os, COUNT(*) AS users FROM devices GROUP BY os'),
    env.DB.prepare('SELECT game, COUNT(*) AS visits FROM visits WHERE day >= ?1 GROUP BY game').bind(day(29)),
  ]);
  let subscribers = 0, cursor;
  do { const page = await env.SUBS.list({ prefix: 's:', cursor }); subscribers += page.keys.length; cursor = page.list_complete ? null : page.cursor; } while (cursor);
  return { today: ttNow().date, totals: { ...tot.results[0], subscribers }, daily: daily.results, newDevices: fresh.results, os: oses.results, games: games.results };
}

// ---------- every minute ----------

function ttNow() {
  const t = new Date(Date.now() - 4 * 3600e3);
  return { date: t.toISOString().slice(0, 10), mins: t.getUTCHours() * 60 + t.getUTCMinutes(), wd: t.getUTCDay() };
}
const clock = (m) => { const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

async function tick(env) {
  const now = ttNow();
  const jobs = [];
  if (!NO_DRAW.includes(now.date)) {
    // Countdowns: group every game that draws at the same time into one alert.
    for (const [lead, flag] of [[60, 'h'], [30, 'm']]) {
      const at = now.mins + lead;
      const due = Object.entries(GAMES).filter(([, g]) => g.days.includes(now.wd) && g.times.includes(at)).map(([k]) => k);
      if (due.length) jobs.push(countdown(env, due, at, lead, flag));
    }
  }
  // Results: only look while a result could still be on its way (draw time to 2 hours after).
  const watching = Object.entries(GAMES).filter(([, g]) => g.days.includes(now.wd) && g.times.some((t) => now.mins >= t && now.mins <= t + 120)).map(([k]) => k);
  if (watching.length) jobs.push(results(env, watching, now));
  await Promise.all(jobs);
}

async function countdown(env, games, at, lead, flag) {
  const subs = await allSubs(env);
  const title = lead === 60 ? 'Draw in 1 hour' : 'Draw in 30 minutes';
  await Promise.all(subs.map((s) => {
    const mine = games.filter((g) => s.g.split(',').includes(g));
    if (!s[flag] || !mine.length) return;
    const names = mine.map((g) => GAMES[g].name);
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    return send(env, s, {
      title, body: `${list} ${names.length > 1 ? 'draw' : 'draws'} at ${clock(at)}. Check the stats before you play.`,
      icon: lead === 60 ? 'countdown-1h' : 'countdown-30m', tag: `cd-${at}`, url: mine.length === 1 ? `/?game=${GAME_KEY[mine[0]]}` : '/', urgent: true,
    });
  }));
}

async function results(env, games, now) {
  const minute = Math.floor(Date.now() / 60e3);
  await Promise.all(games.map(async (g) => {
    let data;
    try {
      const r = await fetch(`${DATA}/${GAMES[g].file}?m=${minute}`, { cf: { cacheTtl: 0 } });
      if (!r.ok) return;
      data = await r.json();
    } catch { return; }
    const last = latest(g, data);
    if (!last || last.d !== now.date) return; // only today's results are news
    const key = `${last.d}|${last.t}`;
    const seen = await env.SUBS.get(`last:${g}`);
    if (seen === key) return;
    await env.SUBS.put(`last:${g}`, key);
    if (!seen) return; // first run: remember where we are, don't alert
    const subs = await allSubs(env);
    const msg = resultText(g, last);
    await Promise.all(subs.filter((s) => s.r && s.g.split(',').includes(g)).map((s) =>
      send(env, s, { ...msg, icon: 'result', tag: `res-${g}-${key}`, url: `/?game=${GAME_KEY[g]}` })));
  }));
}

function latest(g, data) {
  const rows = data?.draws;
  if (!rows?.length) return null;
  if (g === 'pw') { const [d, t, n, c] = rows[rows.length - 1]; return { d, t, n, c }; }
  let best = rows[0];
  for (const x of rows) if (x.d > best.d || (x.d === best.d && x.t > best.t)) best = x;
  return best;
}

function resultText(g, x) {
  const game = GAMES[g];
  const when = game.names[x.t] ?? 'Latest';
  const title = `${game.name} · ${when} draw`;
  if (g === 'pw') {
    const megas = Object.keys(MEGA).filter((k) => (x.c || '').includes(k)).map((k) => MEGA[k]);
    return { title, body: `${x.n} ${MARKS[x.n] || ''}${megas.length ? ' · ' + megas.join(', ') : ''}. Tap to see the stats.` };
  }
  let body = x.n.join(g === 'p4' ? ' ' : ' · ');
  if (g === 'p2' && x.mega) body += ' · Mega Ball';
  if (g === 'cp' && x.mult >= 2) body += ` · Multiplier ${x.mult}x`;
  if (g === 'lp' && x.pb) body += ` · Powerball ${x.pb}`;
  if (g === 'wl' && x.cb) body += ` · Cash Ball ${x.cb}`;
  return { title, body: body + '. Tap to see the stats.' };
}

async function allSubs(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.SUBS.list({ prefix: 's:', cursor });
    for (const k of page.keys) if (k.metadata) out.push({ ...k.metadata, key: k.name });
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

// ---------- sending one push ----------

async function send(env, s, n) {
  const payload = JSON.stringify({
    title: n.title, body: n.body, tag: n.tag, url: APP + (n.url || '/'),
    icon: `${APP}/notify/${n.icon}.png`, image: `${APP}/notify/${n.icon}-banner.jpg`, badge: `${APP}/notify/badge-96.png`,
  });
  try {
    const body = await encrypt(s.p, s.a, new TextEncoder().encode(payload));
    const { pub, jwt } = await auth(env, s.e);
    const r = await fetch(s.e, {
      method: 'POST', body,
      headers: { TTL: '3600', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Urgency: n.urgent ? 'high' : 'normal', Authorization: `vapid t=${jwt}, k=${pub}` },
    });
    if (r.status === 404 || r.status === 410) await env.SUBS.delete(s.key || await subKey(s.e)); // phone unsubscribed or app removed
  } catch { /* one bad subscription must not stop the others */ }
}

// ---------- VAPID keys and signing ----------

let keyCache;
async function vapid(env) {
  if (keyCache) return keyCache;
  let saved = await env.SUBS.get('vapid', 'json');
  if (!saved) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    saved = { jwk: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) };
    await env.SUBS.put('vapid', JSON.stringify(saved));
  }
  keyCache = { pub: saved.pub, key: await crypto.subtle.importKey('jwk', saved.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
  return keyCache;
}

const jwtCache = new Map();
async function auth(env, endpoint) {
  const v = await vapid(env);
  const aud = new URL(endpoint).origin;
  const hit = jwtCache.get(aud);
  if (hit && hit.exp > Date.now() / 1000 + 600) return { pub: v.pub, jwt: hit.jwt };
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp, sub: CONTACT })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, v.key, new TextEncoder().encode(unsigned));
  const jwt = `${unsigned}.${b64u(sig)}`;
  jwtCache.set(aud, { jwt, exp });
  return { pub: v.pub, jwt };
}

// ---------- payload encryption (RFC 8291, aes128gcm) ----------

async function encrypt(p256dh, authSecret, plain) {
  const ua = fromB64u(p256dh), secret = fromB64u(authSecret);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(secret, ecdh, concat(utf8('WebPush: info\0'), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, utf8('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(plain, new Uint8Array([2]))));
  const head = new Uint8Array(21);
  head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return concat(head, asPub, cipher);
}

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

async function sha(text) { return b64u(await crypto.subtle.digest('SHA-256', utf8(text))); }

async function subKey(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', utf8(endpoint));
  return 's:' + b64u(h).slice(0, 32);
}

const utf8 = (s) => new TextEncoder().encode(s);
function concat(...parts) { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; }
function b64u(buf) { const b = new Uint8Array(buf); let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function fromB64u(s) { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }
