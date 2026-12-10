// Pop-up for a number tapped on the Stats page: its stats, and buttons to put it on a ticket.
import { Modal, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { MARKS, ttNow } from '@/lib/playwhe';
import { actions, getState } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';
import { Button, NumBall, T } from './ui';
import { showToast } from './Toast';

export function PlayNumberSheet({ n, lines, onClose }: { n: number | null; lines: string[]; onClose: () => void }) {
  const c = useColors();
  if (n === null) return null;
  const last = getState().calc[getState().calc.length - 1];
  const building = !!last && last.nums.length > 0;
  const already = !!last && last.nums.includes(n);
  const play = (fresh: boolean) => {
    actions.playNumber(n, ttNow().date, fresh);
    onClose();
    router.navigate('/calculator');
    showToast(`${n} ${MARKS[n]} added to ${fresh ? 'a new ticket' : 'your ticket'}`);
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(5,10,30,0.5)', justifyContent: 'flex-end', padding: 14 }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderRadius: 24, padding: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <NumBall n={n} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 22 }}>{n} {MARKS[n]}</Text>
              {lines.map((l) => <T key={l} mute size={13}>{l}</T>)}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            {building && !already
              ? <><Button icon="add" label={`Add ${n} to my ticket`} onPress={() => play(false)} /><Button kind="ghost" label="Start a new ticket with it" onPress={() => play(true)} /></>
              : <Button icon="calculator" label={already ? `${n} is on your ticket: open it` : `Play ${n}`} onPress={() => (already ? (onClose(), router.navigate('/calculator')) : play(false))} />}
            <Button kind="ghost" label="Close" onPress={onClose} />
          </View>
          <T mute size={12}>Every number has the same 1 in 36 chance each draw.</T>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
