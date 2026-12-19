import type { GameTicket } from '@/games/tickets';
import { mirrorTickets } from '@/lib/watch';
// App state in one small store (useSyncExternalStore, no extra library).
// Persisted to AsyncStorage; draw history = bundled + synced + added by hand.
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { STANDARD, UPSIZE } from '../config/payouts';
import bundled from '../data/draws.json';
import {
  type Draw, type DrawTime, type MegaChoice, type Multipliers, type Ticket,
  DRAW_MINUTES, drawKey, fromTuples, mergeDraws, normaliseCodes, ticketConfig, ttNow,
} from './playwhe';
import { GAMES, type GameKey } from '@/games/config';
import type { GameDraw } from './games-parser';

export type LineSetup = { amt: string; mega: MegaChoice; megaAmt: string };
/** A slip being built in the calculator: several numbers sharing one setup, with optional per-number changes. */
export type CalcTicket = LineSetup & { key: string; nums: number[]; custom: Record<string, LineSetup>; date: string; times: DrawTime[] };
export const lineSetup = (c: CalcTicket, n: number): LineSetup => c.custom[String(n)] ?? { amt: c.amt, mega: c.mega, megaAmt: c.megaAmt };
export type ThemePref = 'auto' | 'light' | 'dark';
export type SyncState = { status: 'idle' | 'syncing' | 'ok' | 'error' | 'off'; at?: number; message?: string; added?: number };

type State = {
  ready: boolean;
  tickets: Ticket[];
  calc: CalcTicket[];
  promo: boolean;
  theme: ThemePref;
  onboarded: boolean; // has seen the beginner's guide
  lessonsDone: string[]; // Learn roadmap lessons finished
  gameTickets: GameTicket[]; // tickets for Pick 2, Pick 4, Cash Pot, Lotto Plus and Win for Life
  userDraws: Draw[];
  syncedDraws: Draw[];
  game: GameKey; // which NLCB game the app is showing
  games: Partial<Record<GameKey, GameDraw[]>>; // results for the other games
  sync: SyncState;
};

const KEY = 'playnow.v1';
const BUNDLED: Draw[] = fromTuples((bundled as unknown as { draws: [string, number, number, string][] }).draws);
const DRAWS_URL: string | undefined = (Constants.expoConfig?.extra as { drawsUrl?: string } | undefined)?.drawsUrl;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newCalc = (date: string): CalcTicket => ({ key: uid(), nums: [], custom: {}, amt: '5', mega: 'none', megaAmt: '5', date, times: [] });
// Calculator tickets saved before slips existed had a single `num`.
const migrateCalc = (c: CalcTicket & { num?: number }): CalcTicket => ({ ...c, nums: c.nums ?? (c.num ? [c.num] : []), custom: c.custom ?? {} });

let state: State = {
  ready: false, tickets: [], calc: [], 
  promo: false, theme: 'auto', onboarded: false, lessonsDone: [], gameTickets: [], userDraws: [], syncedDraws: [], game: 'playwhe', games: {}, sync: { status: DRAWS_URL ? 'idle' : 'off' },
};
const listeners = new Set<() => void>();

// Derived draw history, recomputed only when its inputs change.
let drawsCache = { u: state.userDraws, s: state.syncedDraws, all: BUNDLED, map: new Map<string, Draw>() };
function derive() {
  if (drawsCache.u === state.userDraws && drawsCache.s === state.syncedDraws && drawsCache.map.size) return drawsCache;
  const all = mergeDraws(BUNDLED, state.syncedDraws, state.userDraws);
  drawsCache = { u: state.userDraws, s: state.syncedDraws, all, map: new Map(all.map((x) => [drawKey(x.d, x.t), x])) };
  return drawsCache;
}
export const getDraws = () => derive();

function set(patch: Partial<State>, persist = true) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  if (persist) save();
}
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const { tickets, calc, promo, theme, onboarded, lessonsDone, userDraws, syncedDraws, game, games, gameTickets } = state;
    AsyncStorage.setItem(KEY, JSON.stringify({ tickets, calc, promo, onboarded, lessonsDone, theme, userDraws, syncedDraws, game, games, gameTickets })).catch(() => {});
    mirrorTickets(tickets, new Set(derive().map.keys()));
  }, 250);
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => sel(state), () => sel(state));
}
export function useDraws() {
  useStore((s) => s.userDraws);
  useStore((s) => s.syncedDraws);
  return derive();
}
export const getState = () => state;

export async function hydrate(today: string) {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      set({
        tickets: Array.isArray(o.tickets) ? o.tickets : [],
        calc: Array.isArray(o.calc) && o.calc.length ? o.calc.map(migrateCalc) : [newCalc(today)],
        promo: !!o.promo, theme: o.theme ?? 'auto',
        // People who already used the app (tickets saved) skip the automatic guide.
        onboarded: o.onboarded ?? (Array.isArray(o.tickets) && o.tickets.length > 0),
        lessonsDone: Array.isArray(o.lessonsDone) ? o.lessonsDone : [],
        userDraws: Array.isArray(o.userDraws) ? o.userDraws : [],
        syncedDraws: Array.isArray(o.syncedDraws) ? o.syncedDraws : [],
        game: GAMES.some((g) => g.key === o.game) ? o.game : 'playwhe',
        games: o.games && typeof o.games === 'object' ? o.games : {},
        gameTickets: Array.isArray(o.gameTickets) ? o.gameTickets : [],
        ready: true,
      }, false);
      return;
    }
  } catch {}
  set({ calc: [newCalc(today)], ready: true }, false);
}

// ---------- actions ----------
export const actions = {
  setTheme: (theme: ThemePref) => set({ theme }),
  setOnboarded: (onboarded: boolean) => set({ onboarded }),
  setGame: (game: GameKey) => set({ game }),
  addGameTicket: (t: GameTicket) => set({ gameTickets: [t, ...state.gameTickets] }),
  removeGameTicket: (id: string) => set({ gameTickets: state.gameTickets.filter((t) => t.id !== id) }),
  finishLesson: (id: string) => { if (!state.lessonsDone.includes(id)) set({ lessonsDone: [...state.lessonsDone, id] }); },
  setPromo: (promo: boolean) => set({ promo }),
  /** Payouts are set in src/config/payouts.ts; users only choose Standard or Upsize. */
  activeMult: () => ({ ...(state.promo ? UPSIZE : STANDARD) }),

  addCalc: (date: string) => set({ calc: [...state.calc, newCalc(date)] }),
  updateCalc: (key: string, patch: Partial<CalcTicket>) => set({ calc: state.calc.map((c) => (c.key === key ? { ...c, ...patch } : c)) }),
  duplicateCalc: (key: string) => {
    const i = state.calc.findIndex((c) => c.key === key);
    if (i < 0) return;
    const copy = { ...state.calc[i], key: uid(), nums: [...state.calc[i].nums], custom: { ...state.calc[i].custom }, times: [...state.calc[i].times] };
    set({ calc: [...state.calc.slice(0, i + 1), copy, ...state.calc.slice(i + 1)] });
  },
  /** Puts a number on a calculator ticket: the last one being built, or a fresh one. */
  playNumber: (n: number, date: string, fresh = false) => {
    const last = state.calc[state.calc.length - 1];
    if (fresh || !last) { set({ calc: [...state.calc, { ...newCalc(date), nums: [n] }] }); return; }
    if (last.nums.includes(n)) return;
    set({ calc: state.calc.map((c) => (c === last ? { ...c, nums: [...c.nums, n].sort((a, b) => a - b) } : c)) });
  },
  removeCalc: (key: string) => state.calc.length > 1 && set({ calc: state.calc.filter((c) => c.key !== key) }),

  /** Saves every number on the slip as its own line, linked by one slipId. */
  saveSlip: (c: CalcTicket) => {
    const slipId = uid(), created = Date.now(), m = actions.activeMult();
    const lines: Ticket[] = c.nums.map((num) => {
      const s = lineSetup(c, num);
      const cfg = ticketConfig({ amt: Number(s.amt), mega: s.mega, megaAmt: Number(s.megaAmt) });
      return { id: uid(), created, num, amt: cfg.amt, mega: s.mega, megaAmt: cfg.megaAmt, date: c.date, times: [...c.times], m, slipId };
    });
    set({ tickets: [...state.tickets, ...lines] });
    return lines.length;
  },
  /** Bulk remove: each key is "slipKey|drawTime". Removes just that draw from the slip; a slip with no draws left is deleted. */
  removeSlipDraws: (keys: string[]) => {
    const drop = new Map<string, Set<number>>();
    for (const k of keys) { const [s, t] = k.split('|'); if (!drop.has(s)) drop.set(s, new Set()); drop.get(s)!.add(Number(t)); }
    const tickets = state.tickets
      .map((t) => { const d = drop.get(t.slipId ?? t.id); return d ? { ...t, times: t.times.filter((x) => !d.has(x)) } : t; })
      .filter((t) => t.times.length > 0);
    set({ tickets });
  },
  removeSlip: (slipKey: string) => set({ tickets: state.tickets.filter((t) => (t.slipId ?? t.id) !== slipKey) }),
  removeTicket: (id: string) => set({ tickets: state.tickets.filter((t) => t.id !== id) }),

  addDraws: (list: Draw[]) => set({ userDraws: mergeDraws(state.userDraws, list) }),
  resetUserDraws: () => set({ userDraws: [] }),

  backupText: () => {
    const { tickets, promo, theme, userDraws } = state;
    return JSON.stringify({ app: 'playnow', v: 2, tickets, promo, theme, userDraws });
  },
  restore: (text: string) => {
    const o = JSON.parse(text);
    if (o.app !== 'playnow') throw new Error('not a Play Now backup');
    // v1 (web app) backups used "m" and "user" with t as a number
    const userDraws: Draw[] = (o.userDraws ?? o.user ?? []).map((x: Draw) => ({ ...x, c: normaliseCodes(x.c ?? '') }));
    set({ tickets: o.tickets ?? [], promo: !!o.promo, theme: o.theme ?? state.theme, userDraws });
    return { tickets: (o.tickets ?? []).length, draws: userDraws.length };
  },
};

// ---------- automatic draw updates ----------
// The raw GitHub link is cached for up to 5 minutes, so a new result can show up late.
// While a result is due, ask GitHub's API instead: it gives the newest file (cached at most 1 minute).
// The API allows about 60 requests an hour per network, so it's only used while waiting, with the raw link as fallback.
const API_URL = DRAWS_URL?.replace(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/, 'https://api.github.com/repos/$1/$2/contents/$4?ref=$3');

/** The draw whose result we're waiting for: it has happened (2+ minutes ago, under an hour ago) but isn't in yet. */
export function waitingFor(): DrawTime | null {
  const now = ttNow();
  const have = new Set(derive().all.map((d) => drawKey(d.d, d.t)));
  for (let t = 3; t >= 0; t--) {
    const since = now.minutes - DRAW_MINUTES[t];
    if (since >= 2 && since <= 60 && !have.has(drawKey(now.date, t))) return t as DrawTime;
  }
  return null;
}

type Tuples = { draws: [string, number, number, string][] };
/** Gives up on a slow request so the app can try another route instead of hanging. */
const timeout = (ms: number) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
async function fetchFromApi(): Promise<Tuples> {
  // No custom headers (they'd trigger a CORS preflight); the default reply carries the file base64-encoded.
  const res = await fetch(`${API_URL}&t=${Date.now()}`, { signal: timeout(15000) });
  if (!res.ok) throw new Error(`API said ${res.status}`);
  const j = (await res.json()) as { content: string };
  const bytes = Uint8Array.from(atob(j.content.replace(/\s/g, '')), (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function fetchFromRaw(): Promise<Tuples> {
  const res = await fetch(`${DRAWS_URL}?t=${Math.floor(Date.now() / 60000)}`, { signal: timeout(15000) });
  if (!res.ok) throw new Error(`Server said ${res.status}`);
  return res.json();
}

// Other games: one small file each, next to draws.json. Failures are ignored (the last copy stays).
let gamesAt = 0;
async function syncGames() {
  const base = DRAWS_URL?.replace(/draws\.json$/, 'games/');
  if (!base) return;
  const open = state.game !== 'playwhe';
  if (!open && waitingFor() === null && Date.now() - gamesAt < 10 * 60e3) return; // saves data on phones
  gamesAt = Date.now();
  const got = await Promise.all(GAMES.filter((g) => g.key !== 'playwhe').map(async (g) => {
    try {
      const r = await fetch(`${base}${g.key}.json?t=${Math.floor(Date.now() / 60000)}`, { signal: timeout(15000) });
      if (!r.ok) return null;
      const j = (await r.json()) as { draws: GameDraw[] };
      return [g.key, j.draws] as const;
    } catch { return null; }
  }));
  const games = { ...state.games };
  for (const x of got) if (x) games[x[0]] = x[1];
  set({ games });
}

let inFlight = false;
export async function syncDraws() {
  if (!DRAWS_URL || inFlight) return;
  inFlight = true;
  set({ sync: { ...state.sync, status: 'syncing' } }, false);
  try {
    let body: Tuples;
    if (API_URL && waitingFor() !== null) {
      try { body = await fetchFromApi(); } catch { body = await fetchFromRaw(); }
    } else {
      try { body = await fetchFromRaw(); } catch (e) { if (!API_URL) throw e; body = await fetchFromApi(); } // second route if the first fails
    }
    const incoming = fromTuples(body.draws);
    const before = derive().all.length;
    set({ syncedDraws: incoming });
    const added = derive().all.length - before;
    await syncGames();
    set({ sync: { status: 'ok', at: Date.now(), added } }, false);
  } catch (e) {
    set({ sync: { status: 'error', at: Date.now(), message: e instanceof Error ? e.message : 'Could not reach the server' } }, false);
  } finally {
    inFlight = false;
  }
}
export const syncConfigured = () => !!DRAWS_URL;
