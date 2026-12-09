// Fetches today's Play Whe results and merges them into public/draws.json,
// which the app downloads. Run by .github/workflows/update-draws.yml after each draw.
//   node --experimental-strip-types scripts/update-draws.mts
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { htmlToLines, parseResults } from '../src/lib/results-parser.ts';

const SOURCE = process.env.RESULTS_URL ?? 'https://www.nlcbplaywhelotto.com/nlcb-play-whe-results/';
const OUT = 'public/draws.json';
const SEED = 'src/data/draws.json';

type Row = [string, number, number, string];

async function main() {
  const file = existsSync(OUT) ? OUT : SEED;
  const current = JSON.parse(await readFile(file, 'utf8')) as { updated: string; lastDrawNo?: number; draws: Row[] };

  const res = await fetch(SOURCE, { headers: { 'User-Agent': 'PlayNowApp/1.0 (results check after each draw)' } });
  if (!res.ok) throw new Error(`Results page answered ${res.status}`);
  const { date, draws } = parseResults(htmlToLines(await res.text()));
  if (!date) throw new Error('Could not find the results date on the page; the layout may have changed.');

  const map = new Map(current.draws.map((r) => [`${r[0]}|${r[1]}`, r]));
  let added = 0, changed = 0;
  for (const d of draws) {
    const k = `${d.d}|${d.t}`, row: Row = [d.d, d.t, d.n, d.c], old = map.get(k);
    if (!old) added++;
    else if (old[2] !== row[2] || old[3] !== row[3]) changed++;
    map.set(k, row);
  }
  if (!added && !changed && file === OUT) { console.log(`No new draws (page shows ${date}).`); return; }

  const rows = [...map.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  const lastDrawNo = Math.max(current.lastDrawNo ?? 0, ...draws.map((d) => d.drawNo));
  await mkdir('public', { recursive: true });
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), lastDrawNo, draws: rows }));
  console.log(`Saved ${rows.length} draws: ${added} new, ${changed} corrected (page shows ${date}).`);

  // Warn about gaps so a person can fill them in from the Add draws box.
  const latest = rows[rows.length - 1];
  if (current.lastDrawNo && lastDrawNo - current.lastDrawNo > added + changed) {
    console.warn(`Possible missed draws between #${current.lastDrawNo} and #${lastDrawNo}. Latest saved: ${latest[0]} ${latest[1]}.`);
  }
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
