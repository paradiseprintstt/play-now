import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Card, T, NumBall, DrawBalls, Button, Pill, H3 } from '@/components/ui';
import { DRAW_CLOCK, DRAW_MINUTES, DRAW_NAMES, MARKS, drawKey, entries, fmtDate, money, ttNow } from '@/lib/playwhe';
import { syncConfigured, syncDraws, useDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

export default function Today() {
  const c = useColors();
  const { all, map } = useDraws();
  const sync = useStore((s) => s.sync);
  const tickets = useStore((s) => s.tickets);
  const now = ttNow();
  const latest = all[all.length - 1];
  const mine = entries(tickets, map).filter((e) => e.ticket.date === now.date);

  const syncText =
    !syncConfigured() ? 'Automatic updates are not set up yet. Add draws in Stats.'
    : sync.status === 'syncing' ? 'Checking for new draws...'
    : sync.status === 'error' ? `Couldn't check for new draws (${sync.message}). Pull again later.`
    : sync.at ? `Checked ${new Date(sync.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}${sync.added ? `, ${sync.added} new` : ''}.`
    : 'Not checked yet.';

  return (
    <Screen>
      <Card title={`Today, ${fmtDate(now.date)}`} sub="Results usually appear 2 to 5 minutes after each draw.">
        <View style={{ gap: 10 }}>
          {DRAW_NAMES.map((name, t) => {
            const d = map.get(drawKey(now.date, t));
            const due = now.minutes >= DRAW_MINUTES[t];
            return (
              <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderBottomWidth: t < 3 ? 1 : 0, borderBottomColor: c.line }}>
                {d ? <NumBall n={d.n} size={44} yellow /> : <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: c.line }} />}
                <View style={{ flex: 1, gap: 3 }}>
                  <T bold>{name} <T mute size={13}>{DRAW_CLOCK[t]}</T></T>
                  {d ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><T mute size={13}>{MARKS[d.n]}</T><DrawBalls draw={d} /></View>
                    : <T mute size={13}>{due ? 'Waiting for the result' : 'Not drawn yet'}</T>}
                </View>
              </View>
            );
          })}
        </View>
        <T mute size={12.5} style={{ marginTop: 10 }}>{syncText}</T>
        {syncConfigured() && <View style={{ marginTop: 8, flexDirection: 'row' }}><Button small kind="ghost" icon="refresh" label="Check now" onPress={syncDraws} /></View>}
      </Card>

      <Card title="Your tickets today">
        {mine.length === 0
          ? <View style={{ gap: 10 }}><T mute>No tickets for today.</T><View style={{ flexDirection: 'row' }}><Button label="Build a ticket" icon="add" onPress={() => router.push('/calculator')} /></View></View>
          : mine.map((e) => (
            <View key={e.ticket.id + e.time} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <NumBall n={e.ticket.num} size={34} />
              <T style={{ flex: 1 }}>{DRAW_NAMES[e.time]}</T>
              <Pill status={e.status} won={money(e.won)} />
            </View>
          ))}
      </Card>

      {latest && (
        <Card title="Latest draws">
          {all.slice(-8).reverse().map((d) => (
            <View key={d.d + d.t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }}>
              <NumBall n={d.n} size={34} />
              <T mute size={13} style={{ flex: 1 }}>{fmtDate(d.d)} · {DRAW_NAMES[d.t]}</T>
              <DrawBalls draw={d} />
            </View>
          ))}
          <H3>Stats, not tips</H3>
          <T mute size={12.5}>Every draw is independent. Past results don't change the odds of the next one.</T>
        </Card>
      )}
    </Screen>
  );
}
