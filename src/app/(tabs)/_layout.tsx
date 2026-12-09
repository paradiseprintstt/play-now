import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fonts, useColors } from '@/lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const TABS: { name: string; title: string; icon: Icon }[] = [
  { name: 'index', title: 'Today', icon: 'today' },
  { name: 'calculator', title: 'Calculator', icon: 'calculator' },
  { name: 'stats', title: 'Stats', icon: 'stats-chart' },
  { name: 'tickets', title: 'Tickets', icon: 'ticket' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
];

export default function TabLayout() {
  const c = useColors();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: c.yellow,
      tabBarInactiveTintColor: '#C9D6F7',
      tabBarStyle: { backgroundColor: c.blue, borderTopColor: c.yellow, borderTopWidth: 3 },
      tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
    }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={(focused ? t.icon : `${t.icon}-outline`) as Icon} size={size} color={color as string} />,
        }} />
      ))}
    </Tabs>
  );
}
