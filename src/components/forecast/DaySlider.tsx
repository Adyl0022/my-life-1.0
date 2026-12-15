// A slider for a number of days ahead (1 to 365): drag the round knob, or tap the line.
// The knob follows the finger at once; the page below is told the new day a few times a second (and once more when the finger lifts),
// so the sums do not run on every pixel and the knob does not lag or jump. The page stops scrolling while the knob is dragged.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import * as Haptics from '../../lib/haptics';
import { ScrollLock } from './Screen';

const EVERY = 90; // ms between updates sent to the page while dragging

export function DaySlider({ value, onChange, max = 365, color = '#ffc46b', label = 'Days ahead' }: { value: number; onChange: (v: number) => void; max?: number; color?: string; label?: string }) {
  const lock = useContext(ScrollLock);
  const [tw, setTw] = useState(240);
  const [drag, setDrag] = useState<number | null>(null);
  const cur = useRef({ value, tw, onChange, max, lock }); cur.current = { value, tw, onChange, max, lock };
  const st = useRef({ v0: value, last: value, sent: value, at: 0, timer: null as ReturnType<typeof setTimeout> | null }).current;
  useEffect(() => () => { if (st.timer) clearTimeout(st.timer); }, []);
  const pos = (v: number, w = tw) => ((v - 1) / (max - 1)) * w;
  const clamp = (v: number) => Math.min(cur.current.max, Math.max(1, Math.round(v)));
  const send = (k: number, now = false) => {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    const go = () => { st.at = Date.now(); if (k !== st.sent) { st.sent = k; cur.current.onChange(k); } };
    const wait = EVERY - (Date.now() - st.at);
    if (now || wait <= 0) go(); else st.timer = setTimeout(go, wait);
  };
  const end = () => { send(st.last, true); setDrag(null); cur.current.lock(false); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const c = cur.current; c.lock(true); const lx = e.nativeEvent.locationX; const near = Math.abs(lx - pos(c.value, c.tw)) < 26;
      st.v0 = near ? c.value : clamp(1 + (lx / c.tw) * (c.max - 1)); st.last = st.v0; st.sent = c.value; setDrag(st.v0); if (!near) send(st.v0, true);
    },
    onPanResponderMove: (_e, g) => { const c = cur.current; const k = clamp(st.v0 + (g.dx / c.tw) * (c.max - 1)); if (k !== st.last) { st.last = k; setDrag(k); send(k); } },
    onPanResponderRelease: end,
    onPanResponderTerminate: end,
  })).current;
  const shown = drag ?? value;
  const x = Math.min(tw, Math.max(0, pos(shown)));
  return (
    <View onLayout={(e) => setTw(Math.max(120, Math.round(e.nativeEvent.layout.width)))} {...pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min: 1, max, now: shown }} style={{ height: 44, justifyContent: 'center', marginTop: 6 }}>
      <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.22)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 20, width: x, height: 4, borderRadius: 2, backgroundColor: color }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: x - 13, top: 9, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 3, borderColor: color }} />
    </View>
  );
}
