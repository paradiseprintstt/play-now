// Stats: hot and overdue numbers first (each with its own draw range), then all 36 numbers,
// latest draws, a small draw-totals card and ball types. Every section folds; its description stays visible.
import { GameStats } from '@/games/screens';
import { useStore } from '@/lib/store';
import { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PlayNumberSheet } from '@/components/PlayNumberSheet';
import { Collapsible } from '@/components/Collapsible';
import { DrawHistory } from '@/components/DrawHistory';
import { ALL_RANGE, RangeButton, rangeLabel, type Range } from '@/components/RangeButton';
import { Screen, T, Row, Chip, Stats, Stat, NumBall, BallTag, KV, Button } from '@/components/ui';
import { DRAW_NAMES, MARKS, fmtDate, stats, type Draw } from '@/lib/playwhe';
import { useDraws } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

const AVG = 100 / 36; // each draw, every number has a 1 in 36 chance (2.8%)
const fmtPct = (v: number) => `${v.toFixed(1)}%`;

function useRangeStats(all: Draw[], r: Range) {
  return useMemo(() => {
    let l = r.time === 'all' ? all : all.filter((x) => x.t === r.time);
    if (r.win !== 'all') l = l.slice(-Number(r.win));
    return { list: l, s: stats(l) };
  }, [all, r.time, r.win]);
}

function PlayWheStatsScreen() {
  const c = useColors();
  const { all } = useDraws();
  const [hotR, setHotR] = useState<Range>(ALL_RANGE);
  const [dueR, setDueR] = useState<Range>(ALL_RANGE);
  const [numR, setNumR] = useState<Range>(ALL_RANGE);
  const [hotN, setHotN] = useState(5);
  const [dueN, setDueN] = useState(5);
  const [sel, setSel] = useState<number | null>(null);
  const [play, setPlay] = useState<number | null>(null);

  const hot = useRangeStats(all, hotR);
  const due = useRangeStats(all, dueR);
  const nums = useRangeStats(all, numR);
  const everything = useRangeStats(all, ALL_RANGE).s;
  const pct = (s: ReturnType<typeof stats>, n: number) => (s.total ? (s.count[n] / s.total) * 100 : 0);
  const sinceText = (s: ReturnType<typeof stats>, n: number) => (s.since(n) === Infinity ? 'never' : `${s.since(n)} draws`);
  const gapChance = (s: ReturnType<typeof stats>, n: number) => (s.since(n) === Infinity ? 0 : Math.pow(35 / 36, s.since(n)) * 100);
  const byTime = [0, 1, 2, 3].map((t) => all.filter((x) => x.t === t).length);
  const selLast = sel ? [...nums.list].reverse().find((x) => x.n === sel) : undefined;

  const more = (n: number, set: (v: number) => void) => (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {n < 10 && <Button small kind="ghost" icon="chevron-down" label="Show 5 more" onPress={() => set(10)} />}
      {n > 5 && <Button small kind="ghost" icon="chevron-up" label="Show fewer" onPress={() => set(5)} />}
    </View>
  );

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: 6 }}>
        <T mute size={13} bold>Past results only, not tips</T>
        <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.8 }}>Stats</Text>
      </View>

      <Collapsible tip="hot" title="Hot numbers" right={<RangeButton value={hotR} onChange={setHotR} />}
        sub={`Drawn most often (${rangeLabel(hotR).toLowerCase()}). On average each number plays ${fmtPct(AVG)} of draws. Tap one to play it.`}>
        <View>
          {hot.s.hot.slice(0, hotN).map((n, i) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, play this number`} onPress={() => setPlay(n)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.6 : 1 })}>
              <NumBall n={n} size={34} yellow />
              <View style={{ width: 92 }}><T bold size={13}>{MARKS[n]}</T><T mute size={11}>{hot.s.count[n]} times</T></View>
              <View style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: c.chip, overflow: 'hidden' }}>
                <View style={{ width: `${Math.min(100, (pct(hot.s, n) / (pct(hot.s, hot.s.hot[0]) || 1)) * 100)}%`, height: 8, borderRadius: 99, backgroundColor: c.dark ? c.yellow : c.blue }} />
              </View>
              <T bold size={13} style={{ width: 44, textAlign: 'right' }}>{fmtPct(pct(hot.s, n))}</T>
              <Ionicons name="add-circle" size={20} color={c.blue2} />
            </Pressable>
          ))}
        </View>
        {more(hotN, setHotN)}
      </Collapsible>

      <Collapsible tip="overdue" title="Overdue numbers" right={<RangeButton value={dueR} onChange={setDueR} />}
        sub="Longest since last drawn. The % is how often a wait this long happens by chance. Tap one to play it.">
        <View>
          {due.s.overdue.slice(0, dueN).map((n, i) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, play this number`} onPress={() => setPlay(n)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.6 : 1 })}>
              <NumBall n={n} size={34} />
              <View style={{ flex: 1 }}><T bold size={13}>{MARKS[n]}</T><T mute size={11}>{due.s.count[n]} times in this range</T></View>
              <View style={{ alignItems: 'flex-end' }}>
                <T bold size={14}>{sinceText(due.s, n)}</T>
                <T mute size={11}>{due.s.since(n) === Infinity ? '' : `${gapChance(due.s, n) < 0.1 ? '<0.1' : gapChance(due.s, n).toFixed(1)}% chance`}</T>
              </View>
              <Ionicons name="add-circle" size={20} color={c.blue2} />
            </Pressable>
          ))}
        </View>
        {more(dueN, setDueN)}
      </Collapsible>

      <Collapsible title="All 36 numbers" open={false} right={<RangeButton value={numR} onChange={setNumR} />}
        sub="How often each number has played. Tap one for its history.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}, drawn ${nums.s.count[n]} times`} onPress={() => setSel(n)}
              style={{ width: '15.3%', alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: sel === n ? c.blue2 : c.line, backgroundColor: sel === n ? c.chip : c.card }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: c.ink }}>{n}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: c.mute }}>{fmtPct(pct(nums.s, n))}</Text>
            </Pressable>))}
        </View>
      </Collapsible>

      <DrawHistory collapsible title="Latest draws" sub="Every result, newest first. Tap the calendar to find a day or a month." draws={all} />

      <Collapsible small tip="odds" title="Draw totals" open={false} sub="How many draws these stats are built from.">
        <Stats>
          <Stat value={all.length.toLocaleString('en-US')} label="Draws" />
          <Stat value={all.length ? fmtDate(all[0].d) : '-'} label="First" />
          <Stat value={all.length ? fmtDate(all[all.length - 1].d) : '-'} label="Latest" />
        </Stats>
        <Row gap={6}>{DRAW_NAMES.map((n, k) => <Chip key={n} label={`${n}: ${byTime[k]}`} />)}</Row>
        <T mute size={12.5}>Every draw is independent: each number always has the same 1 in 36 chance.</T>
      </Collapsible>

      <Collapsible small title="Ball types" open={false} sub="How often each kind of ball has come with the winning number.">
        <Row gap={10}>{(['W', 'GB', 'MB', 'MU', 'MX', 'BB'] as const).map((k) => <BallTag key={k} k={k} count={everything.balls[k]} />)}</Row>
        <T mute size={12.5}>A draw with no balls listed counts as a white ball. Draws whose balls are unknown are left out.</T>
      </Collapsible>

      {/* Tapping a number in "All 36 numbers" opens its details on top of the page. */}
      <Modal visible={sel !== null} transparent animationType="fade" onRequestClose={() => setSel(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(5,10,30,0.55)', justifyContent: 'center', padding: 20 }} onPress={() => setSel(null)}>
          {sel !== null && (
            <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderRadius: 22, padding: 20, maxWidth: 440, width: '100%', alignSelf: 'center', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <NumBall n={sel} yellow />
                <View style={{ flex: 1 }}><T bold size={18}>{MARKS[sel]}</T><T mute size={12.5}>{rangeLabel(numR)}</T></View>
                <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setSel(null)} hitSlop={10}
                  style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.chip }}>
                  <Ionicons name="close" size={20} color={c.ink} />
                </Pressable>
              </View>
              <KV k="Drawn" v={`${nums.s.count[sel]} times (${fmtPct(pct(nums.s, sel))} of draws, average ${fmtPct(AVG)})`} />
              <KV k="Last drawn" v={selLast ? `${fmtDate(selLast.d)}, ${DRAW_NAMES[selLast.t]}` : 'Not in this range'} />
              <KV k="Draws since" v={sinceText(nums.s, sel)} />
              <KV k="With Mega Ball / Ultra / Xtreme / Bonus" v={`${nums.s.withMega[sel].MB} / ${nums.s.withMega[sel].MU} / ${nums.s.withMega[sel].MX} / ${nums.s.withMega[sel].BB}`} />
              <View style={{ flexDirection: 'row', marginTop: 12 }}><Button icon="add" label={`Play ${sel}`} onPress={() => { const n = sel; setSel(null); setPlay(n); }} /></View>
            </Pressable>
          )}
        </Pressable>
      </Modal>

      <PlayNumberSheet n={play} onClose={() => setPlay(null)}
        lines={play === null ? [] : [`Drawn ${everything.count[play]} times (${fmtPct(pct(everything, play))} of all draws)`, everything.since(play) === Infinity ? 'Not drawn yet' : `Last drawn ${everything.since(play)} draws ago`]} />
    </Screen>
  );
}

// Play Whe has the full screen; the other NLCB games get their own version of it.
export default function StatsScreenSwitch() {
  const game = useStore((s) => s.game);
  return game === 'playwhe' ? <PlayWheStatsScreen /> : <GameStats />;
}
