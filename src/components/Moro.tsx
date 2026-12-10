// Moro the Morocoy: Play Now's mascot. Still poses brought to life with simple motion.
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, Platform, View } from 'react-native';
import { T } from './ui';
import { useColors } from '@/lib/theme';

const POSES = {
  wave: require('../../assets/moro/wave.webp'),
  cheer: require('../../assets/moro/cheer.webp'),
  think: require('../../assets/moro/think.webp'),
  point: require('../../assets/moro/point.webp'),
  shrug: require('../../assets/moro/shrug.webp'),
  shell: require('../../assets/moro/shell.webp'),
};
const RATIO: Record<Pose, number> = { wave: 672 / 774, cheer: 676 / 774, think: 649 / 810, point: 673 / 773, shrug: 682 / 774, shell: 740 / 543 };
export type Pose = keyof typeof POSES;
type Motion = 'idle' | 'cheer' | 'wiggle' | 'none';
const native = Platform.OS !== 'web';

/** Moro in a pose. He pops in, then breathes (idle), jumps (cheer) or wiggles. `size` is his height. */
export function Moro({ pose, size = 96, motion = 'idle' }: { pose: Pose; size?: number; motion?: Motion }) {
  const pop = useRef(new Animated.Value(0)).current;
  const loop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    pop.setValue(0); loop.setValue(0);
    const intro = Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: native });
    const ease = Easing.inOut(Easing.quad);
    const cycle =
      motion === 'cheer' ? Animated.sequence([
        Animated.timing(loop, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: native }),
        Animated.timing(loop, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: native }),
        Animated.delay(280)])
      : motion === 'wiggle' ? Animated.sequence([
        Animated.timing(loop, { toValue: 1, duration: 140, useNativeDriver: native }),
        Animated.timing(loop, { toValue: -1, duration: 220, useNativeDriver: native }),
        Animated.timing(loop, { toValue: 0, duration: 140, useNativeDriver: native }),
        Animated.delay(2400)])
      : Animated.sequence([
        Animated.timing(loop, { toValue: 1, duration: 1300, easing: ease, useNativeDriver: native }),
        Animated.timing(loop, { toValue: 0, duration: 1300, easing: ease, useNativeDriver: native })]);
    const anim = motion === 'none' ? intro : Animated.sequence([intro, Animated.loop(cycle)]);
    anim.start();
    return () => anim.stop();
  }, [pose, motion]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const moves =
    motion === 'cheer' ? [{ translateY: loop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.12] }) }]
    : motion === 'wiggle' ? [{ rotate: loop.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] }) }]
    : motion === 'idle' ? [{ translateY: loop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.03] }) }, { scaleY: loop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }]
    : [];

  return (
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: size * RATIO[pose], height: size, opacity: pop, transform: [{ scale }, ...moves] }}>
      <Image source={POSES[pose]} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
    </Animated.View>
  );
}

/** Moro with a speech bubble. */
export function MoroSays({ pose, motion, size = 104, children }: { pose: Pose; motion?: Motion; size?: number; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
      <Moro pose={pose} size={size} motion={motion} />
      <View style={{ flex: 1, marginBottom: size * 0.22 }}>
        <View style={{ backgroundColor: c.card, borderRadius: 18, borderWidth: 2, borderColor: c.line, borderBottomWidth: 4, paddingVertical: 11, paddingHorizontal: 14 }}>
          {typeof children === 'string' ? <T bold size={14.5} style={{ lineHeight: 20 }}>{children}</T> : children}
        </View>
        <View style={{ position: 'absolute', left: -7, bottom: 14, width: 14, height: 14, backgroundColor: c.card, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: c.line, transform: [{ rotate: '45deg' }] }} />
      </View>
    </View>
  );
}
