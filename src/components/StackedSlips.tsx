// Today's slips. Folded: the first slip with "cards" peeking out behind it when there are more.
// Open: every slip. Toggle with Show all / Hide.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Slip } from '@/lib/playwhe';
import { useColors } from '@/lib/theme';
import { SlipRow } from './SlipRow';
import { T, tap } from './ui';

export function StackedSlips({ slips }: { slips: Slip[] }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const more = slips.length - 1;
  if (open || more === 0) {
    return (
      <View style={{ gap: 8 }}>
        {slips.map((s) => <SlipRow key={s.key} s={s} />)}
        {more > 0 && <Pressable accessibilityRole="button" onPress={() => { tap(); setOpen(false); }} style={{ alignSelf: 'center', padding: 6 }}><T bold size={13} color={c.blue2}>Hide all ▲</T></Pressable>}
      </View>
    );
  }
  // Cards peeking out under the first slip show there are more.
  const ghost = (i: number) => ({ position: 'absolute' as const, left: 12 * i, right: 12 * i, bottom: -8 * i, height: 50, borderRadius: 18,
    backgroundColor: c.dark ? c.chip : '#E6EBF5', opacity: 1 - 0.25 * i, borderWidth: 1, borderColor: c.line });
  return (
    <View style={{ gap: 6 }}>
      <View style={{ marginBottom: more > 1 ? 14 : 7 }}>
        {more > 1 && <View style={ghost(2)} />}
        <View style={ghost(1)} />
        <SlipRow s={slips[0]} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Show all ${slips.length} tickets`} onPress={() => { tap(); setOpen(true); }} style={{ alignSelf: 'center', padding: 6 }}>
        <T bold size={13} color={c.blue2}>+{more} more · Show all ▼</T>
      </Pressable>
    </View>
  );
}
