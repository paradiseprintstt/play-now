# Play Now notifications (Cloudflare Worker)

One file, `worker.js`. Free Cloudflare plan is enough. No keys or tokens to copy anywhere: the worker makes its own notification keys the first time it runs.

## Setup (about 10 minutes, in the Cloudflare dashboard)
1. Sign up at dash.cloudflare.com (free).
2. Storage & Databases › Workers KV › Create namespace. Name: `play-now-subs`.
3. Workers & Pages › Create › Start with Hello World. Name: `play-now-push`. Deploy.
4. Edit code: replace everything with `worker.js`, then Deploy.
5. The worker's Settings › Bindings › Add › KV namespace. Variable name `SUBS`, namespace `play-now-subs`.
6. Settings › Trigger events (Cron) › Add `* * * * *` (every minute).
7. Live at https://play-now-push.paradiseprintstt1.workers.dev (account paradiseprintstt1). Set as `PUSH_URL` in `src/lib/push.ts`. The dashboard editor was filled with an esbuild-minified copy of worker.js (named exports removed: Workers only allow the default export).

## What it sends
- Results for the games each person picked, as soon as the result reaches the Play Now data on GitHub.
- Optional reminders 1 hour and 30 minutes before draws (off unless the person turns them on). Games drawing at the same time share one reminder.
- Nothing else: no "you haven't played" nudges.

Free plan use: about 1,440 cron runs a day, well under the limits. Subscriptions are stored as KV key metadata so one list call reads everyone.
