// A short message that fades in over the screen and fades out by itself.
import { useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fonts } from '@/lib/theme';

type Listener = (msg: string) => void;
const listeners = new Set<Listener>();
export const showToast = (msg: string) => listeners.forEach((l) => l(msg));

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const l: Listener = (m) => {
      clearTimeout(timer.current);
      setMsg(m);
      fade.stopAnimation();
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: false }).start();
      timer.current = setTimeout(() => {
        Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: false }).start(({ finished }) => finished && setMsg(null));
      }, 1600);
    };
    listeners.add(l);
    return () => { listeners.delete(l); clearTimeout(timer.current); };
  }, []);

  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <Animated.View accessibilityLiveRegion="polite" accessibilityRole="alert"
        style={{ opacity: fade, transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          backgroundColor: 'rgba(11,27,61,0.88)', borderRadius: 20, paddingVertical: 16, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '86%' }}>
        <Ionicons name="checkmark-circle" size={24} color="#FFC72C" />
        <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 15 }}>{msg}</Text>
      </Animated.View>
    </View>
  );
}
