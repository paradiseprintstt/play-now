// A card whose body folds away. The title and a short description stay visible,
// so people can see what's inside and want to open it.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { TipKey } from '@/lib/learn';
import { fonts, useColors } from '@/lib/theme';
import { InfoTip } from './InfoTip';
import { tap } from './ui';

const native = Platform.OS !== 'web';

export function Collapsible({ title, sub, tip, open: initial = true, right, small, children, style }: {
  title: string; sub?: string; tip?: TipKey; open?: boolean; right?: ReactNode; small?: boolean; children: ReactNode; style?: ViewStyle;
}) {
  const c = useColors();
  const [open, setOpen] = useState(initial);
  const turn = useRef(new Animated.Value(initial ? 1 : 0)).current;
  const show = useRef(new Animated.Value(initial ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(turn, { toValue: open ? 1 : 0, duration: 200, useNativeDriver: native }).start();
    if (open) { show.setValue(0); Animated.timing(show, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(); }
  }, [open]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const toggle = () => { tap(); setOpen((o) => !o); };

  return (
    <View style={[{ backgroundColor: c.card, borderRadius: 22, padding: small && !open ? 14 : 18, gap: 10, borderWidth: c.dark ? 1 : 0, borderColor: c.line,
      shadowColor: '#0B1B3D', shadowOpacity: c.dark ? 0 : 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${title}. ${open ? 'Tap to hide' : 'Tap to show'}`}
          onPress={toggle} style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: small ? 15 : 17 }}>{title}</Text>
            {tip ? <InfoTip k={tip} /> : null}
          </View>
          {sub ? <Text style={{ color: c.mute, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17 }}>{sub}</Text> : null}
        </Pressable>
        {right}
        <Pressable accessibilityRole="button" accessibilityLabel={open ? `Hide ${title}` : `Show ${title}`} onPress={toggle} hitSlop={8}
          style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.chip }}>
          <Animated.View style={{ transform: [{ rotate }] }}><Ionicons name="chevron-down" size={18} color={c.blue2} /></Animated.View>
        </Pressable>
      </View>
      {open && (
        <Animated.View style={{ opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }], gap: 10 }}>
          {children}
        </Animated.View>
      )}
    </View>
  );
}
