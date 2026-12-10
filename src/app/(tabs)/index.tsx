import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { InstallBanner } from '@/components/InstallBanner';
import { Screen, Card, T, NumBall, DrawBalls, Button, NextDrawCard } from '@/components/ui';
import { SlipRow } from '@/components/SlipRow';
import { MoroSays, type Pose } from '@/components/Moro';
import { InfoTip } from '@/components/InfoTip';
import { DRAW_CLOCK, DRAW_MINUTES, DRAW_NAMES, MARKS, drawKey, entries, fmtDate, money, pad2, slips, ttNow } from '@/lib/playwhe';
import { syncConfigured, syncDraws, useDraws, useStore, waitingFor } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

const LONG_DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LONG_MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Today() {
  const c = useColors();
  const { all, map } = useDraws();
  const sync = useStore((s) => s.sync);
  const tickets = useStore((s) => s.tickets);
  const now = ttNow();
  const d = new Date(now.date + 'T12:00:00Z');
  // Today's draws already show at the top, so Previous draws starts from yesterday.
  const earlier = all.filter((x) => x.d < now.date);
  const mine = slips(entries(tickets, map)).filter((s) => s.date === now.date).sort((a, b) => a.time - b.time);

  // What Moro says at the top of the page.
  const wonToday = mine.filter((s) => s.status === 'won');
  const lastT = [3, 2, 1, 0].find((t) => map.has(drawKey(now.date, t)));
  const nextT = [0, 1, 2, 3].find((t) => now.minutes < DRAW_MINUTES[t]);
  const nextLine = nextT === undefined ? 'That was the last draw for today.' : `Next up: ${DRAW_NAMES[nextT]} at ${DRAW_CLOCK[nextT]}.`;
  let moro: { pose: Pose; motion: 'idle' | 'cheer' | 'wiggle'; text: string };
  if (wonToday.length) moro = { pose: 'cheer', motion: 'cheer', text: `Your ticket won! About ${money(wonToday.reduce((a, s) => a + s.won, 0))} today.` };
  else if (lastT === undefined) moro = { pose: 'wave', motion: 'idle', text: `Hi, I'm Moro! ${nextT === undefined ? 'No results yet today.' : `First draw is ${DRAW_NAMES[nextT]} at ${DRAW_CLOCK[nextT]}.`}` };
  else {
    const n = map.get(drawKey(now.date, lastT))!.n;
    moro = n === 25
      ? { pose: 'cheer', motion: 'cheer', text: `${DRAW_NAMES[lastT]} played 25, Morocoy. That's me! ${nextLine}` }
      : { pose: 'point', motion: 'wiggle', text: `${DRAW_NAMES[lastT]} played ${n}, ${MARKS[n]}. ${nextLine}` };
  }

  const waiting = waitingFor();
  const at = sync.at ? new Date(sync.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const syncText =
    !syncConfigured() ? 'Automatic updates are not set up yet.'
    : sync.status === 'syncing' ? 'Checking for new draws...'
    : sync.status === 'error' ? `Couldn't check for new draws (${sync.message}). Trying again shortly.`
    : waiting !== null ? `${DRAW_NAMES[waiting]} result not out yet. It usually shows 5 to 10 minutes after the draw. Checking every minute${at ? ` (last ${at})` : ''}.`
    : sync.at ? `Checked ${at}. ${sync.added ? `${sync.added} new result${sync.added > 1 ? 's' : ''} added.` : 'All results are up to date.'}`
    : 'Not checked yet.';

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: 6 }}>
        <T mute size={13} bold>{LONG_DAY[d.getUTCDay()]}, {d.getUTCDate()} {LONG_MONTH[d.getUTCMonth()]}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.8 }}>Today's draws</Text><InfoTip k="draw" size={20} /></View>
      </View>

      <MoroSays pose={moro.pose} motion={moro.motion}>{moro.text}</MoroSays>

      <InstallBanner />

      <NextDrawCard />

      <Card style={{ paddingVertical: 6 }}>
        {DRAW_NAMES.map((name, t) => {
          const dr = map.get(drawKey(now.date, t));
          const due = now.minutes >= DRAW_MINUTES[t];
          return (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: t ? 1 : 0, borderTopColor: c.line }}>
              {dr ? <NumBall n={dr.n} size={44} />
                : <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: c.line }} />}
              <View style={{ flex: 1 }}>
                <T bold size={14}>{dr ? MARKS[dr.n] : name}</T>
                <T mute size={12}>{name} · {DRAW_CLOCK[t]}{!dr ? (due ? ' · waiting for result' : ' · not drawn yet') : ''}</T>
              </View>
              {dr && <DrawBalls draw={dr} />}
            </View>
          );
        })}
      </Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -4 }}>
        <T mute size={12} style={{ flex: 1 }}>{syncText}</T>
        {syncConfigured() && <Button small kind="ghost" icon="refresh" label="Check now" onPress={syncDraws} />}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 17 }}>Your tickets today</Text><InfoTip k="slip" /></View>
        <Text onPress={() => router.push('/my-tickets')} style={{ color: c.blue2, fontFamily: fonts.bodyBold, fontSize: 13 }}>See all</Text>
      </View>
      {mine.length === 0
        ? <Card><View style={{ gap: 10 }}><T mute>No tickets for today.</T><View style={{ flexDirection: 'row' }}><Button label="Build a ticket" icon="add" onPress={() => router.push('/calculator')} /></View></View></Card>
        : <View style={{ gap: 8 }}>{mine.map((s) => <SlipRow key={s.key} s={s} />)}</View>}

      {earlier.length > 0 && (
        <Card title="Previous draws">
          {earlier.slice(-8).reverse().map((x, i) => (
            <View key={x.d + x.t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <NumBall n={x.n} size={34} />
              <T mute size={13} style={{ flex: 1 }}>{fmtDate(x.d)} · {DRAW_NAMES[x.t]}</T>
              <DrawBalls draw={x} />
            </View>
          ))}
          <T mute size={12} style={{ marginTop: 8 }}>Every draw is independent. Past results don't change the odds of the next one.</T>
        </Card>
      )}
    </Screen>
  );
}
