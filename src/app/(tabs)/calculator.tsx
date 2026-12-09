import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Card, T, H3, Row, Field, Input, Chip, Button, Stats, Stat } from '@/components/ui';
import { NumberPicker } from '@/components/NumberPicker';
import { DRAW_NAMES, MEGA_NAMES, type DrawTime, type MegaChoice, type Multipliers, money, ticketMath, ttNow } from '@/lib/playwhe';
import { actions, type CalcTicket, useStore } from '@/lib/store';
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
  const totals = calc.reduce((a, t) => { const r = ticketMath({ amt: +t.amt, mega: t.mega, megaAmt: +t.megaAmt }, M); return { w: a.w + r.wagered, b: a.b + r.ifPlays, u: a.u + r.upTo }; }, { w: 0, b: 0, u: 0 });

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
          <Stat value={money(totals.b)} label="If numbers play" />
          <Stat value={money(totals.u)} label="Up to" />
        </Stats>
        <T mute size={12.5} style={{ marginTop: 8 }}>Approx winnings, tax may apply.</T>
      </Card>
    </Screen>
  );
}

function TicketEditor({ t, index, M, canRemove }: { t: CalcTicket; index: number; M: Multipliers; canRemove: boolean }) {
  const c = useColors();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const r = ticketMath({ amt: +t.amt, mega: t.mega, megaAmt: +t.megaAmt }, M);
  const up = (p: Partial<CalcTicket>) => { setMsg(null); actions.updateCalc(t.key, p); };
  const today = ttNow().date;
  const toggle = (k: DrawTime) => up({ times: t.times.includes(k) ? t.times.filter((x) => x !== k) : [...t.times, k].sort() as DrawTime[] });
  const capped = t.mega !== 'none' && +t.megaAmt > r.amt;

  const save = () => {
    if (!(r.amt > 0)) return setMsg({ ok: false, text: 'Enter an amount on the number.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return setMsg({ ok: false, text: 'Enter the draw date as YYYY-MM-DD.' });
    if (!t.times.length) return setMsg({ ok: false, text: 'Pick at least one draw time.' });
    actions.saveTicket(t, r.amt, r.megaAmt);
    setMsg({ ok: true, text: 'Saved. Find it in My tickets.' });
  };

  return (
    <Card accent>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <T bold size={17}>Ticket {index + 1}</T>
        {canRemove && <Button small kind="danger" label="Remove" onPress={() => actions.removeCalc(t.key)} />}
      </View>
      <NumberPicker value={t.num} onChange={(n) => up({ num: n })} />
      <Row style={{ marginTop: 10 }}>
        <Field label="Amount on number ($)"><Input keyboardType="decimal-pad" value={t.amt} onChangeText={(v) => up({ amt: v })} /></Field>
        {t.mega !== 'none' && <Field label={`Mega amount${t.mega === 'ALL' ? ' per ball' : ''} ($)`}><Input keyboardType="decimal-pad" value={t.megaAmt} onChangeText={(v) => up({ megaAmt: v })} /></Field>}
      </Row>
      <H3>Mega Mixx ball</H3>
      <Row gap={6}>{MEGA_OPTIONS.map((o) => <Chip key={o.v} label={o.label} on={t.mega === o.v} onPress={() => up({ mega: o.v })} />)}</Row>

      <Stats>
        <Stat value={money(r.wagered)} label="Wagered" />
        <Stat value={money(r.ifPlays)} label={`If ${t.num} plays`} />
        <Stat value={money(r.upTo)} label={r.megas.length ? 'Up to, with mega' : 'Up to'} color={c.green} />
      </Stats>
      {capped && <T mute size={12.5} style={{ marginTop: 6 }}>The mega amount can't be more than the number amount, so {money(r.megaAmt)} is used.</T>}
      {t.mega === 'ALL' && <T mute size={12.5} style={{ marginTop: 6 }}>All balls uses three number lines of {money(r.amt)}, one each for {Object.values(MEGA_NAMES).join(', ')}.</T>}
      <T mute size={12.5} style={{ marginTop: 6 }}>Per draw. Approx winnings, tax may apply.</T>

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
        <Button icon="bookmark" label="Save to My tickets" onPress={save} />
        <Button kind="ghost" icon="copy" label="Duplicate" onPress={() => actions.duplicateCalc(t.key)} />
      </Row>
      {msg && <T bold size={13} color={msg.ok ? c.green : c.red} style={{ marginTop: 8 }}>{msg.text}</T>}
    </Card>
  );
}
