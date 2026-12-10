import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MARKS, pad2 } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';
import { NumBall, T, tap } from './ui';

/** Pick one or more of the 36 marks. Collapsed it shows the chosen numbers; tap to open the grid. */
export function NumberPicker({ value, onChange }: { value: number[]; onChange: (nums: number[]) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false); // grid stays hidden until the box is tapped
  const toggle = (n: number) => onChange(value.includes(n) ? value.filter((x) => x !== n) : [...value, n].sort((a, b) => a - b));
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Numbers: ${value.join(', ') || 'none'}. Tap to ${open ? 'close' : value.length ? 'change' : 'add numbers'}`} onPress={() => { tap(); setOpen(!open); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14, borderWidth: 1.5, borderColor: open ? c.blue2 : c.line, backgroundColor: c.card, minHeight: 58 }}>
        {value.length === 0
          ? <T bold color={c.blue2} style={{ flex: 1, paddingLeft: 6 }}>+ Add numbers</T>
          : <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{value.map((n) => <NumBall key={n} n={n} size={36} />)}</View>}
        <T mute size={12}>{open ? 'Done' : value.length ? 'Change' : ''}</T>
      </Pressable>
      {value.length === 1 && <T mute size={13}>{MARKS[value[0]]}</T>}
      {value.length > 1 && <T mute size={13}>{value.map((n) => `${pad2(n)} ${MARKS[n]}`).join(' · ')}</T>}
      {open && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => {
            const on = value.includes(n);
            return (
              <Pressable key={n} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${n} ${MARKS[n]}`}
                onPress={() => { tap(); toggle(n); }}
                style={{ width: '15.3%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.navy : c.card, borderWidth: on ? 0 : 1.5, borderColor: c.line }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 16, color: on ? c.yellow : c.ink }}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
