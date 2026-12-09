import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Sheet } from '@/components/Sheet';
import { H3, NumBall, T } from '@/components/ui';
import { DRAW_NAMES, type Entry, entries, fmtDate, money } from '@/lib/playwhe';
import { useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

export default function MyTickets() {
  const c = useColors();
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const en = entries(tickets, map);
  const order = (a: Entry, b: Entry) => (a.ticket.date < b.ticket.date ? -1 : a.ticket.date > b.ticket.date ? 1 : a.time - b.time);
  const pending = en.filter((e) => e.status === 'pending').sort(order);
  const past = en.filter((e) => e.status !== 'pending').sort((a, b) => order(b, a));

  const row = (e: Entry) => {
    const col = e.status === 'won' ? c.green : e.status === 'lost' ? c.red : c.ink;
    return (
      <Pressable key={`${e.ticket.id}|${e.time}`} accessibilityRole="button"
        onPress={() => router.push({ pathname: '/ticket/[key]', params: { key: `${e.ticket.id}|${e.time}` } })}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.chip : c.card })}>
        <NumBall n={e.ticket.num} yellow={e.status !== 'pending'} />
        <View style={{ flex: 1 }}>
          <T bold color={col}>Number {e.ticket.num}</T>
          <T mute size={13}>{fmtDate(e.ticket.date)} · {DRAW_NAMES[e.time]}</T>
        </View>
        <T bold color={col}>{e.status === 'won' ? money(e.won) : e.status === 'lost' ? 'Lost' : 'Pending'}</T>
      </Pressable>
    );
  };

  return (
    <Sheet title="My tickets">
      <H3>Pending ({pending.length})</H3>
      {pending.length ? pending.map(row) : <T mute>Nothing pending.</T>}
      <H3>Past ({past.length})</H3>
      {past.length ? past.map(row) : <T mute>No past tickets yet.</T>}
    </Sheet>
  );
}
