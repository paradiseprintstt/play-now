// Turns the public Play Whe results page into draws.
// Works on the page's visible text, not its HTML layout, so styling changes don't break it.
// The text looks like:
//   Play Whe Results for today: 09-Dec-26
//   MORNING / Draw #27762 / 25 / MORROCOY / WBWBMX / ...
//   MIDDAY  / Draw #27763 / 34 / BLIND MAN / WBWBWB / ...

export type ParsedDraw = { d: string; t: number; n: number; c: string; drawNo: number };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TIMES = ['MORNING', 'MIDDAY', 'AFTERNOON', 'EVENING'];
const CODES = /^(?:WB|GB|BU|PK|MB|MU|MX|BB)+$/;

export function htmlToLines(html: string): string[] {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export function parseResults(lines: string[]): { date: string | null; draws: ParsedDraw[] } {
  let date: string | null = null;
  for (const l of lines) {
    const m = /Results for today:\s*(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/i.exec(l);
    if (m) {
      const mo = MONTHS.findIndex((x) => x.toLowerCase() === m[2].toLowerCase());
      const yr = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
      if (mo >= 0) date = `${yr}-${String(mo + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      break;
    }
  }
  const draws: ParsedDraw[] = [];
  if (!date) return { date, draws };
  for (let i = 0; i < lines.length; i++) {
    const t = TIMES.indexOf(lines[i].toUpperCase());
    if (t < 0) continue;
    const dn = /^Draw #\s*(\d+)$/i.exec(lines[i + 1] ?? '');
    const n = Number(lines[i + 2]);
    if (!dn || !Number.isInteger(n) || n < 1 || n > 36) continue;
    // Ball codes follow the mark's name. The page may show them as one "WBWBMX"
    // line or as one element per ball, so join every consecutive code line.
    let c = '';
    let j = i + 3;
    while (j < Math.min(i + 6, lines.length) && !CODES.test(lines[j].replace(/\s+/g, '').toUpperCase())) j++;
    for (; j < lines.length; j++) {
      const s = lines[j].replace(/\s+/g, '').toUpperCase();
      if (!CODES.test(s)) break;
      c += s;
    }
    // Store the way the history does: white balls are implied, so drop WB.
    c = (c.match(/.{2}/g) ?? []).filter((k) => k !== 'WB').join('');
    if (!draws.some((d) => d.t === t)) draws.push({ d: date, t, n, c, drawNo: Number(dn[1]) });
  }
  return { date, draws };
}
