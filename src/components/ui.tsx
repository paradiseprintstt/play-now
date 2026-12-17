import { JackpotPill } from '@/games/jackpot';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type GestureResponderEvent, type TextInputProps, type ViewProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { BALL_COLORS, fonts, useColors } from '@/lib/theme';
import { DRAW_CLOCK, DRAW_NAMES, type Draw, codes, fmtCountdown, fmtCountdownShort, nextDraw, entries, slips } from '@/lib/playwhe';
import { actions, syncDraws, useDraws, useStore } from '@/lib/store';
import { gameOf, nextGameDraw } from '@/games/config';
import { GameMenu } from './GameMenu';
import { useTabSwipe } from './useTabSwipe';
import { InfoTip } from './InfoTip';
import type { TipKey } from '@/lib/learn';

export const tap = () => Haptics.selectionAsync().catch(() => {});

/** Light top bar: brand, a compact next-draw countdown, a light/dark switch and My tickets. */
export function TopBar() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const tickets = useStore((s) => s.tickets);
  const gameKey = useStore((s) => s.game);
  const game = gameOf(gameKey);
  const [menu, setMenu] = useState(false);
  const { map } = useDraws();
  const pending = slips(entries(tickets, map)).filter((s) => s.status === 'pending').length;
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  const secs = gameKey === 'playwhe' ? nextDraw().secs : nextGameDraw(game).secs;
  return (
    <View style={{ backgroundColor: c.bg, paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {/* Tap the logo (or the menu lines) to open the games menu. */}
      <Pressable accessibilityRole="button" accessibilityLabel={`Games menu. Now showing ${game.name}`} onPress={() => { tap(); setMenu(true); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
        <Ionicons name="menu" size={22} color={c.ink} />
        <View style={[styles.logo, { backgroundColor: c.yellow }]}><Text style={[styles.logoText, { color: c.onYellow }]}>{gameKey === 'playwhe' ? 'P' : game.icon}</Text></View>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={[styles.brandTitle, { color: c.ink }]} numberOfLines={1}>{gameKey === 'playwhe' ? 'Play Now' : game.name}</Text>
        <Text numberOfLines={1} style={{ color: c.mute, fontFamily: fonts.body, fontSize: 12, fontVariant: ['tabular-nums'] }} accessibilityRole="timer">
          Next draw in {fmtCountdownShort(secs)}
        </Text>
      </View>
      {gameKey === 'lottoplus' && <JackpotPill />}
      <Pressable accessibilityRole="button" accessibilityLabel={c.dark ? 'Switch to light mode' : 'Switch to dark mode'}
        onPress={() => { tap(); actions.setTheme(c.dark ? 'light' : 'dark'); }}
        style={({ pressed }) => [styles.iconBtn, { borderColor: c.line, backgroundColor: pressed ? c.chip : c.card }]}>
        <Ionicons name={c.dark ? 'sunny' : 'moon'} size={17} color={c.ink} />
      </Pressable>
      {gameKey === 'playwhe' && (
        <Pressable accessibilityRole="button" accessibilityLabel={`My tickets, ${pending} pending`} onPress={() => { tap(); router.push('/my-tickets'); }}
          style={({ pressed }) => [styles.cart, { borderColor: c.line, backgroundColor: pressed ? c.chip : c.card }]}>
          <Text style={[styles.cartText, { color: c.ink }]}>My tickets</Text>
          {pending > 0 && <View style={[styles.badge, { backgroundColor: '#E31E24' }]}><Text style={styles.badgeText}>{pending}</Text></View>}
        </Pressable>
      )}
      <GameMenu open={menu} onClose={() => setMenu(false)} />
    </View>
  );
}

/** Big next-draw card for the Today screen. */
export function NextDrawCard() {
  const c = useColors();
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  const nd = nextDraw();
  return (
    <View style={{ backgroundColor: c.blue, borderRadius: 20, paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityRole="timer">
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#BFD0F5', fontFamily: fonts.body, fontSize: 12 }}>Next draw{nd.tomorrow ? ', tomorrow' : ''}</Text>
        <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 16, marginTop: 2 }}>{DRAW_NAMES[nd.time]} · {DRAW_CLOCK[nd.time]}</Text>
      </View>
      <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.5, fontVariant: ['tabular-nums'] }}>{fmtCountdown(nd.secs)}</Text>
    </View>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const c = useColors();
  const swipe = useTabSwipe();
  // Pull down from the top of the page to check for new results (like reloading).
  const [refreshing, setRefreshing] = useState(false);
  const pull = useRef(new Animated.Value(0)).current;
  const top = useRef(0), startY = useRef<number | null>(null), dist = useRef(0);
  const refresh = async () => {
    setRefreshing(true); tap();
    Animated.timing(pull, { toValue: 60, duration: 120, useNativeDriver: false }).start();
    await syncDraws();
    setRefreshing(false);
    Animated.timing(pull, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };
  const web = Platform.OS === 'web';
  const touch: Partial<ViewProps> = web ? {
    onTouchStart: (e: GestureResponderEvent) => { swipe.onTouchStart(e as never); startY.current = top.current <= 0 ? e.nativeEvent.touches[0]?.pageY ?? null : null; dist.current = 0; },
    onTouchMove: (e: GestureResponderEvent) => {
      if (startY.current === null || refreshing) return;
      dist.current = Math.max(0, (e.nativeEvent.touches[0]?.pageY ?? 0) - startY.current);
      pull.setValue(Math.min(90, dist.current * 0.5));
    },
    onTouchEnd: (e: GestureResponderEvent) => {
      swipe.onTouchEnd(e as never);
      if (startY.current === null) return;
      startY.current = null;
      if (dist.current > 130 && !refreshing) refresh();
      else Animated.timing(pull, { toValue: 0, duration: 160, useNativeDriver: false }).start();
    },
  } : { onTouchStart: swipe.onTouchStart as never, onTouchEnd: swipe.onTouchEnd as never };
  const spin = pull.interpolate({ inputRange: [0, 90], outputRange: ['0deg', '320deg'] });
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }} {...touch}>
      <TopBar />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 70, alignItems: 'center', zIndex: 5,
        opacity: pull.interpolate({ inputRange: [0, 30, 60], outputRange: [0, 0.6, 1] }), transform: [{ translateY: pull }] }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8 }}>
          {refreshing ? <ActivityIndicator color={c.blue2} /> : <Animated.View style={{ transform: [{ rotate: spin }] }}><Ionicons name="refresh" size={20} color={c.blue2} /></Animated.View>}
        </View>
      </Animated.View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 120, gap: 14 }} keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32} onScroll={(e) => { top.current = e.nativeEvent.contentOffset.y; }}
        refreshControl={web ? undefined : <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.blue2} />}>
        {children}
      </ScrollView>
    </View>
  );
}

export function Card({ title, sub, children, style, accent, tip }: { title?: string; sub?: string; children?: ReactNode; style?: ViewStyle; accent?: boolean; tip?: TipKey }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, shadowColor: '#0B1B3D', shadowOpacity: c.dark ? 0 : 0.07, borderColor: c.dark ? c.line : 'transparent' }, accent && { borderTopWidth: 4, borderTopColor: c.yellow }, style]}>
      {title ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={[styles.h2, { color: c.ink }]}>{title}</Text>{tip ? <InfoTip k={tip} /> : null}</View> : null}
      {sub ? <Text style={[styles.sub, { color: c.mute }]}>{sub}</Text> : null}
      {children}
    </View>
  );
}

export function T({ children, mute, bold, size = 15, color, style }: { children: ReactNode; mute?: boolean; bold?: boolean; size?: number; color?: string; style?: object }) {
  const c = useColors();
  return <Text style={[{ color: color ?? (mute ? c.mute : c.ink), fontFamily: bold ? fonts.bodyBold : fonts.body, fontSize: size }, style]}>{children}</Text>;
}

export function H3({ children, tip }: { children: ReactNode; tip?: TipKey }) {
  const c = useColors();
  if (tip) return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={[styles.h3, { color: c.mute }]}>{children}</Text><View style={{ marginTop: 8 }}><InfoTip k={tip} size={15} /></View></View>;
  return <Text style={[styles.h3, { color: c.mute }]}>{children}</Text>;
}

export function Button({ label, onPress, kind = 'primary', small, disabled, icon }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'blue' | 'danger'; small?: boolean; disabled?: boolean; icon?: keyof typeof Ionicons.glyphMap }) {
  const c = useColors();
  const bg = { primary: c.yellow, ghost: c.card, blue: c.navy, danger: 'transparent' }[kind];
  const fg = { primary: c.onYellow, ghost: c.ink, blue: '#fff', danger: c.red }[kind];
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [styles.btn, small && styles.btnSm, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, kind === 'danger' && { borderWidth: 1.5, borderColor: c.red }, kind === 'ghost' && { borderWidth: 1.5, borderColor: c.line }]}>
      {icon && <Ionicons name={icon} size={small ? 15 : 18} color={fg} />}
      <Text style={{ color: fg, fontFamily: fonts.bodyBold, fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress && (() => { tap(); onPress(); })}
      style={[styles.chip, { borderColor: on ? (c.dark ? c.yellow : c.navy) : c.line, backgroundColor: on ? (c.dark ? c.yellow : c.navy) : c.card }]}>
      <Text style={{ color: on ? (c.dark ? c.onYellow : '#fff') : c.ink, fontFamily: fonts.bodyBold, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export const Row = ({ children, gap = 10, style }: { children: ReactNode; gap?: number; style?: ViewStyle }) =>
  <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap, alignItems: 'flex-end' }, style]}>{children}</View>;

export function Field({ label, children, flex = 1 }: { label: string; children: ReactNode; flex?: number }) {
  const c = useColors();
  return (
    <View style={{ flex, minWidth: 120, gap: 5 }}>
      <Text style={[styles.label, { color: c.mute }]}>{label}</Text>
      {children}
    </View>
  );
}

export function Input(props: TextInputProps) {
  const c = useColors();
  return <TextInput placeholderTextColor={c.mute} {...props}
    style={[styles.input, { backgroundColor: c.card, borderColor: c.line, color: c.ink }, props.multiline && { minHeight: 110, textAlignVertical: 'top', fontSize: 13 }, props.style]} />;
}

/** Round number ball. */
export function NumBall({ n, size = 40, yellow }: { n: number; size?: number; yellow?: boolean }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: yellow ? c.yellow : c.navy, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: yellow ? c.onYellow : c.yellow, fontFamily: fonts.display, fontSize: size * 0.42 }}>{n}</Text>
    </View>
  );
}

/** One round ball with its code, e.g. a red MB or a white WB. With a label, shows the name and count beside it. */
export function BallTag({ k, count, label }: { k: string; count?: number; label?: boolean }) {
  const c = useColors();
  const code = k === 'W' ? 'WB' : k;
  const b = BALL_COLORS[code] ?? { bg: '#888', fg: '#fff', ring: '#666', label: k };
  const ball = (
    <View accessibilityLabel={b.label} style={[styles.ballDot, { backgroundColor: b.bg, borderColor: b.ring }]}>
      <Text style={{ color: b.fg, fontFamily: fonts.display, fontSize: 10, letterSpacing: -0.2 }}>{code}</Text>
    </View>
  );
  if (!label && count === undefined) return ball;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 6 }}>
      {ball}
      <Text style={{ color: c.ink, fontFamily: fonts.bodyBold, fontSize: 13 }}>{b.label}{count !== undefined ? ` ${count}` : ''}</Text>
    </View>
  );
}

/** The balls a draw came with, padded with white balls to three, like the results board. */
export function DrawBalls({ draw }: { draw: Draw }) {
  if (draw.c === '??') return <View style={[styles.ball, { borderColor: '#C9D2E8', borderStyle: 'dashed' }]}><Text style={{ color: '#7A86A6', fontFamily: fonts.bodyBold, fontSize: 12 }}>Balls unknown</Text></View>;
  const cs = codes(draw.c);
  const gold = cs.includes('GB');
  const megas = cs.filter((k) => k === 'MB' || k === 'MU' || k === 'MX' || k === 'BB');
  const balls = [...(gold ? ['GB'] : []), ...megas];
  while (balls.length < 3) balls.push('WB');
  return <View style={{ flexDirection: 'row', gap: 4 }}>{balls.map((k, i) => <BallTag key={i} k={k} />)}</View>;
}

export function Stat({ value, label, color, strong }: { value: string; label: string; color?: string; strong?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.stat, { backgroundColor: strong ? c.navy : c.chip }]}>
      <Text style={{ color: strong ? c.yellow : color ?? c.ink, fontFamily: fonts.display, fontSize: 19 }} numberOfLines={2}>{value}</Text>
      <Text style={{ color: strong ? '#AFC0E6' : c.mute, fontFamily: fonts.bodyBold, fontSize: 12 }}>{label}</Text>
    </View>
  );
}
export const Stats = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>{children}</View>;

export function Pill({ status, won }: { status: 'pending' | 'won' | 'lost'; won?: string }) {
  const c = useColors();
  const map = { won: [c.green, `Won ${won ?? ''}`], lost: [c.red, 'Lost'], pending: [c.mute, 'Pending'] } as const;
  const [col, text] = map[status];
  return <View style={[styles.pill, { borderColor: col }]}><Text style={{ color: col, fontFamily: fonts.bodyBold, fontSize: 12 }}>{text}</Text></View>;
}

export function KV({ k, v, vColor }: { k: string; v: ReactNode; vColor?: string }) {
  const c = useColors();
  return (
    <View style={[styles.kv, { borderBottomColor: c.line }]}>
      <T mute style={{ flex: 1 }}>{k}</T>
      {typeof v === 'string' ? <T bold color={vColor}>{v}</T> : v}
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: fonts.display, fontSize: 18 },
  brandTitle: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.3 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  cart: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1.5, paddingVertical: 8, paddingHorizontal: 12 },
  cartText: { fontFamily: fonts.bodyBold, fontSize: 13 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 11 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3, elevation: 1 },
  h2: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.3, marginBottom: 2 },
  h3: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 14, marginBottom: 6 },
  sub: { fontFamily: fonts.body, fontSize: 14, marginBottom: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  btnSm: { paddingVertical: 7, paddingHorizontal: 11, borderRadius: 10 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' },
  input: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, fontFamily: fonts.bodyBold, fontSize: 15 },
  ball: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9, borderWidth: 1.5 },
  ballDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12 },
  pill: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 9 },
  kv: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
});
