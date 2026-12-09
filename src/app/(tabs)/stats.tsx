import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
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
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');

  const list: Draw[] = useMemo(() => {
    let l = time === 'all' ? all : all.filter((x) => x.t === time);
    if (win !== 'all') l = l.slice(-Number(win));
    return l;
  }, [all, time, win]);
  const s = useMemo(() => stats(list), [list]);
  const byTime = [0, 1, 2, 3].map((t) => all.filter((x) => x.t === t).length);
  const sinceText = (n: number) => (s.since(n) === Infinity ? 'never' : `${s.since(n)} draws`);

  const addDraws = () => {
    let ok = 0, bad = 0; const out: Draw[] = [];
    for (const l of paste.split('\n')) { if (!l.trim()) continue; const p = parseLine(l); if (p) { out.push(p); ok++; } else bad++; }
    actions.addDraws(out);
    setMsg(`${ok} added${bad ? `, ${bad} skipped (check the format)` : ''}.`);
    if (!bad) setPaste('');
  };

  const selLast = sel ? [...list].reverse().find((x) => x.n === sel) : undefined;

  return (
    <Screen>
      <Card title="Draw stats" sub="Past results only. Every draw is independent, so these are stats, not tips.">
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

      <Card title="Hot numbers" sub="Drawn most often in this window.">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {s.hot.map((n) => (
            <View key={n} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: '#E5483A', backgroundColor: c.bg }}>
              <NumBall n={n} size={36} yellow /><T bold size={13}>{s.count[n]}×</T><T mute size={11}>{MARKS[n]}</T>
            </View>))}
        </View>
      </Card>

      <Card title="Overdue numbers" sub="Longest since last drawn, counted in draws.">
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {s.overdue.map((n) => (
            <View key={n} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: c.blue2, backgroundColor: c.bg }}>
              <NumBall n={n} size={36} /><T bold size={13}>{sinceText(n)}</T><T mute size={11}>{s.count[n]}× total</T>
            </View>))}
        </View>
      </Card>

      <Card title="All 36 numbers" sub="Tap a number for its history.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, drawn ${s.count[n]} times`} onPress={() => setSel(sel === n ? null : n)}
              style={{ width: '15.3%', alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: sel === n ? c.blue2 : c.line, backgroundColor: sel === n ? c.chip : c.bg }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: c.mute }}>{s.count[n]}×</Text>
            </Pressable>))}
        </View>
        {sel && (
          <View style={{ marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}><NumBall n={sel} yellow /><T bold size={17}>{MARKS[sel]}</T></View>
            <KV k="Drawn" v={`${s.count[sel]} times`} />
            <KV k="Last drawn" v={selLast ? `${fmtDate(selLast.d)}, ${DRAW_NAMES[selLast.t]}` : 'Not in this window'} />
            <KV k="Draws since" v={sinceText(sel)} />
            <KV k="With Mega Ball / Ultra / Xtreme / Bonus" v={`${s.withMega[sel].MB} / ${s.withMega[sel].MU} / ${s.withMega[sel].MX} / ${s.withMega[sel].BB}`} />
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

      <Card title="Add draws" sub="For draws the automatic update missed. One per line: date, draw time, number, balls. Leave the balls off for a white ball draw.">
        <Input multiline value={paste} onChangeText={setPaste} placeholder="2026-11-14, Evening, 19, MUMX" autoCapitalize="none" autoCorrect={false} />
        <View style={{ flexDirection: 'row', marginTop: 10 }}><Button label="Add draws" onPress={addDraws} /></View>
        {!!msg && <T mute size={13} style={{ marginTop: 6 }}>{msg}</T>}
      </Card>
    </Screen>
  );
}
