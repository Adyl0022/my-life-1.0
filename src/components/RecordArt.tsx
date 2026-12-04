import React from 'react';
import { View, Animated, Easing, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { useSway } from './artMotion';

// My Record background: an "asanoha" lattice (the Japanese woodwork pattern of tiny stars) in thin champagne gold. It fills the bottom, and a patch of it sits in the top right corner.
// It is alive: a wave of light sweeps across it every few seconds, a few cells glow in two groups that take turns, gold dust twinkles on the star corners, and the corner patch sways a little. Lines only, so the text on top stays easy to read.
const GOLD = '#ecd49a';
const SZ = 30, H3 = (Math.sqrt(3) / 2) * SZ;
const fadeY = (y: number) => Math.pow(Math.max(0, Math.min(1, (y - 560) / 260)), 0.8);
let seed = 17;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

type Cell = { d: string; poly: string; f: number; hot: boolean; x: number; y: number };
// One cell = a hexagon cut into 6 triangles; each triangle gets its centre joined to its 3 corners, which draws the little star.
function makeCell(cx: number, cy: number, f: number, hot: boolean): Cell {
  const v = Array.from({ length: 6 }, (_, i) => [cx + SZ * Math.cos((Math.PI / 3) * i), cy + SZ * Math.sin((Math.PI / 3) * i)]);
  const n = (x: number) => x.toFixed(1);
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = v[i], b = v[(i + 1) % 6], m = [(cx + a[0] + b[0]) / 3, (cy + a[1] + b[1]) / 3];
    d += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${n(cx)} ${n(cy)}L${n(a[0])} ${n(a[1])}M${n(m[0])} ${n(m[1])}L${n(cx)} ${n(cy)}M${n(m[0])} ${n(m[1])}L${n(a[0])} ${n(a[1])}M${n(m[0])} ${n(m[1])}L${n(b[0])} ${n(b[1])}`;
  }
  return { d, poly: v.map((q) => n(q[0]) + ',' + n(q[1])).join(' '), f, hot, x: cx, y: cy };
}

const COLD: Cell[] = [], HOT_A: Cell[] = [], HOT_B: Cell[] = [], CORNER: Cell[] = [];
for (let r = 0; r < 12; r++) for (let c = -1; c <= 10; c++) {
  const x = c * SZ * 1.5, y = 560 + r * H3 * 2 + (c % 2 ? H3 : 0), f = fadeY(y);
  if (f <= 0.03) continue;
  COLD.push(makeCell(x, y, f, false));
}
const CX = 372, CY = 40;
for (let q = -6; q <= 6; q++) for (let p = -6; p <= 6; p++) {
  const x = CX + q * SZ * 1.5, y = CY + (p * 2 + (q & 1 ? 1 : 0)) * H3, f = Math.max(0, 1 - Math.hypot(x - CX, y - CY) / 230);
  if (f > 0.02) CORNER.push(makeCell(x, y, Math.min(1, f * 1.5), false));
}

// Wave of light: cells are grouped into diagonal bands. One looping value drives every band, and each band lights up when the wave reaches it.
const PER = 12000, SWEEP = 9000 / PER, W0 = -200, W1 = 1100;
const dOf = (c: Cell) => (390 - c.x) * 0.45 + c.y * 0.85;
const toBands = (list: Cell[]) => { const m = new Map<number, Cell[]>(); list.forEach((c) => { const k = Math.floor(dOf(c) / 60); (m.get(k) || m.set(k, []).get(k)!).push(c); }); return [...m.entries()].map(([k, cells]) => ({ dc: k * 60 + 30, cells })); };
const BOTTOM_BANDS = toBands([...COLD, ...HOT_A, ...HOT_B]), CORNER_BANDS = toBands(CORNER);
// Gold dust on star corners, in a few groups that twinkle at different speeds.
const dust = (list: Cell[], groups: number) => {
  const out: { x: number; y: number }[][] = Array.from({ length: groups }, () => []);
  for (let i = 0; i < groups * 2; i++) { const c = list[Math.floor(rnd() * list.length)], a = (Math.PI / 3) * Math.floor(rnd() * 6); out[i % groups].push({ x: c.x + SZ * Math.cos(a), y: c.y + SZ * Math.sin(a) }); }
  return out;
};
const DUST_B = dust([...COLD, ...HOT_A, ...HOT_B], 4), DUST_C = dust(CORNER, 3);
const SPARK = '#fff3d0';
const star = (pts: { x: number; y: number }[]) => pts.map((p, i) => (
  <React.Fragment key={i}>
    <Circle cx={p.x} cy={p.y} r={1.5} fill={SPARK} />
    <Line x1={p.x - 4} y1={p.y} x2={p.x + 4} y2={p.y} stroke={SPARK} strokeWidth={0.5} />
    <Line x1={p.x} y1={p.y - 4} x2={p.x} y2={p.y + 4} stroke={SPARK} strokeWidth={0.5} />
  </React.Fragment>
));
const lines = (list: Cell[], hot: boolean) => list.map((c, i) => (
  <React.Fragment key={i}>
    {hot && <Polygon points={c.poly} fill={GOLD} fillOpacity={0.1 * c.f} />}
    <Path d={c.d} fill="none" stroke={GOLD} strokeWidth={0.5} strokeOpacity={0.52 * c.f} />
  </React.Fragment>
));
// The same lines again, in bright yellow gold. They only show while the wave of light passes over them.
const glowLines = (list: Cell[]) => list.map((c, i) => <Path key={i} d={c.d} fill="none" stroke="#ffd24d" strokeWidth={0.9} strokeOpacity={0.95 * c.f} />);
const FILL = { position: 'absolute' as const, left: 0, top: 0, right: 0, bottom: 0 };
const bottomSvg = (list: Cell[], hot: boolean) => (
  <Svg width="100%" height="100%" viewBox="0 0 390 820" preserveAspectRatio="xMidYMax slice" style={FILL}>{lines(list, hot)}</Svg>
);
const glowSvg = (list: Cell[]) => (
  <Svg width="100%" height="100%" viewBox="0 0 390 820" preserveAspectRatio="xMidYMax slice" style={FILL}>{glowLines(list)}</Svg>
);
const cornerSvg = (children: React.ReactNode) => (
  <Svg width="100%" height={340} viewBox="0 -60 450 340" preserveAspectRatio="xMaxYMin slice" style={{ position: 'absolute', right: 0, top: 0 }}>{children}</Svg>
);
function Band({ t, dc, children, glow }: { t: Animated.Value; dc: number; children: React.ReactNode; glow?: React.ReactNode }) {
  const pk = ((dc - W0) / (W1 - W0)) * SWEEP;
  const g = t.interpolate({ inputRange: [pk - 0.1, pk - 0.03, pk, pk + 0.03, pk + 0.1], outputRange: [0, 0.6, 1, 0.6, 0], extrapolate: 'clamp' });
  const o = t.interpolate({ inputRange: [pk - 0.12, pk - 0.05, pk, pk + 0.05, pk + 0.12], outputRange: [0.55, 0.7, 1, 0.7, 0.55], extrapolate: 'clamp' });
  return <><Animated.View style={{ ...FILL, opacity: o }}>{children}</Animated.View>{glow ? <Animated.View style={{ ...FILL, opacity: g }}>{glow}</Animated.View> : null}</>;
}
// A sparkle group: dark most of the time, then a short flash.
function Dust({ sec, delay, children }: { sec: number; delay: number; children: React.ReactNode }) {
  const v = useSway(sec, delay);
  return <Animated.View style={{ ...FILL, opacity: v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 0.4] }) }}>{children}</Animated.View>;
}

export function RecordArt() {
  const { width: W } = useWindowDimensions();
  const t = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => { const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: PER, easing: Easing.linear, useNativeDriver: true })); a.start(); return () => a.stop(); }, []);
  const drift = useSway(12), corner = useSway(20);
  const dy = drift.interpolate({ inputRange: [0, 1], outputRange: [5, -5] });
  const rot = corner.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '5deg'] });
  return (
    <View pointerEvents="none" style={{ ...FILL, overflow: 'hidden' }}>
      <Animated.View style={{ ...FILL, bottom: -12, transform: [{ translateY: dy }] }}>
        {BOTTOM_BANDS.map((bd) => <Band key={bd.dc} t={t} dc={bd.dc} glow={glowSvg(bd.cells)}>{bottomSvg(bd.cells, false)}</Band>)}
        {DUST_B.map((g, i) => <Dust key={i} sec={9 + i * 2.3} delay={i * 1.3}><Svg width="100%" height="100%" viewBox="0 0 390 820" preserveAspectRatio="xMidYMax slice" style={FILL}>{star(g)}</Svg></Dust>)}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', right: -60, top: -60, width: W + 60, height: 340, transform: [{ translateX: W - (W + 60) / 2 }, { translateY: 60 - 170 }, { rotate: rot }, { translateX: -(W - (W + 60) / 2) }, { translateY: -(60 - 170) }] }}>
        {CORNER_BANDS.map((bd) => <Band key={bd.dc} t={t} dc={bd.dc} glow={cornerSvg(glowLines(bd.cells))}>{cornerSvg(lines(bd.cells, false))}</Band>)}
        {DUST_C.map((g, i) => <Dust key={i} sec={10 + i * 2.5} delay={i * 1.7}>{cornerSvg(star(g))}</Dust>)}
      </Animated.View>
    </View>
  );
}
export default RecordArt;
