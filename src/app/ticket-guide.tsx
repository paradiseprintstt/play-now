// "Reading your ticket": a sample Play Whe ticket where each part can be tapped for an explanation.
// The layout copies a real ticket printed on 9 Dec 2026.
import { useEffect, useState } from 'react';
import { actions } from '@/lib/store';
import { Pressable, Text, View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { T, tap } from '@/components/ui';
import { UPSIZE } from '@/config/payouts';
import { fonts, useColors } from '@/lib/theme';

type Part = { id: string; label: string; text: string };
const PARTS: Part[] = [
  { id: 'promo', label: 'Promotion message', text: `News about a promotion running that day. "Win $${UPSIZE.MB}, $${UPSIZE.MU} & $${UPSIZE.MX} with the Mega Mixx Upsize" means the bigger Upsize payouts apply to Mega balls on this ticket.` },
  { id: 'bought', label: 'When you bought it', text: 'The date and time the agent printed your ticket. This is the purchase time, not the draw time.' },
  { id: 'jackpot', label: 'Jackpot estimate', text: 'The estimated prize for the separate Play Whe Jackpot promotion. It isn\'t part of your Play Whe bet. Ask your agent how the Jackpot works.' },
  { id: 'line', label: 'Your number line', text: 'Each lettered line (A, B, C...) is one bet: the mark\'s name, its number and the amount on it. Here: Shrimps, number 32, $3.' },
  { id: 'mega', label: 'Mega ball on that line', text: 'A Mega ball added to the line above it, with its own amount. It pays extra only if 32 plays AND a Mega Ball comes with it.' },
  { id: 'numbers', label: 'Jackpot numbers', text: 'Numbers printed for the Jackpot promotion, one set per line. They\'re separate from your Play Whe numbers.' },
  { id: 'draw', label: 'Which draw', text: 'The draw this ticket is for. "1st" is Morning, "2nd" Midday, "3rd" Afternoon and "4th" Evening. The draw number (#27763) identifies that exact draw.' },
  { id: 'total', label: 'Total paid', text: 'Everything you paid for this ticket: every number line plus every Mega ball. Here, 3 lines of $3 plus 3 Mega balls of $3 = $18.' },
  { id: 'serial', label: 'Ticket ID and barcode', text: 'Identifies your ticket. The agent scans it to check and pay any winnings, so keep the ticket flat, dry and safe. It\'s your only receipt.' },
];

export default function TicketGuide() {
  const c = useColors();
  const [sel, setSel] = useState('line');
  useEffect(() => { actions.finishLesson('ticket'); }, []);
  const part = PARTS.find((p) => p.id === sel)!;
  const ink = '#1C1C1C';
  const mono = { fontFamily: 'Courier New, monospace', color: ink, fontSize: 12.5, letterSpacing: 0.3 } as const;

  // One tappable area of the printed ticket.
  const Zone = ({ id, children, n }: { id: string; children: React.ReactNode; n: number }) => {
    const on = sel === id;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={PARTS.find((p) => p.id === id)!.label} accessibilityState={{ selected: on }}
        onPress={() => { tap(); setSel(id); }}
        style={{ borderRadius: 6, padding: 4, marginHorizontal: -4, backgroundColor: on ? 'rgba(255,199,44,0.55)' : 'transparent', borderWidth: 1.5, borderColor: on ? '#E0A800' : 'transparent', borderStyle: on ? 'solid' : 'dashed' }}>
        <View style={{ position: 'absolute', left: -24, top: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: on ? c.navy : '#B8BFCC', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
          <Text style={{ color: on ? c.yellow : '#fff', fontFamily: fonts.display, fontSize: 11 }}>{n}</Text>
        </View>
        {children}
      </Pressable>
    );
  };

  return (
    <Sheet title="Reading your ticket" back>
      <T mute size={13}>Tap any part of this sample ticket to see what it means.</T>

      <View style={{ backgroundColor: '#FFFDFB', borderRadius: 6, padding: 16, paddingLeft: 34, gap: 6, marginVertical: 6, borderWidth: 1, borderColor: '#EED9DD', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }}>
        <Zone id="promo" n={1}><Text style={[mono, { textAlign: 'center', fontSize: 11.5 }]}>PARANG YOUR PAYOUTS! WIN{'\n'}$90, $120 & $130 WITH THE{'\n'}PLAY WHE MEGA MIXX UPSIZE{'\n'}CHRISTMAS PROMOTION TODAY</Text></Zone>
        <Zone id="bought" n={2}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>WED DEC09 2026</Text><Text style={mono}>11:40:03</Text></View></Zone>
        <Zone id="jackpot" n={3}><Text style={mono}>Estimated Jackpot Minimum $119,745</Text></Zone>
        <Text style={[mono, { color: '#999' }]}>- - - - - - - - - - - - - - - - - -</Text>
        <Zone id="line" n={4}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>A. SHRIMPS        32</Text><Text style={mono}>$3.00</Text></View></Zone>
        <Zone id="mega" n={5}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>   MEGA BALL</Text><Text style={mono}>$3.00</Text></View></Zone>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>B. SHRIMPS        32</Text><Text style={mono}>$3.00</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>   MEGA ULTRA</Text><Text style={mono}>$3.00</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>C. SHRIMPS        32</Text><Text style={mono}>$3.00</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>   MEGA XTREME</Text><Text style={mono}>$3.00</Text></View>
        <Zone id="numbers" n={6}>
          <Text style={mono}>Your Jackpot Numbers</Text>
          <Text style={mono}>A. 08-22-28-30-32</Text>
          <Text style={mono}>B. 07-16-24-26-32</Text>
          <Text style={mono}>C. 03-08-10-29-32</Text>
        </Zone>
        <Zone id="total" n={8}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={[mono, { fontSize: 15 }]}>TOTAL</Text><Text style={[mono, { fontSize: 15 }]}>$18.00</Text></View></Zone>
        <Text style={[mono, { color: '#999' }]}>- - - - - - - - - - - - - - - - - -</Text>
        <Zone id="draw" n={7}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={mono}>WED DEC09 2026  2nd</Text><Text style={mono}>DRAW # 27763</Text></View></Zone>
        <Zone id="serial" n={9}>
          <Text style={[mono, { fontSize: 11 }]}>CLK# 010936-00   TERM# 01093600</Text>
          <View style={{ flexDirection: 'row', height: 30, gap: 1.5, marginTop: 4, overflow: 'hidden' }}>
            {Array.from({ length: 60 }, (_, k) => <View key={k} style={{ width: [1, 2, 1, 3, 1, 2][k % 6], backgroundColor: ink }} />)}
          </View>
        </Zone>
      </View>

      <View style={{ backgroundColor: c.navy, borderRadius: 18, padding: 16, gap: 6 }}>
        <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 17 }}>{PARTS.indexOf(part) + 1}. {part.label}</Text>
        <Text style={{ color: '#fff', fontFamily: fonts.body, fontSize: 15, lineHeight: 22 }}>{part.text}</Text>
      </View>
      <T mute size={12}>Sample ticket for learning. Real tickets can differ during other promotions.</T>
    </Sheet>
  );
}
