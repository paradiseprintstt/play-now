import { useColorScheme } from 'react-native';
import { useStore } from './store';
import { gameOf } from '@/games/config';

// Clean Premium: light cards on a cool grey ground, deep navy type, yellow for
// the one main action, Play Whe red for mega balls. Dark mode keeps the same roles.
const light = {
  blue: '#0B3D91',      // feature cards (next draw)
  blue2: '#0B3D91',     // links, focus, selected outlines
  navy: '#0B1B3D',      // number balls, selected chips, tab bar
  onNavy: '#FFFFFF',
  yellow: '#FFC72C', onYellow: '#0B1B3D',
  bg: '#F5F7FB', card: '#FFFFFF', ink: '#0B1B3D', mute: '#5B6785', line: '#E2E7F1', chip: '#E8EDF7',
  green: '#12805C', red: '#C4161C', shadow: 'rgba(11,27,61,0.07)', dark: false,
};
const dark: typeof light = {
  blue: '#1A3A80',
  blue2: '#8FB0FF',
  navy: '#26365E',
  onNavy: '#FFFFFF',
  yellow: '#FFC72C', onYellow: '#0B1B3D',
  bg: '#0B1220', card: '#151D30', ink: '#EEF2FB', mute: '#9AA6C2', line: '#26314A', chip: '#1E2840',
  green: '#3DD6A0', red: '#FF7A70', shadow: 'rgba(0,0,0,0.35)', dark: true,
};
export type Colors = typeof light;

// Play Whe style balls: red for every Mega Mixx ball, white for white balls,
// gold only for the old Gold Ball promotion.
const RED = { bg: '#E31E24', fg: '#FFFFFF', ring: '#B3141A' };
export const BALL_COLORS: Record<string, { bg: string; fg: string; ring: string; label: string }> = {
  W: { bg: '#FFFFFF', fg: '#1B2A52', ring: '#C9D2E8', label: 'White' },
  WB: { bg: '#FFFFFF', fg: '#1B2A52', ring: '#C9D2E8', label: 'White' },
  GB: { bg: '#F5C542', fg: '#3A2A00', ring: '#C99A12', label: 'Gold' },
  MB: { ...RED, label: 'Mega Ball' },
  MU: { ...RED, label: 'Mega Ultra' },
  MX: { ...RED, label: 'Mega Xtreme' },
  BB: { ...RED, label: 'Mega Bonus' },
};

export const fonts = {
  display: 'PlusJakartaSans_800ExtraBold',
  displaySemi: 'PlusJakartaSans_700Bold',
  body: 'PlusJakartaSans_500Medium',
  bodyBold: 'PlusJakartaSans_700Bold',
};

// Each NLCB game brings its own main and highlight colours; everything else stays the same.
const cache = new Map<string, Colors>();
export function useColors(): Colors {
  const system = useColorScheme();
  const pref = useStore((s) => s.theme);
  const game = useStore((s) => s.game);
  const mode = pref === 'auto' ? system : pref;
  const base = mode === 'dark' ? dark : light;
  if (game === 'playwhe') return base;
  const key = `${game}|${mode}`;
  let c = cache.get(key);
  if (!c) {
    const g = gameOf(game);
    c = { ...base, blue: g.color, blue2: base.dark ? '#E8ECF8' : g.color2, yellow: g.hi, onYellow: g.onHi, navy: base.dark ? base.navy : g.color2 };
    cache.set(key, c);
  }
  return c;
}
