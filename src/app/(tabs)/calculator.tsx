import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Card, T, H3, Row, Field, Input, Chip, Button, Stats, Stat, NumBall } from '@/components/ui';
import { NumberPicker } from '@/components/NumberPicker';
import { DRAW_NAMES, MARKS, MEGA_NAMES, type DrawTime, type MegaChoice, type Multipliers, megaLabel, money, pad2, ticketMath, ttNow } from '@/lib/playwhe';
import { actions, type CalcTicket, type LineSetup, lineSetup, newCalc, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

const MEGA_OPTIONS: { v: MegaChoice; label: string }[] = [
  { v: 'none', label: 'None' }, { v: 'MB', label: 'Mega Ball' }, { v: 'MU', label: 'Ultra' }, { v: 'MX', label: 'Xtreme' }, { v: 'ALL', label: 'All balls' },
];
const MULT_LABELS: [keyof Multipliers, string][] = [['N', 'Number'], ['MB', 'Mega Ball'], ['MU', 'Mega Ultra'], ['MX', 'Mega Xtreme'], ['BB', 'Bonus ball']];
const dayOffset = (base: string, days: number) => { const d = new Date(base + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

export default function Calculator() {
  const calc = useStore((s) => s.calc);
  const promo = useStore((s) => s.promo);
  useStore((s) => s.mult);
  const [showMult, setShowMult] = useState(false);
  const M = actions.activeMult();
  const totals = calc.reduce((a, t) => { const r = slipMath(t, M); return { w: a.w + r.wagered, b: a.b + r.best, u: a.u + r.bestUp }; }, { w: 0, b: 0, u: 0 });

  return (
    <Screen>
      <Card title="Winnings calculator" sub="Build a ticket to see what you could win per draw. Save it to track it against the results.">
        <Row>
          <Chip label="Standard payouts" on={!promo} onPress={() => actions.setPromo(false)} />
          <Chip label="Promo / Upsize" on={promo} onPress={() => actions.setPromo(true)} />
        </Row>
        <View style={{ marginTop: 10, flexDirection: 'row' }}>
          <Button small kind="ghost" icon={showMult ? 'chevron-up' : 'options'} label={showMult ? 'Hide multipliers' : 'Edit multipliers'} onPress={() => setShowMult(!showMult)} />
        </View>
        {showMult && (
          <View style={{ marginTop: 10, gap: 10 }}>
            <Row>{MULT_LABELS.map(([k, label]) => (
              <Field key={k} label={`${label} ×`}>
                <Input keyboardType="decimal-pad" defaultValue={String(M[k])} key={`${promo}-${k}-${M[k]}`}
                  onEndEditing={(e) => { const v = parseFloat(e.nativeEvent.text); if (v > 0) actions.setMult(k, v); }} />
              </Field>))}
            </Row>
            <T mute size={12.5}>Change these when a promotion pays different ratios. The Bonus ball is shown for reference and isn't added to winnings.</T>
            <View style={{ flexDirection: 'row' }}><Button small kind="ghost" label="Reset to standard" onPress={actions.resetMult} /></View>
          </View>
        )}
      </Card>

      {calc.map((t, i) => <TicketEditor key={t.key} t={t} index={i} M={M} canRemove={calc.length > 1} />)}

      <View style={{ flexDirection: 'row' }}><Button kind="blue" icon="add" label="Add a ticket" onPress={() => actions.addCalc(ttNow().date)} /></View>

      <Card title="All tickets">
        <Stats>
          <Stat value={money(totals.w)} label="Wagered" />
          <Stat value={money(totals.b)} label="Best line plays" />
          <Stat value={money(totals.u)} label="Up to" />
        </Stats>
        <T mute size={12.5} style={{ marginTop: 8 }}>Approx winnings, tax may apply.</T>
      </Card>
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

function TicketEditor({ t, index, M, canRemove }: { t: CalcTicket; index: number; M: Multipliers; canRemove: boolean }) {
  const c = useColors();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const up = (p: Partial<CalcTicket>) => { setMsg(null); actions.updateCalc(t.key, p); };
  const today = ttNow().date;
  const toggle = (k: DrawTime) => up({ times: t.times.includes(k) ? t.times.filter((x) => x !== k) : [...t.times, k].sort() as DrawTime[] });
  const sm = slipMath(t, M);
  const shared = ticketMath({ amt: +t.amt, mega: t.mega, megaAmt: +t.megaAmt }, M);
  const capped = t.mega !== 'none' && +t.megaAmt > shared.amt;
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
    setPickerKey((k) => k + 1); // reopens the number grid
  };

  const save = () => {
    if (!t.nums.length) return setMsg({ ok: false, text: 'Pick at least one number.' });
    if (sm.lines.some((x) => !(x.r.amt > 0))) return setMsg({ ok: false, text: 'Enter an amount for every number.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return setMsg({ ok: false, text: 'Enter the draw date as YYYY-MM-DD.' });
    if (!t.times.length) return setMsg({ ok: false, text: 'Pick at least one draw time.' });
    const n = actions.saveSlip(t);
    setMsg({ ok: true, text: `Saved ${n === 1 ? 'the ticket' : `a slip of ${n} numbers`}. Find it in My tickets.` });
  };

  return (
    <Card accent>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <T bold size={17}>Ticket {index + 1}{many ? ` · ${t.nums.length} numbers` : ''}</T>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Button small kind="ghost" icon="refresh" label="Reset" onPress={reset} />
          {canRemove && <Button small kind="danger" label="Remove" onPress={() => actions.removeCalc(t.key)} />}
        </View>
      </View>
      <NumberPicker key={pickerKey} value={t.nums} onChange={setNums} />

      <H3>{many ? 'For every number' : 'Your play'}</H3>
      <Row>
        <Field label="Amount on number ($)"><Input keyboardType="decimal-pad" value={t.amt} onChangeText={(v) => up({ amt: v })} /></Field>
        {t.mega !== 'none' && <Field label={`Mega amount${t.mega === 'ALL' ? ' per ball' : ''} ($)`}><Input keyboardType="decimal-pad" value={t.megaAmt} onChangeText={(v) => up({ megaAmt: v })} /></Field>}
      </Row>
      <H3>Mega Mixx ball</H3>
      <Row gap={6}>{MEGA_OPTIONS.map((o) => <Chip key={o.v} label={o.label} on={t.mega === o.v} onPress={() => up({ mega: o.v })} />)}</Row>
      {capped && <T mute size={12.5} style={{ marginTop: 6 }}>The mega amount can't be more than the number amount, so {money(shared.megaAmt)} is used.</T>}
      {t.mega === 'ALL' && <T mute size={12.5} style={{ marginTop: 6 }}>All balls plays each number three times, once with each of {Object.values(MEGA_NAMES).join(', ')}.</T>}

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
                      <Field label="Amount ($)"><Input keyboardType="decimal-pad" value={l.amt} onChangeText={(v) => setCustom(n, { amt: v })} /></Field>
                      {l.mega !== 'none' && <Field label="Mega amount ($)"><Input keyboardType="decimal-pad" value={l.megaAmt} onChangeText={(v) => setCustom(n, { megaAmt: v })} /></Field>}
                    </Row>
                    <Row gap={6}>{MEGA_OPTIONS.map((o) => <Chip key={o.v} label={o.label} on={l.mega === o.v} onPress={() => setCustom(n, { mega: o.v })} />)}</Row>
                    {own && <View style={{ flexDirection: 'row' }}><Button small kind="ghost" label="Use the shared setup" onPress={() => clearCustom(n)} /></View>}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      <Stats>
        <Stat value={money(sm.wagered)} label={many ? 'Slip wagered' : 'Wagered'} />
        <Stat value={money(sm.best)} label={many ? 'If one plays' : t.nums.length ? `If ${t.nums[0]} plays` : 'If it plays'} />
        <Stat value={money(sm.bestUp)} label="Up to, with mega" color={c.green} />
      </Stats>
      <T mute size={12.5} style={{ marginTop: 6 }}>Per draw. Only one number plays each draw, so the most you can win is your best line. Approx winnings, tax may apply.</T>

      <H3>Save to My tickets</H3>
      <Row gap={6}>
        <Chip label="Today" on={t.date === today} onPress={() => up({ date: today })} />
        <Chip label="Tomorrow" on={t.date === dayOffset(today, 1)} onPress={() => up({ date: dayOffset(today, 1) })} />
        <View style={{ flex: 1, minWidth: 130 }}><Input value={t.date} onChangeText={(v) => up({ date: v })} placeholder="YYYY-MM-DD" accessibilityLabel="Draw date" /></View>
      </Row>
      <Row gap={6} style={{ marginTop: 8 }}>
        {DRAW_NAMES.map((n, k) => <Chip key={n} label={n} on={t.times.includes(k as DrawTime)} onPress={() => toggle(k as DrawTime)} />)}
        <Chip label="All draws" on={t.times.length === 4} onPress={() => up({ times: t.times.length === 4 ? [] : [0, 1, 2, 3] })} />
      </Row>
      <Row style={{ marginTop: 12 }}>
        <Button icon="bookmark" label={many ? 'Save slip' : 'Save to My tickets'} onPress={save} />
        <Button kind="ghost" icon="copy" label="Duplicate" onPress={() => actions.duplicateCalc(t.key)} />
      </Row>
      {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 8 }}>{msg.text}</T>}
    </Card>
  );
}
