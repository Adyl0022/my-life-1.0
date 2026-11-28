import React from 'react';
import { View, Animated, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useSpin, useSway } from './artMotion';

// My Record background: three vault dials, like the dial of a safe ("keep what matters"). Each one is a ring of fine tick marks that turns slowly one way, with an inner ring of four wedges that turns the other way,
// and a small bright marker that rides the outer ring. A dotted ring and a still centre frame them. Lines only, in the same colours as Documents, so the text on top stays easy to read.
const T = '#8fe9e2', L = '#c3b0ff', Gd = '#ffd9a8';
type Dial = { cx: number; cy: number; R: number; col: string; op: number; turn: number; dir: 1 | -1 };

function VaultDial({ d, k }: { d: Dial; k: number }) {
  const outer = useSpin(d.turn, d.dir), inner = useSpin(d.turn * 0.6, d.dir === 1 ? -1 : 1);
  const breathe = useSway(10 + k * 2, k * 2).interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.015] });
  const S = d.R * 2.4, c = S / 2, R = d.R, col = d.col, op = d.op;
  const ticks = React.useMemo(() => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2, big = i % 6 === 0, l = R * (big ? 0.08 : 0.04); return { x1: c + (R * 0.97 - l) * Math.cos(a), y1: c + (R * 0.97 - l) * Math.sin(a), x2: c + R * 0.97 * Math.cos(a), y2: c + R * 0.97 * Math.sin(a), big }; }), [R]);
  const wedges = React.useMemo(() => Array.from({ length: 4 }, (_, i) => { const a = (i / 4) * Math.PI * 2, p = (r: number, da: number) => (c + r * Math.cos(a + da)).toFixed(1) + ' ' + (c + r * Math.sin(a + da)).toFixed(1); return 'M' + p(R * 0.68, 0) + ' L' + p(R * 0.5, 0.18) + ' L' + p(R * 0.5, -0.18) + 'Z'; }), [R]);
  const fill = { position: 'absolute' as const, left: 0, top: 0, width: S, height: S };
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: d.cx - c, top: d.cy - c, width: S, height: S, transform: [{ scale: breathe }] }}>
      <Svg width={S} height={S} style={fill}>
        <Circle cx={c} cy={c} r={R * 1.16} fill="none" stroke={col} strokeWidth={0.7} strokeOpacity={op * 0.55} strokeDasharray="1.5 7" />
        <Circle cx={c} cy={c} r={R * 0.12} fill="none" stroke={col} strokeWidth={1} strokeOpacity={op} />
        <Circle cx={c} cy={c} r={2.5} fill={col} opacity={Math.min(1, op * 1.6)} />
      </Svg>
      <Animated.View style={[fill, { transform: [{ rotate: outer }] }]}>
        <Svg width={S} height={S}>
          <Circle cx={c} cy={c} r={R} fill="none" stroke={col} strokeWidth={1} strokeOpacity={op} />
          <Circle cx={c} cy={c} r={R * 0.86} fill="none" stroke={col} strokeWidth={0.6} strokeOpacity={op * 0.7} strokeDasharray="2 6" />
          {ticks.map((t, i) => <Line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={col} strokeWidth={t.big ? 1.2 : 0.6} strokeOpacity={t.big ? op : op * 0.7} />)}
          <Circle cx={c + R} cy={c} r={5.5} fill={col} opacity={0.18} />
          <Circle cx={c + R} cy={c} r={2.4} fill={col} opacity={0.95} />
        </Svg>
      </Animated.View>
      <Animated.View style={[fill, { transform: [{ rotate: inner }] }]}>
        <Svg width={S} height={S}>
          <Circle cx={c} cy={c} r={R * 0.68} fill="none" stroke={col} strokeWidth={0.8} strokeOpacity={op} />
          {wedges.map((w, i) => <Path key={i} d={w} fill={col} fillOpacity={op * 0.4} stroke={col} strokeOpacity={op} strokeWidth={0.6} />)}
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

export function RecordArt() {
  const { width: W, height: H } = useWindowDimensions();
  const s = Math.max(W / 390, 1);
  const dials: Dial[] = React.useMemo(() => [
    { cx: W - 10 * s, cy: 80 * s, R: 120 * s, col: L, op: 0.45, turn: 70, dir: 1 },
    { cx: 40 * s, cy: H - 54 * s, R: 140 * s, col: T, op: 0.4, turn: 80, dir: -1 },
    { cx: W - 30 * s, cy: H - 44 * s, R: 70 * s, col: Gd, op: 0.45, turn: 50, dir: 1 },
  ], [W, H]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {dials.map((d, k) => <VaultDial key={k} d={d} k={k} />)}
    </View>
  );
}
