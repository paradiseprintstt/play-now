// Turns the public results pages for Pick 2, Pick 4, Cash Pot, Lotto Plus and Win for Life into draws.
// Like the Play Whe parser it reads the page's visible text, not its HTML layout.
// What each page's text looks like (13 Dec 2026):
//   Pick 2:     DATE: | 13-Dec-26 | Morning | Draw #26550 | 31 | 21 | WB | Midday | ...
//   Pick 4:     DATE: 13-Dec-26 | Morning | Draw #16170 | 7 | 6 | 2 | 6 | Midday | ...
//   Cash Pot:   Date: | 13-Dec-26 | 1 | 6 | 7 | 10 | 19 | Multiplier: | 3x | Draw Number: 7995
//   Lotto Plus: DATE: 12-Dec-26 | Draw #2592 | 4 | 11 | 20 | 26 | 28 | 7 | Multiplier: | 3x | Next Estimated Jackpot | 15 MILLION
//   Win for Life: Date: | 11-Dec-26 | DRAW #489 | 1 | 3 | 6 | 7 | 12 | 19 | Cash Ball: | 1

/** One draw: date, draw slot (0-3 for the four daily draws, 0 for once-a-day games), numbers, extras. */
export type GameDraw = { d: string; t: number; n: number[]; no?: number; mega?: boolean; mult?: number; pb?: number; cb?: number; jackpot?: string };
export type GameId = 'pick2' | 'pick4' | 'cashpot' | 'lottoplus' | 'wfl';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const TIMES = ['MORNING', 'MIDDAY', 'AFTERNOON', 'EVENING'];
const isNum = (s: string | undefined) => !!s && /^\d{1,2}$/.test(s);

function findDate(lines: string[]): { date: string | null; at: number } {
  for (let i = 0; i < lines.length; i++) {
    if (!/^date:/i.test(lines[i])) continue;
    const text = /\d/.test(lines[i]) ? lines[i] : lines[i + 1] ?? '';
    const m = /(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/.exec(text);
    if (!m) continue;
    const mo = MONTHS.indexOf(m[2].toLowerCase());
    if (mo < 0) continue;
    const yr = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return { date: `${yr}-${String(mo + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`, at: i };
  }
  return { date: null, at: -1 };
}

function nums(lines: string[], from: number, count: number): number[] | null {
  const out: number[] = [];
  for (let j = from; j < lines.length && out.length < count; j++) {
    if (!isNum(lines[j])) return null;
    out.push(Number(lines[j]));
  }
  return out.length === count ? out : null;
}

export function parseGame(id: GameId, lines: string[]): { date: string | null; draws: GameDraw[] } {
  const { date, at } = findDate(lines);
  const draws: GameDraw[] = [];
  if (!date) return { date, draws };
  if (id === 'pick2' || id === 'pick4') {
    const count = id === 'pick2' ? 2 : 4;
    for (let i = at; i < lines.length; i++) {
      const t = TIMES.indexOf(lines[i].toUpperCase());
      const dn = /^Draw #\s*(\d+)$/i.exec(lines[i + 1] ?? '');
      if (t < 0 || !dn) continue;
      const n = nums(lines, i + 2, count);
      if (!n) continue;
      const code = (lines[i + 2 + count] ?? '').toUpperCase();
      if (!draws.some((x) => x.t === t)) draws.push({ d: date, t, n, no: Number(dn[1]), ...(id === 'pick2' ? { mega: code.includes('MB') } : {}) });
    }
    return { date, draws };
  }
  // Once-a-day games: the first run of numbers after the date (and draw number) is the result.
  let i = at + 1;
  while (i < lines.length && !isNum(lines[i])) i++;
  const before = lines.slice(at, i).join(' ');
  const count = id === 'cashpot' ? 5 : 6;
  const n = nums(lines, i, count);
  if (!n) return { date, draws };
  const after = lines.slice(i + count, i + count + 8);
  const draw: GameDraw = { d: date, t: 0, n };
  const no = /Draw\s*(?:#|Number:)\s*(\d+)/i.exec(before) ?? /Draw\s*(?:#|Number:)\s*(\d+)/i.exec(after.join(' '));
  if (no) draw.no = Number(no[1]);
  const mult = /Multiplier:\s*(\d)x/i.exec(after.join(' '));
  if (mult) draw.mult = Number(mult[1]);
  if (id === 'lottoplus') { draw.pb = n[5]; draw.n = n.slice(0, 5); const jp = after.findIndex((l) => /Next Estimated Jackpot/i.test(l)); if (jp >= 0 && after[jp + 1]) draw.jackpot = after[jp + 1]; }
  if (id === 'wfl') { const k = after.findIndex((l) => /^Cash Ball:?$/i.test(l)); if (k >= 0 && isNum(after[k + 1])) draw.cb = Number(after[k + 1]); }
  draws.push(draw);
  return { date, draws };
}
