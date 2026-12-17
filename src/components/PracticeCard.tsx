import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { tap } from '@/components/ui';
import { Moro } from '@/components/Moro';
import { fonts, useColors } from '@/lib/theme';

/** Opens the practice draw (pretend coins). */
export function PracticeCard() {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Practice draw, play with pretend coins" onPress={() => { tap(); router.push('/practice'); }}
      style={({ pressed }) => ({ backgroundColor: c.navy, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.85 : 1, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.3)' })}>
      <Moro pose="cheer" size={56} motion="none" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.yellow, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>WAITING FOR THE DRAW?</Text>
        <Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 18 }}>Practice draw</Text>
        <Text style={{ color: '#C9D4EE', fontFamily: fonts.body, fontSize: 12.5 }}>Play with pretend coins. No real money.</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#fff" />
    </Pressable>
  );
}
