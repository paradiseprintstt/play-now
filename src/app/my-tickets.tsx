// My tickets: every saved slip, grouped by day, with tap-to-expand rows and a Select mode for removing many at once.
import { MoroSays } from '@/components/Moro';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Sheet } from '@/components/Sheet';
import { Button, Chip, DrawBalls, H3, NumBall, Pill, T, tap } from '@/components/ui';
import { DRAW_CLOCK, DRAW_NAMES, MARKS, type Slip, entries, fmtDate, money, pad2, slips, ttNow } from '@/lib/playwhe';
import { actions, useDraws, useStore } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

type SortKey = 'date' | 'winners' | 'losers' | 'wagered' | 'winnings';
const SORTS: [SortKey, string][] = [['date', 'By day'], ['winners', 'Winners'], ['losers', 'Losers'], ['wagered', 'Largest wagered'], ['winnings', 'Largest winnings']];
const newest = (a: Slip, b: Slip) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.time - a.time);
function sorted(list: Slip[], by: SortKey) {
  const l = [...list];
  // Winners and Losers show only those tickets.
  if (by === 'winners') return l.filter((s) => s.status === 'won').sort((a, b) => b.won - a.won || newest(a, b));
  if (by === 'losers') return l.filter((s) => s.status === 'lost').sort((a, b) => b.wagered - a.wagered || newest(a, b));
  if (by === 'wagered') return l.sort((a, b) => b.wagered - a.wagered || newest(a, b));
  return l.sort((a, b) => b.won - a.won || newest(a, b));
}

function dayLabel(date: string) {
  const today = ttNow().date;
  const shift = (n: number) => { const x = new Date(today + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  if (date === today) return 'Today';
  if (date === shift(-1)) return 'Yesterday';
  if (date === shift(1)) return 'Tomorrow';
  return fmtDate(date);
}

/** Groups slips into days, keeping their order. */
function byDay(list: Slip[]) {
  const out: { date: string; items: Slip[] }[] = [];
  for (const s of list) {
    const last = out[out.length - 1];
    if (last && last.date === s.date) last.items.push(s); else out.push({ date: s.date, items: [s] });
  }
  return out;
}

function SlipItem({ s, open, onToggle, selecting, selected, onSelect, showDate }: { s: Slip; open: boolean; onToggle: () => void; selecting: boolean; selected: boolean; onSelect: () => void; showDate?: boolean }) {
  const c = useColors();
  const anim = useRef(new Animated.Value(0)).current;
  const [h, setH] = useState(0);
  const shown = open && !selecting;
  useEffect(() => {
    // Height animations can't use the native driver (and web has none), so this runs in JS.
    Animated.timing(anim, { toValue: shown ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [shown]);
  const col = s.status === 'won' ? c.green : s.status === 'lost' ? c.red : c.ink;
  const draw = s.entries[0].draw;
  const balls = s.nums.slice(0, 4);

  return (
    <View style={{ borderRadius: 16, backgroundColor: c.card, borderWidth: 1.5, borderColor: selected ? c.blue2 : c.dark ? c.line : 'transparent', overflow: 'hidden' }}>
      <Pressable accessibilityRole={selecting ? 'checkbox' : 'button'} accessibilityState={selecting ? { checked: selected } : { expanded: open }}
        onPress={() => { tap(); if (selecting) onSelect(); else onToggle(); }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: pressed ? c.chip : 'transparent' })}>
        {selecting && (
          <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: selected ? c.blue2 : c.line, backgroundColor: selected ? c.blue2 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {selected && <Ionicons name="checkmark" size={16} color={c.dark ? c.onYellow : '#fff'} />}
          </View>
        )}
        <View style={{ flexDirection: 'row', marginRight: balls.length > 1 ? 6 : 0 }}>
          {balls.map((n, i) => <View key={n} style={{ marginLeft: i ? -14 : 0 }}><NumBall n={n} size={38} yellow={s.status !== 'pending'} /></View>)}
        </View>
        <View style={{ flex: 1 }}>
          <T bold color={col}>{s.nums.length === 1 ? `Number ${s.nums[0]}` : s.nums.map(pad2).join(', ')}</T>
          <T mute size={13}>{showDate ? `${dayLabel(s.date)} · ${DRAW_NAMES[s.time]}` : `${DRAW_NAMES[s.time]} · ${DRAW_CLOCK[s.time]}`}{s.nums.length > 1 ? ` · ${s.nums.length} numbers` : ''}</T>
        </View>
        <T bold color={col}>{s.status === 'won' ? money(s.won) : s.status === 'lost' ? 'Lost' : 'Pending'}</T>
        {!selecting && <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={c.mute} />}
      </Pressable>

      {/* Opens downward: what came in that draw, how each number did, and a link to the full ticket */}
      <Animated.View style={{ height: anim.interpolate({ inputRange: [0, 1], outputRange: [0, h] }), opacity: anim, overflow: 'hidden' }}>
        <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
          <View style={{ marginHorizontal: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.line, gap: 10 }}>
            {draw ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <NumBall n={draw.n} size={34} yellow />
                <View style={{ flex: 1 }}><T mute size={12}>Came {DRAW_NAMES[s.time]}, {fmtDate(s.date)}</T><T bold size={14}>{draw.n} {MARKS[draw.n]}</T></View>
                <DrawBalls draw={draw} />
              </View>
            ) : (
              <T mute size={13}>Not drawn yet. The result comes a few minutes after {DRAW_CLOCK[s.time]}.</T>
            )}
            {s.entries.length > 1 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {s.entries.map((e) => (
                  <View key={e.ticket.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <T size={12} bold>{pad2(e.ticket.num)}</T><Pill status={e.status} won={money(e.won)} />
                  </View>
                ))}
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T mute size={12} style={{ flex: 1 }}>{money(s.wagered)} played</T>
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/ticket/[key]', params: { key: s.key } })} hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={{ color: c.blue2, fontFamily: fonts.bodyBold, fontSize: 13 }}>See more info</Text>
                <Ionicons name="chevron-forward" size={14} color={c.blue2} />
              </Pressable>
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

export default function MyTickets() {
  const c = useColors();
  const tickets = useStore((s) => s.tickets);
  const { map } = useDraws();
  const [open, setOpen] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const [sort, setSort] = useState<SortKey>('date');

  const all = slips(entries(tickets, map));
  const order = (a: Slip, b: Slip) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.time - b.time);
  const pending = all.filter((s) => s.status === 'pending').sort(order);
  const past = all.filter((s) => s.status !== 'pending').sort((a, b) => order(b, a));

  const allKeys = all.map((s) => s.key);
  const everything = picked.size > 0 && picked.size === allKeys.length;
  const toggle = (k: string) => { setConfirm(false); setPicked((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; }); };
  const stopSelecting = () => { setSelecting(false); setPicked(new Set()); setConfirm(false); };
  // Quick picks: select a whole group and go straight to the confirm step.
  const quick = (keys: string[]) => { setPicked(new Set(keys)); setConfirm(keys.length > 0); };
  const losingKeys = all.filter((s) => s.status === 'lost').map((s) => s.key);
  const remove = () => {
    if (!confirm) { setConfirm(true); return; }
    actions.removeSlipDraws([...picked]);
    stopSelecting();
  };

  const group = (list: Slip[]) => byDay(list).map((g) => (
    <View key={g.date} style={{ gap: 8, marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 14 }}>{dayLabel(g.date)}</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        <T mute size={12}>{g.items.length} {g.items.length === 1 ? 'ticket' : 'tickets'}</T>
      </View>
      {g.items.map((s) => (
        <SlipItem key={s.key} s={s} open={open === s.key} onToggle={() => setOpen(open === s.key ? null : s.key)}
          selecting={selecting} selected={picked.has(s.key)} onSelect={() => toggle(s.key)} />
      ))}
    </View>
  ));

  const footer = selecting ? (
    <View style={{ backgroundColor: c.navy, borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 6 }}>
      <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 14, flex: 1 }}>{picked.size} selected</Text>
      <Button small kind={confirm ? 'danger' : 'primary'} icon="trash" disabled={!picked.size}
        label={confirm ? `Tap again to remove ${picked.size}` : 'Remove'} onPress={remove} />
    </View>
  ) : undefined;

  return (
    <Sheet title="My tickets" footer={footer}>
      {all.length > 0 && (selecting ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Button small kind="ghost" label={everything ? 'Select none' : 'Select all'} onPress={() => { setConfirm(false); setPicked(everything ? new Set() : new Set(allKeys)); }} />
            <View style={{ flex: 1 }} />
            <Button small kind="ghost" label="Cancel" onPress={stopSelecting} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button small kind="danger" icon="trash-outline" label={`Remove all (${allKeys.length})`} onPress={() => quick(allKeys)} />
            <Button small kind="danger" icon="close-circle-outline" label={`Remove losing (${losingKeys.length})`} disabled={!losingKeys.length} onPress={() => quick(losingKeys)} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <T mute size={13} style={{ flex: 1 }}>Tap a ticket to see what came.</T>
          <Button small kind="ghost" icon="checkbox-outline" label="Select" onPress={() => { setSelecting(true); setOpen(null); }} />
        </View>
      ))}

      {all.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
          {SORTS.map(([k, label]) => <Chip key={k} label={label} on={sort === k} onPress={() => setSort(k)} />)}
        </ScrollView>
      )}

      {all.length === 0 && <View style={{ marginTop: 8 }}><MoroSays pose="shell" motion="wiggle" size={72}>Nothing here yet. Tickets you save in the Calculator show up here.</MoroSays></View>}
      {all.length > 0 && (sort === 'date' ? (
        <>
          <H3>Pending ({pending.length})</H3>
          {pending.length ? group(pending) : <T mute>Nothing pending.</T>}
          <H3>Past ({past.length})</H3>
          {past.length ? group(past) : <T mute>No past tickets yet.</T>}
        </>
      ) : (
        <View style={{ gap: 8, marginTop: 6 }}>
          {sorted(all, sort).length === 0 && <T mute>{sort === 'winners' ? 'No winning tickets yet.' : sort === 'losers' ? 'No losing tickets.' : 'No tickets.'}</T>}
          {sorted(all, sort).map((s) => (
            <SlipItem key={s.key} s={s} showDate open={open === s.key} onToggle={() => setOpen(open === s.key ? null : s.key)}
              selecting={selecting} selected={picked.has(s.key)} onSelect={() => toggle(s.key)} />
          ))}
        </View>
      ))}
    </Sheet>
  );
}
