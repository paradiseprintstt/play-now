// Install guide. Also works as a share link: /play-now/install
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '@/components/Sheet';
import { T, Button, Card } from '@/components/ui';
import { promptInstall, useInstall } from '@/lib/install';
import { useColors } from '@/lib/theme';

type Step = { icon: keyof typeof Ionicons.glyphMap; title: string; text: string };
const IOS: Step[] = [
  { icon: 'share-outline', title: 'Tap Share', text: 'The square with an arrow pointing up. In Safari it is at the bottom of the screen. In Chrome it is at the top right.' },
  { icon: 'add-circle-outline', title: 'Tap "Add to Home Screen"', text: 'Scroll down the list to find it. If you don\'t see it, tap "Edit Actions" or "More" first.' },
  { icon: 'checkmark-circle-outline', title: 'Tap "Add"', text: 'Play Now now has its own icon on your home screen. Open it from there and it works like an app.' },
];
const ANDROID: Step[] = [
  { icon: 'ellipsis-vertical', title: 'Tap the menu ⋮', text: 'The three dots at the top right of Chrome.' },
  { icon: 'download-outline', title: 'Tap "Install app" or "Add to Home screen"', text: 'Then tap Install.' },
  { icon: 'checkmark-circle-outline', title: 'Open it from your home screen', text: 'Play Now now has its own icon and opens like an app.' },
];

function Steps({ steps }: { steps: Step[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 14 }}>
      {steps.map((s, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={s.icon} size={24} color={c.blue} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T bold size={15}>{i + 1}. {s.title}</T>
            <T mute size={13}>{s.text}</T>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Install() {
  const c = useColors();
  const { kind, canPrompt } = useInstall();
  const [done, setDone] = useState(false);
  const link = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/play-now/install` : 'https://paradiseprintstt.github.io/play-now/install';
  const share = () => Share.share({ message: `Play Whe results, stats and a ticket tracker. Get Play Now free: ${link}` }).catch(() => {});

  return (
    <Sheet title="Get the app">
      {kind === 'installed' || done ? (
        <Card title="You're all set" sub="Play Now is on your home screen. Open it from there any time." />
      ) : canPrompt ? (
        <Card title="Install Play Now" sub="Free. No app store needed. Adds an icon to your home screen and opens full screen, like any app.">
          <View style={{ flexDirection: 'row', marginTop: 4 }}><Button icon="download-outline" label="Install now" onPress={async () => setDone(await promptInstall())} /></View>
        </Card>
      ) : kind === 'ios' ? (
        <Card title="Add Play Now to your iPhone" sub="Free, no App Store needed. It takes 3 taps."><Steps steps={IOS} /></Card>
      ) : kind === 'android' ? (
        <Card title="Add Play Now to your phone" sub="Free, no Play Store needed. It takes 3 taps."><Steps steps={ANDROID} /></Card>
      ) : (
        <>
          <Card title="Open this on your phone" sub={`Go to ${link} on your phone, then follow the steps for your phone below.`} />
          <Card title="iPhone"><Steps steps={IOS} /></Card>
          <Card title="Android"><Steps steps={ANDROID} /></Card>
        </>
      )}
      <Card title="Share with a friend" sub="Send them the link. It opens straight to these install steps.">
        <View style={{ flexDirection: 'row', marginTop: 4 }}><Button kind="ghost" icon="share-social-outline" label="Share Play Now" onPress={share} /></View>
        <T mute size={12} style={{ marginTop: 6 }} color={c.mute}>{link}</T>
      </Card>
    </Sheet>
  );
}
