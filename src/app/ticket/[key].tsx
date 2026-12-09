import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Sheet } from '@/components/Sheet';
import { Button, DrawBalls, H3, KV, NumBall, T } from '@/components/ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS, MEGA_NAMES, entries, fmtDate, megaLabel, money, ticketMath } from '@/lib/playwhe';
import { actions, useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

export default function TicketDetail() {
  const c = useColors();
  const { key } = useLocalSearchParams<{ key: string }>();
  const [id, timeStr] = String(key ?? '').split('|');
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const [confirm, setConfirm] = useState(false);
  const e = entries(tickets.filter((t) => t.id === id), map).find((x) => String(x.time) === timeStr);

  if (!e) return <Sheet title="Ticket" back><T mute>This ticket was removed.</T></Sheet>;
  const t = e.ticket, r = ticketMath(t, t.m);

  return (
    <Sheet title={`Ticket ${t.num}`} back>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <NumBall n={t.num} size={48} />
        <View><T bold size={17}>{fmtDate(t.date)}, {DRAW_NAMES[e.time]}</T><T mute>{DRAW_CLOCK[e.time]} · {MARKS[t.num]}</T></View>
      </View>

      <H3>Wagered</H3>
      <KV k={`On number ${t.num}${t.mega === 'ALL' ? ' (3 lines)' : ''}`} v={money(r.lines * r.amt)} />
      {r.megas.length > 0 && <KV k={megaLabel(t)} v={money(r.megas.length * r.megaAmt)} />}
      <KV k="Total wagered" v={money(r.wagered)} />

      {e.status === 'pending' && <>
        <H3>Expected winnings</H3>
        <KV k={`If ${t.num} plays`} v={money(r.ifPlays)} />
        {r.megas.length > 0 && <KV k={`Up to, with your mega ball${r.megas.length > 1 ? 's' : ''}`} v={money(r.upTo)} vColor={c.green} />}
        <T mute size={12.5}>Waiting for this draw. Approx winnings - tax may apply.</T>
      </>}

      {e.status === 'won' && e.draw && <>
        <H3>Result</H3>
        <KV k="Number drawn" v={`${e.draw.n} ${MARKS[e.draw.n]}`} />
        <KV k="Balls" v={<DrawBalls draw={e.draw} />} />
        {e.hit.length > 0 && <KV k="Your mega ball paid" v={e.hit.map((k) => MEGA_NAMES[k]).join(', ')} />}
        <KV k="You won" v={money(e.won)} vColor={c.green} />
        {e.draw.c === '??' && r.megas.length > 0 && <T mute size={12.5}>The mega balls for this draw aren't known, so only the 26:1 is counted. Check your mega ball with NLCB.</T>}
        <T mute size={12.5}>Approx winnings - tax may apply.</T>
      </>}

      {e.status === 'lost' && e.draw && <>
        <H3>Result</H3>
        <KV k="Number drawn" v={`${e.draw.n} ${MARKS[e.draw.n]}`} />
        <T bold color={c.red} style={{ marginTop: 6 }}>This ticket didn't win.</T>
      </>}

      <View style={{ flexDirection: 'row', marginTop: 18 }}>
        <Button kind="danger" icon="trash" label={confirm ? 'Tap again to remove' : 'Remove ticket'}
          onPress={() => { if (!confirm) return setConfirm(true); actions.removeTicket(t.id); router.back(); }} />
      </View>
      {t.times.length > 1 && <T mute size={12.5}>Removing deletes all {t.times.length} draw times on this ticket.</T>}
    </Sheet>
  );
}
