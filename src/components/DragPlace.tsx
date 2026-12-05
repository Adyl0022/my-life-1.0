import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import { SafeImage } from './SafeImage';
import { Text } from './Txt';

export type At = { x: number; y: number };
/** Place a small picture on a page by dragging it. at is the top left corner of the picture, as a share of the page (0 to 1). */
export function DragPlace({ aspect, pic, picAspect, widthPct, at, onAt, label }: { aspect: number; pic: string; picAspect: number; widthPct: number; at: At; onAt: (a: At) => void; label: string }) {
  const [boxW, setBoxW] = useState(280); const W = Math.min(boxW, 330); const H = Math.round(W / (aspect || 0.707));
  const pw = (W * widthPct) / 100; const ph = pw / (picAspect || 2); const fw = pw / W, fh = ph / H;
  const start = useRef<At>(at); const cur = useRef({ at, fw, fh, W, H }); cur.current = { at, fw, fh, W, H };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = cur.current.at; },
    onPanResponderMove: (_e, g) => { const c = cur.current; const nx = Math.min(Math.max(0, start.current.x + g.dx / c.W), Math.max(0, 1 - c.fw)); const ny = Math.min(Math.max(0, start.current.y + g.dy / c.H), Math.max(0, 1 - c.fh)); onAt({ x: nx, y: ny }); },
  })).current;
  return (
    <View onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))} style={{ alignItems: 'center' }}>
      <View style={{ width: W, height: H, borderRadius: 6, backgroundColor: '#fdfdff', overflow: 'hidden' }}>
        {[1, 2].map((i) => <View key={'v' + i} pointerEvents="none" style={{ position: 'absolute', left: (W * i) / 3, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(60,80,160,.12)' }} />)}
        {[1, 2].map((i) => <View key={'h' + i} pointerEvents="none" style={{ position: 'absolute', top: (H * i) / 3, left: 0, right: 0, height: 1, backgroundColor: 'rgba(60,80,160,.12)' }} />)}
        <Text style={{ position: 'absolute', left: 8, top: 6, color: 'rgba(40,50,110,.4)', fontSize: 11, fontWeight: '700' }}>{label}</Text>
        <View {...pan.panHandlers} style={{ position: 'absolute', left: at.x * W, top: at.y * H, width: pw, height: ph, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#7c9cff', backgroundColor: 'rgba(124,156,255,.06)' }}>
          <SafeImage source={{ uri: pic }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        </View>
      </View>
    </View>
  );
}
