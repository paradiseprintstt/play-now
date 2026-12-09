import { Sheet } from '@/components/Sheet';
import { SlipRow } from '@/components/SlipRow';
import { H3, T } from '@/components/ui';
import { type Slip, entries, slips } from '@/lib/playwhe';
import { useDraws, useStore } from '@/lib/store';

export default function MyTickets() {
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const all = slips(entries(tickets, map));
  const order = (a: Slip, b: Slip) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.time - b.time);
  const pending = all.filter((s) => s.status === 'pending').sort(order);
  const past = all.filter((s) => s.status !== 'pending').sort((a, b) => order(b, a));
  return (
    <Sheet title="My tickets">
      <H3>Pending ({pending.length})</H3>
      {pending.length ? pending.map((s) => <SlipRow key={s.key} s={s} />) : <T mute>Nothing pending.</T>}
      <H3>Past ({past.length})</H3>
      {past.length ? past.map((s) => <SlipRow key={s.key} s={s} />) : <T mute>No past tickets yet.</T>}
    </Sheet>
  );
}
