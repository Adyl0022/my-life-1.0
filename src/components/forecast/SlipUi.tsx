import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../Txt';
import { useScrub } from './useScrub';
import { Step, Chips, PINK } from './Parts';

// Small shared pieces of the If I slip cards: a roomy row, and the "how long do you leave it" slider box.
export function R({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 12 }}>
      <Text style={{ flex: 1, minWidth: 0, color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18 }}>{a}</Text>
      <Text style={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{b}</Text>
    </View>
  );
}

// A track you drag along when a card has no chart of its own: a pink band grows from the left and a white dot marks the number.
function Strip({ value, onChange, min, max, label, color }: { value: number; onChange: (n: number) => void; min: number; max: number; label: string; color: string }) {
  const [w, setW] = useState(280);
  const P = 18;
  const span = Math.max(1, w - 2 * P);
  const sc = useScrub({ value, min, max, onChange, px: (v) => P + ((v - min) / Math.max(1, max - min)) * span, val: (x) => min + ((x - P) / span) * (max - min) });
  const x = P + ((sc.shown - min) / Math.max(1, max - min)) * span;
  return (
    <View onLayout={(e) => setW(Math.max(200, Math.round(e.nativeEvent.layout.width)))}>
      <View {...sc.pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: sc.shown }} style={{ height: 56, justifyContent: 'center', cursor: 'ew-resize' as any }}>
        <View pointerEvents="none" style={{ marginHorizontal: P, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.18)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: P, top: 25, width: Math.max(0, x - P), height: 6, borderRadius: 3, backgroundColor: color, opacity: 0.55 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: x - 14, top: 14, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', borderWidth: 3, borderColor: color }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: P - 4 }}>
        <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5 }}>{min}</Text>
        <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5 }}>{max}</Text>
      </View>
    </View>
  );
}

// "How long do you slip": a big readout, then the chart (or a track) you drag along, then quick choices.
// chart = a SlipChart given onSkip, so the dot sits on the graph; without it a plain track is drawn.
export function Slide({ q, value, onChange, min = 0, max, unit, label, color = PINK, chips, chart }: { q: string; value: number; onChange: (n: number) => void; min?: number; max: number; unit: (n: number) => string; label: string; color?: string; chips?: number[]; chart?: React.ReactNode }) {
  const list = (chips || []).filter((n) => n >= min && n <= max);
  return (
    <View style={{ marginTop: 14 }}>
      <Step t={q}>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 8 }}>{unit(value)}</Text>
        <View style={{ marginTop: 10 }}>{chart || <Strip value={value} onChange={onChange} min={min} max={max} label={label} color={color} />}</View>
        {list.length ? <Chips items={list.map(unit)} sel={list.indexOf(value)} onSel={(i) => onChange(list[i])} /> : null}
      </Step>
    </View>
  );
}
