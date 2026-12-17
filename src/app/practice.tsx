// Practice draw: a pretend Play Whe draw with play coins, for passing the time between real draws.
// No real money. Numbers are drawn at random, and the Mega balls come up about as often as they do in real draws.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Sheet } from '@/components/Sheet';
import { MoroSays } from '@/components/Moro';
import { Button, Chip, NumBall, T, tap } from '@/components/ui';
import { DEFAULT_MULT, MARKS, MEGA_NAMES, megasOf, money } from '@/lib/playwhe';
import { useDraws } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

type MegaPick = 'none' | 'MB' | 'MU' | 'MX';
type Round = { pick: number; drawn: number; megas: string[]; change: number };
type Saved = { coins: number; rounds: number; wins: number; best: number };
const KEY = 'playnow.practice';
const START = 1000;
const STAKES = [5, 10, 25, 50];

export default function Practice() {
  const c = useColors();
  const { all } = useDraws();
  const [saved, setSaved] = useState<Saved>({ coins: START, rounds: 0, wins: 0, best: 0 });
  const [pick, setPick] = useState<number | null>(null);
  const [stake, setStake] = useState(10);
  const [mega, setMega] = useState<MegaPick>('none');
  const [spinning, setSpinning] = useState(false);
  const [shown, setShown] = useState<number | null>(null);
  const [last, setLast] = useState<Round | null>(null);
  const [history, setHistory] = useState<Round[]>([]);
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => { AsyncStorage.getItem(KEY).then((s) => { if (s) setSaved({ ...saved, ...JSON.parse(s) }); }).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const store = (s: Saved) => { setSaved(s); AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); };

  // How often each Mega ball came up in the last 2,000 real draws.
  const recent = all.slice(-2000).filter((x) => x.c !== '??');
  const rate = (k: 'MB' | 'MU' | 'MX') => recent.length ? recent.filter((x) => megasOf(x).includes(k)).length / recent.length : 0.1;

  const cost = stake + (mega === 'none' ? 0 : stake);
  const canPlay = pick !== null && !spinning && saved.coins >= cost;

  const draw = () => {
    if (!canPlay || pick === null) return;
    tap(); setSpinning(true); setLast(null);
    const drawn = 1 + Math.floor(Math.random() * 36);
    const megas = (['MB', 'MU', 'MX'] as const).filter((k) => Math.random() < rate(k));
    // Numbers flick past, slowing down, then the ball lands.
    let delay = 45, ticks = 0;
    const step = () => {
      ticks++;
      setShown(1 + Math.floor(Math.random() * 36));
      if (ticks < 22) { delay *= 1.1; setTimeout(step, delay); return; }
      setShown(drawn);
      pop.setValue(0.6);
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
      let won = 0;
      if (drawn === pick) {
        won = stake * DEFAULT_MULT.N;
        if (mega !== 'none' && megas.includes(mega)) won += stake * DEFAULT_MULT[mega];
      }
      const change = won - cost;
      const r: Round = { pick, drawn, megas, change };
      setLast(r); setHistory((h) => [r, ...h].slice(0, 6)); setSpinning(false);
      store({ coins: saved.coins + change, rounds: saved.rounds + 1, wins: saved.wins + (won ? 1 : 0), best: Math.max(saved.best, won) });
    };
    setTimeout(step, delay);
  };

  const won = last && last.change > 0;
  return (
    <Sheet title="Practice draw">
      <View style={{ backgroundColor: c.blue, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.2)' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>PLAY COINS</Text>
          <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 32 }}>{saved.coins.toLocaleString('en-US')}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <T size={12.5} color="#fff">{saved.rounds} {saved.rounds === 1 ? 'draw' : 'draws'} · {saved.wins} {saved.wins === 1 ? 'win' : 'wins'}</T>
          {saved.best > 0 && <T size={12.5} color="#fff">Best win {saved.best.toLocaleString('en-US')}</T>}
        </View>
      </View>

      <MoroSays pose={spinning ? 'think' : won ? 'cheer' : last ? 'shrug' : 'point'} motion={won ? 'cheer' : 'idle'} size={84}>
        {spinning ? 'Here it comes…'
          : won ? `${last!.drawn} ${MARKS[last!.drawn]}! You won ${last!.change.toLocaleString('en-US')} coins.`
          : last ? `${last.drawn} ${MARKS[last.drawn]} came. Not this time. Real draws are just as random.`
          : 'Pick a mark, choose your coins, then tap Draw. Pretend coins only.'}
      </MoroSays>

      {/* The ball */}
      <View style={{ alignItems: 'center', paddingVertical: 6 }}>
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          {shown ? <NumBall n={shown} size={96} /> : (
            <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.mute, fontFamily: fonts.display, fontSize: 34 }}>?</Text>
            </View>
          )}
        </Animated.View>
        {last && !spinning && (
          <T bold style={{ marginTop: 6 }}>{last.megas.length ? last.megas.map((k) => MEGA_NAMES[k as 'MB']).join(', ') : 'White ball'}</T>
        )}
      </View>

      <T bold size={13}>Your mark{pick ? `: ${pick} ${MARKS[pick]}` : ''}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
          <Pressable key={n} onPress={() => { tap(); setPick(n); }} accessibilityLabel={`${n} ${MARKS[n]}`}
            style={{ borderRadius: 22, borderWidth: 3, borderColor: pick === n ? c.yellow : 'transparent' }}>
            <NumBall n={n} size={38} />
          </Pressable>
        ))}
      </View>

      <T bold size={13}>Coins on the number</T>
      <View style={{ flexDirection: 'row', gap: 6 }}>{STAKES.map((s) => <Chip key={s} label={String(s)} on={stake === s} onPress={() => setStake(s)} />)}</View>
      <T bold size={13}>Mega ball (same coins again)</T>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {(['none', 'MB', 'MU', 'MX'] as MegaPick[]).map((k) => <Chip key={k} label={k === 'none' ? 'None' : MEGA_NAMES[k]} on={mega === k} onPress={() => setMega(k)} />)}
      </View>
      <T mute size={12.5}>Costs {cost} coins. Pays {stake * DEFAULT_MULT.N} if your mark comes{mega !== 'none' ? `, plus ${stake * DEFAULT_MULT[mega]} with the ${MEGA_NAMES[mega]}` : ''}.</T>

      {saved.coins < cost ? (
        <Button icon="refresh" label={`Start again with ${START} coins`} onPress={() => store({ coins: START, rounds: 0, wins: 0, best: saved.best })} />
      ) : (
        <Button icon="sparkles" label={spinning ? 'Drawing…' : pick ? 'Draw!' : 'Pick a mark first'} disabled={!canPlay} onPress={draw} />
      )}

      {history.length > 0 && (
        <View style={{ gap: 4 }}>
          <T bold size={13}>This session</T>
          {history.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <NumBall n={r.drawn} size={26} />
              <T size={13} style={{ flex: 1 }}>You picked {r.pick}</T>
              <T bold size={13} color={r.change > 0 ? c.green : c.mute}>{r.change > 0 ? '+' : ''}{r.change}</T>
            </View>
          ))}
        </View>
      )}
      <T mute size={12}>Just for fun: play coins have no value and can't be cashed. Practice results don't say anything about real draws. Real prizes use the same 26:1 and Mega multipliers ({money(DEFAULT_MULT.MB)}, {money(DEFAULT_MULT.MU)}, {money(DEFAULT_MULT.MX)} per $1).</T>
    </Sheet>
  );
}
