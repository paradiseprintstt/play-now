import { Pressable, Text, View } from 'react-native';
import { MEGA_NAMES, type MegaChoice, type MegaKey } from '@/lib/playwhe';
import { BALL_COLORS, fonts, useColors } from '@/lib/theme';
import { Chip, tap } from './ui';

/** Mega Mixx choice as Play Whe balls: red MB, MU, MX on top; None and All balls below. */
export function MegaPicker({ value, onChange }: { value: MegaChoice; onChange: (v: MegaChoice) => void }) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        {(['MB', 'MU', 'MX'] as MegaKey[]).map((k) => {
          const on = value === k || value === 'ALL';
          const b = BALL_COLORS[k];
          return (
            <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: value === k }} accessibilityLabel={MEGA_NAMES[k]}
              onPress={() => { tap(); onChange(value === k ? 'none' : k); }} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? b.bg : c.card,
                borderWidth: on ? 3 : 2, borderColor: on ? c.yellow : c.dark ? '#FF8F8A' : b.bg }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 15, color: on ? '#fff' : c.dark ? '#FF8F8A' : b.bg }}>{k}</Text>
              </View>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: on ? c.ink : c.mute }}>{MEGA_NAMES[k].replace('Mega ', '')}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Chip label="No mega ball" on={value === 'none'} onPress={() => onChange('none')} />
        <Chip label="All balls" on={value === 'ALL'} onPress={() => onChange('ALL')} />
      </View>
    </View>
  );
}
