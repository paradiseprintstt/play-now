import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useColors } from '@/lib/theme';
import { Button } from './ui';

/** Modal sheet with a blue header and a Close button. */
export function Sheet({ title, children, back }: { title: string; children: ReactNode; back?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ backgroundColor: c.blue, paddingTop: Math.max(insets.top, 14), paddingBottom: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 3, borderBottomColor: c.yellow }}>
        <Text style={{ flex: 1, color: '#fff', fontFamily: fonts.display, fontSize: 21 }}>{title}</Text>
        <Button small kind={back ? 'ghost' : 'primary'} label={back ? 'Back' : 'Close'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 8 }}>{children}</ScrollView>
    </View>
  );
}
