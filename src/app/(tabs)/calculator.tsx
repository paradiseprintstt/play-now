import { JackpotRoadmap } from '@/games/jackpot';
import { GameCalc } from '@/games/screens';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Screen, Card, T, H3, Row, Field, Input, Chip, Button, Stats, Stat, NumBall } from '@/components/ui';
import { NumberPicker } from '@/components/NumberPicker';
import { DatePicker } from '@/components/DatePicker';
import { MegaPicker } from '@/components/MegaPicker';
import { showToast } from '@/components/Toast';
import { DRAW_NAMES, MARKS, MEGA_NAMES, type DrawTime, type MegaChoice, type Multipliers, megaKeysOf, megaLabel, money, pad2, ticketMath, ttNow } from '@/lib/playwhe';
import { actions, getState, type CalcTicket, type LineSetup, lineSetup, newCalc, useStore } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';
import { Text } from 'react-native';
import { Moro } from '@/components/Moro';

const dayOffset = (base: string, days: number) => { const d = new Date(base + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

function PlayWheCalculator() {
  const calc = useStore((s) => s.calc);
  const promo = useStore((s) => s.promo);
  const M = actions.activeMult();
  // The page starts folded: one big button, then one ticket open at a time so the page stays short.
  const [started, setStarted] = useState(() => calc.some((t) => t.nums.length > 0));
  const [openKey, setOpenKey] = useState<string | null>(() => calc[calc.length - 1]?.key ?? null);
  const openLast = () => { const list = getState().calc; setOpenKey(list[list.length - 1]?.key ?? null); };
  const start = () => { setStarted(true); setOpenKey(calc[0]?.key ?? null); };
  const totals = calc.reduce((a, t) => { const r = slipMath(t, M); return { w: a.w + r.wagered, b: a.b + r.best, u: a.u + r.bestUp, pay: a.pay + r.wagered * t.times.length }; }, { w: 0, b: 0, u: 0, pay: 0 });

  return (
    <Screen>
      <Card tip="upsize" title="Winnings calculator" sub="Build a ticket to see what you could win per draw. Save it to track it against the results.">
        <Row>
          <Chip label="Standard payouts" on={!promo} onPress={() => actions.setPromo(false)} />
          <Chip label="Upsize promo" on={promo} onPress={() => actions.setPromo(true)} />
        </Row>
        <T mute size={12.5} style={{ marginTop: 8 }}>{promo ? 'Mega Mixx Upsize: Mega Ball pays $90, Ultra $120 and Xtreme $130 for each $1, on top of 26 for the number.' : 'Standard payouts: 26 for the number, plus the mega ball payout when your mega plays.'}</T>
      </Card>

      {!started ? (
        <StartCard onStart={start} />
      ) : (<>
      {calc.map((t, i) => t.key === openKey
        ? <TicketEditor key={t.key} t={t} index={i} M={M} canRemove={calc.length > 1} onDuplicate={() => { actions.duplicateCalc(t.key); openLast(); }} onCollapse={() => setOpenKey(null)} />
        : <TicketSummary key={t.key} t={t} index={i} M={M} onOpen={() => setOpenKey(t.key)} />)}

      <View style={{ flexDirection: 'row' }}><Button kind="blue" icon="add" label="Add another ticket" onPress={() => { actions.addCalc(ttNow().date); openLast(); }} /></View>

      {calc.length > 1 && <Card title="All tickets">
        <Stats>
          <Stat value={money(totals.w)} label="Wagered" />
          <Stat value={money(totals.b)} label="Best line plays" />
          <Stat value={money(totals.u)} label="Up to" strong />
        </Stats>
        {totals.pay > 0 && <T bold size={13.5} style={{ marginTop: 8 }}>Total to pay for the draws you picked: {money(totals.pay)}</T>}
        <T mute size={12.5} style={{ marginTop: 8 }}>Amounts above are per draw. Approx winnings, tax may apply.</T>
      </Card>}
      </>)}
    </Screen>
  );
}

function slipMath(t: CalcTicket, M: Multipliers) {
  const lines = t.nums.map((n) => { const l = lineSetup(t, n); return { n, l, r: ticketMath({ amt: +l.amt, mega: l.mega, megaAmt: +l.megaAmt }, M) }; });
  return {
    lines,
    wagered: lines.reduce((s, x) => s + x.r.wagered, 0),
    best: lines.reduce((m, x) => Math.max(m, x.r.ifPlays), 0),   // only one number can play per draw
    bestUp: lines.reduce((m, x) => Math.max(m, x.r.upTo), 0),
  };
}

function TicketEditor({ t, index, M, canRemove, onDuplicate, onCollapse }: { t: CalcTicket; index: number; M: Multipliers; canRemove: boolean; onDuplicate: () => void; onCollapse: () => void }) {
  const c = useColors();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const up = (p: Partial<CalcTicket>) => { setMsg(null); actions.updateCalc(t.key, p); };
  const today = ttNow().date;
  const toggle = (k: DrawTime) => up({ times: t.times.includes(k) ? t.times.filter((x) => x !== k) : [...t.times, k].sort() as DrawTime[] });
  const sm = slipMath(t, M);
  const shared = ticketMath({ amt: +t.amt, mega: t.mega, megaAmt: +t.megaAmt }, M);
  const capped = t.mega !== 'none' && +t.megaAmt > shared.amt;
  // Rule: a Mega ball amount can never be more than the amount on its number.
  const [megaNote, setMegaNote] = useState(false);
  const flagMega = () => { setMegaNote(true); setTimeout(() => setMegaNote(false), 3000); };
  const typeMega = (v: string, amt: string, apply: (m: string) => void) => {
    if (Number(v) > Number(amt) && Number(amt) > 0) { apply(String(Number(amt))); flagMega(); } else apply(v);
  };
  const fitMega = (amt: string, mega: string, apply: (m: string) => void) => {
    if (Number(mega) > Number(amt) && Number(amt) > 0) { apply(String(Number(amt))); flagMega(); }
  };
  const many = t.nums.length > 1;
  const setNums = (nums: number[]) => {
    const custom = Object.fromEntries(Object.entries(t.custom).filter(([k]) => nums.includes(Number(k))));
    up({ nums, custom });
  };
  const setCustom = (n: number, p: Partial<LineSetup>) => up({ custom: { ...t.custom, [String(n)]: { ...lineSetup(t, n), ...p } } });
  const clearCustom = (n: number) => { const custom = { ...t.custom }; delete custom[String(n)]; up({ custom }); setEditing(null); };

  // Clears everything entered on this ticket (numbers, amounts, mega balls, date, draws) so it starts fresh.
  const [pickerKey, setPickerKey] = useState(0);
  const reset = () => {
    const blank = newCalc(today);
    up({ nums: [], custom: {}, amt: blank.amt, mega: blank.mega, megaAmt: blank.megaAmt, date: blank.date, times: [] });
    setEditing(null);
    setPickerKey((k) => k + 1); // closes the number grid again
  };

  const save = () => {
    if (!t.nums.length) return setMsg({ ok: false, text: 'Pick at least one number.' });
    if (sm.lines.some((x) => !(x.r.amt > 0))) return setMsg({ ok: false, text: 'Enter an amount for every number.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return setMsg({ ok: false, text: 'Pick a draw date.' });
    if (!t.times.length) return setMsg({ ok: false, text: 'Pick at least one draw time.' });
    const n = actions.saveSlip(t);
    showToast(n === 1 ? 'Ticket added to My tickets' : `Slip of ${n} numbers added to My tickets`);
    reset(); // start the next ticket fresh
  };

  return (
    <Card accent>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Fold ticket ${index + 1}`} onPress={onCollapse} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T bold size={17}>Ticket {index + 1}{many ? ` · ${t.nums.length} numbers` : ''}</T>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Button small kind="ghost" icon="refresh" label="Reset" onPress={reset} />
          {canRemove && <Button small kind="danger" label="Remove" onPress={() => actions.removeCalc(t.key)} />}
          <Pressable accessibilityRole="button" accessibilityLabel={`Fold ticket ${index + 1}`} onPress={onCollapse} hitSlop={8}
            style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.chip }}>
            <Ionicons name="chevron-up" size={18} color={c.blue2} />
          </Pressable>
        </View>
      </View>
      <NumberPicker key={pickerKey} value={t.nums} onChange={setNums} />

      <H3 tip="payout">{many ? 'For every number' : 'Your play'}</H3>
      <Row>
        <Field label="Amount on number ($)"><Input keyboardType="decimal-pad" value={t.amt} onChangeText={(v) => up({ amt: v })} onBlur={() => fitMega(t.amt, t.megaAmt, (m) => up({ megaAmt: m }))} /></Field>
        {t.mega !== 'none' && <Field label={`Mega amount${megaKeysOf(t.mega).length > 1 ? ' per ball' : ''} ($)`}><Input keyboardType="decimal-pad" value={t.megaAmt} onChangeText={(v) => typeMega(v, t.amt, (m) => up({ megaAmt: m }))} /></Field>}
      </Row>
      <H3 tip="megaMixx">Mega Mixx ball</H3>
      <MegaPicker value={t.mega} onChange={(v) => up({ mega: v })} />
      {(megaNote || capped) && t.mega !== 'none' && <T bold size={12.5} color={c.red} style={{ marginTop: 6 }}>A Mega ball can't be more than the amount on the number{capped ? `, so it will be ${money(shared.megaAmt)}` : ''}.</T>}
      {megaKeysOf(t.mega).length > 1 && <T mute size={12.5} style={{ marginTop: 6 }}>Each ball is its own line, so each number is played {megaKeysOf(t.mega).length} times, once with each of {megaKeysOf(t.mega).map((k) => MEGA_NAMES[k]).join(', ')}.</T>}

      {many && (
        <View style={{ marginTop: 12, gap: 6 }}>
          <H3>Each number</H3>
          {sm.lines.map(({ n, l, r }) => {
            const own = !!t.custom[String(n)];
            return (
              <View key={n} style={{ borderWidth: 1, borderColor: own ? c.blue2 : c.line, borderRadius: 14, padding: 10, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <NumBall n={n} size={34} />
                  <View style={{ flex: 1 }}>
                    <T bold size={14}>{money(r.amt)} on {pad2(n)} {MARKS[n]}</T>
                    <T mute size={12.5}>{megaLabel({ amt: r.amt, mega: l.mega, megaAmt: r.megaAmt })} · {money(r.wagered)} played</T>
                  </View>
                  <Button small kind="ghost" label={editing === n ? 'Done' : 'Change'} onPress={() => setEditing(editing === n ? null : n)} />
                </View>
                {editing === n && (
                  <View style={{ gap: 8 }}>
                    <Row>
                      <Field label="Amount ($)"><Input keyboardType="decimal-pad" value={l.amt} onChangeText={(v) => setCustom(n, { amt: v })} onBlur={() => fitMega(l.amt, l.megaAmt, (m) => setCustom(n, { megaAmt: m }))} /></Field>
                      {l.mega !== 'none' && <Field label={`Mega amount${megaKeysOf(l.mega).length > 1 ? ' per ball' : ''} ($)`}><Input keyboardType="decimal-pad" value={l.megaAmt} onChangeText={(v) => typeMega(v, l.amt, (m) => setCustom(n, { megaAmt: m }))} /></Field>}
                    </Row>
                    <MegaPicker value={l.mega} onChange={(v) => setCustom(n, { mega: v })} />
                    {own && <View style={{ flexDirection: 'row' }}><Button small kind="ghost" label="Use the shared setup" onPress={() => clearCustom(n)} /></View>}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      <Stats>
        <Stat value={money(sm.wagered)} label={many ? 'Slip, per draw' : 'Per draw'} />
        <Stat value={money(sm.best)} label={many ? 'If one plays' : t.nums.length ? `If ${t.nums[0]} plays` : 'If it plays'} />
        <Stat value={money(sm.bestUp)} label="Up to, with mega" strong />
      </Stats>
      <T mute size={12.5} style={{ marginTop: 6 }}>Per draw. Only one number plays each draw, so the most you can win is your best line. Approx winnings, tax may apply.</T>

      <H3>Save to My tickets</H3>
      <Row gap={6}>
        <Chip label="Today" on={t.date === today} onPress={() => up({ date: today })} />
        <Chip label="Tomorrow" on={t.date === dayOffset(today, 1)} onPress={() => up({ date: dayOffset(today, 1) })} />
        <DatePicker value={t.date} onChange={(v) => up({ date: v })} />
      </Row>
      <Row gap={6} style={{ marginTop: 8 }}>
        {DRAW_NAMES.map((n, k) => <Chip key={n} label={n} on={t.times.includes(k as DrawTime)} onPress={() => toggle(k as DrawTime)} />)}
        <Chip label="All draws" on={t.times.length === 4} onPress={() => up({ times: t.times.length === 4 ? [] : [0, 1, 2, 3] })} />
      </Row>
      <DrawCost perDraw={sm.wagered} times={t.times} />
      <Row style={{ marginTop: 12 }}>
        <Button icon="bookmark" label={t.times.length > 1 ? `Save ${t.times.length} slips · ${money(sm.wagered * t.times.length)}` : many ? 'Save slip' : 'Save to My tickets'} onPress={save} />
        <Button kind="ghost" icon="copy" label="Duplicate" onPress={onDuplicate} />
      </Row>
      {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 8 }}>{msg.text}</T>}
    </Card>
  );
}

// Shows that every draw picked is a full copy of the slip, with its own cost.
function DrawCost({ perDraw, times }: { perDraw: number; times: DrawTime[] }) {
  const c = useColors();
  if (!perDraw) return null;
  if (!times.length) return <T mute size={12.5} style={{ marginTop: 8 }}>Each draw you pick is a separate copy of this slip, at {money(perDraw)} per draw.</T>;
  return (
    <View style={{ marginTop: 10, borderRadius: 14, padding: 12, backgroundColor: c.chip }}>
      <T bold size={12.5} color={c.mute} style={{ marginBottom: 6 }}>WHAT YOU'LL PAY</T>
      {times.map((k, i) => (
        <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
          <T size={14}>{i === 0 ? '' : '+ '}{DRAW_NAMES[k]} slip</T>
          <T bold size={14}>{money(perDraw)}</T>
        </View>
      ))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.line, marginTop: 6, paddingTop: 6 }}>
        <T bold size={15}>Total ({times.length} {times.length === 1 ? 'draw' : 'draws'})</T>
        <T bold size={15} color={c.blue}>{money(perDraw * times.length)}</T>
      </View>
      {times.length > 1 && <T mute size={12} style={{ marginTop: 6 }}>Same numbers, played {times.length} separate times. Each draw is its own {money(perDraw)} bet.</T>}
    </View>
  );
}

// The first thing on the page: a big yellow button that opens Ticket 1.
function StartCard({ onStart }: { onStart: () => void }) {
  const c = useColors();
  return (
    <View style={{ gap: 12, alignItems: 'center', paddingVertical: 8 }}>
      <Moro pose="point" size={110} motion="wiggle" />
      <Pressable accessibilityRole="button" onPress={onStart}
        style={({ pressed }) => ({ alignSelf: 'stretch', backgroundColor: c.yellow, borderRadius: 20, paddingVertical: 18, paddingHorizontal: 20, alignItems: 'center',
          borderBottomWidth: pressed ? 2 : 5, borderBottomColor: 'rgba(0,0,0,0.18)', transform: [{ translateY: pressed ? 3 : 0 }] })}>
        <Text style={{ color: c.onYellow, fontFamily: fonts.display, fontSize: 19 }}>Calculate approximate winnings</Text>
        <Text style={{ color: c.onYellow, fontFamily: fonts.body, fontSize: 13, opacity: 0.8, marginTop: 2 }}>Pick numbers and amounts to see what you could win</Text>
      </Pressable>
    </View>
  );
}

// A folded ticket: tap to open it (the open one folds away).
function TicketSummary({ t, index, M, onOpen }: { t: CalcTicket; index: number; M: Multipliers; onOpen: () => void }) {
  const c = useColors();
  const sm = slipMath(t, M);
  const nums = t.nums.length ? t.nums.map(pad2).join(', ') : 'No numbers yet';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Ticket ${index + 1}. Tap to edit`} onPress={onOpen}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? c.chip : c.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.line })}>
      <View style={{ flex: 1 }}>
        <T bold size={15}>Ticket {index + 1}</T>
        <T mute size={12.5}>{nums}{t.nums.length ? ` · ${money(sm.wagered)} per draw · up to ${money(sm.bestUp)}` : ''}</T>
      </View>
      <Ionicons name="chevron-down" size={18} color={c.blue2} />
    </Pressable>
  );
}

// Play Whe has the full screen; the other NLCB games get their own version of it.
export default function CalculatorSwitch() {
  const game = useStore((s) => s.game);
  if (game === 'lottoplus') return <JackpotRoadmap />; // Lotto Plus gets the jackpot road instead of a calculator
  return game === 'playwhe' ? <PlayWheCalculator /> : <GameCalc />;
}
