// A small calendar-style button that sets which draws a stats section looks at:
// a draw time (or all) and how far back (last 30, 100, 500 or all draws).
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DRAW_NAMES } from '@/lib/playwhe';
import { fonts, useColors } from '@/lib/theme';
import { Button, Chip, H3, Row, tap } from './ui';

export type Range = { time: number | 'all'; win: 'all' | '30' | '100' | '500' };
export const ALL_RANGE: Range = { time: 'all', win: 'all' };
const WINDOWS = [['all', 'All draws'], ['30', 'Last 30'], ['100', 'Last 100'], ['500', 'Last 500']] as const;
export const rangeLabel = (r: Range) => `${r.win === 'all' ? 'All draws' : `Last ${r.win}`}${r.time === 'all' ? '' : ` · ${DRAW_NAMES[r.time]}`}`;

export function RangeButton({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Draw range: ${rangeLabel(value)}. Tap to change`} onPress={() => { tap(); setOpen(true); }} hitSlop={6}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 999, backgroundColor: pressed ? c.line : c.chip })}>
        <Ionicons name="calendar-outline" size={15} color={c.blue2} />
        <Text style={{ color: c.blue2, fontFamily: fonts.bodyBold, fontSize: 12 }}>{value.win === 'all' ? 'All' : value.win}{value.time === 'all' ? '' : ` · ${DRAW_NAMES[value.time].slice(0, 3)}`}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(5,10,30,0.55)', justifyContent: 'center', padding: 20 }} onPress={() => setOpen(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderRadius: 20, padding: 18, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
            <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 18 }}>Which draws?</Text>
            <H3>How far back</H3>
            <Row gap={6}>{WINDOWS.map(([v, l]) => <Chip key={v} label={l} on={value.win === v} onPress={() => onChange({ ...value, win: v })} />)}</Row>
            <H3>Draw time</H3>
            <Row gap={6}>
              <Chip label="All times" on={value.time === 'all'} onPress={() => onChange({ ...value, time: 'all' })} />
              {DRAW_NAMES.map((n, k) => <Chip key={n} label={n} on={value.time === k} onPress={() => onChange({ ...value, time: k })} />)}
            </Row>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16 }}><Button small label="Done" onPress={() => setOpen(false)} /></View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
