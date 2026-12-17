import { useStore } from '@/lib/store';
import { Tabs } from 'expo-router';
import { Easing, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fonts, useColors } from '@/lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const TABS: { name: string; title: string; icon: Icon }[] = [
  { name: 'index', title: 'Today', icon: 'today' },
  { name: 'calculator', title: 'Calc', icon: 'calculator' },
  { name: 'stats', title: 'Stats', icon: 'stats-chart' },
  { name: 'tickets', title: 'Tickets', icon: 'ticket' },
  { name: 'learn', title: 'Learn', icon: 'school' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];

export default function TabLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const game = useStore((s) => s.game);
  const jackpotTab = (name: string) => game === 'lottoplus' && name === 'calculator';
  return (
    <Tabs screenOptions={{
      headerShown: false,
      // Pages slide sideways: the next tab comes in from the right, the previous from the left.
      animation: 'shift',
      transitionSpec: { animation: 'timing', config: { duration: 260, easing: Easing.out(Easing.cubic) } },
      sceneStyleInterpolator: ({ current }) => ({
        sceneStyle: {
          transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }],
        },
      }),
      tabBarActiveTintColor: c.onYellow,
      tabBarInactiveTintColor: '#AFC0E6',
      tabBarActiveBackgroundColor: c.yellow,
      // Floating rounded bar, as in the Clean Premium design
      tabBarStyle: { position: 'absolute', left: 14, right: 14, bottom: 12 + insets.bottom, marginHorizontal: 14, marginBottom: 12 + insets.bottom, height: 66, paddingTop: 8, paddingBottom: 8, paddingHorizontal: 8, borderRadius: 22, borderTopWidth: 0, backgroundColor: c.dark ? '#1E2840' : c.navy, elevation: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
      tabBarItemStyle: { borderRadius: 16, marginHorizontal: 1, paddingHorizontal: 0, overflow: 'hidden' },
      tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 10, lineHeight: 13 },
      tabBarAllowFontScaling: false,
    }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: jackpotTab(t.name) ? 'Jackpot' : t.title,
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={(focused ? (jackpotTab(t.name) ? 'trophy' : t.icon) : `${jackpotTab(t.name) ? 'trophy' : t.icon}-outline`) as Icon} size={size} color={color as string} />,
        }} />
      ))}
    </Tabs>
  );
}
