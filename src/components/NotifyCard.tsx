import { useEffect, useState } from 'react';
import { Card, T, Row, Chip, Button } from '@/components/ui';
import { useColors } from '@/lib/theme';
import { DEFAULT_PREFS, PUSH_GAMES, loadPrefs, pushSupport, savePrefs, type PushGame, type PushPrefs } from '@/lib/push';

const WHY: Record<string, string> = {
  'ios-install': 'On iPhone, notifications only work from the installed app. Add Play Now to your Home Screen (Settings › Get the app), open it from there, then come back here.',
  unsupported: "This browser can't show notifications. Try Chrome on Android, or the installed app on iPhone.",
  blocked: 'Notifications are blocked for Play Now. Allow them in your browser or phone settings, then come back here.',
  'not-ready': 'Notifications are almost ready. They will switch on here in an update soon.',
};

/** Settings card: pick games, results and the optional countdown alerts. */
export function NotifyCard() {
  const c = useColors();
  const [p, setP] = useState<PushPrefs>(DEFAULT_PREFS);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const support = pushSupport();
  useEffect(() => { loadPrefs().then(setP); }, []);

  const change = (q: Partial<PushPrefs>) => { setP({ ...p, ...q }); setDirty(true); setMsg(null); };
  const toggleGame = (g: PushGame) => change({ games: p.games.includes(g) ? p.games.filter((x) => x !== g) : [...p.games, g] });

  const save = async (next: PushPrefs, test = false) => {
    setBusy(true); setMsg(null);
    try {
      setP(await savePrefs(next, test)); setDirty(false);
      setMsg({ ok: true, text: !next.on ? 'Notifications are off.' : test ? 'Notifications are on. You should get a test alert now.' : 'Saved.' });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error && e.message === 'permission' ? 'Notifications were not allowed. You can allow them in your phone or browser settings.' : "Couldn't save just now. Check your connection and try again." });
    }
    setBusy(false);
  };

  if (support !== 'ok') return <Card title="Notifications" sub="Results as soon as they're in, and optional reminders before draws."><T mute size={13}>{WHY[support]}</T></Card>;

  if (!p.on) {
    return (
      <Card title="Notifications" sub="Get each result as soon as it's in. Reminders before draws are optional.">
        <Row><Button icon="notifications-outline" label={busy ? 'Turning on…' : 'Turn on notifications'} disabled={busy} onPress={() => save({ ...p, on: true }, true)} /></Row>
        {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 6 }}>{msg.text}</T>}
      </Card>
    );
  }

  return (
    <Card title="Notifications" sub="Pick the games you follow and what you want to hear about.">
      <T bold size={13} style={{ marginBottom: 6 }}>Games</T>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>{PUSH_GAMES.map((g) => <Chip key={g.key} label={g.name} on={p.games.includes(g.key)} onPress={() => toggleGame(g.key)} />)}</Row>
      <T bold size={13} style={{ marginTop: 12, marginBottom: 6 }}>Alerts</T>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        <Chip label="Results" on={p.results} onPress={() => change({ results: !p.results })} />
        <Chip label="1 hour before" on={p.hour} onPress={() => change({ hour: !p.hour })} />
        <Chip label="30 min before" on={p.half} onPress={() => change({ half: !p.half })} />
      </Row>
      <T mute size={12.5} style={{ marginTop: 8 }}>Games that draw at the same time share one reminder.</T>
      <T mute size={12.5} style={{ marginTop: 4 }}>
        {p.games.includes('pw') && p.results ? 'Ticket alerts are on: when a Play Whe result comes in, the alert tells you if a ticket you saved here won.' : 'Turn on Play Whe and Results to hear when a ticket you saved here wins.'}
      </T>
      <Row style={{ marginTop: 12 }} gap={8}>
        <Button kind="blue" label={busy ? 'Saving…' : 'Save'} disabled={!dirty || busy || !p.games.length} onPress={() => save(p)} />
        <Button kind="ghost" label="Turn off" disabled={busy} onPress={() => save({ ...p, on: false })} />
      </Row>
      {!p.games.length && <T size={13} color={c.red} style={{ marginTop: 6 }}>Pick at least one game.</T>}
      {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 6 }}>{msg.text}</T>}
    </Card>
  );
}
