// Tickets for Pick 2, Pick 4, Cash Pot, Lotto Plus and Win for Life: what they cost and what they won.
// Only confirmed prizes are counted. Where a prize isn't confirmed (a shared pot, an add-on we don't know the
// amount of), the ticket says "check with NLCB" instead of guessing.
import type { GameDraw } from '@/lib/games-parser';
import type { GameKey } from '@/games/config';

export type OtherGame = Exclude<GameKey, 'playwhe'>;
export type Pick4Bet = 'exact' | 'any';

export type GameTicket = {
  id: string;
  game: OtherGame;
  date: string;        // draw date, Trinidad time (YYYY-MM-DD)
  times: number[];     // draw slots that day (Pick 2 / Pick 4 have four; the others one)
  nums: number[];      // in the order played (order matters for Pick 2 and Pick 4)
  extra?: number;      // Powerball (Lotto Plus) or Cash Ball (Win for Life)
  stake: number;       // the main wager per draw
  bet?: Pick4Bet;      // Pick 4: exact order or any order
  adds: string[];      // add-ons: mega, reverse (Pick 2); f3, b3, f3any, b3any (Pick 4); mult (Cash Pot)
  created: number;
};

/** What a game's ticket screen offers. */
export const TICKET_SETUP: Record<OtherGame, {
  stakes: number[]; fixed?: boolean; extraMax?: number; extraLabel?: string;
  adds: { key: string; label: string; cost: (stake: number) => number; note: string }[];
}> = {
  pick2: { stakes: [5, 10, 25, 50, 100, 250], adds: [
    { key: 'mega', label: 'Mega Ball', cost: () => 5, note: '+$5. Adds $5,000 if your numbers come in exact order with the Mega Ball.' },
    { key: 'reverse', label: 'Reverse', cost: () => 5, note: '+$5. Pays if your numbers come in reverse order (amount not confirmed yet).' },
  ] },
  pick4: { stakes: [1, 2, 5, 10, 20], adds: [
    { key: 'f3', label: 'Front 3', cost: (s) => s, note: 'Same price as your wager. First three digits in order pay $550 per $1.' },
    { key: 'b3', label: 'Back 3', cost: (s) => s, note: 'Same price as your wager. Last three digits in order pay $550 per $1.' },
    { key: 'f3any', label: 'Front 3 any order', cost: (s) => s, note: 'Same price as your wager. Amount not confirmed yet.' },
    { key: 'b3any', label: 'Back 3 any order', cost: (s) => s, note: 'Same price as your wager. Amount not confirmed yet.' },
  ] },
  cashpot: { stakes: [4], fixed: true, adds: [
    { key: 'mult', label: 'Multiplier', cost: () => 1, note: '+$1. Boosts a Match 3 or Match 4 prize 2x, 3x or 4x.' },
  ] },
  lottoplus: { stakes: [0], fixed: true, extraMax: 1, extraLabel: 'Powerball', adds: [] }, // real range comes from the results (see useRange)
  wfl: { stakes: [10], fixed: true, extraMax: 3, extraLabel: 'Cash Ball', adds: [] },
};

export function ticketCost(t: GameTicket) {
  const s = TICKET_SETUP[t.game];
  const per = t.stake + t.adds.reduce((n, k) => n + (s.adds.find((a) => a.key === k)?.cost(t.stake) ?? 0), 0);
  return per * t.times.length;
}

export type Outcome = {
  status: 'waiting' | 'won' | 'lost' | 'check';
  amount: number;       // confirmed cash winnings (approx, tax may apply)
  lines: string[];      // what happened, in plain words
  prizeText?: string;   // for prizes that aren't a lump sum (Win for Life, the Lotto Plus jackpot)
};

const sameSet = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();
const perms = (n: number[]) => { const f = [1, 1, 2, 6, 24]; const c: Record<number, number> = {}; n.forEach((d) => (c[d] = (c[d] ?? 0) + 1)); return Object.values(c).reduce((p, k) => p / f[k], 24); };

const WFL: [number, boolean, number, string][] = [
  [6, true, 0, '$20,000 a month for 20 years'], [6, false, 0, '$20,000 a month for 2 years'],
  [5, true, 2000, ''], [5, false, 1000, ''], [4, true, 100, ''], [4, false, 50, ''], [3, true, 20, ''], [3, false, 10, ''],
];

/** One ticket line against one draw. `jackpot` is the Lotto Plus jackpot that draw played for, when known. */
export function judge(t: GameTicket, x: GameDraw | undefined, jackpot?: number): Outcome {
  if (!x) return { status: 'waiting', amount: 0, lines: ['Waiting for the draw'] };
  const lines: string[] = [];
  let amount = 0, check = false, prizeText: string | undefined;
  const add = (v: number, why: string) => { amount += v; lines.push(`${why}: $${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`); };

  if (t.game === 'pick2') {
    const exact = t.nums[0] === x.n[0] && t.nums[1] === x.n[1];
    const rev = t.nums[0] === x.n[1] && t.nums[1] === x.n[0] && t.nums[0] !== t.nums[1];
    if (exact) add((t.stake / 5) * 2000, 'Exact order');
    if (exact && t.adds.includes('mega') && x.mega) add(5000, 'Mega Ball');
    if (exact && t.adds.includes('mega') && x.mega === undefined) { check = true; lines.push('Mega Ball not known for this draw: check with NLCB'); }
    if (rev && t.adds.includes('reverse')) { check = true; lines.push('Reverse order played: check the prize with NLCB'); }
  }
  if (t.game === 'pick4') {
    const exact = t.nums.join() === x.n.join();
    if (t.bet !== 'any' && exact) add(t.stake * 5500, 'All 4, exact order');
    if (t.bet === 'any' && sameSet(t.nums, x.n)) add(Math.round(t.stake * (5500 / perms(t.nums)) * 100) / 100, 'All 4, any order (about: the official top prize is $1,375 per $1, for two pairs like 1-1-2-2)');
    if (t.adds.includes('f3') && t.nums.slice(0, 3).join() === x.n.slice(0, 3).join()) add(t.stake * 550, 'Front 3');
    if (t.adds.includes('b3') && t.nums.slice(1).join() === x.n.slice(1).join()) add(t.stake * 550, 'Back 3');
    if (t.adds.includes('f3any') && sameSet(t.nums.slice(0, 3), x.n.slice(0, 3))) { check = true; lines.push('Front 3 any order played: check the prize with NLCB'); }
    if (t.adds.includes('b3any') && sameSet(t.nums.slice(1), x.n.slice(1))) { check = true; lines.push('Back 3 any order played: check the prize with NLCB'); }
  }
  if (t.game === 'cashpot') {
    const hits = t.nums.filter((v) => x.n.includes(v)).length;
    const mult = t.adds.includes('mult') && (x.mult ?? 1) >= 2 ? x.mult! : 1;
    if (hits === 3) add(5 * mult, mult > 1 ? `Match 3 x${mult}` : 'Match 3');
    if (hits >= 4) { check = true; lines.push(`Match ${hits}: a share of the pot${hits === 4 && mult > 1 ? ` (x${mult})` : ''}. Check the amount with NLCB`); }
    if (hits < 3) lines.push(`Matched ${hits}`);
  }
  if (t.game === 'lottoplus') {
    const hits = t.nums.filter((v) => x.n.includes(v)).length;
    const pb = t.extra === x.pb;
    if (hits === 5 && pb) { prizeText = jackpot ? `Jackpot, about $${(jackpot / 1e6).toFixed(1)}M` : 'The jackpot'; lines.push('All 5 and the Powerball: the jackpot!'); amount += jackpot ?? 0; }
    else { lines.push(`Matched ${hits}${pb ? ' + Powerball' : ''}`); if (hits >= 3 || (hits >= 2 && pb)) { check = true; lines.push('Smaller prizes aren\'t in the app yet: check with NLCB'); } }
  }
  if (t.game === 'wfl') {
    const hits = t.nums.filter((v) => x.n.includes(v)).length;
    const cb = t.extra === x.cb;
    const row = WFL.find(([h, c]) => h === hits && c === cb);
    if (row) { if (row[3]) { prizeText = row[3]; lines.push(`Matched ${hits}${cb ? ' + Cash Ball' : ''}: ${row[3]}`); } else add(row[2], `Matched ${hits}${cb ? ' + Cash Ball' : ''}`); }
    else lines.push(`Matched ${hits}${cb ? ' + Cash Ball' : ''}`);
  }
  if (!lines.length) lines.push('Not this time');
  return { status: amount > 0 || prizeText ? 'won' : check ? 'check' : 'lost', amount, lines, prizeText };
}

/** Most a ticket can pay per draw from confirmed prizes (for the calculator). */
export function bestCase(t: GameTicket): { amount: number; text?: string; lines: string[] } {
  const lines: string[] = [];
  let amount = 0;
  const add = (v: number, why: string) => { amount += v; lines.push(`${why}: $${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`); };
  if (t.game === 'pick2') { add((t.stake / 5) * 2000, 'Exact order'); if (t.adds.includes('mega')) add(5000, 'With the Mega Ball'); if (t.adds.includes('reverse')) lines.push('Reverse order: amount not confirmed'); }
  if (t.game === 'pick4') {
    if (t.bet === 'any') add(Math.round(t.stake * (5500 / perms(t.nums.length === 4 ? t.nums : [0, 1, 2, 3])) * 100) / 100, 'All 4, any order (about: the official top prize is $1,375 per $1, for two pairs like 1-1-2-2)');
    else add(t.stake * 5500, 'All 4, exact order');
    if (t.adds.includes('f3')) add(t.stake * 550, 'Front 3');
    if (t.adds.includes('b3')) add(t.stake * 550, 'Back 3');
    if (t.adds.some((a) => a.endsWith('any'))) lines.push('Front 3 / Back 3 any order: amount not confirmed');
  }
  if (t.game === 'cashpot') { add(t.adds.includes('mult') ? 20 : 5, t.adds.includes('mult') ? 'Match 3, up to x4' : 'Match 3'); lines.push('Match 4 or 5: a share of the pot (5 of 5 at least $5,000)'); }
  if (t.game === 'lottoplus') return { amount: 0, text: 'The jackpot', lines: ['All 5 numbers and the Powerball win the jackpot'] };
  if (t.game === 'wfl') return { amount: 0, text: '$20,000 a month for 20 years', lines: ['All 6 and the Cash Ball', 'All 6: $20,000 a month for 2 years', '5 + Cash Ball: $2,000 · 5: $1,000'] };
  return { amount, lines };
}
