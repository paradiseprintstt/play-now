import { GameTickets } from '@/games/screens';
import { MoroSays } from '@/components/Moro';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Card, T, Stats, Stat, Button } from '@/components/ui';
import { SlipRow } from '@/components/SlipRow';
import { entries, money, slipKeyOf, slips } from '@/lib/playwhe';
import { useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

function PlayWheTickets() {
  const c = useColors();
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const en = entries(tickets, map);
  const won = en.filter((e) => e.status === 'won');
  const total = won.reduce((s, e) => s + e.won, 0);
  const lost = en.filter((e) => e.status === 'lost').length;
  const pending = en.length - won.length - lost;
  const allSlips = slips(en);
  const created = (k: string) => Math.max(...tickets.filter((t) => slipKeyOf(t) === k.split('|')[0]).map((t) => t.created));
  const recent = [...allSlips].sort((x, y) => created(y.key) - created(x.key) || y.time - x.time).slice(0, 5);

  return (
    <Screen>
      <Card title="Ticket tracker" sub="Tickets check themselves against the results. Draws without a result yet stay pending.">
        <Stats>
          <Stat value={money(total)} label="Total winnings" color={c.green} />
          <Stat value={`${won.length} / ${lost}`} label="Won / Lost" />
          <Stat value={String(pending)} label="Pending" />
        </Stats>
        <T mute size={12.5} style={{ marginTop: 8 }}>Approx winnings - tax may apply.</T>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button icon="add" label="New ticket" onPress={() => router.push('/calculator')} />
          <Button kind="ghost" icon="cart" label="All my tickets" onPress={() => router.push('/my-tickets')} />
        </View>
      </Card>

      <Card title="5 most recent tickets">
        {recent.length === 0 && <MoroSays pose="shell" motion="wiggle" size={72}>No tickets yet. Build one in the Calculator and save it.</MoroSays>}
        <View style={{ gap: 8 }}>{recent.map((s) => <SlipRow key={s.key} s={s} />)}</View>
        <T mute size={12.5} style={{ marginTop: 10 }}>Older tickets are in My tickets at the top right.</T>
      </Card>
    </Screen>
  );
}

// Play Whe has the full screen; the other NLCB games get their own version of it.
export default function TicketsSwitch() {
  const game = useStore((s) => s.game);
  return game === 'playwhe' ? <PlayWheTickets /> : <GameTickets />;
}
