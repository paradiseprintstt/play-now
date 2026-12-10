import { MoroSays } from '@/components/Moro';
import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Sheet } from '@/components/Sheet';
import { Button, DrawBalls, H3, KV, NumBall, Pill, T } from '@/components/ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS, MEGA_NAMES, entries, fmtDate, megaLabel, money, pad2, slips, slipKeyOf, ticketMath } from '@/lib/playwhe';
import { actions, useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

export default function SlipDetail() {
  const c = useColors();
  const { key } = useLocalSearchParams<{ key: string }>();
  const [slipKey] = String(key ?? '').split('|');
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const [confirm, setConfirm] = useState(false);
  const s = slips(entries(tickets.filter((t) => slipKeyOf(t) === slipKey), map)).find((x) => x.key === key);
  if (!s) return <Sheet title="Ticket" back><T mute>This ticket was removed.</T></Sheet>;

  const draw = s.entries[0].draw;
  const times = s.entries[0].ticket.times.length;
  const best = Math.max(...s.entries.map((e) => ticketMath(e.ticket, e.ticket.m).ifPlays));
  const bestUp = Math.max(...s.entries.map((e) => ticketMath(e.ticket, e.ticket.m).upTo));

  return (
    <Sheet title={s.nums.length > 1 ? `Slip of ${s.nums.length}` : `Ticket ${s.nums[0]}`} back>
      <T bold size={17}>{fmtDate(s.date)}, {DRAW_NAMES[s.time]}</T>
      <T mute>{DRAW_CLOCK[s.time]}</T>

      {draw && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <T mute>Drawn:</T><NumBall n={draw.n} size={34} yellow /><T bold>{MARKS[draw.n]}</T><DrawBalls draw={draw} />
        </View>
      )}

      <H3 tip="mark">Your numbers</H3>
      {s.entries.map((e) => {
        const r = ticketMath(e.ticket, e.ticket.m);
        return (
          <View key={e.ticket.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <NumBall n={e.ticket.num} size={36} />
            <View style={{ flex: 1 }}>
              <T bold size={14}>{pad2(e.ticket.num)} {MARKS[e.ticket.num]}</T>
              <T mute size={12.5}>{money(r.lines * r.amt)} on number · {megaLabel(e.ticket)}</T>
              {e.hit.length > 0 && <T size={12.5} color={c.green}>{e.hit.map((k) => MEGA_NAMES[k]).join(', ')} paid</T>}
            </View>
            <Pill status={e.status} won={money(e.won)} />
          </View>
        );
      })}

      <H3>Totals</H3>
      <KV k="Total wagered" v={money(s.wagered)} />
      {s.status === 'pending' && <>
        <KV k="If one of your numbers plays" v={money(best)} />
        <KV k="Up to, with mega balls" v={money(bestUp)} vColor={c.green} />
        <T mute size={12.5}>Waiting for this draw. Approx winnings - tax may apply.</T>
      </>}
      {s.status === 'won' && <><KV k="You won" v={money(s.won)} vColor={c.green} /><T mute size={12.5}>Approx winnings - tax may apply.</T>
        <View style={{ marginTop: 10 }}><MoroSays pose="cheer" motion="cheer">{`You won about ${money(s.won)}! Take your ticket to an agent to collect.`}</MoroSays></View></>}
      {s.status === 'lost' && <><T bold color={c.red} style={{ marginTop: 6 }}>This slip didn't win.</T>
        <View style={{ marginTop: 10 }}><MoroSays pose="shrug">Not this time. Every draw is separate, so past results don't change the odds.</MoroSays></View></>}

      <View style={{ flexDirection: 'row', marginTop: 18 }}>
        <Button kind="danger" icon="trash" label={confirm ? 'Tap again to remove' : s.nums.length > 1 ? 'Remove slip' : 'Remove ticket'}
          onPress={() => { if (!confirm) return setConfirm(true); actions.removeSlip(slipKey); router.back(); }} />
      </View>
      {times > 1 && <T mute size={12.5}>Removing deletes this {s.nums.length > 1 ? 'slip' : 'ticket'} for all {times} draw times.</T>}
    </Sheet>
  );
}
