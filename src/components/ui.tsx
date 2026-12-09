import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { BALL_COLORS, fonts, useColors } from '@/lib/theme';
import { DRAW_CLOCK, DRAW_NAMES, type Draw, codes, fmtCountdown, nextDraw, entries, slips } from '@/lib/playwhe';
import { useDraws, useStore } from '@/lib/store';

export const tap = () => Haptics.selectionAsync().catch(() => {});

/** Blue top bar with the brand, the My tickets button and the next-draw countdown. */
export function TopBar() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const pending = slips(entries(tickets, map)).filter((s) => s.status === 'pending').length;
  return (
    <View style={{ backgroundColor: c.blue, paddingTop: insets.top + 8 }}>
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <View style={[styles.logo, { backgroundColor: c.yellow }]}><Text style={[styles.logoText, { color: c.blue }]}>P</Text></View>
          <View>
            <Text style={styles.brandTitle}>Play Now</Text>
            <Text style={styles.brandSub}>Play Whe stats and tickets</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`My tickets, ${pending} pending`} onPress={() => { tap(); router.push('/my-tickets'); }}
          style={({ pressed }) => [styles.cart, { backgroundColor: c.yellow, opacity: pressed ? 0.8 : 1 }]}>
          <Ionicons name="cart" size={18} color={c.onYellow} />
          <Text style={[styles.cartText, { color: c.onYellow }]}>My tickets</Text>
          {pending > 0 && <View style={[styles.badge, { backgroundColor: c.blue }]}><Text style={styles.badgeText}>{pending}</Text></View>}
        </Pressable>
      </View>
      <Countdown />
    </View>
  );
}

export function Countdown() {
  const c = useColors();
  const [, force] = useState(0);
  useEffect(() => { const id = setInterval(() => force((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  const nd = nextDraw();
  return (
    <View style={[styles.countdown, { backgroundColor: c.blue2, borderBottomColor: c.yellow }]} accessibilityRole="timer">
      <View style={{ flex: 1 }}>
        <Text style={styles.cdLabel}>Next draw: {DRAW_NAMES[nd.time]} {DRAW_CLOCK[nd.time]}{nd.tomorrow ? ' tomorrow' : ''}</Text>
        <Text style={styles.cdSub}>Trinidad time</Text>
      </View>
      <Text style={[styles.cdTime, { color: c.yellow }]}>{fmtCountdown(nd.secs)}</Text>
    </View>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
}

export function Card({ title, sub, children, style, accent }: { title?: string; sub?: string; children?: ReactNode; style?: ViewStyle; accent?: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line }, accent && { borderLeftWidth: 6, borderLeftColor: c.yellow }, style]}>
      {title ? <Text style={[styles.h2, { color: c.ink }]}>{title}</Text> : null}
      {sub ? <Text style={[styles.sub, { color: c.mute }]}>{sub}</Text> : null}
      {children}
    </View>
  );
}

export function T({ children, mute, bold, size = 15, color, style }: { children: ReactNode; mute?: boolean; bold?: boolean; size?: number; color?: string; style?: object }) {
  const c = useColors();
  return <Text style={[{ color: color ?? (mute ? c.mute : c.ink), fontFamily: bold ? fonts.bodyBold : fonts.body, fontSize: size }, style]}>{children}</Text>;
}

export function H3({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[styles.h3, { color: c.mute }]}>{children}</Text>;
}

export function Button({ label, onPress, kind = 'primary', small, disabled, icon }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'blue' | 'danger'; small?: boolean; disabled?: boolean; icon?: keyof typeof Ionicons.glyphMap }) {
  const c = useColors();
  const bg = { primary: c.yellow, ghost: c.chip, blue: c.blue2, danger: 'transparent' }[kind];
  const fg = { primary: c.onYellow, ghost: c.ink, blue: '#fff', danger: c.red }[kind];
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [styles.btn, small && styles.btnSm, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, kind === 'danger' && { borderWidth: 1.5, borderColor: c.red }]}>
      {icon && <Ionicons name={icon} size={small ? 15 : 18} color={fg} />}
      <Text style={{ color: fg, fontFamily: fonts.bodyBold, fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress && (() => { tap(); onPress(); })}
      style={[styles.chip, { borderColor: on ? c.blue2 : c.line, backgroundColor: on ? c.blue2 : c.bg }]}>
      <Text style={{ color: on ? '#fff' : c.ink, fontFamily: fonts.bodyBold, fontSize: 14 }}>{label}</Text>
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
    style={[styles.input, { backgroundColor: c.bg, borderColor: c.line, color: c.ink }, props.multiline && { minHeight: 110, textAlignVertical: 'top', fontSize: 13 }, props.style]} />;
}

/** Round number ball. */
export function NumBall({ n, size = 40, yellow }: { n: number; size?: number; yellow?: boolean }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: yellow ? c.yellow : c.blue, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,0.18)' }}>
      <Text style={{ color: yellow ? c.onYellow : '#fff', fontFamily: fonts.display, fontSize: size * 0.42 }}>{n}</Text>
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

export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  const c = useColors();
  return (
    <View style={[styles.stat, { backgroundColor: c.chip }]}>
      <Text style={{ color: color ?? c.ink, fontFamily: fonts.display, fontSize: 19 }} numberOfLines={2}>{value}</Text>
      <Text style={{ color: c.mute, fontFamily: fonts.bodyBold, fontSize: 12 }}>{label}</Text>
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
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: fonts.display, fontSize: 18 },
  brandTitle: { color: '#fff', fontFamily: fonts.display, fontSize: 22 },
  brandSub: { color: '#C9D6F7', fontFamily: fonts.body, fontSize: 11 },
  cart: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  cartText: { fontFamily: fonts.bodyBold, fontSize: 14 },
  badge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 11 },
  countdown: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 3 },
  cdLabel: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 14 },
  cdSub: { color: '#DCE6FF', fontFamily: fonts.body, fontSize: 11 },
  cdTime: { fontFamily: fonts.display, fontSize: 19, fontVariant: ['tabular-nums'] },
  card: { borderWidth: 1, borderRadius: 18, padding: 16 },
  h2: { fontFamily: fonts.display, fontSize: 20, marginBottom: 2 },
  h3: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', marginTop: 14, marginBottom: 6 },
  sub: { fontFamily: fonts.body, fontSize: 14, marginBottom: 10 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16 },
  btnSm: { paddingVertical: 7, paddingHorizontal: 11, borderRadius: 10 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 13 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' },
  input: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, fontFamily: fonts.bodyBold, fontSize: 15 },
  ball: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9, borderWidth: 1.5 },
  ballDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stat: { flex: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  pill: { borderWidth: 1.5, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 9 },
  kv: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
});
