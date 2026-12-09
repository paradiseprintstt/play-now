import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToLines, parseResults } from './results-parser.ts';

// Text captured from the results page on 9 Dec 2026, wrapped in simple tags.
const sample = `<html><head><style>.x{}</style><script>var a=1</script></head><body>
<h2>Play Whe Results for today: 09-Dec-26</h2>
<div><h3>MORNING</h3><p>Draw #27762</p><span>25</span><span>MORROCOY</span><span>WBWBMX</span>
<p>PLAY WHE JACKPOT PROMOTION</p><p>5 7 19 29 32</p><p>$128,627.37</p></div>
<div><h3>MIDDAY</h3><p>Draw #27763</p><span>34</span><span>BLIND MAN</span><span>WBWBWB</span></div>
<p>What are we under today in Play Whe</p><table><tr><td>Date</td><td>Morning</td></tr><tr><td>21-Oct</td><td>31</td></tr></table>
</body></html>`;

test('reads today\'s draws from the results page', () => {
  const r = parseResults(htmlToLines(sample));
  assert.equal(r.date, '2026-12-09');
  assert.deepEqual(r.draws, [
    { d: '2026-12-09', t: 0, n: 25, c: 'MX', drawNo: 27762 },
    { d: '2026-12-09', t: 1, n: 34, c: '', drawNo: 27763 },
  ]);
});

test('joins balls shown one per element', () => {
  const html = '<h2>Play Whe Results for today: 09-Dec-26</h2><h3>MORNING</h3><p>Draw #27762</p><span>25</span><span>MORROCOY</span><i>WB</i><i>WB</i><i>MX</i><p>PLAY WHE JACKPOT PROMOTION</p>';
  assert.equal(parseResults(htmlToLines(html)).draws[0].c, 'MX');
});

test('returns nothing when the page layout is unexpected', () => {
  assert.deepEqual(parseResults(htmlToLines('<p>Maintenance</p>')).draws, []);
});
