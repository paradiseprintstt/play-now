// Beginner's guide: shown once on first open, and from Settings or Learn any time.
// Moro explains every slide in a speech bubble. Between slides he leaves and comes back
// in a different way each time, and the slide's words and pictures slide out and in.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BallTag, Button, NumBall, T, tap } from '@/components/ui';
import { Moro, type Pose } from '@/components/Moro';
import { DRAW_CLOCK, DRAW_NAMES, MARKS } from '@/lib/playwhe';
import { AGENT_STEPS } from '@/lib/learn';
import { STANDARD } from '@/config/payouts';
import { actions } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

type MoroIn = 'hop' | 'slide' | 'pop' | 'peek' | 'spin';
type Step = { kicker: string; title: string; body: string; art?: () => React.ReactNode; pose: Pose; moroIn: MoroIn };
const native = Platform.OS !== 'web';

export default function Welcome() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);

  const steps: Step[] = [
    {
      kicker: 'Meet your guide', title: "Hi, I'm Moro!", pose: 'wave', moroIn: 'pop',
      body: "I'm a morocoy, and I'm mark 25 in Play Whe. I'll show you how the game works in a few quick steps.",
    },
    {
      kicker: 'New to Play Whe?', title: 'One number. Four draws a day.', pose: 'point', moroIn: 'slide',
      body: 'Play Whe is a simple numbers game. There are 36 numbers, called marks, and one is drawn at each of the 4 daily draws. Pick a mark, and if it comes, you win.',
      art: () => (
        <View style={{ gap: 8, width: '100%' }}>
          {DRAW_NAMES.map((n, k) => (
            <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: c.card, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 }}>
              <T bold>{n}</T><T mute>{DRAW_CLOCK[k]}</T>
            </View>
          ))}
        </View>
      ),
    },
    {
      kicker: 'Step 1', title: 'Pick a mark', pose: 'think', moroIn: 'peek',
      body: 'Every number from 1 to 36 has a traditional name. Some people play their lucky number, some play a mark that matches a dream or something they saw. Any number has the same chance.',
      art: () => (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {[1, 12, 25, 34, 8, 19].map((n) => (
            <View key={n} style={{ alignItems: 'center', gap: 4, width: 92 }}><NumBall n={n} size={48} /><T size={12} bold>{MARKS[n]}</T></View>
          ))}
        </View>
      ),
    },
    {
      kicker: 'Step 2', title: 'Choose how much', pose: 'point', moroIn: 'hop',
      body: `You decide how much to play on your mark. If it's drawn, you win ${STANDARD.N} for every $1. So $5 on a mark that plays pays $${5 * STANDARD.N}.`,
      art: () => (
        <View style={{ backgroundColor: c.card, borderRadius: 20, padding: 16, gap: 10, width: '100%' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><NumBall n={12} size={48} /><View><T bold size={16}>$5 on 12 King</T><T mute>Midday draw</T></View></View>
          <View style={{ backgroundColor: c.navy, borderRadius: 14, padding: 12 }}>
            <Text style={{ color: '#AFC0E6', fontFamily: fonts.body, fontSize: 12 }}>If 12 is drawn</Text>
            <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 26 }}>You win ${5 * STANDARD.N}</Text>
          </View>
        </View>
      ),
    },
    {
      kicker: 'Optional extra', title: 'Mega Mixx balls', pose: 'cheer', moroIn: 'spin',
      body: `Each winning number comes with balls. Some are red Mega balls. Add a Mega ball to your play, and if your number comes WITH that ball, you win extra on top. A $5 Mega Ball pays another $${5 * STANDARD.MB}.`,
      art: () => (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><NumBall n={12} size={48} yellow /><BallTag k="MB" /><BallTag k="WB" /><BallTag k="WB" /></View>
          <T mute size={13}>12 came with a Mega Ball: $5 Mega Ball pays ${5 * STANDARD.MB} extra</T>
        </View>
      ),
    },
    {
      kicker: 'Step 3', title: 'Buy at any NLCB agent', pose: 'wave', moroIn: 'slide',
      body: 'Tell the agent what you want, pay, and keep your ticket safe. Play Now then checks it against the draws for you.',
      art: () => (
        <View style={{ gap: 8, width: '100%' }}>
          {AGENT_STEPS.slice(1, 5).map((s, k) => (
            <View key={k} style={{ flexDirection: 'row', gap: 10, backgroundColor: c.card, borderRadius: 14, padding: 12 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.display, color: c.onYellow }}>{k + 1}</Text></View>
              <T size={13} style={{ flex: 1 }}>{s}</T>
            </View>
          ))}
        </View>
      ),
    },
  ];
  const s = steps[i];
  const last = i === steps.length - 1;
  const done = (to?: '/calculator' | '/learn') => {
    actions.setOnboarded(true);
    if (last) actions.finishLesson('basics');
    if (router.canGoBack()) router.back();
    if (to) setTimeout(() => router.navigate(to), 50);
  };

  // Slide change: everything animates out, the step changes, then it all animates back in.
  const out = useRef(new Animated.Value(0)).current;   // 0 shown, 1 gone
  const inn = useRef(new Animated.Value(0)).current;   // 0 arriving, 1 settled
  const moro = useRef(new Animated.Value(0)).current;
  const bubble = useRef(new Animated.Value(0)).current;
  const [dir, setDir] = useState(1);
  const busy = useRef(false);
  useEffect(() => {
    out.setValue(0); inn.setValue(0); moro.setValue(0); bubble.setValue(0);
    Animated.timing(inn, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(() => { busy.current = false; });
    Animated.sequence([
      Animated.delay(200),
      Animated.spring(moro, { toValue: 1, friction: 6, tension: 70, useNativeDriver: native }),
    ]).start();
    Animated.sequence([Animated.delay(450), Animated.spring(bubble, { toValue: 1, friction: 7, tension: 90, useNativeDriver: native })]).start();
  }, [i]);
  const go = (to: number) => {
    if (busy.current || to < 0 || to >= steps.length) return;
    busy.current = true;
    tap();
    setDir(to > i ? 1 : -1);
    Animated.timing(out, { toValue: 1, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(() => setI(to));
  };

  // Words and pictures: slide in from the side we're heading to, slide out the other way.
  const contentStyle = {
    opacity: Animated.multiply(inn, Animated.subtract(1, out)),
    transform: [{ translateX: Animated.add(inn.interpolate({ inputRange: [0, 1], outputRange: [40 * dir, 0] }), out.interpolate({ inputRange: [0, 1], outputRange: [0, -40 * dir] })) }],
  };
  // Moro arrives a different way on each slide, and ducks away when leaving.
  const moroIn: Record<MoroIn, object[]> = {
    hop: [{ translateY: moro.interpolate({ inputRange: [0, 0.6, 1], outputRange: [120, -14, 0] }) }],
    slide: [{ translateX: moro.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] }) }],
    pop: [{ scale: moro.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
    peek: [{ translateY: moro.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }, { rotate: moro.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) }],
    spin: [{ rotate: moro.interpolate({ inputRange: [0, 1], outputRange: ['-360deg', '0deg'] }) }, { scale: moro.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
  };
  const moroStyle = {
    opacity: Animated.multiply(moro.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }), Animated.subtract(1, out)),
    transform: [...moroIn[s.moroIn], { translateY: out.interpolate({ inputRange: [0, 1], outputRange: [0, 60] }) }],
  };
  const bubbleStyle = {
    opacity: Animated.multiply(bubble, Animated.subtract(1, out)),
    transform: [{ scale: bubble.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }, { translateX: bubble.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 6 }}>
        {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.yellow : c.line }} />)}
        <Pressable accessibilityRole="button" onPress={() => { tap(); done(); }} hitSlop={10} style={{ marginLeft: 10 }}>
          <T bold color={c.blue2}>Skip</T>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16, flexGrow: 1, justifyContent: s.art ? 'flex-start' : 'center' }}>
        {s.art && <Animated.View style={[{ minHeight: 200, alignItems: 'center', justifyContent: 'center' }, contentStyle]}>{s.art()}</Animated.View>}
        <Animated.View style={[{ gap: 6 }, contentStyle]}>
          <T bold color={c.blue2} size={13}>{s.kicker.toUpperCase()}</T>
          <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.6, lineHeight: 34 }}>{s.title}</Text>
        </Animated.View>
        {/* Moro explains this slide. */}
        <View style={{ flexDirection: s.art ? 'row' : 'column', alignItems: s.art ? 'flex-end' : 'center', gap: s.art ? 2 : 14 }}>
          <Animated.View style={moroStyle}><Moro key={i} pose={s.pose} size={s.art ? 108 : 190} motion={s.pose === 'cheer' ? 'cheer' : 'idle'} /></Animated.View>
          <Animated.View style={[{ flex: s.art ? 1 : undefined, marginBottom: s.art ? 26 : 0 }, bubbleStyle]}>
            <View style={{ backgroundColor: c.card, borderRadius: 20, borderWidth: 2, borderColor: c.line, borderBottomWidth: 4, padding: 14 }}>
              <T size={15} style={{ lineHeight: 22 }}>{s.body}</T>
              {last && <T mute size={12.5} style={{ marginTop: 8 }}>Every draw, each number has the same 1 in 36 chance. Play for fun, with money you can afford to lose.</T>}
            </View>
            {s.art
              ? <View style={{ position: 'absolute', left: -7, bottom: 16, width: 14, height: 14, backgroundColor: c.card, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: c.line, transform: [{ rotate: '45deg' }] }} />
              : <View style={{ position: 'absolute', alignSelf: 'center', top: -8, width: 14, height: 14, backgroundColor: c.card, borderLeftWidth: 2, borderTopWidth: 2, borderColor: c.line, transform: [{ rotate: '45deg' }] }} />}
          </Animated.View>
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20 }}>
        {i > 0 && <Button kind="ghost" label="Back" onPress={() => go(i - 1)} />}
        <View style={{ flex: 1 }} />
        {last
          ? <><Button kind="ghost" label="Learn more" onPress={() => done('/learn')} /><Button label="Try it" icon="calculator" onPress={() => done('/calculator')} /></>
          : <Button label={i === 0 ? "Let's go" : 'Next'} icon="arrow-forward" onPress={() => go(i + 1)} />}
      </View>
    </View>
  );
}
