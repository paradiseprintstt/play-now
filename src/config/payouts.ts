// Payout ratios: what each $1 played pays when it wins.
// Only the owner changes these, by editing this file on GitHub. The app picks up
// the change on its next deploy (a few minutes after the edit is saved).
import type { Multipliers } from '@/lib/playwhe';

/** Everyday payouts. */
export const STANDARD: Multipliers = { N: 26, MB: 70, MU: 100, MX: 125, BB: 40 };

/** Mega Mixx Upsize promotion, as printed on tickets: "WIN $90, $120 & $130". */
export const UPSIZE: Multipliers = { N: 26, MB: 90, MU: 120, MX: 130, BB: 40 };
