// Side menu that slides in from the left: switch between the NLCB games.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAMES, WEEKDAYS, clock, nextGameDraw } from '@/games/config';
import { actions, useStore } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';
import { tap } from './ui';

const native = Platform.OS !== 'web';
const W = 300;

export function GameMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const game = useStore((s) => s.game);
  const x = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) setShown(true);
    Animated.timing(x, { toValue: open ? 1 : 0, duration: open ? 240 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: native })
      .start(() => { if (!open) setShown(false); });
  }, [open]);
  const pick = (k: typeof game) => { tap(); actions.setGame(k); onClose(); };

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5,10,30,0.5)', opacity: x } as never}>
        <Pressable accessibilityLabel="Close menu" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: W, backgroundColor: c.bg, paddingTop: insets.top + 16,
        transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-W, 0] }) }], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginBottom: 12 }}>
          <Text style={{ flex: 1, color: c.ink, fontFamily: fonts.display, fontSize: 22 }}>NLCB games</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} hitSlop={10}
            style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.chip }}>
            <Ionicons name="close" size={20} color={c.ink} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 12, gap: 8, paddingBottom: 30 }}>
          {GAMES.map((g) => {
            const on = g.key === game;
            const nd = nextGameDraw(g);
            const when = nd.days === 0 ? `Today ${clock(g.times[nd.slot])}` : nd.days === 1 ? `Tomorrow ${clock(g.times[nd.slot])}` : `${WEEKDAYS[nd.weekday]} ${clock(g.times[nd.slot])}`;
            return (
              <Pressable key={g.key} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${g.name}. ${g.tagline}`} onPress={() => pick(g.key)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18,
                  backgroundColor: on ? c.card : pressed ? c.chip : 'transparent', borderWidth: on ? 2 : 0, borderColor: g.color })}>
                <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: g.hi }}>
                  <Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 15 }}>{g.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 16 }}>{g.name}</Text>
                  <Text style={{ color: c.mute, fontFamily: fonts.body, fontSize: 12 }}>{g.tagline}</Text>
                  <Text style={{ color: c.mute, fontFamily: fonts.bodyBold, fontSize: 11, marginTop: 2 }}>Next draw: {when}</Text>
                </View>
                {on && <Ionicons name="checkmark-circle" size={22} color={g.color} />}
              </Pressable>
            );
          })}
          <Text style={{ color: c.mute, fontFamily: fonts.body, fontSize: 11.5, marginTop: 10, paddingHorizontal: 8 }}>
            Results and stats only. Play Now is not part of, or endorsed by, the NLCB.
          </Text>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}
