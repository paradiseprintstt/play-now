import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Card, T, Stats, Stat, Button, NumBall, Pill } from '@/components/ui';
import { DRAW_NAMES, entries, fmtDate, megaLabel, money } from '@/lib/playwhe';
import { useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

export default function Tickets() {
  const c = useColors();
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const en = entries(tickets, map);
  const won = en.filter((e) => e.status === 'won');
  const total = won.reduce((s, e) => s + e.won, 0);
  const lost = en.filter((e) => e.status === 'lost').length;
  const pending = en.length - won.length - lost;
  const recent = [...tickets].sort((a, b) => b.created - a.created).slice(0, 5);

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
        {recent.length === 0 && <T mute>No tickets yet. Build one in the Calculator and save it.</T>}
        {recent.map((t) => (
          <View key={t.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <NumBall n={t.num} />
              <View style={{ flex: 1 }}>
                <T bold>{money(t.amt)} on {t.num}</T>
                <T mute size={13}>{megaLabel(t)} · {fmtDate(t.date)}</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {en.filter((e) => e.ticket === t).map((e) => (
                <Pressable key={e.time} onPress={() => router.push({ pathname: '/ticket/[key]', params: { key: `${t.id}|${e.time}` } })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="button">
                  <T size={13}>{DRAW_NAMES[e.time]}</T><Pill status={e.status} won={money(e.won)} />
                </Pressable>))}
            </View>
          </View>
        ))}
        <T mute size={12.5} style={{ marginTop: 10 }}>Older tickets are in My tickets at the top right.</T>
      </Card>
    </Screen>
  );
}
