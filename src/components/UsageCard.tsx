import { useEffect, useState } from 'react';
import { Card, Chip, Row, T } from '@/components/ui';
import { setUsageOn, usageOn } from '@/lib/usage';

/** Settings: the anonymous daily count, with a way to turn it off. */
export function UsageCard() {
  const [on, setOn] = useState(true);
  useEffect(() => { usageOn().then(setOn); }, []);
  const pick = (v: boolean) => { setOn(v); setUsageOn(v); };
  return (
    <Card title="Anonymous usage count" sub="Once a day, Play Now counts that this phone opened the app. No name, number, email or tickets are sent.">
      <Row gap={6}>
        <Chip label="Count me" on={on} onPress={() => pick(true)} />
        <Chip label="Don't count me" on={!on} onPress={() => pick(false)} />
      </Row>
      <T mute size={12} style={{ marginTop: 6 }}>It sends a random code made on this phone, the phone type, and whether the app is installed.</T>
    </Card>
  );
}
