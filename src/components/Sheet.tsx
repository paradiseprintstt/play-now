import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useColors } from '@/lib/theme';
import { Button } from './ui';

/** Modal sheet with a blue header and a Close button. */
export function Sheet({ title, children, back, footer }: { title: string; children: ReactNode; back?: boolean; footer?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ backgroundColor: c.bg, paddingTop: Math.max(insets.top, 16), paddingBottom: 10, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ flex: 1, color: c.ink, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6 }}>{title}</Text>
        <Button small kind="ghost" label={back ? 'Back' : 'Close'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 6, paddingBottom: insets.bottom + (footer ? 96 : 24), gap: 8 }}>{children}</ScrollView>
      {footer ? <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 14 }}>{footer}</View> : null}
    </View>
  );
}
