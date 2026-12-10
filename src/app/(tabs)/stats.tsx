import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PlayNumberSheet } from '@/components/PlayNumberSheet';
import { Screen, Card, T, H3, Row, Chip, Stats, Stat, NumBall, BallTag, DrawBalls, KV, Input, Button } from '@/components/ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS, fmtDate, parseLine, stats, type Draw } from '@/lib/playwhe';
import { actions, useDraws } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

const WINDOWS = [['all', 'All draws'], ['30', 'Last 30'], ['100', 'Last 100'], ['500', 'Last 500']] as const;

export default function StatsScreen() {
  const c = useColors();
  const { all } = useDraws();
  const [time, setTime] = useState<number | 'all'>('all');
  const [win, setWin] = useState<(typeof WINDOWS)[number][0]>('all');
  const [sel, setSel] = useState<number | null>(null);
  const [play, setPlay] = useState<number | null>(null);

  const list: Draw[] = useMemo(() => {
    let l = time === 'all' ? all : all.filter((x) => x.t === time);
    if (win !== 'all') l = l.slice(-Number(win));
    return l;
  }, [all, time, win]);
  const s = useMemo(() => stats(list), [list]);
  const byTime = [0, 1, 2, 3].map((t) => all.filter((x) => x.t === t).length);
  const sinceText = (n: number) => (s.since(n) === Infinity ? 'never' : `${s.since(n)} draws`);
  // Each draw, every number has a 1 in 36 chance (2.8%).
  const AVG = 100 / 36;
  const pct = (n: number) => (s.total ? (s.count[n] / s.total) * 100 : 0);
  const fmtPct = (v: number) => `${v.toFixed(1)}%`;
  // How often a gap at least this long happens by chance: (35/36)^gap.
  const gapChance = (n: number) => (s.since(n) === Infinity ? 0 : Math.pow(35 / 36, s.since(n)) * 100);


  const selLast = sel ? [...list].reverse().find((x) => x.n === sel) : undefined;

  return (
    <Screen>
      <Card tip="odds" title="Draw stats" sub="Past results only. Every draw is independent: each number always has the same 1 in 36 chance, so these are stats, not tips.">
        <H3>Draw time</H3>
        <Row gap={6}>
          <Chip label="All" on={time === 'all'} onPress={() => setTime('all')} />
          {DRAW_NAMES.map((n, k) => <Chip key={n} label={n} on={time === k} onPress={() => setTime(k)} />)}
        </Row>
        <H3>Window</H3>
        <Row gap={6}>{WINDOWS.map(([v, l]) => <Chip key={v} label={l} on={win === v} onPress={() => setWin(v)} />)}</Row>
      </Card>

      {win === 'all' && (
        <Card title="Total draws">
          <Stats>
            <Stat value={list.length.toLocaleString('en-US')} label={time === 'all' ? 'Draws' : DRAW_NAMES[time]} />
            <Stat value={list.length ? fmtDate(list[0].d) : '-'} label="First" />
            <Stat value={list.length ? fmtDate(list[list.length - 1].d) : '-'} label="Latest" />
          </Stats>
          {time === 'all' && <Row gap={6} style={{ marginTop: 10 }}>{DRAW_NAMES.map((n, k) => <Chip key={n} label={`${n}: ${byTime[k]}`} />)}</Row>}
        </Card>
      )}

      <Card title="Ball types" sub="A draw with no balls listed counts as a white ball. Draws whose balls are unknown are left out.">
        <Row gap={10}>{(['W', 'GB', 'MB', 'MU', 'MX', 'BB'] as const).map((k) => <BallTag key={k} k={k} count={s.balls[k]} />)}</Row>
      </Card>

      <Card tip="hot" title="Hot numbers" sub={`Drawn most often in this window. On average each number plays ${fmtPct(AVG)} of draws. Tap one to play it.`}>
        {s.hot.map((n, i) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, play this number`} onPress={() => setPlay(n)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.6 : 1 })}>
            <NumBall n={n} size={34} yellow />
            <View style={{ width: 92 }}><T bold size={13}>{MARKS[n]}</T><T mute size={11}>{s.count[n]} times</T></View>
            <View style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: c.chip, overflow: 'hidden' }}>
              <View style={{ width: `${Math.min(100, (pct(n) / (pct(s.hot[0]) || 1)) * 100)}%`, height: 8, borderRadius: 99, backgroundColor: c.dark ? c.yellow : c.blue }} />
            </View>
            <T bold size={13} style={{ width: 44, textAlign: 'right' }}>{fmtPct(pct(n))}</T>
            <Ionicons name="add-circle" size={20} color={c.blue2} />
          </Pressable>
        ))}
      </Card>

      <Card tip="overdue" title="Overdue numbers" sub="Longest since last drawn. The % is how often a wait this long happens by chance. Tap one to play it.">
        {s.overdue.map((n, i) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, play this number`} onPress={() => setPlay(n)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.6 : 1 })}>
            <NumBall n={n} size={34} />
            <View style={{ flex: 1 }}><T bold size={13}>{MARKS[n]}</T><T mute size={11}>{s.count[n]} times in total</T></View>
            <View style={{ alignItems: 'flex-end' }}>
              <T bold size={14}>{sinceText(n)}</T>
              <T mute size={11}>{s.since(n) === Infinity ? '' : `${gapChance(n) < 0.1 ? '<0.1' : gapChance(n).toFixed(1)}% chance`}</T>
            </View>
            <Ionicons name="add-circle" size={20} color={c.blue2} />
          </Pressable>
        ))}
      </Card>

      <Card title="All 36 numbers" sub="Tap a number for its history.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, drawn ${s.count[n]} times`} onPress={() => setSel(sel === n ? null : n)}
              style={{ width: '15.3%', alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: sel === n ? c.blue2 : c.line, backgroundColor: sel === n ? c.chip : c.card }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: c.mute }}>{fmtPct(pct(n))}</Text>
            </Pressable>))}
        </View>
        {sel && (
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><NumBall n={sel} yellow /><T bold size={17}>{MARKS[sel]}</T></View>
            <KV k="Drawn" v={`${s.count[sel]} times (${fmtPct(pct(sel))} of draws, average ${fmtPct(AVG)})`} />
            <KV k="Last drawn" v={selLast ? `${fmtDate(selLast.d)}, ${DRAW_NAMES[selLast.t]}` : 'Not in this window'} />
            <KV k="Draws since" v={sinceText(sel)} />
            <KV k="With Mega Ball / Ultra / Xtreme / Bonus" v={`${s.withMega[sel].MB} / ${s.withMega[sel].MU} / ${s.withMega[sel].MX} / ${s.withMega[sel].BB}`} />
            <View style={{ flexDirection: 'row', marginTop: 10 }}><Button icon="add" label={`Play ${sel}`} onPress={() => setPlay(sel)} /></View>
          </View>
        )}
      </Card>

      <Card title="Latest draws">
        {all.slice(-12).reverse().map((d) => (
          <View key={d.d + d.t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }}>
            <NumBall n={d.n} size={34} />
            <T mute size={13} style={{ flex: 1 }}>{fmtDate(d.d)} · {DRAW_NAMES[d.t]} {DRAW_CLOCK[d.t]}</T>
            <DrawBalls draw={d} />
          </View>))}
      </Card>

      <PlayNumberSheet n={play} onClose={() => setPlay(null)}
        lines={play === null ? [] : [`Drawn ${s.count[play]} times (${fmtPct(pct(play))} of draws)`, s.since(play) === Infinity ? 'Not drawn in this window' : `Last drawn ${s.since(play)} draws ago`]} />
    </Screen>
  );
}
