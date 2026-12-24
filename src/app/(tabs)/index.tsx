import { PracticeCard } from '@/components/PracticeCard';
import { GameToday } from '@/games/screens';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { InstallBanner } from '@/components/InstallBanner';
import { Screen, Card, T, NumBall, DrawBalls, Button, NextDrawCard } from '@/components/ui';
import { StackedSlips } from '@/components/StackedSlips';
import { DrawHistory } from '@/components/DrawHistory';
import { MoroSays, type Pose } from '@/components/Moro';
import { InfoTip } from '@/components/InfoTip';
import { DRAW_CLOCK, DRAW_MINUTES, DRAW_NAMES, MARKS, addDays, dayLabel, drawKey, entries, fmtDate, money, pad2, slips, ttNow, whenLabel } from '@/lib/playwhe';
import { syncConfigured, syncDraws, useDraws, useStore, waitingFor } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

const LONG_DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LONG_MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function PlayWheToday() {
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
  // Draws whose time has come today but whose result isn't in the app yet.
  // (Only the last 2 hours count: an older gap means the result is missing, not on its way.)
  const pending = [0, 1, 2, 3].filter((t) => now.minutes >= DRAW_MINUTES[t] && now.minutes - DRAW_MINUTES[t] <= 120 && !map.has(drawKey(now.date, t)));
  const lastT = [3, 2, 1, 0].find((t) => map.has(drawKey(now.date, t)));
  const latest = all[all.length - 1]; // the newest result we have, even from yesterday
  const nextT = [0, 1, 2, 3].find((t) => now.minutes < DRAW_MINUTES[t]);
  const nextDate = nextT === undefined ? addDays(now.date, 1) : now.date;
  const nextLine = `Next draw is ${DRAW_CLOCK[nextT ?? 0]} ${whenLabel(nextDate)}.`;
  const lastLine = latest ? `Last draw: ${latest.n} (${MARKS[latest.n]}), ${latest.d === now.date ? '' : `${dayLabel(latest.d).toLowerCase()} `}${DRAW_CLOCK[latest.t]}.` : '';
  let moro: { pose: Pose; motion: 'idle' | 'cheer' | 'wiggle'; text: string };
  if (wonToday.length) moro = { pose: 'cheer', motion: 'cheer', text: `Your ticket won! About ${money(wonToday.reduce((a, s) => a + s.won, 0))} today.` };
  else if (pending.length && (lastT === undefined || pending.some((t) => t > lastT))) {
    // A draw has played but its result isn't posted yet: say so, and don't skip ahead to the draw after it.
    const waitFor = pending.filter((t) => lastT === undefined || t > lastT).map((t) => DRAW_CLOCK[t]);
    moro = { pose: 'think', motion: 'idle', text: `${lastLine} Waiting on the ${waitFor.join(' and ')} result${waitFor.length > 1 ? 's' : ''}. After that, ${nextLine.charAt(0).toLowerCase()}${nextLine.slice(1)}`.trim() };
  } else if (!latest) moro = { pose: 'wave', motion: 'idle', text: `Hi, I'm Moro! ${nextLine}` };
  else {
    const n = latest.n;
    moro = n === 25
      ? { pose: 'cheer', motion: 'cheer', text: `${lastLine.replace('(Morocoy)', '(Morocoy), that\'s me!')} ${nextLine}` }
      : { pose: 'point', motion: 'wiggle', text: `${lastLine} ${nextLine}` };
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
        ? <Card><View style={{ gap: 10 }}><T mute>No tickets for today.</T><View style={{ flexDirection: 'row' }}><Button label="Add a ticket" icon="add" onPress={() => router.push('/calculator')} /></View></View></Card>
        : <StackedSlips slips={mine} />}

      <PracticeCard />
      {earlier.length > 0 && <DrawHistory title="Previous draws" sub="Tap the calendar to find a day or a month." draws={earlier} />}
    </Screen>
  );
}

// Play Whe has the full screen; the other NLCB games get their own version of it.
export default function TodaySwitch() {
  const game = useStore((s) => s.game);
  return game === 'playwhe' ? <PlayWheToday /> : <GameToday />;
}
