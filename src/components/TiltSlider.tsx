// A small slider to straighten a crooked photo: drag the round knob, or tap the line. The middle is level.
import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import { Text } from './Txt';
import { TILT_MAX } from '../lib/cropTurn';

export function TiltSlider({ value, onChange, onEnd }: { value: number; onChange: (v: number) => void; onEnd?: (v: number) => void }) {
  const [tw, setTw] = useState(240); const cur = useRef({ value, tw, onChange, onEnd }); cur.current = { value, tw, onChange, onEnd }; const v0 = useRef(0); const last = useRef(value);
  const pos = (v: number) => ((v + TILT_MAX) / (2 * TILT_MAX)) * tw;
  const snap = (v: number) => { const x = Math.min(TILT_MAX, Math.max(-TILT_MAX, Math.round(v * 2) / 2)); return Math.abs(x) < 1 ? 0 : x; };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const c = cur.current; const lx = e.nativeEvent.locationX; const k = Math.abs(lx - pos(c.value)) < 26 ? c.value : snap((lx / c.tw) * 2 * TILT_MAX - TILT_MAX); v0.current = k; last.current = k; c.onChange(k); },
    onPanResponderMove: (_e, g) => { const c = cur.current; const k = snap(v0.current + (g.dx / c.tw) * 2 * TILT_MAX); last.current = k; c.onChange(k); },
    onPanResponderRelease: () => { const c = cur.current; if (c.onEnd) c.onEnd(last.current); },
    onPanResponderTerminate: () => { const c = cur.current; if (c.onEnd) c.onEnd(last.current); },
  })).current;
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12.5 }}>Straighten</Text>
        <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800' }}>{value === 0 ? 'Level' : (value > 0 ? '+' : '') + value.toFixed(1) + '°'}</Text>
      </View>
      <View onLayout={(e) => setTw(Math.max(120, Math.round(e.nativeEvent.layout.width)))} {...pan.panHandlers} accessibilityLabel="Straighten the photo" style={{ height: 44, justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.22)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: tw / 2 - 1, top: 12, width: 2, height: 20, backgroundColor: 'rgba(255,255,255,.5)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.min(tw, Math.max(0, pos(value))) - 13, top: 9, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 3, borderColor: '#2dd4bf' }} />
      </View>
    </View>
  );
}
