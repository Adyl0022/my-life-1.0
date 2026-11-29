import React from 'react';
import { View, Animated, useWindowDimensions } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';
import { useSway } from './artMotion';

// My Record background: an "asanoha" lattice (the Japanese woodwork pattern of tiny stars) in thin champagne gold. It fills the bottom, and a patch of it sits in the top right corner.
// It moves very slowly: a few cells glow, in two groups that take turns, and the corner patch sways a little. Lines only, so the text on top stays easy to read.
const GOLD = '#ecd49a';
const SZ = 30, H3 = (Math.sqrt(3) / 2) * SZ;
const fadeY = (y: number) => Math.pow(Math.max(0, Math.min(1, (y - 560) / 260)), 0.8);
let seed = 17;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

type Cell = { d: string; poly: string; f: number; hot: boolean };
// One cell = a hexagon cut into 6 triangles; each triangle gets its centre joined to its 3 corners, which draws the little star.
function makeCell(cx: number, cy: number, f: number, hot: boolean): Cell {
  const v = Array.from({ length: 6 }, (_, i) => [cx + SZ * Math.cos((Math.PI / 3) * i), cy + SZ * Math.sin((Math.PI / 3) * i)]);
  const n = (x: number) => x.toFixed(1);
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = v[i], b = v[(i + 1) % 6], m = [(cx + a[0] + b[0]) / 3, (cy + a[1] + b[1]) / 3];
    d += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${n(cx)} ${n(cy)}L${n(a[0])} ${n(a[1])}M${n(m[0])} ${n(m[1])}L${n(cx)} ${n(cy)}M${n(m[0])} ${n(m[1])}L${n(a[0])} ${n(a[1])}M${n(m[0])} ${n(m[1])}L${n(b[0])} ${n(b[1])}`;
  }
  return { d, poly: v.map((q) => n(q[0]) + ',' + n(q[1])).join(' '), f, hot };
}

const COLD: Cell[] = [], HOT_A: Cell[] = [], HOT_B: Cell[] = [], CORNER: Cell[] = [];
for (let r = 0; r < 12; r++) for (let c = -1; c <= 10; c++) {
  const x = c * SZ * 1.5, y = 560 + r * H3 * 2 + (c % 2 ? H3 : 0), f = fadeY(y);
  if (f <= 0.03) continue;
  const hot = rnd() < 0.1 * f + 0.02, cell = makeCell(x, y, f, hot);
  if (!hot) COLD.push(cell); else if (rnd() < 0.5) HOT_A.push(cell); else HOT_B.push(cell);
}
const CX = 372, CY = 40;
for (let q = -6; q <= 6; q++) for (let p = -6; p <= 6; p++) {
  const x = CX + q * SZ * 1.5, y = CY + (p * 2 + (q & 1 ? 1 : 0)) * H3, f = Math.max(0, 1 - Math.hypot(x - CX, y - CY) / 230);
  if (f > 0.02) CORNER.push(makeCell(x, y, Math.min(1, f * 1.5), false));
}

const lines = (list: Cell[], hot: boolean) => list.map((c, i) => (
  <React.Fragment key={i}>
    {hot && <Polygon points={c.poly} fill={GOLD} fillOpacity={0.1 * c.f} />}
    <Path d={c.d} fill="none" stroke={GOLD} strokeWidth={0.5} strokeOpacity={(hot ? 0.9 : 0.42) * c.f} />
  </React.Fragment>
));
const FILL = { position: 'absolute' as const, left: 0, top: 0, right: 0, bottom: 0 };
const bottomSvg = (list: Cell[], hot: boolean) => (
  <Svg width="100%" height="100%" viewBox="0 0 390 820" preserveAspectRatio="xMidYMax slice" style={FILL}>{lines(list, hot)}</Svg>
);

export function RecordArt() {
  const { width: W } = useWindowDimensions();
  const drift = useSway(12), a = useSway(8), b = useSway(8, 4), corner = useSway(20), breathe = useSway(12, 3);
  const dy = drift.interpolate({ inputRange: [0, 1], outputRange: [5, -5] });
  const oa = a.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }), ob = b.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const rot = corner.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '5deg'] });
  const oc = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] });
  return (
    <View pointerEvents="none" style={{ ...FILL, overflow: 'hidden' }}>
      <Animated.View style={{ ...FILL, bottom: -12, transform: [{ translateY: dy }] }}>
        {bottomSvg(COLD, false)}
        <Animated.View style={{ ...FILL, opacity: oa }}>{bottomSvg(HOT_A, true)}</Animated.View>
        <Animated.View style={{ ...FILL, opacity: ob }}>{bottomSvg(HOT_B, true)}</Animated.View>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', right: 0, top: 0, width: W, height: 280, opacity: oc, transform: [{ translateX: W / 2 }, { translateY: -140 }, { rotate: rot }, { translateX: -W / 2 }, { translateY: 140 }] }}>
        <Svg width="100%" height={280} viewBox="0 0 390 280" preserveAspectRatio="xMaxYMin slice" style={{ position: 'absolute', right: 0, top: 0 }}>{lines(CORNER, false)}</Svg>
      </Animated.View>
    </View>
  );
}
export default RecordArt;
