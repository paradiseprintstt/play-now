// The NLCB games the app covers. Play Whe has the full app; the others share the same layout
// with their own colours, results, stats and rules. Rules and prizes come from nlcbgames.com:
// anything the official page doesn't state is left out rather than guessed.
export type GameKey = 'playwhe' | 'pick2' | 'pick4' | 'cashpot' | 'lottoplus' | 'wfl';

export type GameInfo = {
  key: GameKey;
  name: string;
  tagline: string;
  /** Main colour (feature cards, links) and highlight colour (main buttons), plus text on the highlight. */
  color: string; color2: string; hi: string; onHi: string;
  icon: string; // short text shown in the round badge
  /** Draw times in minutes after midnight, Trinidad time, and the weekdays it draws (0 = Sunday). */
  times: number[]; days: number[];
  timeNames?: string[];
  /** Numbers drawn: how many, and their range. */
  count: number; min: number; max: number;
  extraName?: string; // Powerball, Cash Ball, Mega Ball, Multiplier
  ordered?: boolean;  // order matters (Pick 2, Pick 4)
  rules: string[];
  prizes?: [string, string][];
  source: string;
};

const DAILY = [0, 1, 2, 3, 4, 5, 6];
const FOUR = [630, 780, 960, 1140];
const FOUR_NAMES = ['Morning', 'Midday', 'Afternoon', 'Evening'];

export const GAMES: GameInfo[] = [
  { key: 'playwhe', name: 'Play Whe', tagline: 'One mark, four draws a day', color: '#0B3D91', color2: '#0B3D91', hi: '#FFC72C', onHi: '#0B1B3D', icon: 'PW',
    times: FOUR, days: DAILY, timeNames: FOUR_NAMES, count: 1, min: 1, max: 36, rules: [], source: 'https://nlcbgames.com/play-whe/' },
  { key: 'pick2', name: 'Pick 2', tagline: 'Two numbers in order', color: '#0A7DC2', color2: '#0A6AA6', hi: '#FF3D8B', onHi: '#FFFFFF', icon: 'P2',
    times: FOUR, days: DAILY, timeNames: FOUR_NAMES, count: 2, min: 1, max: 36, ordered: true, extraName: 'Mega Ball',
    rules: [
      'Pick two numbers, each from 1 to 36. One number is drawn from each of two pools, so order matters.',
      'The base wager is $5, and you can play from $5 to $250.',
      'Match both numbers in the exact order to win $2,000 for every $5.',
      'Mega Ball add-on (+$5): an extra $5,000 if your numbers match in exact order. It is drawn after each main draw.',
      'Reverse Wager add-on (+$5): an extra payout if your numbers come in reverse order.',
      'Four draws every day: 10:30 AM, 1:00 PM, 4:00 PM and 7:00 PM. You can play up to 24 draws in advance.',
    ],
    prizes: [['Exact order', '$2,000 per $5'], ['Exact order + Mega Ball', '+$5,000 (total $7,000)'], ['Reverse order', 'Extra payout (add-on)']],
    source: 'https://nlcbgames.com/pick-2/' },
  { key: 'pick4', name: 'Pick 4', tagline: 'Four digits, five ways to win', color: '#7A3FD1', color2: '#6A32BE', hi: '#FF9F1C', onHi: '#1D1033', icon: 'P4',
    times: FOUR, days: DAILY, timeNames: FOUR_NAMES, count: 4, min: 0, max: 9, ordered: true,
    rules: [
      'Pick four digits, each from 0 to 9. Four digits are drawn, one from each pool.',
      'The base wager is $1, and you can play from $1 to $20 per draw.',
      'All four in exact order pays $5,500 for every $1. All four in any order pays up to $1,375 per $1.',
      'Add-ons (same price as your wager): Front 3 Ordered, Front 3 Any, Back 3 Ordered and Back 3 Any.',
      'Front 3 and Back 3 in order each pay $550 for every $1: Front 3 is the first three digits, Back 3 the last three.',
      'Four draws every day: 10:30 AM, 1:00 PM, 4:00 PM and 7:00 PM.',
    ],
    prizes: [['All 4, exact order', '$5,500 per $1'], ['All 4, any order', 'Up to $1,375 per $1'], ['Front 3 (first three digits, in order)', '$550 per $1'], ['Back 3 (last three digits, in order)', '$550 per $1'], ['Front 3 / Back 3, any order', 'To be confirmed']],
    source: 'https://nlcbgames.com/pick-4/' },
  { key: 'cashpot', name: 'Cash Pot', tagline: 'Five numbers from 1 to 20', color: '#138A3E', color2: '#0F7434', hi: '#FFD60A', onHi: '#0D2A14', icon: 'CP',
    times: [1140], days: DAILY, count: 5, min: 1, max: 20, extraName: 'Multiplier',
    rules: [
      'Pick five numbers from 1 to 20 on each panel, or use Quick Pick.',
      'The base wager is $4.',
      'Match 3 of 5 to win $5. Match 4 or 5 to share the pot; the 5 of 5 prize is at least $5,000.',
      'Multiplier add-on (+$1): boosts Match 3 and Match 4 prizes 2x, 3x or 4x (not the jackpot).',
      'Instant Win add-on (+$5, needs the Multiplier): instant prizes from $10 to $1,000.',
      'One draw every day at 7:00 PM.',
    ],
    prizes: [['Match 5', 'Shared pot, at least $5,000'], ['Match 4', 'Shared pot'], ['Match 3', '$5'], ['Multiplier', '2x, 3x or 4x on Match 3 and 4']],
    source: 'https://nlcbgames.com/cash-pot/' },
  { key: 'lottoplus', name: 'Lotto Plus', tagline: 'Five numbers and the Powerball', color: '#C8102E', color2: '#B00E28', hi: '#1E88E5', onHi: '#FFFFFF', icon: 'LP',
    times: [1230], days: [3, 6], count: 5, min: 1, max: 0, extraName: 'Powerball', // range not confirmed yet: stats use the highest number seen
    rules: [
      'Match all five numbers and the Powerball to win the jackpot.',
      'The jackpot is guaranteed to be at least $2 million.',
      'Draws every Wednesday and Saturday at 8:30 PM.',
      'Full prize tiers are still being confirmed for the app.',
    ],
    source: 'https://nlcbgames.com/' },
  { key: 'wfl', name: 'Win for Life', tagline: '$20,000 a month for 20 years', color: '#4B2A9B', color2: '#3E2285', hi: '#C6E600', onHi: '#1E1240', icon: 'WL',
    times: [1140], days: [2, 5], count: 6, min: 1, max: 28, extraName: 'Cash Ball',
    rules: [
      'Pick six numbers from 1 to 28, plus one Cash Ball from 1 to 3.',
      'The base wager is $10.',
      'Match all six plus the Cash Ball to win $20,000 a month for 20 years.',
      'Draws every Tuesday and Friday at 7:00 PM. You can play 2, 4, 6, 8 or 10 draws in advance.',
    ],
    prizes: [['6 + Cash Ball', '$20,000 a month for 20 years'], ['6', '$20,000 a month for 2 years'], ['5 + Cash Ball', '$2,000'], ['5', '$1,000'],
      ['4 + Cash Ball', '$100'], ['4', '$50'], ['3 + Cash Ball', '$20'], ['3', '$10']],
    source: 'https://nlcbgames.com/win-for-life/' },
];

export const gameOf = (k: GameKey) => GAMES.find((g) => g.key === k) ?? GAMES[0];

/** Next draw for a game, in Trinidad time. */
export function nextGameDraw(g: GameInfo, now = new Date()) {
  const tt = new Date(now.getTime() - 4 * 3600e3); // UTC-4, no daylight saving
  const day = tt.getUTCDay(), mins = tt.getUTCHours() * 60 + tt.getUTCMinutes() + tt.getUTCSeconds() / 60;
  for (let add = 0; add < 8; add++) {
    const wd = (day + add) % 7;
    if (!g.days.includes(wd)) continue;
    for (let k = 0; k < g.times.length; k++) {
      if (add === 0 && g.times[k] <= mins) continue;
      const secs = Math.round(((add * 1440 + g.times[k]) - mins) * 60);
      return { slot: k, secs, days: add, weekday: wd };
    }
  }
  return { slot: 0, secs: 0, days: 0, weekday: day };
}

export const clock = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
