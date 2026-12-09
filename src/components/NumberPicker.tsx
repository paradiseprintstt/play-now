import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MARKS } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';
import { NumBall, T, tap } from './ui';

/** Shows the chosen mark; tap to open a 6 x 6 grid of all 36 marks. */
export function NumberPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Number ${value}, ${MARKS[value]}. Tap to change`} onPress={() => { tap(); setOpen(!open); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14, borderWidth: 1.5, borderColor: open ? c.blue2 : c.line, backgroundColor: c.bg }}>
        <NumBall n={value} />
        <View style={{ flex: 1 }}>
          <T bold>{MARKS[value]}</T>
          <T mute size={12}>{open ? 'Pick a number below' : 'Tap to change number'}</T>
        </View>
      </Pressable>
      {open && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} ${MARKS[n]}`}
              onPress={() => { tap(); onChange(n); setOpen(false); }}
              style={{ width: '15.3%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: n === value ? c.yellow : c.chip }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: n === value ? c.onYellow : c.ink }}>{n}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
