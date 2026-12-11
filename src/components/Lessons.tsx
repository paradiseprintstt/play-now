// The Learn roadmap's lessons. Two open their own screens (the beginner's guide and the ticket guide);
// the rest show their content on the lesson screen, with Moro.
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { T, NumBall, BallTag } from './ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS } from '@/lib/playwhe';
import { AGENT_STEPS, EXAMPLES, TIPS } from '@/lib/learn';
import { STANDARD, UPSIZE } from '@/config/payouts';
import { fonts, useColors } from '@/lib/theme';
import type { Pose } from './Moro';

const P = ({ children }: { children: ReactNode }) => <T size={14} style={{ lineHeight: 21 }}>{children}</T>;

export type Lesson = { id: string; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; route?: '/welcome' | '/ticket-guide'; pose: Pose; intro: string; Body?: () => ReactNode };

function HowItWorks() {
  const c = useColors();
  return (
    <>
        <P>There are 36 numbers, called marks. One is drawn at each of the 4 draws, every day:</P>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DRAW_NAMES.map((n, k) => <View key={n} style={{ backgroundColor: c.chip, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }}><T size={12.5} bold>{n} {DRAW_CLOCK[k]}</T></View>)}
        </View>
        <P>{TIPS.payout.text}</P>
        <P>You can play as many numbers as you like, for any draw, and the same number at several draws.</P>
    </>
  );
}

function MegaMixx() {
  const c = useColors();
  return (
    <>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BallTag k="MB" label /><BallTag k="MU" label /><BallTag k="MX" label /></View>
        <P>{TIPS.megaMixx.text}</P>
        <P>{TIPS.megaRules.text}</P>
        <View style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
          <T bold size={13}>Payout for each $1 on a Mega ball</T>
          <T size={13}>Standard: Mega Ball {STANDARD.MB} · Ultra {STANDARD.MU} · Xtreme {STANDARD.MX}</T>
          <T size={13}>Upsize promo: Mega Ball {UPSIZE.MB} · Ultra {UPSIZE.MU} · Xtreme {UPSIZE.MX}</T>
        </View>
    </>
  );
}

function Examples() {
  const c = useColors();
  return (
    <>
        {EXAMPLES.map((e) => (
          <View key={e.title} style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
            <T bold size={14}>{e.title}</T>
            {e.lines.map((l) => <T key={l} size={13}>{l}</T>)}
          </View>
        ))}
        <Pressable onPress={() => router.navigate('/calculator')}><T bold color={c.blue2}>Try your own in the calculator</T></Pressable>
    </>
  );
}

function Buying() {
  const c = useColors();
  return (
    <>
        {AGENT_STEPS.map((s, k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.display, color: c.onYellow }}>{k + 1}</Text></View>
            <T size={14} style={{ flex: 1, lineHeight: 21 }}>{s}</T>
          </View>
        ))}
        <P>Then save your ticket in Play Now, and it checks itself against the results.</P>
    </>
  );
}

function Marks() {
  const c = useColors();
  return (
    <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <View key={n} style={{ width: '30.5%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <NumBall n={n} size={28} /><T size={12} bold style={{ flex: 1 }}>{MARKS[n]}</T>
            </View>
          ))}
        </View>
    </>
  );
}

function Odds() {
  const c = useColors();
  return (
    <>
        <P>{TIPS.odds.text}</P>
        <P>{TIPS.hot.text}</P>
        <P>{TIPS.overdue.text}</P>
    </>
  );
}

export const LESSONS: Lesson[] = [
  { id: 'basics', title: 'Play Whe in 1 minute', sub: 'The quick beginner\'s guide', icon: 'play', route: '/welcome', pose: 'wave', intro: '' },
  { id: 'how', title: 'How Play Whe works', sub: 'Marks, draws and winning', icon: 'time-outline', pose: 'point', intro: 'Here\'s how a draw works, and how winning is worked out.', Body: HowItWorks },
  { id: 'ticket', title: 'Reading your ticket', sub: 'Tap each part of a real ticket', icon: 'receipt-outline', route: '/ticket-guide', pose: 'point', intro: '' },
  { id: 'mega', title: 'Mega Mixx balls', sub: 'The optional extra that pays more', icon: 'ellipse', pose: 'cheer', intro: 'Mega balls are the red ones. Here\'s how they pay.', Body: MegaMixx },
  { id: 'examples', title: 'Worked examples', sub: 'What you pay and what you\'d win', icon: 'calculator-outline', pose: 'think', intro: 'Let\'s work through a few real examples together.', Body: Examples },
  { id: 'agent', title: 'Buying a ticket', sub: 'What to say at the agent', icon: 'storefront-outline', pose: 'wave', intro: 'Ready to play? Here\'s what to tell the agent.', Body: Buying },
  { id: 'marks', title: 'The 36 marks', sub: 'Every number and its name', icon: 'grid-outline', pose: 'point', intro: 'Every number has a name. I\'m 25, Morocoy!', Body: Marks },
  { id: 'odds', title: 'The odds, honestly', sub: 'What stats can and can\'t tell you', icon: 'shield-checkmark-outline', pose: 'shrug', intro: 'The honest truth about the odds.', Body: Odds },
];
