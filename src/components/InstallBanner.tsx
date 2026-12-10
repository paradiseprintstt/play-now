// Banner on the Today screen inviting people to add Play Now to their home screen.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { T, Button, tap } from './ui';
import { bannerDismissed, dismissBanner, promptInstall, useInstall } from '@/lib/install';
import { useColors } from '@/lib/theme';

export function InstallBanner() {
  const c = useColors();
  const { kind, canPrompt } = useInstall();
  const [hidden, setHidden] = useState(bannerDismissed());
  if (hidden || !(kind === 'ios' || kind === 'android')) return null;

  const install = async () => {
    if (canPrompt) { const ok = await promptInstall(); if (ok) setHidden(true); }
    else router.push('/install');
  };
  const close = () => { tap(); dismissBanner(); setHidden(true); };

  return (
    <View style={{ backgroundColor: c.navy, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="phone-portrait-outline" size={22} color={c.onYellow} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T bold size={15} color={c.onNavy}>Get the Play Now app</T>
        <T size={12.5} color={c.onNavy} style={{ opacity: 0.8 }}>{canPrompt ? 'Free. Adds an icon to your home screen.' : kind === 'ios' ? '3 quick steps to add it to your home screen.' : 'Add it to your home screen in a few taps.'}</T>
      </View>
      <Button small label={canPrompt ? 'Install' : 'Show me'} onPress={install} />
      <Pressable accessibilityLabel="Hide install banner" onPress={close} hitSlop={10}><Ionicons name="close" size={20} color={c.onNavy} /></Pressable>
    </View>
  );
}
