// Ticket win alerts. The app keeps a small list of waiting tickets in the browser's Cache Storage,
// where the service worker can read it. When a Play Whe result notification arrives, the service worker
// checks this list and turns the alert into "You won" (or "not this time"). Nothing leaves the phone.
import { Platform } from 'react-native';
import { ticketMath, type Ticket } from '@/lib/playwhe';

export type Watch = { d: string; t: number; n: number; base: number; megas: Record<string, number> };

let last = '';
export function mirrorTickets(tickets: Ticket[], played: Set<string>) {
  if (Platform.OS !== 'web' || typeof caches === 'undefined') return;
  const out: Watch[] = [];
  for (const tk of tickets) {
    const r = ticketMath(tk, tk.m);
    const megas: Record<string, number> = {};
    for (const k of r.megas) megas[k] = tk.m[k] * r.megaAmt;
    for (const t of tk.times) if (!played.has(`${tk.date}|${t}`)) out.push({ d: tk.date, t, n: tk.num, base: r.ifPlays, megas });
  }
  const body = JSON.stringify(out);
  if (body === last) return;
  last = body;
  caches.open('pn-data').then((c) => c.put('/play-now/__watch', new Response(body, { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
}
