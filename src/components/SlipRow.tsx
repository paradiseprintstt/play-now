import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { DRAW_NAMES, type Slip, fmtDate, money, pad2 } from '@/lib/playwhe';
import { useColors } from '@/lib/theme';
import { NumBall, T } from './ui';

/** One slip at a glance: its numbers and draw. Green when it won, red when it lost. */
export function SlipRow({ s }: { s: Slip }) {
  const c = useColors();
  const col = s.status === 'won' ? c.green : s.status === 'lost' ? c.red : c.ink;
  const shown = s.nums.slice(0, 4);
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/ticket/[key]', params: { key: s.key } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.chip : c.card })}>
      <View style={{ flexDirection: 'row', marginRight: shown.length > 1 ? 6 : 0 }}>
        {shown.map((n, i) => <View key={n} style={{ marginLeft: i ? -14 : 0 }}><NumBall n={n} size={38} yellow={s.status !== 'pending'} /></View>)}
      </View>
      <View style={{ flex: 1 }}>
        <T bold color={col}>{s.nums.length === 1 ? `Number ${s.nums[0]}` : s.nums.map(pad2).join(', ')}</T>
        <T mute size={13}>{fmtDate(s.date)} · {DRAW_NAMES[s.time]}{s.nums.length > 1 ? ` · ${s.nums.length} numbers` : ''}</T>
      </View>
      <T bold color={col}>{s.status === 'won' ? money(s.won) : s.status === 'lost' ? 'Lost' : 'Pending'}</T>
    </Pressable>
  );
}
