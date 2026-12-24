// Pure Play Whe logic: no React, no storage. Safe to unit-test with Node.

export type DrawTime = 0 | 1 | 2 | 3;
export type Draw = { d: string; t: DrawTime; n: number; c: string };
export type MegaKey = 'MB' | 'MU' | 'MX';
/** No mega, one ball, two balls ('MB+MU'), or all three. Each ball plays the number once more (its own line). */
export type MegaChoice = 'none' | MegaKey | 'MB+MU' | 'MB+MX' | 'MU+MX' | 'ALL';
export type Multipliers = { N: number; MB: number; MU: number; MX: number; BB: number };

export type Ticket = {
  id: string;
  created: number;
  num: number;
  amt: number;
  mega: MegaChoice;
  megaAmt: number;
  date: string; // YYYY-MM-DD
  times: DrawTime[];
  m: Multipliers; // ratios at the time it was saved
  slipId?: string; // tickets saved together from one slip share this
};

export const DRAW_NAMES = ['Morning', 'Midday', 'Afternoon', 'Evening'] as const;
export const DRAW_CLOCK = ['10:30 AM', '1:00 PM', '4:00 PM', '7:00 PM'] as const;
export const DRAW_MINUTES = [630, 780, 960, 1140]; // minutes after midnight, Trinidad time
export const TT_OFFSET_HOURS = -4; // Trinidad and Tobago: UTC-4, no daylight saving

export const MEGA_NAMES: Record<MegaKey, string> = { MB: 'Mega Ball', MU: 'Mega Ultra', MX: 'Mega Xtreme' };
const MEGA_ORDER: MegaKey[] = ['MB', 'MU', 'MX'];
/** The balls in a mega choice, in MB, MU, MX order. */
export function megaKeysOf(m: MegaChoice): MegaKey[] {
  if (m === 'none') return [];
  if (m === 'ALL') return [...MEGA_ORDER];
  return MEGA_ORDER.filter((k) => m.split('+').includes(k));
}
/** Turn a set of balls back into a mega choice. */
export function megaChoiceOf(keys: MegaKey[]): MegaChoice {
  const ks = MEGA_ORDER.filter((k) => keys.includes(k));
  return ks.length === 0 ? 'none' : ks.length === 3 ? 'ALL' : (ks.join('+') as MegaChoice);
}
export const DEFAULT_MULT: Multipliers = { N: 26, MB: 70, MU: 100, MX: 125, BB: 40 };

export const MARKS = [
  '', 'Centipede', 'Old Lady', 'Carriage', 'Dead Man', 'Parson Man', 'Belly', 'Hog', 'Tiger', 'Cattle',
  'Monkey', 'Corbeau', 'King', 'Crapaud', 'Money', 'Sick Woman', 'Jamette', 'Pigeon', 'Water Boat', 'Horse',
  'Dog', 'Mouth', 'Rat', 'House', 'Queen', 'Morocoy', 'Fowl', 'Little Snake', 'Red Fish', 'Opium Man',
  'House Cat', 'Parson Wife', 'Shrimps', 'Spider', 'Blind Man', 'Big Snake', 'Donkey',
];

export const drawKey = (d: string, t: number) => `${d}|${t}`;

/** Split "WBMBMX" into ["WB","MB","MX"]. */
export function codes(c: string): string[] {
  const out: string[] = [];
  for (let i = 0; i + 1 < c.length; i += 2) out.push(c.slice(i, i + 2));
  return out;
}
/** Draws copied from sources that list only the number have c === '??'. */
export const ballsUnknown = (x: Draw) => x.c === '??';
export const megasOf = (x: Draw): MegaKey[] =>
  codes(x.c).filter((k): k is MegaKey => k === 'MB' || k === 'MU' || k === 'MX');

/** A draw counts as white when it lists no balls, or lists a white ball. */
export const isWhite = (x: Draw) => {
  if (ballsUnknown(x)) return false;
  const cs = codes(x.c);
  return cs.length === 0 || cs.includes('WB');
};

// ---------- tickets ----------

export function ticketConfig(t: Pick<Ticket, 'amt' | 'mega' | 'megaAmt'>) {
  const megas = megaKeysOf(t.mega);
  const amt = Math.max(0, Number(t.amt) || 0);
  const megaAmt = Math.min(Math.max(0, Number(t.megaAmt) || 0), amt); // mega can't exceed number stake
  return { lines: Math.max(1, megas.length), megas, amt, megaAmt }; // each ball is its own line
}

/** Per-draw figures for one ticket. */
export function ticketMath(t: Pick<Ticket, 'amt' | 'mega' | 'megaAmt'>, m: Multipliers) {
  const c = ticketConfig(t);
  const wagered = c.lines * c.amt + c.megas.length * c.megaAmt;
  const ifPlays = m.N * c.amt * c.lines; // 26:1 on every number line
  const megaUpside = c.megas.reduce((s, k) => s + m[k] * c.megaAmt, 0);
  return { ...c, wagered, ifPlays, upTo: ifPlays + megaUpside };
}

export function megaLabel(t: Pick<Ticket, 'amt' | 'mega' | 'megaAmt'>) {
  const c = ticketConfig(t);
  if (!c.megas.length) return 'No mega ball';
  if (c.megas.length === 1) return `${MEGA_NAMES[c.megas[0]]} ${money(c.megaAmt)}`;
  return `${t.mega === 'ALL' ? 'All balls' : c.megas.join(' + ')}, ${money(c.megaAmt)} each`;
}

export type Status = 'pending' | 'won' | 'lost';
export type Entry = { ticket: Ticket; time: DrawTime; draw?: Draw; status: Status; won: number; hit: MegaKey[] };

/** One entry per ticket per draw time, matched against the draw history. */
export function entries(tickets: Ticket[], byKey: Map<string, Draw>): Entry[] {
  const out: Entry[] = [];
  for (const ticket of tickets) {
    for (const time of ticket.times) {
      const draw = byKey.get(drawKey(ticket.date, time));
      const e: Entry = { ticket, time, draw, status: 'pending', won: 0, hit: [] };
      if (draw) {
        if (draw.n !== ticket.num) e.status = 'lost';
        else {
          const r = ticketMath(ticket, ticket.m);
          const played = megasOf(draw);
          e.status = 'won';
          e.won = r.ifPlays;
          for (const k of r.megas) if (played.includes(k)) { e.won += ticket.m[k] * r.megaAmt; e.hit.push(k); }
        }
      }
      out.push(e);
    }
  }
  return out;
}

// ---------- stats ----------

export function stats(list: Draw[]) {
  const count = Array(37).fill(0) as number[];
  const lastIdx = Array(37).fill(-1) as number[];
  const withMega = Array.from({ length: 37 }, () => ({ MB: 0, MU: 0, MX: 0, BB: 0 }));
  const balls = { W: 0, GB: 0, MB: 0, MU: 0, MX: 0, BB: 0 };
  list.forEach((x, i) => {
    count[x.n]++;
    lastIdx[x.n] = i;
    if (isWhite(x)) balls.W++;
    for (const k of codes(x.c)) {
      if (k === 'GB') balls.GB++;
      if (k === 'MB' || k === 'MU' || k === 'MX' || k === 'BB') { balls[k]++; withMega[x.n][k]++; }
    }
  });
  const nums = Array.from({ length: 36 }, (_, i) => i + 1);
  const since = (n: number) => (lastIdx[n] < 0 ? Infinity : list.length - 1 - lastIdx[n]);
  const hot = [...nums].sort((a, b) => count[b] - count[a] || lastIdx[b] - lastIdx[a]).slice(0, 10);
  const overdue = [...nums].sort((a, b) => since(b) - since(a) || a - b).slice(0, 10);
  return { count, lastIdx, withMega, balls, hot, overdue, since, total: list.length };
}

// ---------- time ----------

/** "Now" as Trinidad wall-clock parts, whatever the phone's time zone. */
export function ttNow(now = Date.now()) {
  const d = new Date(now + TT_OFFSET_HOURS * 3600_000);
  return {
    date: d.toISOString().slice(0, 10),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60,
  };
}

/** "Today", "Yesterday", or the date ("Mon 14 Dec"), in Trinidad time. */
export function dayLabel(d: string, now = Date.now()) {
  if (d === ttNow(now).date) return 'Today';
  if (d === ttNow(now - 86400_000).date) return 'Yesterday';
  return fmtDate(d);
}

/** "today", "tomorrow, Fri 25 Dec" or "on Sat 26 Dec", for Moro's next-draw line. */
export function whenLabel(d: string, now = Date.now()) {
  if (d === ttNow(now).date) return 'today';
  if (d === ttNow(now + 86400_000).date) return `tomorrow, ${fmtDate(d)}`;
  return `on ${fmtDate(d)}`;
}
const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export { addDays };

export function nextDraw(now = Date.now()) {
  const { minutes } = ttNow(now);
  let idx = DRAW_MINUTES.findIndex((m) => m > minutes);
  let wait: number;
  if (idx < 0) { idx = 0; wait = DRAW_MINUTES[0] + 1440 - minutes; }
  else wait = DRAW_MINUTES[idx] - minutes;
  const secs = Math.max(0, Math.round(wait * 60));
  return { time: idx as DrawTime, secs, tomorrow: minutes >= DRAW_MINUTES[3] };
}

/** Short form for tight spaces: '14h 28m' or '28m 20s'. */
export function fmtCountdownShort(secs: number) {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`;
}

export function fmtCountdown(secs: number) {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  return (h ? `${h}h ` : '') + `${m}m ${String(s).padStart(2, '0')}s`;
}

// ---------- parsing ----------

const LINE = /^\s*(\d{4}-\d{2}-\d{2})\s*,\s*(Morning|Midday|Afternoon|Evening)\s*,\s*(\d{1,2})\s*(?:,\s*([A-Za-z]*))?\s*$/;

/** Parse a pasted line like "2026-11-14, Morning, 9, MB". */
export function parseLine(l: string): Draw | null {
  const m = LINE.exec(l);
  if (!m) return null;
  const n = Number(m[3]);
  if (n < 1 || n > 36) return null;
  return { d: m[1], t: DRAW_NAMES.indexOf(m[2] as never) as DrawTime, n, c: (m[4] || '').toUpperCase() };
}

/** Drop white-ball codes so a draw is stored the same way as the history. */
export function normaliseCodes(c: string) {
  return codes(c.toUpperCase()).filter((k) => k !== 'WB').join('');
}

export function mergeDraws(...lists: Draw[][]): Draw[] {
  const map = new Map<string, Draw>();
  for (const l of lists) for (const x of l) map.set(drawKey(x.d, x.t), x);
  return [...map.values()].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t));
}

export const fromTuples = (rows: [string, number, number, string][]): Draw[] =>
  rows.map(([d, t, n, c]) => ({ d, t: t as DrawTime, n, c }));

export function money(n: number) {
  const r = Math.round(n * 100) / 100;
  return '$' + r.toLocaleString('en-US', { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function fmtDate(s: string) {
  const d = new Date(s + 'T12:00:00Z');
  if (isNaN(+d)) return s;
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
  const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  return `${wd} ${d.getUTCDate()} ${mo}`;
}

// ---------- slips ----------
/** A slip = every number saved together, for one draw time. */
export type Slip = { key: string; date: string; time: DrawTime; entries: Entry[]; status: Status; won: number; nums: number[]; wagered: number };

export const slipKeyOf = (t: Ticket) => t.slipId ?? t.id;

export function slips(list: Entry[]): Slip[] {
  const map = new Map<string, Slip>();
  for (const e of list) {
    const k = `${slipKeyOf(e.ticket)}|${e.time}`;
    let s = map.get(k);
    if (!s) { s = { key: k, date: e.ticket.date, time: e.time, entries: [], status: 'lost', won: 0, nums: [], wagered: 0 }; map.set(k, s); }
    s.entries.push(e);
    s.won += e.won;
    s.wagered += ticketMath(e.ticket, e.ticket.m).wagered;
    if (!s.nums.includes(e.ticket.num)) s.nums.push(e.ticket.num);
  }
  for (const s of map.values()) {
    s.status = s.entries.some((e) => e.status === 'pending') ? 'pending' : s.entries.some((e) => e.status === 'won') ? 'won' : 'lost';
  }
  return [...map.values()];
}

export const pad2 = (n: number) => String(n).padStart(2, '0');
