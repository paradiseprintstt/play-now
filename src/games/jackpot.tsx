// Lotto Plus jackpot: the current jackpot, a roadmap of past jackpots, and the last win on record.
// Jackpots come from the NLCB results page ("Next Estimated Jackpot", saved with each draw by the updater),
// so they are only known from mid-December 2026 on. A win is spotted when the jackpot drops back.
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen, T } from '@/components/ui';
import { useColors, fonts } from '@/lib/theme';
import { useStore } from '@/lib/store';
import { fmtDate } from '@/lib/playwhe';
import { GAMES, WEEKDAYS, clock, nextGameDraw } from '@/games/config';
import type { GameDraw } from '@/lib/games-parser';
import { GBall, Heading } from '@/games/screens';

/** Wins confirmed from NLCB news releases. Add newer ones here; wins the app spots itself are added on top. */
export const CONFIRMED_WINS: { d: string; amount: number; n: number[]; pb: number; source: string }[] = [
  { d: '2025-12-31', amount: 6_444_024.06, n: [16, 20, 29, 31, 34], pb: 7, source: 'NLCB release, Newsday 1 Jan 2026' },
];

const GOLD = '#E8B21B', GOLD_DARK = '#9A6B00';
const OFFSETS = [0, -50, -70, -50, 0, 50, 70, 50];

/** "16.2 MILLION" → 16200000 */
export function parseJackpot(s?: string) {
  if (!s) return undefined;
  const m = /([\d.,]+)\s*(MILLION|M)?/i.exec(s);
  if (!m) return undefined;
  const v = parseFloat(m[1].replace(/,/g, ''));
  return Number.isFinite(v) ? Math.round(m[2] ? v * 1e6 : v) : undefined;
}

export function money(v: number, exact = false) {
  if (exact) return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (v >= 1e6) return `$${(v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1)}M`;
  return '$' + v.toLocaleString('en-US');
}

type Step = { x: GameDraw; played?: number; won: boolean };

export function useJackpot() {
  const draws = useStore((s) => s.games.lottoplus) ?? [];
  const sorted = [...draws].sort((a, b) => (a.d < b.d ? -1 : 1));
  // The jackpot printed after a draw is what the NEXT draw plays for.
  const steps: Step[] = sorted.map((x, i) => {
    const played = parseJackpot(sorted[i - 1]?.jackpot);
    const after = parseJackpot(x.jackpot);
    return { x, played, won: played !== undefined && after !== undefined && after < played };
  });
  const last = sorted[sorted.length - 1];
  const current = parseJackpot(last?.jackpot);
  // Growth per draw, from the last two known jackpots with no win between them.
  const known = steps.filter((s) => s.played !== undefined && parseJackpot(s.x.jackpot) !== undefined && !s.won);
  const lastStep = known[known.length - 1];
  const growth = lastStep ? parseJackpot(lastStep.x.jackpot)! - lastStep.played! : undefined;
  const spotted = steps.filter((s) => s.won).map((s) => ({ d: s.x.d, amount: s.played!, n: s.x.n, pb: s.x.pb ?? 0, source: 'Jackpot reset after this draw' }));
  const wins = [...CONFIRMED_WINS, ...spotted].sort((a, b) => (a.d < b.d ? -1 : 1));
  return { steps, current, growth: growth && growth > 0 ? growth : undefined, lastWin: wins[wins.length - 1], drawsSinceWin: sorted.filter((x) => x.d > (wins[wins.length - 1]?.d ?? '')).length };
}

function nextDrawLabel() {
  const g = GAMES.find((x) => x.key === 'lottoplus')!;
  const nd = nextGameDraw(g);
  const day = nd.days === 0 ? 'Tonight' : nd.days === 1 ? 'Tomorrow' : WEEKDAYS[nd.weekday];
  return `${day}, ${clock(g.times[nd.slot])}`;
}

/** Small gold "Jackpot $16.2M" pill for the top bar. */
export function JackpotPill() {
  const { current } = useJackpot();
  if (!current) return null;
  return (
    <View accessibilityLabel={`Current jackpot ${money(current)}`} style={{ backgroundColor: GOLD, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: GOLD_DARK }}>
      <Text style={{ color: '#3B2A00', fontFamily: fonts.bodyBold, fontSize: 9, letterSpacing: 0.8 }}>JACKPOT</Text>
      <Text style={{ color: '#2A1D00', fontFamily: fonts.display, fontSize: 15, marginTop: -1 }}>{money(current)}</Text>
    </View>
  );
}

function Tile({ size, bg, edge, icon, label, dashed, ink = '#fff' }: { size: number; bg: string; edge: string; icon?: keyof typeof Ionicons.glyphMap; label?: string; dashed?: boolean; ink?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderBottomWidth: dashed ? 2 : 6, borderBottomColor: edge, borderWidth: dashed ? 2 : 0, borderColor: edge, borderStyle: dashed ? 'dashed' : 'solid', alignItems: 'center', justifyContent: 'center' }}>
      {icon ? <Ionicons name={icon} size={size * 0.4} color={ink} /> : null}
      {label ? <Text style={{ color: ink, fontFamily: fonts.display, fontSize: size * 0.2 }}>{label}</Text> : null}
    </View>
  );
}

function Caption({ title, lines, color }: { title: string; lines: string[]; color?: string }) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', maxWidth: 260 }}>
      <Text style={{ color: color ?? c.ink, fontFamily: fonts.bodyBold, fontSize: 15, textAlign: 'center' }}>{title}</Text>
      {lines.map((l, i) => <T key={i} mute size={12.5} style={{ textAlign: 'center' }}>{l}</T>)}
    </View>
  );
}

const Balls = ({ n, pb }: { n: number[]; pb?: number }) => (
  <View style={{ flexDirection: 'row', gap: 4, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
    {n.map((v, i) => <GBall key={i} n={v} size={26} />)}
    {pb ? <GBall n={pb} extra size={26} /> : null}
  </View>
);

/** Takes the Calc tab's place for Lotto Plus. */
export function JackpotRoadmap() {
  const c = useColors();
  const { steps, current, growth, lastWin, drawsSinceWin } = useJackpot();
  const recent = [...steps].reverse().filter((s) => s.played !== undefined).slice(0, 8);
  let row = 0;
  const off = () => OFFSETS[row++ % OFFSETS.length];
  return (
    <Screen>
      <Heading kicker="Lotto Plus" title="Jackpot road" />

      <View style={{ backgroundColor: c.blue, borderRadius: 20, padding: 16, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.2)' }}>
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>CURRENT JACKPOT</Text>
        <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 38, letterSpacing: -1 }}>{current ? money(current) : '—'}</Text>
        <Text style={{ color: '#fff', fontFamily: fonts.body, fontSize: 13 }}>Next draw {nextDrawLabel()}. Estimated by NLCB, tax may apply.</Text>
      </View>

      <View style={{ alignItems: 'center', gap: 16, paddingVertical: 8 }}>
        {/* What it could grow to */}
        <View style={{ alignItems: 'center', gap: 6, transform: [{ translateX: off() }] }}>
          <Tile size={64} bg={c.card} edge={c.line} icon="trending-up" ink={c.mute} dashed />
          <Caption title={current && growth ? `About ${money(current + growth)}` : 'Next possible jackpot'}
            lines={current && growth ? ['If no one wins the next draw,', `based on the last rise of ${money(growth)}. A guide only.`] : ['Shows once two draws in a row have a jackpot saved.']} />
        </View>

        {/* Now */}
        <View style={{ alignItems: 'center', gap: 6, transform: [{ translateX: off() }] }}>
          <Tile size={86} bg={c.blue} edge="rgba(0,0,0,0.3)" label={current ? money(current) : '?'} ink="#fff" />
          <Caption title="Up for grabs now" lines={[`Next draw ${nextDrawLabel()}`]} />
        </View>

        {/* Past draws, newest first */}
        {recent.map((s) => (
          <View key={s.x.d} style={{ alignItems: 'center', gap: 6, transform: [{ translateX: off() }] }}>
            <Tile size={66} bg={s.won ? GOLD : c.blue2} edge={s.won ? GOLD_DARK : 'rgba(0,0,0,0.25)'} icon={s.won ? 'trophy' : 'refresh'} ink={s.won ? '#2A1D00' : '#fff'} />
            <Caption title={`${fmtDate(s.x.d)} · ${money(s.played!)}`} lines={[s.won ? 'Won!' : 'Not won, rolled over']} />
            <Balls n={s.x.n} pb={s.x.pb} />
          </View>
        ))}

        {/* Gold: last win on record */}
        {lastWin && (
          <>
            {drawsSinceWin > recent.length && (
              <View style={{ alignItems: 'center', gap: 2 }}>
                <Text style={{ color: c.mute, fontSize: 18, letterSpacing: 4 }}>⋮</Text>
                <T mute size={12.5} style={{ textAlign: 'center' }}>More draws in between. The app saves each jackpot from 16 Dec 2026 on, so this road grows with every draw.</T>
              </View>
            )}
            <View style={{ alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: 22, padding: 16, borderWidth: 2, borderColor: GOLD, alignSelf: 'stretch' }}>
              <Tile size={92} bg={GOLD} edge={GOLD_DARK} icon="trophy" ink="#2A1D00" />
              <Text style={{ color: GOLD_DARK, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.8 }}>LAST WIN ON RECORD</Text>
              <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 26 }}>{money(lastWin.amount, true)}</Text>
              <T bold>{fmtDate(lastWin.d)} {lastWin.d.slice(0, 4)}</T>
              <Balls n={lastWin.n} pb={lastWin.pb} />
              <T mute size={12} style={{ textAlign: 'center' }}>Source: {lastWin.source}. A later win the app hasn't seen is possible; new wins are added when the jackpot resets.</T>
            </View>
          </>
        )}
      </View>
      <T mute size={12}>Jackpot figures are NLCB estimates, as shown on the results page after each draw.</T>
    </Screen>
  );
}
