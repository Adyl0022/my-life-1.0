import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import { SafeImage } from './SafeImage';
import { Pressable } from './Press';
import { Text } from './Txt';
import * as Haptics from '../lib/haptics';

export type DItem = { key: string; title: string; sub?: string; thumb?: string };
type Drag = { i: number; y: number; to: number } | null;

function Row({ it, idx, top, lifted, rowH, count, onStart, onMove, onEnd, onArrow, onRemove }: { it: DItem; idx: number; top: number; lifted: boolean; rowH: number; count: number; onStart: (i: number) => void; onMove: (i: number, dy: number) => void; onEnd: (i: number) => void; onArrow: (i: number, d: number) => void; onRemove?: (i: number) => void }) {
  const p = useRef({ idx, onStart, onMove, onEnd }); p.current = { idx, onStart, onMove, onEnd };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => p.current.onStart(p.current.idx), onPanResponderMove: (_e, g) => p.current.onMove(p.current.idx, g.dy),
    onPanResponderRelease: () => p.current.onEnd(p.current.idx), onPanResponderTerminate: () => p.current.onEnd(p.current.idx),
  })).current;
  const arrow = (d: number, on: boolean) => (<Pressable disabled={!on} onPress={() => onArrow(idx, d)} accessibilityLabel={d < 0 ? 'Move up' : 'Move down'} style={{ opacity: on ? 1 : 0.25, paddingHorizontal: 8, paddingVertical: 4 }}><Text style={{ color: '#b9a0ff', fontSize: 16, fontWeight: '800' }}>{d < 0 ? '↑' : '↓'}</Text></Pressable>);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top, height: rowH - 8, zIndex: lifted ? 5 : 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: lifted ? '#8ea8ff' : 'rgba(255,255,255,.16)', backgroundColor: lifted ? 'rgba(90,110,210,.55)' : 'rgba(255,255,255,.06)', transform: [{ scale: lifted ? 1.02 : 1 }] }}>
      <View {...pan.panHandlers} accessibilityLabel={'Drag ' + it.title} style={{ width: 34, height: '100%', alignItems: 'center', justifyContent: 'center' }}>
        {[0, 1, 2].map((k) => <View key={k} style={{ width: 18, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.55)', marginVertical: 2 }} />)}
      </View>
      {it.thumb ? <SafeImage source={{ uri: it.thumb }} style={{ width: 34, height: 44, borderRadius: 6, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" /> : null}
      <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{it.title}</Text>{it.sub ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 2 }}>{it.sub}</Text> : null}</View>
      {arrow(-1, idx > 0)}{arrow(1, idx < count - 1)}
      {onRemove ? <Pressable onPress={() => onRemove(idx)} accessibilityLabel={'Remove ' + it.title}><Text style={{ color: '#ff9aa9', fontSize: 20, paddingHorizontal: 6 }}>×</Text></Pressable> : null}
    </View>
  );
}

/** A list the person can reorder by holding the three lines and dragging. The arrows do the same one step at a time. */
export function DragList({ items, onMove, onRemove, rowH = 62 }: { items: DItem[]; onMove: (from: number, to: number) => void; onRemove?: (i: number) => void; rowH?: number }) {
  const [drag, setDrag] = useState<Drag>(null); const dr = useRef<Drag>(null); dr.current = drag; const n = items.length;
  const topOf = (k: number): number => {
    if (!drag || k === drag.i) return k * rowH;
    if (drag.i < drag.to && k > drag.i && k <= drag.to) return (k - 1) * rowH;
    if (drag.i > drag.to && k >= drag.to && k < drag.i) return (k + 1) * rowH;
    return k * rowH;
  };
  const start = (i: number) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setDrag({ i, y: i * rowH, to: i }); };
  const move = (i: number, dy: number) => { const y = Math.min(Math.max(0, i * rowH + dy), (n - 1) * rowH); const to = Math.min(n - 1, Math.max(0, Math.round(y / rowH))); setDrag({ i, y, to }); };
  const end = (i: number) => { const d = dr.current; setDrag(null); if (d && d.to !== i) onMove(i, d.to); };
  return (
    <View style={{ height: n * rowH, marginTop: 4 }}>
      {items.map((it, k) => <Row key={it.key} it={it} idx={k} rowH={rowH} count={n} top={drag && drag.i === k ? drag.y : topOf(k)} lifted={!!drag && drag.i === k} onStart={start} onMove={move} onEnd={end} onArrow={(i, d) => onMove(i, i + d)} onRemove={onRemove} />)}
    </View>
  );
}
