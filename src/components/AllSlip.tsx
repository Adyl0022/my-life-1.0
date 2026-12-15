import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { FCard, Note, GREEN, PINK, DIM } from './forecast/Parts';
import { R, Slide } from './forecast/SlipUi';

// Forecast > If I slip > All together. One slider for "days off track" and one line per area, so you see how things add up.
// Each line comes from the same sums as its own box below. The order of "Start here" is a plain rule, not a score.

export type AllRow = { area: string; color: string; line: string; rank: number; hit: boolean };
const dy = (n: number) => n + (n === 1 ? ' day' : ' days');

export function AllSlip({ calc }: { calc: (days: number) => AllRow[] }) {
  const [skip, setSkip] = useState(14);
  const rows = calc(skip);
  const first = rows.filter((r) => r.hit).sort((a, b) => a.rank - b.rank)[0];
  return (
    <FCard icon="calclock" color={PINK} title="If everything slips" head={first ? 'Start with ' + first.area : 'Nothing falls behind'} headC={first ? PINK : GREEN}
      how={['Drag the dot, or tap a quick choice, for the days you are off track in every area.', 'Each line shows what changes in that area. The boxes below show the detail.', 'Start here is the first area with something that has a fixed deadline or the most to lose.']}
      why={['The order is a plain rule, not a score: papers with an end date and vehicle renewals first, then high-priority tasks, then money payments, then sleep, then qadha.', 'Areas without data are left out. Every line uses only what you have added to the app.']}>
      <Slide q="How many days are you off track?" value={skip} onChange={setSkip} min={1} max={30} unit={dy} label="Days off track" chips={[3, 7, 14, 30]} />
      {rows.length === 0 ? <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, lineHeight: 18, marginTop: 12 }}>Add some data in the other areas to see how they add up.</Text> : rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 12 }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: r.color, marginTop: 5 }} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{r.area}</Text>
            <Text style={{ color: r.hit ? '#fff' : DIM, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>{r.line}</Text>
          </View>
        </View>
      ))}
      {first ? <R a="Start here" b={first.area} c={PINK} /> : null}
      <Note t="Counts from your own records. It is a guide, not advice." />
    </FCard>
  );
}
