// Reads a lotteryguru.com "results history" page (used once to import past results for the other games).
// Each draw is a block with a date ("16 Dec" + "2026"), an optional draw label (Morning, Midday...),
// a list of numbers (an extra ball such as the Powerball or Cash Ball is marked "lg-reversed"),
// and sometimes "Multiplier: N".
import type { GameDraw, GameId } from './games-parser';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const SLOTS = ['morning', 'midday', 'afternoon', 'evening'];

export function parseHistory(id: GameId, html: string): GameDraw[] {
  const out: GameDraw[] = [];
  const blocks = html.split(/class="columns is-multiline is-vcentered is-mobile lg-line"/).slice(1);
  for (const b of blocks) {
    const dm = /<strong>(\d{1,2}) ([A-Za-z]{3})<\/strong>\s*(\d{4})/.exec(b);
    if (!dm) continue;
    const mo = MONTHS.indexOf(dm[2].toLowerCase());
    if (mo < 0) continue;
    const d = `${dm[3]}-${String(mo + 1).padStart(2, '0')}-${dm[1].padStart(2, '0')}`;
    // Split the day into draws: each starts at a label (four-a-day games) or is the whole block.
    const parts = /lg-label lg-label-withlines/.test(b) ? b.split(/<div class="lg-label lg-label-withlines">/).slice(1) : [b];
    for (const p of parts) {
      const label = /^\s*([A-Za-z]+)/.exec(p)?.[1]?.toLowerCase() ?? '';
      const t = SLOTS.indexOf(label);
      if (parts.length > 1 && t < 0) continue;
      const main: number[] = [], extra: number[] = [];
      for (const m of p.matchAll(/<li class="lg-number( lg-reversed)?">\s*(\d+)\s*<\/li>/g)) (m[1] ? extra : main).push(Number(m[2]));
      const want = id === 'pick2' ? 2 : id === 'pick4' ? 4 : id === 'cashpot' ? 5 : id === 'lottoplus' ? 5 : 6;
      if (main.length !== want) continue;
      const draw: GameDraw = { d, t: Math.max(0, t), n: main };
      if (id === 'lottoplus' && extra.length) draw.pb = extra[0];
      if (id === 'wfl' && extra.length) draw.cb = extra[0];
      const mult = /Multiplier:\s*<span>\s*(\d)\s*<\/span>/.exec(p);
      if (mult && Number(mult[1]) >= 2) draw.mult = Number(mult[1]);
      out.push(draw);
    }
  }
  return out;
}

/** The address of page N of a game's history. */
export const historyUrl = (id: GameId, page: number) => {
  const slug = { pick2: 'tt-pick-2', pick4: 'tt-pick-4', cashpot: 'tt-cash-pot', lottoplus: 'tt-lotto-plus', wfl: 'tt-win-for-life' }[id];
  return `https://lotteryguru.com/trinidad-and-tobago-lottery-results/${slug}/${slug}-results-history${page > 1 ? `?page=${page}` : ''}`;
};
