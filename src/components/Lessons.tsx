// The Learn roadmap's lessons. Two open their own screens (the beginner's guide and the ticket guide);
// the rest show their content on the lesson screen, with Moro.
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { T, NumBall, BallTag } from './ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS } from '@/lib/playwhe';
import { AGENT_STEPS, EXAMPLES, TIPS } from '@/lib/learn';
import { STANDARD, UPSIZE } from '@/config/payouts';
import { fonts, useColors } from '@/lib/theme';
import type { Pose } from './Moro';
import { GAMES, WEEKDAYS, clock, type GameInfo } from '@/games/config';
import { DrawBalls as GameDrawBalls } from '@/games/screens';
import type { GameDraw } from '@/lib/games-parser';

const P = ({ children }: { children: ReactNode }) => <T size={14} style={{ lineHeight: 21 }}>{children}</T>;

export type Lesson = { id: string; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; route?: '/welcome' | '/ticket-guide'; pose: Pose; intro: string; Body?: () => ReactNode };

function HowItWorks() {
  const c = useColors();
  return (
    <>
        <P>There are 36 numbers, called marks. One is drawn at each of the 4 draws, every day:</P>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DRAW_NAMES.map((n, k) => <View key={n} style={{ backgroundColor: c.chip, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }}><T size={12.5} bold>{n} {DRAW_CLOCK[k]}</T></View>)}
        </View>
        <P>{TIPS.payout.text}</P>
        <P>You can play as many numbers as you like, for any draw, and the same number at several draws.</P>
    </>
  );
}

function MegaMixx() {
  const c = useColors();
  return (
    <>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><BallTag k="MB" label /><BallTag k="MU" label /><BallTag k="MX" label /></View>
        <P>{TIPS.megaMixx.text}</P>
        <P>{TIPS.megaRules.text}</P>
        <View style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
          <T bold size={13}>Payout for each $1 on a Mega ball</T>
          <T size={13}>Standard: Mega Ball {STANDARD.MB} · Ultra {STANDARD.MU} · Xtreme {STANDARD.MX}</T>
          <T size={13}>Upsize promo: Mega Ball {UPSIZE.MB} · Ultra {UPSIZE.MU} · Xtreme {UPSIZE.MX}</T>
        </View>
    </>
  );
}

function Examples() {
  const c = useColors();
  return (
    <>
        {EXAMPLES.map((e) => (
          <View key={e.title} style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 4 }}>
            <T bold size={14}>{e.title}</T>
            {e.lines.map((l) => <T key={l} size={13}>{l}</T>)}
          </View>
        ))}
        <Pressable onPress={() => router.navigate('/calculator')}><T bold color={c.blue2}>Try your own in the calculator</T></Pressable>
    </>
  );
}

function Buying() {
  const c = useColors();
  return (
    <>
        {AGENT_STEPS.map((s, k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.display, color: c.onYellow }}>{k + 1}</Text></View>
            <T size={14} style={{ flex: 1, lineHeight: 21 }}>{s}</T>
          </View>
        ))}
        <P>Then save your ticket in Play Now, and it checks itself against the results.</P>
    </>
  );
}

function Marks() {
  const c = useColors();
  return (
    <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => (
            <View key={n} style={{ width: '30.5%', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <NumBall n={n} size={28} /><T size={12} bold style={{ flex: 1 }}>{MARKS[n]}</T>
            </View>
          ))}
        </View>
    </>
  );
}

function Odds() {
  const c = useColors();
  return (
    <>
        <P>{TIPS.odds.text}</P>
        <P>{TIPS.hot.text}</P>
        <P>{TIPS.overdue.text}</P>
    </>
  );
}

export const LESSONS: Lesson[] = [
  { id: 'basics', title: 'Play Whe in 1 minute', sub: 'The quick beginner\'s guide', icon: 'play', route: '/welcome', pose: 'wave', intro: '' },
  { id: 'how', title: 'How Play Whe works', sub: 'Marks, draws and winning', icon: 'time-outline', pose: 'point', intro: 'Here\'s how a draw works, and how winning is worked out.', Body: HowItWorks },
  { id: 'ticket', title: 'Reading your ticket', sub: 'Tap each part of a real ticket', icon: 'receipt-outline', route: '/ticket-guide', pose: 'point', intro: '' },
  { id: 'mega', title: 'Mega Mixx balls', sub: 'The optional extra that pays more', icon: 'ellipse', pose: 'cheer', intro: 'Mega balls are the red ones. Here\'s how they pay.', Body: MegaMixx },
  { id: 'examples', title: 'Worked examples', sub: 'What you pay and what you\'d win', icon: 'calculator-outline', pose: 'think', intro: 'Let\'s work through a few real examples together.', Body: Examples },
  { id: 'agent', title: 'Buying a ticket', sub: 'What to say at the agent', icon: 'storefront-outline', pose: 'wave', intro: 'Ready to play? Here\'s what to tell the agent.', Body: Buying },
  { id: 'marks', title: 'The 36 marks', sub: 'Every number and its name', icon: 'grid-outline', pose: 'point', intro: 'Every number has a name. I\'m 25, Morocoy!', Body: Marks },
  { id: 'odds', title: 'The odds, honestly', sub: 'What stats can and can\'t tell you', icon: 'shield-checkmark-outline', pose: 'shrug', intro: 'The honest truth about the odds.', Body: Odds },
];

// ---------- Lessons for the other NLCB games, built from each game's official rules ----------
const PRICE = /\$|wager|add-on/i;
const DRAWN = /draw/i;

function Points({ items }: { items: string[] }) {
  const c = useColors();
  return (
    <>
      {items.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            <Text style={{ color: c.onYellow, fontFamily: fonts.display, fontSize: 12 }}>{i + 1}</Text>
          </View>
          <P>{r}</P>
        </View>
      ))}
    </>
  );
}

const lessonCache = new Map<string, Lesson[]>();
export function gameLessons(g: GameInfo): Lesson[] {
  const hit = lessonCache.get(g.key);
  if (hit) return hit;
  const when = g.days.length === 7 ? 'every day' : `every ${g.days.map((d) => WEEKDAYS[d]).join(' and ')}`;
  const times = g.times.map(clock).join(', ');
  const pick = g.min === 0 ? `${g.count} digits, each from 0 to 9` : `${g.count} numbers${g.max ? ` from ${g.min} to ${g.max}` : ''}`;
  const example: GameDraw = {
    d: '2026-12-13', t: 0,
    n: g.key === 'pick4' ? [7, 6, 2, 6] : g.key === 'pick2' ? [14, 23] : g.key === 'cashpot' ? [1, 6, 7, 10, 19] : g.key === 'wfl' ? [1, 3, 6, 7, 12, 19] : [4, 11, 20, 26, 28],
    ...(g.key === 'pick2' ? { mega: true } : {}), ...(g.key === 'cashpot' ? { mult: 3 } : {}), ...(g.key === 'lottoplus' ? { pb: 7, mult: 3 } : {}), ...(g.key === 'wfl' ? { cb: 1 } : {}),
  };
  const odds = g.key === 'pick2' ? 'With 36 numbers in each pool, the chance of matching both in exact order is 1 in 1,296 for each draw.'
    : g.key === 'pick4' ? 'With 10 digits in each of 4 pools, the chance of matching all four in exact order is 1 in 10,000 for each draw.'
    : `Matching every number in ${g.name} is very unlikely, which is why the top prize is so big. Smaller prizes come more often.`;

  const list: Lesson[] = [
    { id: `${g.key}-basics`, title: `${g.name} in 1 minute`, sub: 'The quick guide', icon: 'play', pose: 'wave',
      intro: `Here's ${g.name} in one minute. Let's go!`,
      Body: () => <Points items={[`Pick ${pick}.`, `Draws happen ${when} at ${times}.`, ...(g.prizes?.[0] ? [`Top prize: ${g.prizes[0][1]} for ${g.prizes[0][0].toLowerCase()}.`] : [])]} /> },
    { id: `${g.key}-draws`, title: 'How a draw works', sub: 'Numbers, pools and times', icon: 'time-outline', pose: 'point',
      intro: `Here's what happens at each ${g.name} draw.`,
      Body: () => <Points items={[...g.rules.filter((r) => DRAWN.test(r) && !PRICE.test(r)), ...(g.ordered ? ['Order matters: the first number drawn has to match your first number, and so on.'] : ['Order doesn\'t matter: your numbers just have to come up.'])]} /> },
    { id: `${g.key}-wagers`, title: 'Wagers and add-ons', sub: 'What it costs to play', icon: 'cash-outline', pose: 'think',
      intro: 'Here\'s what a ticket costs, and the extras you can add.',
      Body: () => <Points items={g.rules.filter((r) => PRICE.test(r))} /> },
    { id: `${g.key}-prizes`, title: 'Prizes', sub: 'What each match pays', icon: 'trophy-outline', pose: 'cheer',
      intro: g.prizes ? `These are the ${g.name} prizes from the official NLCB page.` : `The full ${g.name} prize list is still being confirmed for the app.`,
      Body: () => (
        <>
          {g.prizes ? g.prizes.map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><P>{k}</P><T bold size={14}>{v}</T></View>
          )) : <P>Check the official NLCB page for the latest prize amounts.</P>}
          <T mute size={12.5}>Approx winnings - tax may apply.</T>
        </>
      ) },
    { id: `${g.key}-results`, title: 'Reading the results', sub: 'What the balls and tags mean', icon: 'eye-outline', pose: 'point',
      intro: 'Here\'s how a result shows in the app, and what each part means.',
      Body: () => (
        <>
          <GameDrawBalls g={g} x={example} />
          <Points items={[
            `The ${g.min === 0 ? 'digits' : 'numbers'} are the winning ${g.min === 0 ? 'digits' : 'numbers'}${g.ordered ? ', in the order they were drawn' : ''}.`,
            ...(g.key === 'pick2' ? ['A red MB tag means the Mega Ball came with that draw. It only pays if you added the Mega Ball and matched in exact order.'] : []),
            ...(example.pb !== undefined ? ['The coloured ball after the plus sign is the Powerball.'] : []),
            ...(example.cb !== undefined ? ['The coloured ball after the plus sign is the Cash Ball.'] : []),
            ...(example.mult ? ['The 3x tag is the multiplier drawn that night. It boosts prizes for people who added the Multiplier.'] : []),
          ]} />
        </>
      ) },
    { id: `${g.key}-odds`, title: 'The odds, honestly', sub: 'What stats can and can\'t tell you', icon: 'shield-checkmark-outline', pose: 'shrug',
      intro: 'The honest truth about the odds.',
      Body: () => <Points items={[odds, 'Every draw is independent. Past results, hot numbers and overdue numbers don\'t change the odds of the next draw.', 'Play for fun, with money you can afford to lose.']} /> },
  ];
  lessonCache.set(g.key, list);
  return list;
}

/** Every lesson in the app, for the lesson screen. */
export const allLessons = () => [...LESSONS, ...GAMES.filter((g) => g.key !== 'playwhe').flatMap(gameLessons)];
