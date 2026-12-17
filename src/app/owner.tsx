// Owner page: how many people use Play Now. Counts only. Opened by tapping the version in Settings 5 times.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { Button, Card, T } from '@/components/ui';
import { PUSH_URL } from '@/lib/push';
import { fmtDate } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';

type Stats = {
  totals: { devices: number; installed: number; week: number; month: number; subscribers: number };
  daily: { day: string; users: number; installed: number }[];
  newDevices: { day: string; users: number }[];
  os: { os: string; users: number }[];
  games: { game: string; visits: number }[];
};
const GAME_NAMES: Record<string, string> = { playwhe: 'Play Whe', pick2: 'Pick 2', pick4: 'Pick 4', cashpot: 'Cash Pot', lottoplus: 'Lotto Plus', wfl: 'Win for Life' };
const OS_NAMES: Record<string, string> = { android: 'Android', ios: 'iPhone', desktop: 'Computer', other: 'Other' };

export default function Owner() {
  const c = useColors();
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState(false);
  const load = () => { setErr(false); fetch(`${PUSH_URL}/stats`).then((r) => r.json()).then(setS).catch(() => setErr(true)); };
  useEffect(load, []);

  const Big = ({ n, label }: { n: number; label: string }) => (
    <View style={{ flex: 1, minWidth: 140, backgroundColor: c.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: c.line }}>
      <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 28 }}>{(n ?? 0).toLocaleString('en-US')}</Text>
      <T mute size={12.5}>{label}</T>
    </View>
  );
  const max = Math.max(1, ...(s?.daily ?? []).map((d) => d.users));
  return (
    <Sheet title="Who uses Play Now">
      {err && <Card><T>Couldn't load the numbers. Check your connection.</T><Button small label="Try again" onPress={load} /></Card>}
      {!s && !err && <T mute>Loading…</T>}
      {s && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Big n={s.daily[s.daily.length - 1]?.users ?? 0} label="Used it today" />
            <Big n={s.totals.week} label="Last 7 days" />
            <Big n={s.totals.month} label="Last 30 days" />
            <Big n={s.totals.devices} label="Phones ever" />
            <Big n={s.totals.installed} label="Installed the app" />
            <Big n={s.totals.subscribers} label="Get notifications" />
          </View>
          <Card title="People each day" sub="Last 30 days. One count per phone per day.">
            {s.daily.length ? s.daily.slice().reverse().map((d) => (
              <View key={d.day} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}>
                <T size={12.5} style={{ width: 82 }}>{fmtDate(d.day)}</T>
                <View style={{ flex: 1, height: 14, backgroundColor: c.chip, borderRadius: 7, overflow: 'hidden' }}>
                  <View style={{ width: `${(d.users / max) * 100}%`, height: '100%', backgroundColor: c.blue, borderRadius: 7 }} />
                </View>
                <T bold size={12.5} style={{ width: 34, textAlign: 'right' }}>{d.users}</T>
              </View>
            )) : <T mute>No visits counted yet.</T>}
          </Card>
          <Card title="Phones" sub="Every phone counted so far.">
            {s.os.map((o) => <T key={o.os}>{OS_NAMES[o.os] ?? o.os}: {o.users}</T>)}
          </Card>
          <Card title="Games open" sub="Which game people had open, last 30 days.">
            {s.games.map((g) => <T key={g.game}>{GAME_NAMES[g.game] ?? (g.game || 'Unknown')}: {g.visits}</T>)}
          </Card>
          <T mute size={12}>Counts start 17 Dec 2026. People who chose "Don't count me" aren't included. New phones in the last 30 days: {s.newDevices.reduce((n, d) => n + d.users, 0)}.</T>
        </>
      )}
    </Sheet>
  );
}
