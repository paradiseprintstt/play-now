# Play Now

Play Whe companion app for Trinidad and Tobago: today's draws with a countdown, a winnings calculator, draw stats, and a ticket tracker that checks itself against the results. Built with Expo (one codebase for iPhone and Android).

## What's in here

| Path | What it is |
|---|---|
| `src/app/` | Screens: Today, Calculator, Stats, Tickets, Settings, My tickets, ticket details |
| `src/lib/playwhe.ts` | Payout maths, ticket matching, stats, draw times (Trinidad time) |
| `src/lib/store.ts` | Saved state on the phone, plus automatic draw syncing |
| `src/lib/results-parser.ts` | Reads the public results page |
| `src/data/draws.json` | Built-in history: 1,300 draws, 1 Jan to 9 Dec 2026. 79 draws from 14 Nov to 7 Dec have the number only (balls marked `??`); 18 draws are still missing |
| `scripts/update-draws.mts` | Fetches new results and writes `public/draws.json` |
| `.github/workflows/update-draws.yml` | Runs that script three times after each draw |

## 1. Run it on your phone (about 10 minutes)

You need a computer with [Node.js 22](https://nodejs.org) and the **Expo Go** app on your phone.

```sh
npm install
npx expo start
```

Scan the QR code with your phone's camera (iPhone) or the Expo Go app (Android). Run `npm test` to check the payout maths.

## 2. Turn on automatic draw updates

1. Put this project in a GitHub repository. It can be private, but a **public** repo keeps the scheduled checks free and lets the app read the draws file without a login.
2. In the repo, go to **Settings > Actions > General** and allow workflows to **read and write**.
3. In the **Actions** tab, open **Update draws** and click **Run workflow** once to test it.
4. In `app.json`, set `expo.extra.drawsUrl` to
   `https://raw.githubusercontent.com/YOUR-NAME/YOUR-REPO/main/public/draws.json`
   and restart the app. The Today screen will show when it last checked.

From then on, results land within about 5 to 30 minutes of each draw, and the app picks them up when it opens or every 3 minutes while it's open.

**Before you rely on it:** the results come from nlcbplaywhelotto.com, which is not the official NLCB site. Check that site's terms (or ask NLCB for an official feed) before launching publicly. The script only reads the public "today" page, a dozen times a day, and never uses the site's search forms.

**Filling the gap:** still missing are 15 Nov, 21 Nov (morning, midday), 28 Nov (morning, midday), 29 Nov, 5 Dec (morning, midday) and 8 Dec. Add them in Stats > Add draws or in `src/data/draws.json`.

## 3. Publish to the App Store and Google Play

1. Create accounts: [Apple Developer Program](https://developer.apple.com/programs/) (yearly fee) and [Google Play Console](https://play.google.com/console) (one-time fee).
2. `npx eas-cli@latest login`, then `npx eas-cli@latest build --platform all --profile production`.
3. `npx eas-cli@latest submit --platform ios` and `--platform android`.
4. In the store listings you'll need screenshots, a privacy policy URL, an age rating, and a content declaration. The app collects no personal data and stores everything on the phone.

**Review risk:** both stores look closely at gambling-related apps, even ones that only show results. Keep the "stats, not tips" and "not affiliated with NLCB" wording, set an 18+ age rating, and don't add betting, payments, or "predictions". Explaining clearly in the review notes that the app is a results tracker and calculator helps.

The bundle ID is `com.paradiseprints.playnow` in `app.json`. Change it before your first build if you want a different one, because it can't be changed after you publish.
