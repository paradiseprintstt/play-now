import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { TIPS, type TipKey } from '@/lib/learn';
import { fonts, useColors } from '@/lib/theme';
import { Button, tap } from './ui';
import { Moro } from './Moro';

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
          <Pressable onPress={() => {}} style={{ maxWidth: 480, width: '100%', alignSelf: 'center' }}>
            {/* Moro explains: he stands beside a speech bubble holding the tip. */}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <View style={{ marginRight: -6, marginBottom: 4 }}><Moro pose="think" size={118} motion="idle" /></View>
              <View style={{ flex: 1, backgroundColor: c.card, borderRadius: 22, padding: 18, gap: 8, marginBottom: 34 }}>
                <Text style={{ color: c.blue2, fontFamily: fonts.display, fontSize: 12, letterSpacing: 0.6 }}>MORO EXPLAINS</Text>
                <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 18 }}>{tip.title}</Text>
                <Text style={{ color: c.ink, fontFamily: fonts.body, fontSize: 15, lineHeight: 22 }}>{tip.text}</Text>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 2 }}><Button small label="Got it" onPress={() => setOpen(false)} /></View>
                <View style={{ position: 'absolute', left: -7, bottom: 26, width: 16, height: 16, backgroundColor: c.card, transform: [{ rotate: '45deg' }] }} />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
