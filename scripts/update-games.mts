// Fetches today's results for the other NLCB games and merges them into public/games/<id>.json.
// Run by .github/workflows/update-draws.yml after the Play Whe update. One game failing doesn't stop the others.
//   node --experimental-strip-types scripts/update-games.mts
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { htmlToLines } from '../src/lib/results-parser.ts';
import { parseGame, type GameDraw, type GameId } from '../src/lib/games-parser.ts';

const BASE = 'https://www.nlcbplaywhelotto.com';
const PAGES: Record<GameId, string> = {
  pick2: '/nlcb-pick-2-results/', pick4: '/nlcb-pick-4-results/', cashpot: '/nlcb-cashpot-results/',
  lottoplus: '/nlcb-lotto-plus-results/', wfl: '/nlcb-win-for-life-results/',
};

async function update(id: GameId, html?: string) {
  const out = `public/games/${id}.json`;
  const current = existsSync(out) ? JSON.parse(await readFile(out, 'utf8')) as { draws: GameDraw[] } : { draws: [] };
  if (!html) {
    const res = await fetch(BASE + PAGES[id], { headers: { 'User-Agent': 'PlayNowApp/1.0 (results check after each draw)' }, signal: AbortSignal.timeout(40000) });
    if (!res.ok) throw new Error(`answered ${res.status}`);
    html = await res.text();
  }
  const { date, draws } = parseGame(id, htmlToLines(html));
  if (!date) throw new Error('no results date found; the page layout may have changed');
  const map = new Map(current.draws.map((d) => [`${d.d}|${d.t}`, d]));
  let changed = 0;
  for (const d of draws) {
    const k = `${d.d}|${d.t}`;
    if (JSON.stringify(map.get(k)) !== JSON.stringify(d)) { map.set(k, d); changed++; }
  }
  if (!changed) return console.log(`${id}: nothing new (page shows ${date})`);
  const all = [...map.values()].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t));
  await mkdir('public/games', { recursive: true });
  await writeFile(out, JSON.stringify({ updated: new Date().toISOString(), draws: all }));
  console.log(`${id}: ${changed} new or corrected, ${all.length} saved`);
}

async function main() {
  // With a folder argument, read saved pages instead of fetching (used to seed and test).
  const dir = process.argv[2];
  let failed = 0;
  for (const id of Object.keys(PAGES) as GameId[]) {
    try { await update(id, dir ? await readFile(`${dir}/${PAGES[id].slice(1, -1)}.html`, 'utf8') : undefined); }
    catch (e) { failed++; console.error(`${id}: ${e instanceof Error ? e.message : e}`); }
  }
  if (failed === Object.keys(PAGES).length) process.exit(1);
}
main();
