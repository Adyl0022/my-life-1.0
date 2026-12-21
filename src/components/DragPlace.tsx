import React, { useRef, useState } from 'react';
import { View, PanResponder, Image, Animated } from 'react-native';
import { SafeImage } from './SafeImage';
import { Text } from './Txt';

export type At = { x: number; y: number };
/** A page-shaped white box. The child (a picture or a text chip) can be dragged inside it. at is the top left corner as a share of the page (0 to 1), fw and fh are its size as a share of the page. */
export type Ghost = { pic: string; picAspect: number; widthPct: number; at: At };
export function DragPad({ aspect, at, fw, fh, onAt, label, children, tint = '#7c9cff', fixedBox, bg, ghosts }: { ghosts?: Ghost[]; bg?: string | null; aspect: number; at: At; fw: number; fh: number; onAt: (a: At) => void; label: string; children: React.ReactNode; tint?: string; fixedBox?: boolean }) {
  const [boxW, setBoxW] = useState(280); const W = Math.min(boxW, 330); const H = Math.round(W / (aspect || 0.707));
  const start = useRef<At>(at); const cur = useRef({ at, fw, fh, W, H, onAt }); cur.current = { at, fw, fh, W, H, onAt };
  // While the finger moves, only the box slides (no screen redraw). The new place is given once, when the finger lifts.
  const off = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current; const last = useRef<At | null>(null);
  const land = () => { const c = cur.current; if (last.current) c.onAt(last.current); last.current = null; off.setValue({ x: 0, y: 0 }); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = cur.current.at; last.current = null; off.setValue({ x: 0, y: 0 }); },
    onPanResponderMove: (_e, g) => { const c = cur.current; const nx = Math.min(Math.max(0, start.current.x + g.dx / c.W), Math.max(0, 1 - c.fw)); const ny = Math.min(Math.max(0, start.current.y + g.dy / c.H), Math.max(0, 1 - c.fh)); last.current = { x: nx, y: ny }; off.setValue({ x: (nx - start.current.x) * c.W, y: (ny - start.current.y) * c.H }); },
    onPanResponderRelease: land, onPanResponderTerminate: land,
  })).current;
  return (
    <View onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))} style={{ alignItems: 'center' }}>
      <View style={{ width: W, height: H, borderRadius: 6, backgroundColor: '#fdfdff', overflow: 'hidden' }}>
        {bg ? <Image source={{ uri: bg }} pointerEvents="none" resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} /> : null}
        {[1, 2].map((i) => <View key={'v' + i} pointerEvents="none" style={{ position: 'absolute', left: (W * i) / 3, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(60,80,160,.12)' }} />)}
        {[1, 2].map((i) => <View key={'h' + i} pointerEvents="none" style={{ position: 'absolute', top: (H * i) / 3, left: 0, right: 0, height: 1, backgroundColor: 'rgba(60,80,160,.12)' }} />)}
        <Text style={{ position: 'absolute', left: 8, top: 6, color: 'rgba(40,50,110,.4)', fontSize: 11, fontWeight: '700' }}>{label}</Text>
        {(ghosts || []).map((g, i) => { const gw = g.widthPct / 100; const gh = (gw / (g.picAspect || 2)) * (aspect || 0.707); return (<View key={'g' + i} pointerEvents="none" style={{ position: 'absolute', left: g.at.x * W, top: g.at.y * H, width: gw * W, height: gh * H, opacity: 0.55, borderWidth: 1, borderColor: 'rgba(60,80,160,.35)' }}><SafeImage source={{ uri: g.pic }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /></View>); })}
        <Animated.View {...pan.panHandlers} style={{ position: 'absolute', left: at.x * W, top: at.y * H, width: fw * W, height: fh * H, transform: [{ translateX: off.x }, { translateY: off.y }], borderWidth: 1.5, borderStyle: 'dashed', borderColor: tint, backgroundColor: 'rgba(124,156,255,.06)', alignItems: 'center', justifyContent: 'center' }}>{children}</Animated.View>
      </View>
    </View>
  );
}

/** Place a small picture on a page by dragging it. */
export function DragPlace({ aspect, pic, picAspect, widthPct, at, onAt, label, bg, ghosts }: { ghosts?: Ghost[]; bg?: string | null; aspect: number; pic: string; picAspect: number; widthPct: number; at: At; onAt: (a: At) => void; label: string }) {
  const fw = widthPct / 100; const fh = (fw / (picAspect || 2)) * (aspect || 0.707);
  return (<DragPad aspect={aspect} at={at} fw={fw} fh={fh} onAt={onAt} label={label} bg={bg} ghosts={ghosts}><SafeImage source={{ uri: pic }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /></DragPad>);
}
