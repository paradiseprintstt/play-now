import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MULT as M, megaChoiceOf, megaKeysOf, ticketMath, entries, drawKey, parseLine, nextDraw, stats, slips, type Ticket, type Draw } from './playwhe.ts';

test('all balls $5 / $5 per ball matches the original app', () => {
  const r = ticketMath({ amt: 5, mega: 'ALL', megaAmt: 5 }, M);
  assert.equal(r.wagered, 30);
  assert.equal(r.ifPlays, 390);
  assert.equal(r.upTo, 1865);
});

test('mega stake is capped at the number stake', () => {
  const r = ticketMath({ amt: 5, mega: 'MB', megaAmt: 9 }, M);
  assert.equal(r.megaAmt, 5);
  assert.equal(r.wagered, 10);
});

test('won ticket pays 26:1 plus the mega it carried', () => {
  const t: Ticket = { id: 'a', created: 0, num: 9, amt: 5, mega: 'MB', megaAmt: 5, date: '2026-11-14', times: [0, 1], m: M };
  const draws = new Map<string, Draw>([[drawKey('2026-11-14', 0), { d: '2026-11-14', t: 0, n: 9, c: 'MB' }]]);
  const [morning, midday] = entries([t], draws);
  assert.equal(morning.status, 'won');
  assert.equal(morning.won, 480);
  assert.equal(midday.status, 'pending');
});

test('ticket on another number is lost', () => {
  const t: Ticket = { id: 'b', created: 0, num: 10, amt: 5, mega: 'none', megaAmt: 0, date: '2026-11-14', times: [0], m: M };
  const draws = new Map<string, Draw>([[drawKey('2026-11-14', 0), { d: '2026-11-14', t: 0, n: 9, c: 'MB' }]]);
  assert.equal(entries([t], draws)[0].status, 'lost');
});

test('a slip groups its numbers and wins if any number plays', () => {
  const base = { created: 0, amt: 3, mega: 'MB' as const, megaAmt: 3, date: '2026-12-09', times: [1 as const], m: M, slipId: 's1' };
  const ts: Ticket[] = [{ ...base, id: 'a', num: 2 }, { ...base, id: 'b', num: 34 }];
  const draws = new Map<string, Draw>([[drawKey('2026-12-09', 1), { d: '2026-12-09', t: 1, n: 34, c: '' }]]);
  const [s] = slips(entries(ts, draws));
  assert.deepEqual(s.nums, [2, 34]);
  assert.equal(s.status, 'won');
  assert.equal(s.won, 78);
  assert.equal(s.wagered, 12);
});

test('parses pasted lines, white-ball draws included', () => {
  assert.deepEqual(parseLine('2026-11-14, Afternoon, 22'), { d: '2026-11-14', t: 2, n: 22, c: '' });
  assert.equal(parseLine('2026-11-14, Afternoon, 40'), null);
});

test('next draw uses Trinidad time', () => {
  // 2026-12-09 14:00 in Trinidad = 18:00 UTC -> next is Afternoon in 2h
  const r = nextDraw(Date.UTC(2026, 11, 9, 18, 0, 0));
  assert.equal(r.time, 2);
  assert.equal(r.secs, 7200);
  // 19:30 Trinidad -> Morning tomorrow
  const t = nextDraw(Date.UTC(2026, 11, 9, 23, 30, 0));
  assert.equal(t.time, 0);
  assert.equal(t.tomorrow, true);
});

test('unknown-ball draws are not counted as white', () => {
  const s = stats([{ d: 'x', t: 0, n: 3, c: '??' }]);
  assert.equal(s.count[3], 1);
  assert.equal(s.balls.W, 0);
});

test('stats count white balls and megas', () => {
  const s = stats([{ d: 'x', t: 0, n: 1, c: '' }, { d: 'x', t: 1, n: 1, c: 'MBBB' }]);
  assert.equal(s.count[1], 2);
  assert.equal(s.balls.W, 1);
  assert.equal(s.balls.MB, 1);
  assert.equal(s.balls.BB, 1);
});

test('two mega balls: two lines, each with its own ball', () => {
  const r = ticketMath({ amt: 3, mega: 'MB+MU', megaAmt: 2 }, M);
  assert.equal(r.lines, 2);
  assert.deepEqual(r.megas, ['MB', 'MU']);
  assert.equal(r.wagered, 3 * 2 + 2 * 2);
  assert.equal(megaChoiceOf(['MX', 'MB']), 'MB+MX');
  assert.equal(megaChoiceOf(['MX', 'MB', 'MU']), 'ALL');
  assert.deepEqual(megaKeysOf('ALL'), ['MB', 'MU', 'MX']);
});
