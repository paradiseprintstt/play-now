import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fmtDate, ttNow } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';
import { Button, T, tap } from './ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** A date field: shows the chosen date with a calendar icon; tapping opens a month calendar. */
/** `compact` shows only a round calendar button. `onMonth` adds a "Whole month" button that returns 'YYYY-MM'. */
export function DatePicker({ value, onChange, compact, onMonth, label = 'Draw date' }: { value: string; onChange: (d: string) => void; compact?: boolean; onMonth?: (ym: string) => void; label?: string }) {
  const c = useColors();
  const today = ttNow().date;
  const start = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today;
  const [open, setOpen] = useState(false);
  const [ym, setYm] = useState({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 });

  const show = () => { tap(); setYm({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 }); setOpen(true); };
  const move = (k: number) => { tap(); setYm(({ y, m }) => { const n = m + k; return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 }; }); };
  const first = new Date(Date.UTC(ym.y, ym.m, 1)).getUTCDay();
  const days = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  return (
    <>
      {compact ? (
        <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={show} hitSlop={6}
          style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.line : c.chip })}>
          <Ionicons name="calendar" size={19} color={c.blue2} />
        </Pressable>
      ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${fmtDate(start)}. Tap to pick a date`} onPress={show}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: c.line, backgroundColor: pressed ? c.chip : c.card, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12 })}>
        <Ionicons name="calendar" size={18} color={c.blue2} />
        <T bold>{fmtDate(start)}</T>
      </Pressable>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(5,10,30,0.55)', justifyContent: 'center', padding: 20 }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: c.card, borderRadius: 20, overflow: 'hidden', maxWidth: 420, width: '100%', alignSelf: 'center' }} onPress={() => {}}>
            <View style={{ backgroundColor: c.navy, flexDirection: 'row', alignItems: 'center', padding: 12 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => move(-1)} style={{ padding: 8 }}><Ionicons name="chevron-back" size={22} color="#fff" /></Pressable>
              <Text style={{ flex: 1, textAlign: 'center', color: '#fff', fontFamily: fonts.display, fontSize: 19 }}>{MONTHS[ym.m]} {ym.y}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => move(1)} style={{ padding: 8 }}><Ionicons name="chevron-forward" size={22} color="#fff" /></Pressable>
            </View>
            <View style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: c.mute, fontFamily: fonts.bodyBold, fontSize: 12, paddingVertical: 6 }}>{d}</Text>)}
              </View>
              {Array.from({ length: cells.length / 7 }, (_, w) => (
                <View key={w} style={{ flexDirection: 'row' }}>
                  {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
                    if (!d) return <View key={i} style={{ flex: 1, aspectRatio: 1 }} />;
                    const v = iso(ym.y, ym.m, d), sel = v === start, isToday = v === today;
                    return (
                      <Pressable key={i} accessibilityRole="button" accessibilityLabel={fmtDate(v)} accessibilityState={{ selected: sel }}
                        onPress={() => { tap(); onChange(v); setOpen(false); }}
                        style={{ flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', margin: 2, borderRadius: 999, backgroundColor: sel ? c.yellow : 'transparent', borderWidth: isToday && !sel ? 1.5 : 0, borderColor: c.blue2 }}>
                        <Text style={{ fontFamily: sel ? fonts.display : fonts.bodyBold, fontSize: 15, color: sel ? c.onYellow : c.ink }}>{d}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
                {onMonth
                  ? <Button small kind="ghost" label={`All of ${MONTHS[ym.m].slice(0, 3)}`} onPress={() => { onMonth(`${ym.y}-${String(ym.m + 1).padStart(2, '0')}`); setOpen(false); }} />
                  : <Button small kind="ghost" label="Today" onPress={() => { onChange(today); setOpen(false); }} />}
                <Button small kind="ghost" label="Close" onPress={() => setOpen(false)} />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
