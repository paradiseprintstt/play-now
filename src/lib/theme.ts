import { useColorScheme } from 'react-native';
import { useStore } from './store';

// NLCB-style deep blue + yellow. The blue chrome frames a light content area;
// yellow marks every primary action.
const light = {
  blue: '#0B3D91', blue2: '#1558C8', yellow: '#FFC72C', onYellow: '#1B2A52',
  bg: '#F2F5FB', card: '#FFFFFF', ink: '#0E1B3D', mute: '#5B6785', line: '#DCE3F2', chip: '#E8EEFB',
  green: '#12805C', red: '#D93025', dark: false,
};
const dark: typeof light = {
  blue: '#0A2A6B', blue2: '#5C93FF', yellow: '#FFC72C', onYellow: '#1B2A52',
  bg: '#0A1226', card: '#121C38', ink: '#EAF0FF', mute: '#9AA8CC', line: '#243157', chip: '#1A2750',
  green: '#3DD6A0', red: '#FF6B5E', dark: true,
};
export type Colors = typeof light;

export const BALL_COLORS: Record<string, { bg: string; fg: string; label: string }> = {
  W: { bg: '#FFFFFF', fg: '#334', label: 'White' },
  GB: { bg: '#F5C542', fg: '#3A2A00', label: 'Gold' },
  MB: { bg: '#E8531F', fg: '#FFF', label: 'Mega Ball' },
  MU: { bg: '#7A3FD1', fg: '#FFF', label: 'Ultra' },
  MX: { bg: '#0E8F8F', fg: '#FFF', label: 'Xtreme' },
  BB: { bg: '#D6307F', fg: '#FFF', label: 'Bonus' },
};

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displaySemi: 'BricolageGrotesque_600SemiBold',
  body: 'Figtree_500Medium',
  bodyBold: 'Figtree_700Bold',
};

export function useColors(): Colors {
  const system = useColorScheme();
  const pref = useStore((s) => s.theme);
  const mode = pref === 'auto' ? system : pref;
  return mode === 'dark' ? dark : light;
}
