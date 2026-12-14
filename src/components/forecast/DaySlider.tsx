// A slider for a number of days ahead (1 to 365): drag the round knob, or tap the line.
import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import * as Haptics from '../../lib/haptics';

export function DaySlider({ value, onChange, max = 365, color = '#ffc46b' }: { value: number; onChange: (v: number) => void; max?: number; color?: string }) {
  const [tw, setTw] = useState(240); const cur = useRef({ value, tw, onChange, max }); cur.current = { value, tw, onChange, max };
  const v0 = useRef(value); const last = useRef(value);
  const pos = (v: number, w = tw) => ((v - 1) / (max - 1)) * w;
  const clamp = (v: number) => Math.min(cur.current.max, Math.max(1, Math.round(v)));
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const c = cur.current; const lx = e.nativeEvent.locationX; const near = Math.abs(lx - pos(c.value, c.tw)) < 26; v0.current = near ? c.value : clamp(1 + (lx / c.tw) * (c.max - 1)); last.current = v0.current; if (!near) c.onChange(v0.current); },
    onPanResponderMove: (_e, g) => { const c = cur.current; const k = clamp(v0.current + (g.dx / c.tw) * (c.max - 1)); if (k !== last.current) { last.current = k; c.onChange(k); } },
    onPanResponderRelease: () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); },
  })).current;
  const x = Math.min(tw, Math.max(0, pos(value)));
  return (
    <View onLayout={(e) => setTw(Math.max(120, Math.round(e.nativeEvent.layout.width)))} {...pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel="Days ahead" accessibilityValue={{ min: 1, max, now: value }} style={{ height: 44, justifyContent: 'center', marginTop: 6 }}>
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.22)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 20, width: x, height: 4, borderRadius: 2, backgroundColor: color }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: x - 13, top: 9, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 3, borderColor: color }} />
    </View>
  );
}
