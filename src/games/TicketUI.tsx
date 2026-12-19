// Ticket screens for Pick 2, Pick 4, Cash Pot, Lotto Plus and Win for Life:
// a form to enter a ticket (used by the Calc tab to work out winnings, and the Tickets tab to save it)
// and the list of saved tickets with what each one won.
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Card, Chip, Screen, T, tap } from '@/components/ui';
import { MoroSays } from '@/components/Moro';
import { actions, useStore } from '@/lib/store';
import { dayLabel, ttNow } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';
import { WEEKDAYS, clock, type GameInfo } from '@/games/config';
import type { GameDraw } from '@/lib/games-parser';
import { GBall, Heading } from '@/games/screens';
import { TICKET_SETUP, bestCase, judge, ticketCost, type GameTicket, type OtherGame, type Pick4Bet } from '@/games/tickets';
import { useJackpot } from '@/games/jackpot';

const money = (v: number) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const slotName = (g: GameInfo, t: number) => (g.timeNames ? g.timeNames[t] : clock(g.times[0]));

/** Draw days for a game: the last few and the next few, in Trinidad time. */
function drawDates(g: GameInfo) {
  const today = ttNow().date;
  const out: string[] = [];
  for (let i = -21; i <= 14; i++) {
    const d = new Date(Date.parse(today + 'T12:00:00Z') + i * 864e5);
    if (g.days.includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
  }
  const past = out.filter((d) => d <= today).slice(-4), next = out.filter((d) => d > today).slice(0, 4);
  return [...past, ...next];
}
const shortDay = (d: string) => {
  const l = dayLabel(d);
  if (l === 'Today' || l === 'Yesterday') return l;
  if (d === new Date(Date.parse(ttNow().date + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10)) return 'Tomorrow';
  return `${WEEKDAYS[new Date(d + 'T12:00:00Z').getUTCDay()].slice(0, 3)} ${+d.slice(8)}`;
};

/** Highest number seen in the results (for Lotto Plus, whose range isn't confirmed yet). */
function useRange(g: GameInfo) {
  const draws = useStore((s) => s.games[g.key as OtherGame]) ?? [];
  if (g.max) return { max: g.max, extraMax: TICKET_SETUP[g.key as OtherGame].extraMax };
  // Lotto Plus: the number ranges aren't on the official page yet, so use the highest numbers drawn (35 and 10 so far).
  const max = Math.max(1, ...draws.flatMap((x) => x.n));
  const extraMax = Math.max(1, ...draws.map((x) => x.pb ?? 0));
  return { max, extraMax };
}

/** Picks the numbers: ordered games fill slots one by one; the others toggle numbers on and off. */
function NumberPicker({ g, nums, setNums, extra, setExtra }: { g: GameInfo; nums: (number | null)[]; setNums: (n: (number | null)[]) => void; extra?: number; setExtra: (n: number) => void }) {
  const c = useColors();
  const setup = TICKET_SETUP[g.key as OtherGame];
  const { max, extraMax } = useRange(g);
  const [slot, setSlot] = useState(0);
  const all = Array.from({ length: max - g.min + 1 }, (_, i) => g.min + i);
  const pickOrdered = (n: number) => {
    const next = [...nums]; next[slot] = n; setNums(next);
    setSlot(Math.min(g.count - 1, slot + 1));
  };
  const toggle = (n: number) => {
    const have = nums.filter((v): v is number => v !== null);
    if (have.includes(n)) { const left = have.filter((v) => v !== n); setNums([...left, ...Array(g.count - left.length).fill(null)]); }
    else if (have.length < g.count) { const next = [...have, n].sort((a, b) => a - b); setNums([...next, ...Array(g.count - next.length).fill(null)]); }
  };
  const quick = () => {
    tap();
    if (g.ordered) setNums(Array.from({ length: g.count }, () => g.min + Math.floor(Math.random() * (max - g.min + 1))));
    else { const pool = [...all]; const out: number[] = []; while (out.length < g.count) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); setNums(out.sort((a, b) => a - b)); }
    if (extraMax) setExtra(1 + Math.floor(Math.random() * extraMax));
  };
  const size = max > 20 ? 34 : 38;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {nums.map((n, i) => (
          <Pressable key={i} onPress={() => g.ordered && setSlot(i)} accessibilityLabel={g.ordered ? `Position ${i + 1}` : undefined}
            style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: n === null ? 'dashed' : 'solid',
              borderColor: g.ordered && slot === i ? c.yellow : c.line, backgroundColor: n === null ? 'transparent' : c.blue }}>
            <Text style={{ color: n === null ? c.mute : '#fff', fontFamily: fonts.display, fontSize: 16 }}>{n ?? (g.ordered ? i + 1 : '?')}</Text>
          </Pressable>
        ))}
        {extraMax ? (
          <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: extra ? c.yellow : 'transparent', borderWidth: 2, borderColor: c.yellow, borderStyle: extra ? 'solid' : 'dashed' }}>
            <Text style={{ color: extra ? c.onYellow : c.mute, fontFamily: fonts.display, fontSize: 16 }}>{extra ?? '+'}</Text>
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        <Chip label="Quick pick" onPress={quick} />
      </View>
      {g.ordered && <T mute size={12.5}>Tap a circle to change that position. Order matters.</T>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {all.map((n) => {
          const on = g.ordered ? nums[slot] === n : nums.includes(n);
          return (
            <Pressable key={n} onPress={() => { tap(); g.ordered ? pickOrdered(n) : toggle(n); }} accessibilityLabel={`Number ${n}`}
              style={{ borderRadius: size, borderWidth: 3, borderColor: on ? c.yellow : 'transparent' }}>
              <GBall n={n} size={size} />
            </Pressable>
          );
        })}
      </View>
      {extraMax ? (
        <>
          <T bold size={13}>{setup.extraLabel}</T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {Array.from({ length: extraMax }, (_, i) => i + 1).map((n) => <Chip key={n} label={String(n)} on={extra === n} onPress={() => setExtra(n)} />)}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** The ticket form. In the Calc tab it shows what the ticket can win; in the Tickets tab it saves it. */
export function TicketForm({ g, mode, onSaved }: { g: GameInfo; mode: 'calc' | 'save'; onSaved?: () => void }) {
  const c = useColors();
  const key = g.key as OtherGame;
  const setup = TICKET_SETUP[key];
  const dates = useMemo(() => drawDates(g), [g]);
  const today = ttNow().date;
  const [date, setDate] = useState(dates.find((d) => d >= today) ?? dates[dates.length - 1]);
  const [times, setTimes] = useState<number[]>([g.timeNames ? 3 : 0]);
  const [nums, setNums] = useState<(number | null)[]>(Array(g.count).fill(null));
  const [extra, setExtra] = useState<number | undefined>(undefined);
  const [stake, setStake] = useState(setup.stakes[0]);
  const [bet, setBet] = useState<Pick4Bet>('exact');
  const [adds, setAdds] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const complete = nums.every((n) => n !== null) && (!setup.extraMax || extra !== undefined) && times.length > 0;
  const ticket: GameTicket = { id: '', game: key, date, times, nums: nums.map((n) => n ?? 0), extra, stake, bet: key === 'pick4' ? bet : undefined, adds, created: 0 };
  const best = bestCase(ticket);
  const cost = ticketCost(ticket);
  const flip = (a: string) => setAdds(adds.includes(a) ? adds.filter((x) => x !== a) : [...adds, a]);
  const save = () => {
    if (!complete) return;
    tap();
    actions.addGameTicket({ ...ticket, id: `${key}-${Date.now()}`, created: Date.now() });
    setNums(Array(g.count).fill(null)); setExtra(undefined); setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    onSaved?.();
  };

  return (
    <Card title={mode === 'calc' ? 'Your ticket' : 'Add a ticket'} sub={mode === 'calc' ? 'Enter a ticket to see what it pays if it plays.' : 'Save a ticket and the app checks it when the result comes in.'}>
      <T bold size={13}>Draw day</T>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{dates.map((d) => <Chip key={d} label={shortDay(d)} on={date === d} onPress={() => setDate(d)} />)}</View>
      {g.timeNames && (
        <>
          <T bold size={13}>Draws</T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {g.timeNames.map((n, i) => <Chip key={n} label={`${n} ${clock(g.times[i])}`} on={times.includes(i)} onPress={() => setTimes(times.includes(i) ? times.filter((x) => x !== i) : [...times, i].sort())} />)}
          </View>
        </>
      )}
      <T bold size={13}>Numbers</T>
      <NumberPicker g={g} nums={nums} setNums={setNums} extra={extra} setExtra={setExtra} />
      {key === 'pick4' && (
        <>
          <T bold size={13}>Play</T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Chip label="Exact order" on={bet === 'exact'} onPress={() => setBet('exact')} />
            <Chip label="Any order" on={bet === 'any'} onPress={() => setBet('any')} />
          </View>
        </>
      )}
      {!setup.fixed && (
        <>
          <T bold size={13}>Wager per draw</T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{setup.stakes.map((s) => <Chip key={s} label={`$${s}`} on={stake === s} onPress={() => setStake(s)} />)}</View>
        </>
      )}
      {setup.adds.length > 0 && (
        <>
          <T bold size={13}>Add-ons</T>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{setup.adds.map((a) => <Chip key={a.key} label={a.label} on={adds.includes(a.key)} onPress={() => flip(a.key)} />)}</View>
          {setup.adds.filter((a) => adds.includes(a.key)).map((a) => <T key={a.key} mute size={12.5}>{a.label}: {a.note}</T>)}
        </>
      )}

      <View style={{ backgroundColor: c.chip, borderRadius: 14, padding: 12, gap: 3, marginTop: 4 }}>
        {key !== 'lottoplus' && <T size={13.5}>Ticket cost: <T bold size={13.5}>{money(cost)}</T>{times.length > 1 ? ` (${times.length} draws)` : ''}</T>}
        <T bold size={15}>If it plays: {best.text ?? money(best.amount)}{best.text || times.length === 1 ? '' : ' per draw'}</T>
        {best.lines.map((l, i) => <T key={i} mute size={12.5}>{l}</T>)}
        <T mute size={11.5}>Approx winnings - tax may apply.</T>
      </View>
      <Button icon={saved ? 'checkmark' : 'bookmark-outline'} label={saved ? 'Saved to My tickets' : complete ? 'Save ticket' : g.ordered ? `Pick all ${g.count} numbers` : `Pick ${g.count} numbers${setup.extraMax ? ` and the ${setup.extraLabel}` : ''}`} disabled={!complete} onPress={save} />
    </Card>
  );
}

/** One saved ticket and how it did in each draw. */
function TicketRow({ g, t, draws }: { g: GameInfo; t: GameTicket; draws: GameDraw[] }) {
  const c = useColors();
  const jp = useJackpot();
  const results = t.times.map((time) => {
    const x = draws.find((d) => d.d === t.date && d.t === time);
    const played = g.key === 'lottoplus' ? jp.steps.find((s) => s.x.d === t.date)?.played : undefined;
    return { time, x, o: judge(t, x, played) };
  });
  const won = results.reduce((n, r) => n + r.o.amount, 0);
  const anyWon = results.some((r) => r.o.status === 'won');
  const anyCheck = results.some((r) => r.o.status === 'check');
  const waiting = results.every((r) => r.o.status === 'waiting');
  const badge = anyWon ? { text: results.find((r) => r.o.prizeText)?.o.prizeText ?? `Won ${money(won)}`, bg: c.green, fg: '#fff' }
    : anyCheck ? { text: 'Check with NLCB', bg: c.yellow, fg: c.onYellow }
    : waiting ? { text: 'Waiting', bg: c.chip, fg: c.mute } : { text: 'Not this time', bg: c.chip, fg: c.mute };
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.line, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T bold size={13.5} style={{ flex: 1 }}>{dayLabel(t.date)} · {t.times.map((x) => slotName(g, x)).join(', ')}</T>
        <View style={{ backgroundColor: badge.bg, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 }}>
          <Text style={{ color: badge.fg, fontFamily: fonts.bodyBold, fontSize: 12 }}>{badge.text}</Text>
        </View>
        <Pressable accessibilityLabel="Delete ticket" onPress={() => { tap(); actions.removeGameTicket(t.id); }} hitSlop={10}>
          <Ionicons name="trash-outline" size={18} color={c.mute} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
        {t.nums.map((n, i) => <GBall key={i} n={n} size={28} />)}
        {t.extra ? <GBall n={t.extra} extra size={28} /> : null}
        <T mute size={12.5} style={{ marginLeft: 6 }}>
          {t.stake ? `$${t.stake}` : ''}{t.bet === 'any' ? ' any order' : ''}{t.adds.length ? ` + ${t.adds.map((a) => TICKET_SETUP[t.game].adds.find((x) => x.key === a)?.label).join(', ')}` : ''}
        </T>
      </View>
      {results.filter((r) => r.x).map((r) => (
        <View key={r.time} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            <T mute size={12}>{slotName(g, r.time)} draw:</T>
            {r.x!.n.map((n, i) => <GBall key={i} n={n} size={22} />)}
            {r.x!.pb ? <GBall n={r.x!.pb} extra size={22} /> : null}
            {r.x!.cb ? <GBall n={r.x!.cb} extra size={22} /> : null}
          </View>
          {r.o.lines.map((l, i) => <T key={i} size={12.5} color={r.o.status === 'won' ? c.green : c.ink}>{l}</T>)}
        </View>
      ))}
    </View>
  );
}

/** Tickets tab for the other games: total won, then the saved tickets, newest first. */
export function GameTicketsScreen({ g, draws }: { g: GameInfo; draws: GameDraw[] }) {
  const c = useColors();
  const all = useStore((s) => s.gameTickets).filter((t) => t.game === g.key);
  const [adding, setAdding] = useState(all.length === 0);
  const jp = useJackpot();
  const total = all.reduce((sum, t) => sum + t.times.reduce((n, time) => {
    const played = g.key === 'lottoplus' ? jp.steps.find((s) => s.x.d === t.date)?.played : undefined;
    return n + judge(t, draws.find((d) => d.d === t.date && d.t === time), played).amount;
  }, 0), 0);
  return (
    <Screen>
      <Heading kicker="Tickets" title={`${g.name} tickets`} />
      {all.length > 0 && (
        <View style={{ backgroundColor: c.blue, borderRadius: 20, padding: 16, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.2)' }}>
          <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>TOTAL WON</Text>
          <Text style={{ color: c.yellow, fontFamily: fonts.display, fontSize: 32 }}>{money(total)}</Text>
          <T size={12.5} color="#fff">From {all.length} saved {all.length === 1 ? 'ticket' : 'tickets'}. Approx winnings - tax may apply.</T>
        </View>
      )}
      {adding ? <TicketForm g={g} mode="save" onSaved={() => setAdding(false)} /> : <Button icon="add" label="Add a ticket" onPress={() => setAdding(true)} />}
      {all.length === 0 ? (
        <MoroSays pose="point" size={80}>{`Save your ${g.name} tickets here. When the result comes in, I'll tell you what each one won.`}</MoroSays>
      ) : (
        <Card title="My tickets" sub="Newest first. Prizes that aren't confirmed yet say Check with NLCB.">
          {all.map((t) => <TicketRow key={t.id} g={g} t={t} draws={draws} />)}
        </Card>
      )}
    </Screen>
  );
}
