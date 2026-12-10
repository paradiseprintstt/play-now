// Plain-language explanations shared by the beginner guide, the Learn tab and the (i) tips.
// Payout figures come from src/config/payouts.ts so they stay correct when payouts change.
import { STANDARD, UPSIZE } from '../config/payouts';

export const TIPS = {
  mark: { title: 'Mark', text: 'A mark is one of the 36 Play Whe numbers. Each has a traditional name, like 12 King or 25 Morocoy. Playing a mark means betting that number will be drawn.' },
  draw: { title: 'Draws', text: 'Play Whe is drawn 4 times a day, every day: Morning 10:30 AM, Midday 1:00 PM, Afternoon 4:00 PM and Evening 7:00 PM. Each draw picks one mark out of 36.' },
  payout: { title: 'How winning works', text: `If your mark is drawn, you win ${STANDARD.N} for every $1 you played on it. $5 on a mark that plays pays $${5 * STANDARD.N}.` },
  megaMixx: { title: 'Mega Mixx', text: `An optional extra bet on top of your number. Each winning mark also comes with balls, and some are red Mega balls: Mega Ball (MB), Mega Ultra (MU) or Mega Xtreme (MX). If your number plays AND your chosen Mega ball comes with it, you win the Mega payout on top of the ${STANDARD.N} for your number.` },
  megaRules: { title: 'Mega Mixx rules', text: 'You can only add a Mega ball to a number you have played, and the Mega amount can\'t be more than the amount on that number. One Mega ball per number line: to try all three, play the number three times, once with each. That\'s what "All balls" does.' },
  upsize: { title: 'Upsize promo', text: `A Mega Mixx promotion with bigger Mega payouts: Mega Ball ${UPSIZE.MB}, Ultra ${UPSIZE.MU} and Xtreme ${UPSIZE.MX} for each $1. It\'s printed at the top of your ticket when it\'s running.` },
  ifPlays: { title: 'If it plays', text: `What you win if one of your numbers is drawn, with ${STANDARD.N} for every $1 on that number. Only one number plays per draw, so the most you can win is your best line.` },
  upTo: { title: 'Up to', text: 'The most this slip could win in one draw: your number plays AND the Mega balls you chose come with it.' },
  hot: { title: 'Hot numbers', text: 'The marks drawn most often in the period you picked. This is history only: every draw is a fresh 1 in 36 chance, so hot numbers are no more likely to play next.' },
  overdue: { title: 'Overdue numbers', text: 'The marks that have gone longest without playing. A long wait doesn\'t make a number "due": the chance stays 1 in 36 every draw. The % shows how often a wait that long happens by chance.' },
  odds: { title: 'The odds', text: 'Every draw, each of the 36 marks has the same 1 in 36 chance. Past results don\'t change that. Play for fun, with money you can afford to lose.' },
  slip: { title: 'Slip', text: 'Everything you play together for one draw, on one ticket. A slip can hold several numbers.' },
} as const;
export type TipKey = keyof typeof TIPS;

export const AGENT_STEPS = [
  'Go to any NLCB lottery agent. There are over a thousand across Trinidad and Tobago.',
  'Tell the agent the game, the draw, your number and how much. For example: "Play Whe, Midday, 12, five dollars."',
  'Want a Mega ball too? Add it: "...with a five-dollar Mega Ball."',
  'Pay, then check the ticket before you leave: the date, the draw, your numbers and amounts should all be right.',
  'Keep your ticket safe. It\'s your only receipt and you need it to collect any winnings.',
];

export const EXAMPLES = [
  { title: 'A simple play', lines: [`$5 on 12 (King) for the Midday draw costs $5.`, `If 12 is drawn at Midday, you win $${5 * STANDARD.N}.`, 'If any other number is drawn, the ticket loses.'] },
  { title: 'With a Mega Ball', lines: [`$5 on 12 plus a $5 Mega Ball costs $10.`, `12 plays with a white ball: you win $${5 * STANDARD.N}.`, `12 plays with the Mega Ball: you win $${5 * STANDARD.N} + $${5 * STANDARD.MB} = $${5 * STANDARD.N + 5 * STANDARD.MB}.`] },
];
