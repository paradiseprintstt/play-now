# Play Now: notes for Claude

Read AGENTS.md too (Expo rules: check versioned docs, use `npx expo install`, run lint and typecheck).

## Owner preferences
- Owner: Paradise (Trinidad and Tobago). Name: Play Now. NLCB-style blue (#0B3D91) and yellow (#FFC72C), polished and modern.
- Stats only, never tips or predictions. No NLCB logo or implied affiliation. "Approx winnings - tax may apply" wherever winnings show.
- Tickets tab: show total winnings only, never total wagered. Show only the 5 newest tickets; all live in My tickets.

## Design
- Current look: "Clean Premium" (v2.0): Plus Jakarta Sans, light cards on #F5F7FB, navy #0B1B3D, yellow for the main action, red Play Whe balls, floating dark tab bar, light/dark mode with a toggle in the header.
- The previous blue/yellow design is kept on the `classic-design` branch (v1.8) in case the owner wants it back.
- Mockups live on the "Play Now redesign" design canvas.

## Game rules (confirmed by the owner)
- 36 marks; draws at 10:30, 13:00, 16:00, 19:00 Trinidad time (UTC-4, no DST), every day.
- Number win: 26:1 on the number stake, whatever balls come.
- Mega Mixx (Mega Ball, Ultra, Xtreme) is optional and paid separately. The mega stake is $1 up to the number stake. One mega per number line, and it pays its multiplier on top of 26:1, only on the ticket carrying that ball.
- "All balls" = three number lines (MB, MU, MX), same mega amount each. $5 number and $5 per ball = $30 wagered, $390 if it plays, up to $1,865.
- Default multipliers N 26, MB 70 (some sources say 80), MU 100, MX 125, Bonus 40. MU and MX were derived from the old app's figures, so confirm them with the owner.
- Mega Bonus Ball (BB) was a free promotion, last seen 25 Jul 2026. It's not included in winnings until confirmed.
- Ball codes: WB white, GB gold, BU blue, PK pink (old promotions, ignore), MB, MU, MX, BB. No codes = white ball. Stored with WB removed.

## Data
`src/data/draws.json` = `{updated, lastDrawNo, draws: [[date, timeIndex, number, codes]]}`. Draw #27763 = 9 Dec 2026 Midday. History is complete with balls to 9 Dec 2026 midday (14 Nov to 9 Dec read from the owner's screenshots and cross-checked with lotteryguru.com numbers). The site shows 8 and 9 Nov as blank. c === '??' means balls unknown; the app supports it for number-only sources. Source search forms use a Cloudflare bot check: do not automate them.

## Roadmap
Notifications (v4.2): web push through a Cloudflare Worker (push-worker/worker.js, setup in push-worker/README.md). Phone side: src/lib/push.ts (PUSH_URL empty until the worker is live) and NotifyCard in Settings. Results per game plus opt-in countdowns 1 hour and 30 minutes before draws. Images in public/notify. Win alerts for saved tickets are not done (tickets live only on the phone).
Other games' history: imported 17 Jun to 16 Dec 2026 from lotteryguru.com (scripts/import-history.mts, workflow import-history.yml); lotteryguru has no Pick 2 Mega Ball data, so older Pick 2 draws have no mega flag.

1. Fill the history gap; connect drawsUrl.
2. Push notifications when a saved ticket wins (needs expo-notifications + a server or the GitHub job).
3. Other NLCB games, each with its own confirmed rules and payouts (ask the owner, don't guess). The owner wants a side menu to switch between games; each game gets the same layout (Today, Calc, Stats, Tickets, Learn), possibly its own colour scheme and mascot, and its own mini game.
3a. Practice mini game: a pretend Play Whe draw people can play while waiting between draws (no real money). Each NLCB game later gets its own.
4. Play again (copy a past ticket), optional weekly spend limit, symbol lookup.
5. Store submission (see README).

## Lotto Plus jackpot (v4.6)
The Calc tab is the "Jackpot road" for Lotto Plus (src/games/jackpot.tsx), and a gold jackpot pill shows in the top bar on every Lotto Plus screen. Jackpots come from the "Next Estimated Jackpot" saved with each draw (from 12 Dec 2026). A win is spotted when the jackpot drops. CONFIRMED_WINS holds wins from NLCB releases (last found: 31 Dec 2025, $6,444,024.06). Ask the owner to confirm any 2026 wins.

## Speed and reliability (v4.9)
- public/sw.js caches the app: app page opens from the phone and refreshes in the background (new versions show on the next open); fingerprinted code/fonts/images are cache-first; other files stale-while-revalidate; GitHub data and the notification server are never cached by the service worker. Bump the cache names (pn-*-v1) if caching ever needs a reset.
- Intro: full animation on the first open of the Trinidad day, a 0.55 s version after that (localStorage pn.introDay).
- Data requests time out after 15 s and try the other GitHub route. Other games' files are fetched every 10 min unless one is open or a Play Whe draw is due.
- Deploys skip result-only commits (public/draws.json, public/games/**).
- Root ErrorBoundary in src/app/_layout.tsx.

## Tickets for the other games (v4.11)
src/games/tickets.ts (model, cost, judge per game, bestCase) and src/games/TicketUI.tsx (form used by Calc in calc mode and by Tickets in save mode; saved list). Stored as `gameTickets` in the store. Only confirmed prizes are counted; unconfirmed ones show "Check with NLCB": Pick 2 Reverse, Pick 4 Front/Back 3 any order, Cash Pot Match 4/5 (shared pot), Lotto Plus tiers below the jackpot. Pick 4 any-order amounts are estimated as $5,500 / number of orderings (official: "up to $1,375"). Pick 2 Mega Ball add-on treated as a fixed +$5 paying $5,000. Lotto Plus ranges come from the highest numbers drawn.
