import { Pressable, Text, View } from 'react-native';
import { MEGA_NAMES, megaChoiceOf, megaKeysOf, type MegaChoice, type MegaKey } from '@/lib/playwhe';
import { BALL_COLORS, fonts, useColors } from '@/lib/theme';
import { Chip, tap } from './ui';

/** Mega Mixx choice as red MB, MU, MX balls. Tap any to add or remove it (one, two or all three). None and All balls below. */
export function MegaPicker({ value, onChange }: { value: MegaChoice; onChange: (v: MegaChoice) => void }) {
  const c = useColors();
  const picked = megaKeysOf(value);
  const toggle = (k: MegaKey) => { tap(); onChange(megaChoiceOf(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k])); };
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        {(['MB', 'MU', 'MX'] as MegaKey[]).map((k) => {
          const on = picked.includes(k);
          const b = BALL_COLORS[k];
          return (
            <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={MEGA_NAMES[k]} onPress={() => toggle(k)}>
              <View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? b.bg : c.card,
                borderWidth: on ? 3 : 2, borderColor: on ? c.yellow : c.dark ? '#FF8F8A' : b.bg }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 15, color: on ? '#fff' : c.dark ? '#FF8F8A' : b.bg }}>{k}</Text>
              </View>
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
