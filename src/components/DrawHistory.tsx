// Past draws list, used on Today ("Previous draws") and Stats ("Latest draws").
// Shows 8 at first; "Show more" opens a scrolling list that keeps growing.
// The calendar button jumps to one day or a whole month.
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { DRAW_NAMES, dayLabel, fmtDate, type Draw } from '@/lib/playwhe';
import type { ReactNode } from 'react';
import { fonts, useColors } from '@/lib/theme';
import { Button, Card, Chip, DrawBalls, NumBall, T } from './ui';
import { DatePicker } from './DatePicker';
import { Collapsible } from './Collapsible';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FIRST = 8, STEP = 20;

type Dated = { d: string; t: number };

/** Play Whe's row: the number ball, the day and draw name, then the Mega balls. */
const playWheRow = (x: Draw, day: string) => (
  <>
    <NumBall n={x.n} size={34} />
    <T mute size={13} style={{ flex: 1 }}>{day} · {DRAW_NAMES[x.t]}</T>
    <DrawBalls draw={x} />
  </>
);

/** Works for every game: pass `row` to draw another game's results (it gets "Today", "Yesterday" or the date). */
export function DrawHistory<X extends Dated = Draw>({ draws, title, sub, collapsible, row, note }: {
  draws: X[]; title: string; sub?: string; collapsible?: boolean; row?: (x: X, day: string) => ReactNode; note?: string;
}) {
  const render = row ?? (playWheRow as unknown as (x: X, day: string) => ReactNode);
  const c = useColors();
  const [count, setCount] = useState(FIRST);
  const [filter, setFilter] = useState<string | null>(null); // 'YYYY-MM-DD' or 'YYYY-MM'
  const newest = useMemo(() => [...draws].reverse(), [draws]);
  const list = filter ? newest.filter((x) => x.d.startsWith(filter)) : newest.slice(0, count);
  const expanded = !filter && count > FIRST;
  const filterLabel = filter ? (filter.length === 7 ? `${MONTHS[+filter.slice(5) - 1]} ${filter.slice(0, 4)}` : fmtDate(filter)) : '';

  const rows = list.map((x, i) => (
    <View key={x.d + x.t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      {render(x, dayLabel(x.d))}
    </View>
  ));

  const picker = <DatePicker compact label="Find draws by date" value={filter && filter.length === 10 ? filter : newest[0]?.d ?? ''} onChange={setFilter} onMonth={setFilter} />;

  const body = (
    <>
      {filter && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={`${filterLabel}  ✕`} on onPress={() => setFilter(null)} />
          <T mute size={12.5}>{list.length} draw{list.length === 1 ? '' : 's'}</T>
        </View>
      )}
      {filter && list.length === 0 && <T mute>No draws saved for {filterLabel}.</T>}
      {expanded || (filter && list.length > FIRST)
        ? <ScrollView style={{ maxHeight: 420 }} nestedScrollEnabled showsVerticalScrollIndicator>{rows}</ScrollView>
        : <View>{rows}</View>}
      {!filter && count < newest.length && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button small kind="ghost" icon="chevron-down" label="Show more" onPress={() => setCount((n) => Math.min(n + STEP, newest.length))} />
          {expanded && <Button small kind="ghost" icon="chevron-up" label="Show less" onPress={() => setCount(FIRST)} />}
        </View>
      )}
      {note ? <T mute size={12}>{note}</T> : null}
      <T mute size={12}>Every draw is independent. Past results don't change the odds of the next one.</T>
    </>
  );

  if (collapsible) return <Collapsible title={title} sub={sub} right={picker}>{body}</Collapsible>;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 17 }}>{title}</Text>
          {sub ? <T mute size={12.5}>{sub}</T> : null}
        </View>
        {picker}
      </View>
      {body}
    </Card>
  );
}
