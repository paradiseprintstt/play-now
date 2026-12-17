// One-off: imports past results for the other NLCB games from lotteryguru.com into public/games/<id>.json.
// Results already saved from the NLCB results site are kept as they are (they also carry Mega Ball and
// multiplier details), and any number that disagrees between the two sources is reported.
//   node --experimental-strip-types scripts/import-history.mts [months=6]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import type { GameDraw, GameId } from '../src/lib/games-parser.ts';
import { historyUrl, parseHistory } from '../src/lib/lotteryguru-parser.ts';

const months = Number(process.argv[2] ?? 6);
const cutoff = new Date(Date.now() - months * 30.5 * 864e5).toISOString().slice(0, 10);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function importGame(id: GameId) {
  const file = `public/games/${id}.json`;
  const current: GameDraw[] = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')).draws : [];
  const map = new Map(current.map((d) => [`${d.d}|${d.t}`, d]));
  let added = 0, clashes = 0, page = 1;
  for (; page <= 60; page++) {
    const res = await fetch(historyUrl(id, page), { headers: { 'User-Agent': 'PlayNowApp/1.0 (one-time history import)' }, signal: AbortSignal.timeout(40000) });
    if (!res.ok) throw new Error(`page ${page} answered ${res.status}`);
    const draws = parseHistory(id, await res.text());
    if (!draws.length) break;
    for (const d of draws) {
      if (d.d < cutoff) continue;
      const k = `${d.d}|${d.t}`, have = map.get(k);
      if (have) { if (have.n.join() !== d.n.join()) { clashes++; console.log(`  ${id} ${k}: saved ${have.n.join('-')}, lotteryguru ${d.n.join('-')} (kept saved)`); } continue; }
      map.set(k, d); added++;
    }
    if (draws[draws.length - 1].d < cutoff) break;
    await wait(1500); // be gentle with their server
  }
  const all = [...map.values()].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t));
  await mkdir('public/games', { recursive: true });
  await writeFile(file, JSON.stringify({ updated: new Date().toISOString(), draws: all }));
  console.log(`${id}: ${added} imported from ${page} pages, ${clashes} disagreements, ${all.length} saved (from ${all[0]?.d})`);
}

for (const id of ['pick2', 'pick4', 'cashpot', 'lottoplus', 'wfl'] as GameId[]) {
  try { await importGame(id); } catch (e) { console.error(`${id}: ${e instanceof Error ? e.message : e}`); }
}
