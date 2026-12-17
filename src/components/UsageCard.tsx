import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { T } from '@/components/ui';
import { useColors } from '@/lib/theme';
import { setUsageOn, usageOn } from '@/lib/usage';

/** One quiet privacy line at the bottom of Settings, with a way to opt out of the anonymous count. */
export function UsageLine() {
  const c = useColors();
  const [on, setOn] = useState(true);
  useEffect(() => { usageOn().then(setOn); }, []);
  const flip = () => { setOn(!on); setUsageOn(!on); };
  return (
    <T mute size={11.5} style={{ marginBottom: 4 }}>
      Play Now counts visits anonymously (no names or tickets).{' '}
      <Pressable onPress={flip} accessibilityRole="button"><T size={11.5} bold color={c.blue}>{on ? "Don't count me" : 'Count me again'}</T></Pressable>
    </T>
  );
}
