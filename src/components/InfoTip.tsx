import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TIPS, type TipKey } from '@/lib/learn';
import { fonts, useColors } from '@/lib/theme';
import { Button, tap } from './ui';

/** A small (i) button that explains a term in plain words. */
export function InfoTip({ k, size = 16 }: { k: TipKey; size?: number }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const tip = TIPS[k];
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`What is ${tip.title}?`} hitSlop={10}
        onPress={() => { tap(); setOpen(true); }} style={{ padding: 2 }}>
        <Ionicons name="information-circle-outline" size={size} color={c.blue2} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(5,10,30,0.5)', justifyContent: 'flex-end', padding: 16 }} onPress={() => setOpen(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderRadius: 22, padding: 20, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="bulb" size={20} color={c.yellow} />
              <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 18 }}>{tip.title}</Text>
            </View>
            <Text style={{ color: c.ink, fontFamily: fonts.body, fontSize: 15, lineHeight: 22 }}>{tip.text}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Button small label="Got it" onPress={() => setOpen(false)} /></View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
