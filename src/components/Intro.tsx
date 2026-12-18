// Opening animation, shown once each time the app starts:
// the P ball spins in, "Play Now" appears, the ball spins again, then everything fades away.
// Tap anywhere to skip. Shortened when the phone asks for reduced motion.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts } from '@/lib/theme';

const BLUE = '#0B3D91', YELLOW = '#FFC72C';
const native = Platform.OS !== 'web';

const INTRO_MS = 2450; // length of the page's own opening animation (public/index.html)
const QUICK_MS = 550; // the short version shown after the first open of the day

/** On the web the animation is drawn by the page before the app loads; this waits for it to finish, then fades it away. */
function WebIntro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const w = window as unknown as { __pnIntroStart?: number; __pnIntroSkip?: boolean; __pnIntroQuick?: boolean };
    const el = document.getElementById('pn-intro');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el?.classList.add('out');
      setTimeout(() => el?.remove(), 450);
      onDone();
    };
    const left = w.__pnIntroSkip ? 0 : Math.max(0, (w.__pnIntroQuick ? QUICK_MS : INTRO_MS) - (Date.now() - (w.__pnIntroStart ?? Date.now())));
    const id = setTimeout(finish, left);
    window.addEventListener('pn-intro-skip', finish);
    return () => { clearTimeout(id); window.removeEventListener('pn-intro-skip', finish); };
  }, []);
  return null;
}

export function Intro({ onDone }: { onDone: () => void }) {
  if (Platform.OS === 'web' && typeof document !== 'undefined' && document.getElementById('pn-intro')) return <WebIntro onDone={onDone} />;
  return <NativeIntro onDone={onDone} />;
}

function NativeIntro({ onDone }: { onDone: () => void }) {
  const spin = useRef(new Animated.Value(0)).current;   // 0 -> 1 first spin, 1 -> 2 second spin
  const ballIn = useRef(new Animated.Value(0)).current;
  const words = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    const finish = () => { if (alive) { setDone(true); onDone(); } };
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (!alive) return;
      const t = (ms: number) => ({ duration: ms, useNativeDriver: native });
      const seq = reduce
        ? Animated.sequence([
            Animated.parallel([Animated.timing(ballIn, { toValue: 1, ...t(200) }), Animated.timing(words, { toValue: 1, ...t(200) })]),
            Animated.delay(600),
            Animated.timing(fade, { toValue: 0, ...t(250) }),
          ])
        : Animated.sequence([
            Animated.parallel([
              Animated.spring(ballIn, { toValue: 1, friction: 6, tension: 60, useNativeDriver: native }),
              Animated.timing(spin, { toValue: 1, easing: Easing.out(Easing.cubic), ...t(800) }),
            ]),
            Animated.timing(words, { toValue: 1, easing: Easing.out(Easing.back(1.6)), ...t(450) }),
            Animated.delay(450),
            Animated.timing(spin, { toValue: 2, easing: Easing.inOut(Easing.cubic), ...t(700) }),
            Animated.timing(fade, { toValue: 0, ...t(400) }),
          ]);
      seq.start(finish);
    });
    return () => { alive = false; };
  }, []);

  if (done) return null;
  const rotate = spin.interpolate({ inputRange: [0, 2], outputRange: ['-360deg', '360deg'] });
  const scale = ballIn.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const wordsY = words.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const wordsScale = words.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade }]} accessibilityLabel="Play Now">
      <Pressable style={styles.center} onPress={() => { fade.stopAnimation(); setDone(true); onDone(); }} accessibilityRole="button" accessibilityHint="Skips the opening animation">
        <Animated.View style={[styles.ball, { opacity: ballIn, transform: [{ scale }, { rotate }] }]}>
          <View style={styles.ring} />
          <Text style={styles.p}>P</Text>
          <View style={styles.shine} />
        </Animated.View>
        <Animated.View style={{ opacity: words, transform: [{ translateY: wordsY }, { scale: wordsScale }, { rotate: '-4deg' }], flexDirection: 'row', marginTop: 26 }}>
          <Text style={[styles.word, { color: '#FFFFFF' }]}>Play </Text>
          <Text style={[styles.word, { color: YELLOW }]}>Now</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: BLUE, zIndex: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ball: { width: 150, height: 150, borderRadius: 75, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 8, borderBottomColor: 'rgba(0,0,0,0.18)' },
  ring: { position: 'absolute', top: 9, left: 9, right: 9, bottom: 9, borderRadius: 70, borderWidth: 4, borderColor: BLUE },
  p: { fontFamily: fonts.display, fontSize: 76, color: BLUE, marginTop: -4 },
  shine: { position: 'absolute', top: 18, left: 30, width: 34, height: 16, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.45)', transform: [{ rotate: '-30deg' }] },
  word: { fontFamily: 'PermanentMarker_400Regular', fontSize: 54, textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0 },
});
