import React from 'react';
import { View, Animated, Easing, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';
import { useSway } from './artMotion';

// My Record background: an "asanoha" lattice (the Japanese woodwork pattern of tiny stars) in thin champagne gold. It fills the bottom, and a patch of it sits in the top right corner.
// It is alive: a wave of light sweeps across it every few seconds, a few cells glow in two groups that take turns, gold dust twinkles on the star corners, and the corner patch sways a little. Lines only, so the text on top stays easy to read.
const GOLD = '#f6d060';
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

// Gold dust on star corners. Each twinkle is a tiny view of its own, so the phone never has to draw a screen-size layer for it.
const dust = (list: Cell[], groups: number) => {
  const out: { x: number; y: number }[][] = Array.from({ length: groups }, () => []);
  for (let i = 0; i < groups * 2; i++) { const c = list[Math.floor(rnd() * list.length)], a = (Math.PI / 3) * Math.floor(rnd() * 6); out[i % groups].push({ x: c.x + SZ * Math.cos(a), y: c.y + SZ * Math.sin(a) }); }
  return out;
};
const DUST_B = dust([...COLD, ...HOT_A, ...HOT_B], 4), DUST_C = dust(CORNER, 3);
const SPARK = '#fff3d0';
const FILL = { position: 'absolute' as const, left: 0, top: 0, right: 0, bottom: 0 };
const draw = (list: Cell[], bright: boolean) => list.map((c, i) => <Path key={i} d={c.d} fill="none" stroke={bright ? '#ffd24d' : GOLD} strokeWidth={bright ? 0.9 : 0.6} strokeOpacity={(bright ? 0.95 : 0.5) * c.f} />);
const bottomSvg = (bright: boolean) => (
  <Svg width="100%" height="100%" viewBox="0 0 390 820" preserveAspectRatio="xMidYMax slice" style={FILL}>{draw(COLD, bright)}</Svg>
);
// The wave of light. It is a narrow window that slides down the page. Inside it the same lines are drawn in bright yellow gold, and the picture
// inside slides the other way, so the lines stay where they are and only the window moves over them. Two windows, a wide faint one and a narrow
// bright one, make the edges soft. Only these small strips are animated, never a whole screen.
function Wave({ v, h, win, off, op }: { v: Animated.Value; h: number; win: number; off: number; op: number }) {
  const y = v.interpolate({ inputRange: [0, 1], outputRange: [-300, h] }), yi = v.interpolate({ inputRange: [0, 1], outputRange: [300, -h] });
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: off, height: win, overflow: 'hidden', opacity: op, transform: [{ translateY: y }] }}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: -off, height: h, transform: [{ translateY: yi }] }}>{bottomSvg(true)}</Animated.View>
    </Animated.View>
  );
}
function Star({ x, y, v }: { x: number; y: number; v: Animated.Value }) {
  const o = v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, 0.5] });
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - 5, top: y - 5, width: 10, height: 10, opacity: o }}>
      <View style={{ position: 'absolute', left: 3.5, top: 3.5, width: 3, height: 3, borderRadius: 2, backgroundColor: SPARK }} />
      <View style={{ position: 'absolute', left: 0, top: 4.6, width: 10, height: 0.8, backgroundColor: SPARK }} />
      <View style={{ position: 'absolute', left: 4.6, top: 0, width: 0.8, height: 10, backgroundColor: SPARK }} />
    </Animated.View>
  );
}

export function RecordArt() {
  const { width: W } = useWindowDimensions();
  const [hh, setHh] = React.useState(800);
  const t = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(t, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }), Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }), Animated.delay(3000)]));
    a.start(); return () => a.stop();
  }, []);
  const drift = useSway(12), corner = useSway(20);
  const dv = [useSway(9, 0), useSway(11.3, 1.3), useSway(13.6, 2.6), useSway(15.9, 3.9)], cv = [useSway(10, 0), useSway(12.5, 1.7), useSway(15, 3.4)];
  const dy = drift.interpolate({ inputRange: [0, 1], outputRange: [5, -5] });
  const rot = corner.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '5deg'] });
  // Where a point of the 390 x 820 picture lands on the screen (the picture is scaled to cover the page and sits at the bottom).
  const bh = hh + 12, sb = Math.max(W / 390, bh / 820);
  const bx = (x: number) => (W - 390 * sb) / 2 + x * sb, by = (y: number) => bh - 820 * sb + y * sb;
  const cw = W + 60, sc = Math.max(cw / 450, 1);
  const cx = (x: number) => cw - 450 * sc + x * sc, cy = (y: number) => (y + 60) * sc;
  return (
    <View pointerEvents="none" onLayout={(e) => setHh(e.nativeEvent.layout.height)} style={{ ...FILL, overflow: 'hidden' }}>
      <Animated.View style={{ ...FILL, bottom: -12, transform: [{ translateY: dy }] }}>
        {bottomSvg(false)}
        <Wave v={t} h={bh} win={260} off={0} op={0.3} />
        <Wave v={t} h={bh} win={120} off={70} op={0.6} />
        {DUST_B.map((g, i) => g.map((p, k) => <Star key={i + '_' + k} x={bx(p.x)} y={by(p.y)} v={dv[i]} />))}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', right: -60, top: -60, width: cw, height: 340, transform: [{ translateX: W - cw / 2 }, { translateY: 60 - 170 }, { rotate: rot }, { translateX: -(W - cw / 2) }, { translateY: -(60 - 170) }] }}>
        <Svg width="100%" height={340} viewBox="0 -60 450 340" preserveAspectRatio="xMaxYMin slice" style={{ position: 'absolute', right: 0, top: 0 }}>{draw(CORNER, false)}</Svg>
        {DUST_C.map((g, i) => g.map((p, k) => <Star key={i + '_' + k} x={cx(p.x)} y={cy(p.y)} v={cv[i]} />))}
      </Animated.View>
    </View>
  );
}
export default RecordArt;
