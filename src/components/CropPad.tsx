import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import { Text } from './Txt';

export type Margins = { l: number; t: number; r: number; b: number };
const MAXM = 0.4;
/** A page-shaped box with four edges to drag. What lies outside the edges is trimmed away. Margins are shares of the page (0 to 0.4). */
export function CropPad({ aspect, m, onM, label }: { aspect: number; m: Margins; onM: (m: Margins) => void; label: string }) {
  const [boxW, setBoxW] = useState(280); const W = Math.min(boxW, 330); const H = Math.round(W / (aspect || 0.707));
  const cur = useRef({ m, W, H, onM }); cur.current = { m, W, H, onM }; const st = useRef<Margins>(m);
  const mk = (side: keyof Margins) => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { st.current = cur.current.m; },
    onPanResponderMove: (_e, g) => {
      const c = cur.current; const s = st.current; const o: Margins = { ...c.m };
      if (side === 'l') o.l = Math.min(MAXM, Math.max(0, s.l + g.dx / c.W)); if (side === 'r') o.r = Math.min(MAXM, Math.max(0, s.r - g.dx / c.W));
      if (side === 't') o.t = Math.min(MAXM, Math.max(0, s.t + g.dy / c.H)); if (side === 'b') o.b = Math.min(MAXM, Math.max(0, s.b - g.dy / c.H));
      c.onM(o);
    },
  });
  const pans = useRef({ l: mk('l'), t: mk('t'), r: mk('r'), b: mk('b') }).current;
  const x1 = m.l * W, x2 = W - m.r * W, y1 = m.t * H, y2 = H - m.b * H; const dark = 'rgba(20,24,60,.55)'; const HIT = 36;
  return (
    <View onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))} style={{ alignItems: 'center' }}>
      <View style={{ width: W, height: H, borderRadius: 6, backgroundColor: '#fdfdff', overflow: 'hidden' }}>
        <Text style={{ position: 'absolute', left: 8, top: 6, color: 'rgba(40,50,110,.4)', fontSize: 11, fontWeight: '700' }}>{label}</Text>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: y1, backgroundColor: dark }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: 0, right: 0, height: H - y2, backgroundColor: dark }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: y1, width: x1, height: y2 - y1, backgroundColor: dark }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: y1, width: W - x2, height: y2 - y1, backgroundColor: dark }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: x1, top: y1, width: x2 - x1, height: y2 - y1, borderWidth: 2, borderColor: '#7c9cff' }} />
        <View {...pans.l.panHandlers} style={{ position: 'absolute', left: x1 - HIT / 2, top: y1, width: HIT, height: y2 - y1, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 38, borderRadius: 3, backgroundColor: '#7c9cff' }} /></View>
        <View {...pans.r.panHandlers} style={{ position: 'absolute', left: x2 - HIT / 2, top: y1, width: HIT, height: y2 - y1, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 38, borderRadius: 3, backgroundColor: '#7c9cff' }} /></View>
        <View {...pans.t.panHandlers} style={{ position: 'absolute', top: y1 - HIT / 2, left: x1, height: HIT, width: x2 - x1, alignItems: 'center', justifyContent: 'center' }}><View style={{ height: 6, width: 38, borderRadius: 3, backgroundColor: '#7c9cff' }} /></View>
        <View {...pans.b.panHandlers} style={{ position: 'absolute', top: y2 - HIT / 2, left: x1, height: HIT, width: x2 - x1, alignItems: 'center', justifyContent: 'center' }}><View style={{ height: 6, width: 38, borderRadius: 3, backgroundColor: '#7c9cff' }} /></View>
      </View>
    </View>
  );
}
