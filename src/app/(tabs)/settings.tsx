import { useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { UsageLine } from '@/components/UsageCard';
import { router } from 'expo-router';
import { Screen, Card, T, Row, Chip, Button, Input } from '@/components/ui';
import { actions, getDraws, syncConfigured, syncDraws, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';
import { NotifyCard } from '@/components/NotifyCard';

import { APP_BUILD } from '@/lib/version';
export { APP_BUILD };

export default function Settings() {
  const c = useColors();
  const theme = useStore((s) => s.theme);
  const userDraws = useStore((s) => s.userDraws);
  const sync = useStore((s) => s.sync);
  const [text, setText] = useState('');
  const [taps, setTaps] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const restore = () => {
    try { const r = actions.restore(text); setMsg({ ok: true, text: `Restored ${r.tickets} tickets and ${r.draws} added draws.` }); setText(''); }
    catch { setMsg({ ok: false, text: "That text isn't a Play Now backup. Paste the whole backup and try again." }); }
  };

  return (
    <Screen>
      <Card title="Appearance" sub="Auto follows your phone. You can also switch with the moon button at the top.">
        <Row gap={6}>{(['auto', 'light', 'dark'] as const).map((v) => <Chip key={v} label={v === 'auto' ? 'Auto' : v === 'light' ? 'Light' : 'Dark'} on={theme === v} onPress={() => actions.setTheme(v)} />)}</Row>
      </Card>

      <NotifyCard />

      <Card title="Draw updates" sub={syncConfigured()
        ? 'Play Now checks for new results when you open it and every few minutes while it is open.'
        : 'Automatic updates are not connected yet. See the setup guide that came with the project.'}>
        <T mute size={13}>{getDraws().all.length.toLocaleString('en-US')} draws loaded.</T>
        {sync.status === 'error' && <T size={13} color={c.red} style={{ marginTop: 4 }}>Last check failed: {sync.message}</T>}
        <Row style={{ marginTop: 10 }}>
          {syncConfigured() && <Button kind="ghost" icon="refresh" label="Check now" onPress={syncDraws} />}
        </Row>
      </Card>

      <Card title="Backup and restore" sub="Tickets and settings are saved on this phone. Share a backup to keep a copy somewhere safe, such as your email or notes.">
        <Row>
          <Button icon="share-outline" label="Share backup" onPress={() => Share.share({ message: actions.backupText() }).catch(() => {})} />
        </Row>
        <Input multiline value={text} onChangeText={setText} placeholder="Paste a backup here to restore it" autoCapitalize="none" autoCorrect={false} style={{ marginTop: 10 }} />
        <View style={{ flexDirection: 'row', marginTop: 10 }}><Button kind="blue" label="Restore" onPress={restore} disabled={!text.trim()} /></View>
        {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 6 }}>{msg.text}</T>}
        <T mute size={12.5} style={{ marginTop: 6 }}>Backups from the Play Now web page work here too.</T>
      </Card>

      {Platform.OS === 'web' && (
        <Card title="Get the app" sub="Add Play Now to your home screen, or share it with a friend.">
          <Row><Button icon="download-outline" label="Install / share" onPress={() => router.push('/install')} /></Row>
        </Card>
      )}

      <Card title="Beginner's guide" sub="The quick walkthrough shown when the app is first opened.">
        <Row><Button kind="ghost" icon="play" label="Show the guide again" onPress={() => router.push('/welcome')} /></Row>
      </Card>

      <Card title="About">
        <UsageLine />
        <Pressable onPress={() => { const n = taps + 1; setTaps(n); if (n >= 5) { setTaps(0); router.push('/owner'); } }} accessibilityLabel={`Version ${APP_BUILD}`}>
          <T mute size={12} style={{ marginBottom: 6 }}>Version {APP_BUILD}</T>
        </Pressable>
        <T mute size={13}>Play Now shows past Play Whe results and works out approximate winnings. Every draw is independent, so hot and overdue numbers are statistics, not predictions. Results come from public results pages and may have gaps. Play Now is not affiliated with NLCB. Winnings are approximate and tax may apply. Play responsibly, and only if you are of legal age.</T>
      </Card>
    </Screen>
  );
}
