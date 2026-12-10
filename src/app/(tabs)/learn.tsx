import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Screen, Card, T, NumBall, BallTag, tap } from '@/components/ui';
import { MoroSays } from '@/components/Moro';
import { DRAW_CLOCK, DRAW_NAMES, MARKS } from '@/lib/playwhe';
import { AGENT_STEPS, EXAMPLES, TIPS } from '@/lib/learn';
import { STANDARD, UPSIZE } from '@/config/payouts';
import { fonts, useColors } from '@/lib/theme';

/** A guide section that opens and closes. */
function Section({ icon, title, sub, children, open: start = false }: { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; children: ReactNode; open?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(start);
  return (
    <Card style={{ padding: 0 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { tap(); setOpen(!open); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={c.blue2} /></View>
        <View style={{ flex: 1 }}><T bold size={15}>{title}</T><T mute size={12.5}>{sub}</T></View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={c.mute} />
      </Pressable>
      {open && <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>{children}</View>}
    </Card>
  );
}

const P = ({ children }: { children: ReactNode }) => <T size={14} style={{ lineHeight: 21 }}>{children}</T>;

export default function Learn() {
  const c = useColors();
  return (
    <Screen>
      <View style={{ gap: 2, marginTop: 6 }}>
        <T mute bold size={13}>New to NLCB games?</T>
        <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.8 }}>Learn to play</Text>
      </View>

      <MoroSays pose="think">Not sure where to start? Take the quick guide. I'll show you how it all works.</MoroSays>

      <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/welcome'); }}
        style={({ pressed }) => ({ backgroundColor: c.blue, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.9 : 1 })}>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={22} color={c.onYellow} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 17 }}>Play Whe in 1 minute</Text>
          <Text style={{ color: '#BFD0F5', fontFamily: fonts.body, fontSize: 13 }}>The quick beginner's guide</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#fff" />
      </Pressable>

      <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/ticket-guide'); }}
        style={({ pressed }) => ({ backgroundColor: c.card, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.9 : 1, borderWidth: c.dark ? 1 : 0, borderColor: c.line })}>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="receipt-outline" size={22} color={c.blue2} /></View>
        <View style={{ flex: 1 }}>
          <T bold size={16}>Reading your ticket</T>
          <T mute size={13}>Tap each part of a real ticket layout</T>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.mute} />
      </Pressable>

      <Section icon="time-outline" title="How Play Whe works" sub="Marks, draws and winning" open>
        <P>There are 36 numbers, called marks. One is drawn at each of the 4 draws, every day:</P>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DRAW_NAMES.map((n, k) => <View key={n} style={{ backgroundColor: c.chip, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }}><T size={12.5} bold>{n} {DRAW_CLOCK[k]}</T></View>)}
        </View>
        <P>{TIPS.payout.text}</P>
        <P>You can play as many numbers as you like, for any draw, and the same number at several draws.</P>
      </Section>

      <Section icon="ellipse" title="Mega Mixx balls" sub="The optional extra that pays more">
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BallTag k="MB" label /><BallTag k="MU" label /><BallTag k="MX" label /></View>
        <P>{TIPS.megaMixx.text}</P>
        <P>{TIPS.megaRules.text}</P>
        <View style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
          <T bold size={13}>Payout for each $1 on a Mega ball</T>
          <T size={13}>Standard: Mega Ball {STANDARD.MB} · Ultra {STANDARD.MU} · Xtreme {STANDARD.MX}</T>
          <T size={13}>Upsize promo: Mega Ball {UPSIZE.MB} · Ultra {UPSIZE.MU} · Xtreme {UPSIZE.MX}</T>
        </View>
      </Section>

      <Section icon="calculator-outline" title="Worked examples" sub="What you pay and what you'd win">
        {EXAMPLES.map((e) => (
          <View key={e.title} style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
            <T bold size={14}>{e.title}</T>
            {e.lines.map((l) => <T key={l} size={13}>{l}</T>)}
          </View>
        ))}
        <Pressable onPress={() => router.navigate('/calculator')}><T bold color={c.blue2}>Try your own in the calculator</T></Pressable>
      </Section>

      <Section icon="storefront-outline" title="Buying a ticket" sub="What to say at the agent">
        {AGENT_STEPS.map((s, k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.display, color: c.onYellow }}>{k + 1}</Text></View>
            <T size={14} style={{ flex: 1, lineHeight: 21 }}>{s}</T>
          </View>
        ))}
        <P>Then save your ticket in Play Now, and it checks itself against the results.</P>
      </Section>

      <Section icon="grid-outline" title="The 36 marks" sub="Every number and its name">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <View key={n} style={{ width: '30.5%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <NumBall n={n} size={28} /><T size={12} bold style={{ flex: 1 }}>{MARKS[n]}</T>
            </View>
          ))}
        </View>
      </Section>

      <Section icon="shield-checkmark-outline" title="The odds, honestly" sub="What stats can and can't tell you">
        <P>{TIPS.odds.text}</P>
        <P>{TIPS.hot.text}</P>
        <P>{TIPS.overdue.text}</P>
      </Section>
    </Screen>
  );
}
