import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Figtree_500Medium, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker';
import { Intro } from '@/components/Intro';
import { hydrate, syncDraws, useStore } from '@/lib/store';
import { ttNow } from '@/lib/playwhe';
import { useColors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
const SYNC_EVERY_MS = 3 * 60 * 1000;

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold, Figtree_500Medium, Figtree_700Bold, PermanentMarker_400Regular });
  const [intro, setIntro] = useState(true);
  const ready = useStore((s) => s.ready);
  const c = useColors();

  useEffect(() => { hydrate(ttNow().date).then(syncDraws); }, []);

  // Check for new draws when the app comes to the front, and every few minutes while it's open.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && syncDraws());
    const id = setInterval(syncDraws, SYNC_EVERY_MS);
    return () => { sub.remove(); clearInterval(id); };
  }, []);

  useEffect(() => { if (fontsLoaded && ready) SplashScreen.hideAsync().catch(() => {}); }, [fontsLoaded, ready]);
  if (!fontsLoaded || !ready) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="my-tickets" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ticket/[key]" options={{ presentation: 'modal' }} />
      </Stack>
      {intro && <Intro onDone={() => setIntro(false)} />}
    </>
  );
}
