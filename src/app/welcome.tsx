// Beginner's guide: shown once on first open, and from Settings or Learn any time.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BallTag, Button, NumBall, T, tap } from '@/components/ui';
import { Moro } from '@/components/Moro';
import { DRAW_CLOCK, DRAW_NAMES, MARKS } from '@/lib/playwhe';
import { AGENT_STEPS } from '@/lib/learn';
import { STANDARD } from '@/config/payouts';
import { actions } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

type Step = { kicker: string; title: string; body: string; art: () => React.ReactNode };

export default function Welcome() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);

  const steps: Step[] = [
    {
      kicker: 'New to Play Whe?', title: 'One number. Four draws a day.',
      body: 'Play Whe is a simple numbers game. There are 36 numbers, called marks, and one is drawn at each of the 4 daily draws. Pick a mark, and if it comes, you win.',
      art: () => (
        <View style={{ gap: 8, width: '100%' }}>
          <View style={{ alignItems: 'center', marginBottom: 4 }}><Moro pose="wave" size={120} /></View>
          {DRAW_NAMES.map((n, k) => (
            <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: c.card, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 }}>
              <T bold>{n}</T><T mute>{DRAW_CLOCK[k]}</T>
            </View>
          ))}
        </View>
      ),
    },
    {
      kicker: 'Step 1', title: 'Pick a mark',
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
      kicker: 'Step 2', title: 'Choose how much',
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
      kicker: 'Optional extra', title: 'Mega Mixx balls',
      body: `Each winning number comes with balls. Some are red Mega balls. Add a Mega ball to your play, and if your number comes WITH that ball, you win extra on top. A $5 Mega Ball pays another $${5 * STANDARD.MB}.`,
      art: () => (
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><NumBall n={12} size={48} yellow /><BallTag k="MB" /><BallTag k="WB" /><BallTag k="WB" /></View>
          <T mute size={13}>12 came with a Mega Ball: $5 Mega Ball pays ${5 * STANDARD.MB} extra</T>
        </View>
      ),
    },
    {
      kicker: 'Step 3', title: 'Buy at any NLCB agent',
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
    if (router.canGoBack()) router.back();
    if (to) setTimeout(() => router.navigate(to), 50);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: 6 }}>
        {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.yellow : c.line }} />)}
        <Pressable accessibilityRole="button" onPress={() => { tap(); done(); }} hitSlop={10} style={{ marginLeft: 10 }}>
          <T bold color={c.blue2}>Skip</T>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1 }}>
        <View style={{ minHeight: 230, alignItems: 'center', justifyContent: 'center' }}>{s.art()}</View>
        <View style={{ gap: 8 }}>
          <T bold color={c.blue2} size={13}>{s.kicker.toUpperCase()}</T>
          <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.6, lineHeight: 34 }}>{s.title}</Text>
          <T size={16} style={{ lineHeight: 24 }}>{s.body}</T>
        </View>
        {last && <T mute size={13}>Every draw, each number has the same 1 in 36 chance. Play for fun, with money you can afford to lose.</T>}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20 }}>
        {i > 0 && <Button kind="ghost" label="Back" onPress={() => setI(i - 1)} />}
        <View style={{ flex: 1 }} />
        {last
          ? <><Button kind="ghost" label="Learn more" onPress={() => done('/learn')} /><Button label="Try it" icon="calculator" onPress={() => done('/calculator')} /></>
          : <Button label="Next" icon="arrow-forward" onPress={() => setI(i + 1)} />}
      </View>
    </View>
  );
}
