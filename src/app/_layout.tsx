import { useEffect, useState } from 'react';
import { GAMES, type GameKey } from '@/games/config';
import { countVisit } from '@/lib/usage';
import { APP_BUILD } from '@/lib/version';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker';
import { Intro } from '@/components/Intro';
import { ToastHost } from '@/components/Toast';
import { actions, getState, hydrate, syncDraws, useStore, waitingFor } from '@/lib/store';
import { ttNow } from '@/lib/playwhe';
import { useColors } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
const SYNC_EVERY_MS = 3 * 60 * 1000;

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, PermanentMarker_400Regular });
  const [intro, setIntro] = useState(true);
  const ready = useStore((s) => s.ready);
  const c = useColors();

  useEffect(() => {
    hydrate(ttNow().date).then(() => {
      // A notification opens the app on its game (?game=pick2).
      if (Platform.OS === 'web') {
        const g = new URLSearchParams(window.location.search).get('game');
        if (g && GAMES.some((x) => x.key === g)) actions.setGame(g as GameKey);
      }
      syncDraws();
      countVisit(getState().game, APP_BUILD);
    });
  }, []);

  // Check for new draws when the app comes to the front, and every few minutes while it's open.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && syncDraws());
    // Every minute while a result is due; otherwise every few minutes.
    const id = setInterval(() => {
      const last = getState().sync.at ?? 0;
      if (waitingFor() !== null || Date.now() - last >= SYNC_EVERY_MS) syncDraws();
    }, 60 * 1000);
    return () => { sub.remove(); clearInterval(id); };
  }, []);

  useEffect(() => { if (fontsLoaded && ready) SplashScreen.hideAsync().catch(() => {}); }, [fontsLoaded, ready]);
  if (!fontsLoaded || !ready) return null;

  return (
    <>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="my-tickets" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ticket/[key]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ticket-guide" options={{ presentation: 'modal' }} />
        <Stack.Screen name="install" options={{ presentation: 'modal' }} />
        <Stack.Screen name="owner" options={{ presentation: 'modal' }} />
        <Stack.Screen name="practice" options={{ presentation: 'modal' }} />
        <Stack.Screen name="lesson/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
      <ToastHost />
      {intro && <Intro onDone={() => { setIntro(false); if (!getState().onboarded) setTimeout(() => router.push('/welcome'), 60); }} />}
    </>
  );
}

/** If a screen ever crashes, show a friendly way back instead of a blank page. */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#F5F7FB', gap: 14 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: '#0B1B3D', textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 15, color: '#5B6785', textAlign: 'center' }}>Your tickets are safe on this phone. Try again, or reload the app.</Text>
      <Pressable onPress={() => { retry(); }} style={{ backgroundColor: '#FFC72C', paddingVertical: 12, paddingHorizontal: 22, borderRadius: 14 }}>
        <Text style={{ fontWeight: '800', color: '#0B1B3D' }}>Try again</Text>
      </Pressable>
      {Platform.OS === 'web' && (
        <Pressable onPress={() => window.location.assign('/play-now/')}><Text style={{ color: '#0B3D91', fontWeight: '700' }}>Reload the app</Text></Pressable>
      )}
    </View>
  );
}
