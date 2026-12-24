// Screens for the other NLCB games (Pick 2, Pick 4, Cash Pot, Lotto Plus, Win for Life).
// Same layout and style as Play Whe, filled with each game's own draws, numbers and rules.
import { useEffect, useMemo, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button, Card, Chip, KV, Row, Screen, T } from '@/components/ui';
import { Collapsible } from '@/components/Collapsible';
import { MoroSays } from '@/components/Moro';
import { addDays, dayLabel, fmtCountdown, fmtDate, ttNow, whenLabel } from '@/lib/playwhe';
import { DrawHistory } from '@/components/DrawHistory';
import { GameTicketsScreen, TicketForm } from '@/games/TicketUI';
import type { GameDraw } from '@/lib/games-parser';
import { syncDraws, useStore } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';
import { WEEKDAYS, clock, gameOf, nextGameDraw, type GameInfo } from './config';

function useGame() {
  const key = useStore((s) => s.game);
  const all = useStore((s) => s.games[key as Exclude<typeof key, 'playwhe'>]);
  const g = gameOf(key);
  const draws = useMemo(() => [...(all ?? [])].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t)), [all]);
  return { g, draws };
}
const slotName = (g: GameInfo, t: number) => (g.timeNames ? g.timeNames[t] : clock(g.times[0]));

/** A game's number ball: main numbers in the game's colour, extras (Powerball, Cash Ball) in the highlight colour. */
export function GBall({ n, extra, size = 36 }: { n: number; extra?: boolean; size?: number }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: extra ? c.yellow : c.navy,
      borderWidth: 2, borderColor: extra ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.15)' }}>
      <Text style={{ color: extra ? c.onYellow : '#fff', fontFamily: fonts.display, fontSize: size * 0.42 }}>{n}</Text>
    </View>
  );
}

export function DrawBalls({ g, x, size = 34 }: { g: GameInfo; x: GameDraw; size?: number }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
      {x.n.map((n, i) => <GBall key={i} n={n} size={size} />)}
      {x.pb !== undefined && <><T mute size={12}>+</T><GBall n={x.pb} extra size={size} /></>}
      {x.cb !== undefined && <><T mute size={12}>+</T><GBall n={x.cb} extra size={size} /></>}
      {x.mega && <View style={{ backgroundColor: '#E31E24', borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8 }}><Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 11 }}>MB</Text></View>}
      {x.mult ? <View style={{ backgroundColor: c.chip, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8 }}><Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 11 }}>{x.mult}x</Text></View> : null}
    </View>
  );
}

function NextCard({ g }: { g: GameInfo }) {
  const c = useColors();
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  const nd = nextGameDraw(g);
  const day = nd.days === 0 ? 'Today' : nd.days === 1 ? 'Tomorrow' : WEEKDAYS[nd.weekday];
  return (
    <View style={{ backgroundColor: c.blue, borderRadius: 20, paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="timer">
      <View style={{ flex: 1 }}>
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.body, fontSize: 12 }}>Next {g.name} draw</Text>
        <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 16, marginTop: 2 }}>{day} · {clock(g.times[nd.slot])}</Text>
      </View>
      <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: nd.secs > 86400 ? 18 : 24, fontVariant: ['tabular-nums'] }}>{fmtCountdown(nd.secs)}</Text>
    </View>
  );
}

export function Heading({ kicker, title }: { kicker: string; title: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 2, marginTop: 6 }}>
      <T mute bold size={13}>{kicker}</T>
      <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.8 }}>{title}</Text>
    </View>
  );
}

function SyncLine() {
  const sync = useStore((s) => s.sync);
  const at = sync.at ? new Date(sync.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <T mute size={12.5} style={{ flex: 1 }}>{sync.status === 'syncing' ? 'Checking for new results...' : at ? `Checked ${at}. Pull down to check again.` : 'Pull down to check for new results.'}</T>
      <Button small kind="ghost" icon="refresh" label="Check now" onPress={() => syncDraws()} />
    </View>
  );
}

function History({ g, draws }: { g: GameInfo; draws: GameDraw[] }) {
  return (
    <DrawHistory
      draws={draws} title="Previous draws" sub="Tap the calendar to find a day or a month."
      row={(x, day) => (
        <View style={{ flex: 1, gap: 6 }}>
          <T mute size={12.5}>{day} · {slotName(g, x.t)}{x.no ? ` · Draw #${x.no}` : ''}</T>
          <DrawBalls g={g} x={x} size={30} />
        </View>
      )}
    />
  );
}

/** What Moro says on a game's Today page: the last result, any draw still waiting on its result, and the next draw. */
function gameMoro(g: GameInfo, draws: GameDraw[]) {
  const now = ttNow();
  const last = draws[draws.length - 1];
  const nd = nextGameDraw(g);
  const nextDate = addDays(now.date, nd.days);
  const nextLine = `Next draw is ${clock(g.times[nd.slot])} ${whenLabel(nextDate)}.`;
  const name = (t: number) => (g.times.length > 1 ? clock(g.times[t]) : `${clock(g.times[0])}`);
  const balls = (x: GameDraw) => `${x.n.join(' - ')}${x.pb !== undefined ? ` + Powerball ${x.pb}` : ''}${x.cb !== undefined ? ` + Cash Ball ${x.cb}` : ''}`;
  const lastLine = last ? `Last draw: ${balls(last)}, ${last.d === now.date ? '' : `${dayLabel(last.d).toLowerCase()} `}${name(last.t)}.` : '';
  const wd = new Date(now.date + 'T12:00:00Z').getUTCDay();
  const pending = g.days.includes(wd)
    ? g.times.map((m, t) => ({ m, t })).filter(({ m, t }) => now.minutes >= m && now.minutes - m <= 120 && !draws.some((x) => x.d === now.date && x.t === t) && !(last && last.d === now.date && last.t > t))
    : [];
  if (pending.length) {
    const list = pending.map(({ t }) => name(t));
    return { waiting: true, text: `${lastLine} Waiting on the ${list.join(' and ')} result${list.length > 1 ? 's' : ''}. After that, ${nextLine.charAt(0).toLowerCase()}${nextLine.slice(1)}`.trim() };
  }
  return { waiting: false, text: last ? `${lastLine} ${nextLine}` : `${g.name} results will show here after the next draw. ${nextLine}` };
}

export function GameToday() {
  const { g, draws } = useGame();
  const last = draws[draws.length - 1];
  const four = g.times.length > 1;
  const today = four && last ? draws.filter((x) => x.d === last.d) : [];
  const moro = gameMoro(g, draws);
  return (
    <Screen>
      <Heading kicker={last ? `Latest results · ${fmtDate(last.d)}` : g.tagline} title={g.name} />
      <MoroSays pose={moro.waiting ? 'think' : 'point'} motion={moro.waiting ? 'idle' : 'wiggle'} size={92}>{moro.text}</MoroSays>
      <NextCard g={g} />
      {four ? (
        <Card title={`Draws on ${last ? fmtDate(last.d) : 'today'}`}>
          {g.timeNames!.map((name, t) => {
            const x = today.find((d) => d.t === t);
            return (
              <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                <View style={{ width: 92 }}><T bold>{name}</T><T mute size={12}>{clock(g.times[t])}</T></View>
                {x ? <DrawBalls g={g} x={x} /> : <T mute>Waiting for result</T>}
              </View>
            );
          })}
        </Card>
      ) : last && (
        <Card title="Latest result" sub={`${fmtDate(last.d)}${last.no ? ` · Draw #${last.no}` : ''}`}>
          <DrawBalls g={g} x={last} size={42} />
          {last.mult ? <KV k="Multiplier" v={`${last.mult}x`} /> : null}
          {last.jackpot ? <KV k="Next estimated jackpot" v={`$${last.jackpot.toLowerCase().replace('million', 'million')}`} /> : null}
        </Card>
      )}
      <SyncLine />
      <History g={g} draws={draws} />
      <T mute size={12}>Every draw is independent. Past results don't change the odds of the next one.</T>
    </Screen>
  );
}

export function GameStats() {
  const c = useColors();
  const { g, draws } = useGame();
  const max = g.max || Math.max(0, ...draws.flatMap((x) => x.n));
  const nums = Array.from({ length: max - g.min + 1 }, (_, i) => g.min + i);
  const count = new Map<number, number>(), lastSeen = new Map<number, number>();
  draws.forEach((x, i) => x.n.forEach((n) => { count.set(n, (count.get(n) ?? 0) + 1); lastSeen.set(n, i); }));
  const total = draws.reduce((a, x) => a + x.n.length, 0);
  const since = (n: number) => (lastSeen.has(n) ? draws.length - 1 - lastSeen.get(n)! : Infinity);
  const hot = [...nums].sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0)).slice(0, 5);
  const due = [...nums].sort((a, b) => since(b) - since(a)).slice(0, 5);
  const enough = draws.length >= 10;
  const [mode, setMode] = useState<'drawn' | 'single'>('drawn');
  return (
    <Screen>
      <Heading kicker="Past results only, not tips" title={`${g.name} stats`} />
      {!enough && <MoroSays pose="think" size={92}>{`Stats get useful once there are more draws saved. ${draws.length} so far, and it grows with every draw.`}</MoroSays>}
      {(
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label={g.key === 'pick2' ? 'Pairs' : 'As drawn'} on={mode === 'drawn'} onPress={() => setMode('drawn')} />
          <Chip label="Single numbers" on={mode === 'single'} onPress={() => setMode('single')} />
        </View>
      )}
      {mode === 'drawn' && (g.key === 'pick2' ? <PairStats draws={draws} /> : <ComboStats g={g} draws={draws} />)}
      {mode === 'single' && <>
      <Collapsible title="Hot numbers" sub={`Drawn most often in the ${draws.length} saved draws.`}>
        {hot.map((n, i) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <GBall n={n} /><T bold style={{ flex: 1 }}>{count.get(n) ?? 0} {(count.get(n) ?? 0) === 1 ? "time" : "times"}</T>
            <T mute>{total ? `${(((count.get(n) ?? 0) / total) * 100).toFixed(1)}%` : '-'}</T>
          </View>
        ))}
      </Collapsible>
      <Collapsible title="Overdue numbers" sub="Longest since last drawn, in the saved draws.">
        {due.map((n, i) => (
          <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <GBall n={n} /><T bold style={{ flex: 1 }}>{since(n) === Infinity ? 'Not drawn yet' : `${since(n)} draws ago`}</T>
          </View>
        ))}
      </Collapsible>
      </>}
      <Collapsible title={g.min === 0 ? 'All digits' : `All ${nums.length} numbers`} open={false} sub="How often each one has come up.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {nums.map((n) => (
            <View key={n} style={{ width: '15.3%', alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.card }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: c.mute }}>{count.get(n) ?? 0}x</Text>
            </View>
          ))}
        </View>
      </Collapsible>
      <T mute size={12}>Every draw is independent: past results don't make any number more likely.</T>
    </Screen>
  );
}

/** Pick 2 numbers come as an ordered pair, so its stats count pairs exactly as drawn. */
/** Whole results as drawn: results that came up more than once, plus what tends to come together. */
function ComboStats({ g, draws }: { g: GameInfo; draws: GameDraw[] }) {
  const c = useColors();
  const ordered = g.key === 'pick4'; // Pick 4 digits count in order; the lotto-style games are a set of numbers
  const tally = (keyOf: (x: GameDraw) => string[]) => {
    const count = new Map<string, number>(), last = new Map<string, string>();
    for (const x of draws) for (const k of keyOf(x)) { count.set(k, (count.get(k) ?? 0) + 1); last.set(k, x.d); }
    return [...count.entries()].sort((a, b) => b[1] - a[1] || (last.get(b[0])! > last.get(a[0])! ? 1 : -1)).map(([k, n]) => ({ k, n, d: last.get(k)! }));
  };
  const sorted = (x: GameDraw) => [...x.n].sort((a, b) => a - b);
  const repeats = tally((x) => [(ordered ? x.n : sorted(x)).join('-')]).filter((r) => r.n > 1).slice(0, 5);
  const second = ordered
    ? tally((x) => [sorted(x).join('-')]).filter((r) => r.n > 1).slice(0, 5)
    : tally((x) => { const n = [...new Set(sorted(x))], out: string[] = []; n.forEach((a, i) => n.slice(i + 1).forEach((b) => out.push(`${a}-${b}`))); return out; }).slice(0, 5);
  const Combo = ({ k }: { k: string }) => (
    <View style={{ flexDirection: 'row', gap: 3, backgroundColor: c.chip, borderRadius: 999, padding: 3, flexShrink: 1, flexWrap: 'wrap' }}>
      {k.split('-').map((n, i) => <GBall key={i} n={+n} size={k.split('-').length > 4 ? 26 : 30} />)}
    </View>
  );
  const row = (r: { k: string; n: number; d: string }, i: number) => (
    <View key={r.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      <Combo k={r.k} />
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        <T bold>{r.n} times</T>
        <T mute size={12}>Last {fmtDate(r.d)}</T>
      </View>
    </View>
  );
  const extra = g.key === 'lottoplus' ? ' The Powerball is left out.' : g.key === 'wfl' ? ' The Cash Ball is left out.' : '';
  return (
    <>
      <Collapsible title="Results that came up again" sub={`${ordered ? 'Exact results, in the order drawn' : 'Whole results, in any order'}, from the ${draws.length} saved draws.${extra}`}>
        {repeats.length ? repeats.map(row) : <T mute size={13}>No result has come up twice in the {draws.length} saved draws.</T>}
      </Collapsible>
      {ordered ? (
        <Collapsible title="Same digits, any order" sub="The same four digits drawn in a different order still count here.">
          {second.length ? second.map(row) : <T mute size={13}>No set of digits has come up twice yet.</T>}
        </Collapsible>
      ) : (
        <Collapsible title="Drawn together most" sub={`Two numbers that came up in the same draw most often.${extra}`}>
          {second.map(row)}
        </Collapsible>
      )}
    </>
  );
}

function PairStats({ draws }: { draws: GameDraw[] }) {
  const c = useColors();
  const count = new Map<string, number>(), last = new Map<string, number>();
  draws.forEach((x, i) => { const k = x.n.join('-'); count.set(k, (count.get(k) ?? 0) + 1); last.set(k, i); });
  const keys = [...count.keys()];
  const since = (k: string) => draws.length - 1 - last.get(k)!;
  const hot = [...keys].sort((a, b) => count.get(b)! - count.get(a)! || last.get(b)! - last.get(a)!).slice(0, 5);
  const due = [...keys].sort((a, b) => since(b) - since(a)).slice(0, 5);
  const never = 36 * 36 - keys.length;
  const Pair = ({ k }: { k: string }) => (
    <View style={{ flexDirection: 'row', gap: 3, backgroundColor: c.chip, borderRadius: 999, padding: 3 }}>
      {k.split('-').map((n, i) => <GBall key={i} n={+n} size={32} />)}
    </View>
  );
  const row = (k: string, i: number, text: string, right?: string) => (
    <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      <Pair k={k} /><T bold style={{ flex: 1 }}>{text}</T>{right ? <T mute>{right}</T> : null}
    </View>
  );
  return (
    <>
      <Collapsible title="Hot pairs" sub={`Pairs drawn most often, in the order drawn, in the ${draws.length} saved draws.`}>
        {hot.map((k, i) => row(k, i, `${count.get(k)} ${count.get(k) === 1 ? 'time' : 'times'}`, draws.length ? `${((count.get(k)! / draws.length) * 100).toFixed(1)}%` : undefined))}
      </Collapsible>
      <Collapsible title="Overdue pairs" sub="Pairs that have come up before, longest since last drawn.">
        {due.map((k, i) => row(k, i, `${since(k)} draws ago`))}
        <T mute size={12.5} style={{ marginTop: 6 }}>{never.toLocaleString('en-US')} of the 1,296 possible pairs haven't come up in the saved draws.</T>
      </Collapsible>
    </>
  );
}

function Prizes({ g }: { g: GameInfo }) {
  if (!g.prizes) return null;
  return (
    <Card title="Prizes" sub="From the official NLCB game page. Approx winnings - tax may apply (10% on prizes of $1,000 or more).">
      {g.prizes.map(([k, v]) => <KV key={k} k={k} v={v} />)}
    </Card>
  );
}

export function GameCalc() {
  const { g } = useGame();
  return (
    <Screen>
      <Heading kicker="Winnings" title={`${g.name} calculator`} />
      <TicketForm g={g} mode="calc" />
      <Prizes g={g} />
    </Screen>
  );
}

export function GameTickets() {
  const { g, draws } = useGame();
  return <GameTicketsScreen g={g} draws={draws} />;
}

export function GameLearn() {
  const c = useColors();
  const { g } = useGame();
  return (
    <Screen>
      <Heading kicker="New to NLCB games?" title={`How ${g.name} works`} />
      <MoroSays pose="point" size={92}>{`Here's ${g.name} in a nutshell. Every game will get its own guide character soon!`}</MoroSays>
      <Card title="The basics">
        {g.rules.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
              <Text style={{ color: c.onYellow, fontFamily: fonts.display, fontSize: 12 }}>{i + 1}</Text>
            </View>
            <T size={14.5} style={{ flex: 1, lineHeight: 21 }}>{r}</T>
          </View>
        ))}
        <Row gap={6}>{(g.timeNames ?? ['Draw']).map((n, k) => <Chip key={n} label={`${n} ${clock(g.times[k] ?? g.times[0])}`} />)}</Row>
        <T mute size={12.5}>{g.days.length === 7 ? 'Draws every day' : `Draws every ${g.days.map((d) => WEEKDAYS[d]).join(' and ')}`}, except some religious holidays.</T>
      </Card>
      <Prizes g={g} />
      <View style={{ flexDirection: 'row' }}><Button kind="ghost" icon="open-outline" label="Official rules at nlcbgames.com" onPress={() => Linking.openURL(g.source)} /></View>
    </Screen>
  );
}
