import React from 'react';
import { View, Animated, Easing, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import { useSpin, useSway } from './artMotion';

// Fine hexagon-swirl art for the My Record page, in the same family as Subscriptions: a stack of hairline hexagons, each turned a little more than
// the one outside it, so they curl into a swirl that turns very slowly (one round takes several minutes) while it gently breathes in and out. Circuit traces run out from the swirls and end in small nodes that blink.
// The traces glow up one group after another and the nodes blink, so the page feels alive without ever being busy. Lines only, in the same colours as Documents, so the text stays easy to read.
const T = '#8fe9e2', L = '#c3b0ff', Gd = '#ffd9a8';
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Spot = { cx: number; cy: number; R: number; col: string; op: number; n: number; ntr: number; L: number; seed: number; turn: number; step: number; dir: 1 | -1 };
type Tr = { pts: string; x: number; y: number; col: string; op: number; arr: number[][] };
function traces(s: Spot): Tr[] {
  const out: Tr[] = [];
  for (let i = 0; i < s.ntr; i++) {
    const r = rng(s.seed + i * 7), a = (i * 2 * Math.PI) / s.ntr;
    let x = s.cx + s.R * 0.8 * Math.cos(a), y = s.cy + s.R * 0.8 * Math.sin(a);
    const d = [[x, y]];
    const l1 = s.L * (0.3 + r() * 0.3); x += l1 * Math.cos(a); y += l1 * Math.sin(a); d.push([x, y]);
    const a2 = a + ((r() < 0.5 ? -1 : 1) * Math.PI) / 4, l2 = 20 + r() * 40; x += l2 * Math.cos(a2); y += l2 * Math.sin(a2); d.push([x, y]);
    const l3 = s.L * (0.3 + r() * 0.4); x += l3 * Math.cos(a); y += l3 * Math.sin(a); d.push([x, y]);
    out.push({ pts: d.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '), x, y, col: s.col, op: s.op * 0.6, arr: d });
  }
  return out;
}
const hex = (c: number, r: number, rot: number) => Array.from({ length: 6 }, (_, i) => { const a = rot + (Math.PI * 2 * i) / 6; return (c + r * Math.cos(a)).toFixed(1) + ',' + (c + r * Math.sin(a)).toFixed(1); }).join(' ');

// A small light that runs along one circuit trace, from the swirl out to the node at the end, then rests before it starts again.
function Pulse({ arr, col, dur, delay }: { arr: number[][]; col: string; dur: number; delay: number }) {
  const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }), Animated.delay(dur * 0.6)]));
    const t = setTimeout(() => a.start(), delay); return () => { clearTimeout(t); a.stop(); };
  }, []);
  const seg: number[] = [0]; for (let i = 1; i < arr.length; i++) seg.push(seg[i - 1] + Math.hypot(arr[i][0] - arr[i - 1][0], arr[i][1] - arr[i - 1][1]));
  const tot = seg[seg.length - 1] || 1; const inp = seg.map((x) => x / tot);
  const tx = v.interpolate({ inputRange: inp, outputRange: arr.map((p) => p[0] - 3) }), ty = v.interpolate({ inputRange: inp, outputRange: arr.map((p) => p[1] - 3) });
  const op = v.interpolate({ inputRange: [0, 0.08, 0.85, 1], outputRange: [0, 1, 1, 0] });
  return <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: 6, height: 6, borderRadius: 3, backgroundColor: col, opacity: op, transform: [{ translateX: tx }, { translateY: ty }], shadowColor: col, shadowOpacity: 0.9, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } }} />;
}
// Tidy geometry that stays still: a little honeycomb on the right edge, a ruler on the left edge and a dotted ring around each lower swirl.
function Geo({ W, H, rings }: { W: number; H: number; rings: { cx: number; cy: number; R: number; col: string }[] }) {
  const hexR = 15, cells: [number, number][] = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2) cells.push([q, r]);
  const cx0 = W + 6, cy0 = H * 0.5;
  const pts = (cx: number, cy: number) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i; return (cx + hexR * Math.cos(a)).toFixed(1) + ',' + (cy + hexR * Math.sin(a)).toFixed(1); }).join(' ');
  const ticks = Array.from({ length: 36 }, (_, i) => i);
  return (
    <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      {cells.map(([q, r]) => { const x = cx0 + hexR * 1.5 * q * 1.0, y = cy0 + hexR * Math.sqrt(3) * (r + q / 2); const d = Math.hypot(q, r, q + r) / 2; return <Polygon key={q + '_' + r} points={pts(x, y)} fill="none" stroke={Gd} strokeWidth={0.6} strokeOpacity={Math.max(0.05, 0.22 - d * 0.06)} />; })}
      {ticks.map((i) => <Line key={i} x1={5} x2={i % 5 === 0 ? 15 : 10} y1={H * 0.2 + i * 11} y2={H * 0.2 + i * 11} stroke={T} strokeWidth={0.7} strokeOpacity={i % 5 === 0 ? 0.3 : 0.16} />)}
      {rings.map((g, i) => <Circle key={i} cx={g.cx} cy={g.cy} r={g.R * 1.16} fill="none" stroke={g.col} strokeWidth={0.7} strokeOpacity={0.22} strokeDasharray="1.5 7" />)}
    </Svg>
  );
}
export function RecordArt() {
  const { width: W, height: H } = useWindowDimensions();
  const s = Math.max(W / 390, 1);
  const spots: Spot[] = React.useMemo(() => [
    { cx: W - 44 * s, cy: 70 * s, R: 84 * s, col: L, op: 0.28, n: 40, ntr: 14, L: 120 * s, seed: 1, turn: 90, step: 3.2, dir: 1 },
    { cx: 22 * s, cy: H - 58 * s, R: 96 * s, col: T, op: 0.2, n: 42, ntr: 12, L: 130 * s, seed: 40, turn: 110, step: 2.6, dir: -1 },
    { cx: W - 56 * s, cy: H - 46 * s, R: 50 * s, col: Gd, op: 0.24, n: 34, ntr: 8, L: 80 * s, seed: 90, turn: 80, step: 3.8, dir: 1 },
  ], [W, H]);
  const trs = React.useMemo(() => spots.map(traces), [spots]);
  const r0 = useSpin(spots[0].turn, spots[0].dir), r1 = useSpin(spots[1].turn, spots[1].dir), r2 = useSpin(spots[2].turn, spots[2].dir);
  const rots = [r0, r1, r2];
  const tw = useSway(5), tw2 = useSway(7, 2);
  const b0 = useSway(11), b1 = useSway(13, 3), b2 = useSway(9, 6);
  const bs = [b0, b1, b2].map((b) => b.interpolate({ inputRange: [0, 1], outputRange: [0.965, 1.035] }));
  const g0 = useSway(7), g1 = useSway(9, 2.5), g2 = useSway(11, 5);
  const gs = [g0, g1, g2].map((g) => g.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {[0, 1, 2].map((m) => (
        <Animated.View key={m} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: gs[m] }}>
          <Svg width={W} height={H}>
            {trs.map((g) => g.map((t, i) => (i % 3 === m ? <Polyline key={i} points={t.pts} fill="none" stroke={t.col} strokeWidth={0.55} strokeOpacity={t.op} /> : null)))}
          </Svg>
        </Animated.View>
      ))}
      {spots.map((sp, k) => (
        <Animated.View key={k} style={{ position: 'absolute', left: sp.cx - sp.R, top: sp.cy - sp.R, width: sp.R * 2, height: sp.R * 2, transform: [{ rotate: rots[k] }, { scale: bs[k] }] }}>
          <Svg width={sp.R * 2} height={sp.R * 2} viewBox={`0 0 ${sp.R * 2} ${sp.R * 2}`}>
            {Array.from({ length: sp.n }, (_, i) => { const f = 1 - (i / sp.n) * 0.82; return <Polygon key={i} points={hex(sp.R, sp.R * f, (i * sp.step * Math.PI) / 180)} fill="none" stroke={sp.col} strokeWidth={0.55} strokeOpacity={sp.op} />; })}
          </Svg>
        </Animated.View>
      ))}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: tw.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }}>
        <Svg width={W} height={H}>
          {trs.map((g, k) => g.map((t, i) => (i % 2 === 0 ? <React.Fragment key={k + '-' + i}><Circle cx={t.x} cy={t.y} r={2.3} fill="none" stroke={t.col} strokeOpacity={0.6} strokeWidth={0.7} /><Circle cx={t.x} cy={t.y} r={0.9} fill={t.col} opacity={0.85} /></React.Fragment> : null)))}
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: tw2.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] }) }}>
        <Svg width={W} height={H}>
          {trs.map((g, k) => g.map((t, i) => (i % 2 === 1 ? <React.Fragment key={k + '-' + i}><Circle cx={t.x} cy={t.y} r={2.3} fill="none" stroke={t.col} strokeOpacity={0.6} strokeWidth={0.7} /><Circle cx={t.x} cy={t.y} r={0.9} fill={t.col} opacity={0.85} /></React.Fragment> : null)))}
        </Svg>
      </Animated.View>
      <Geo W={W} H={H} rings={spots.slice(1).map((sp) => ({ cx: sp.cx, cy: sp.cy, R: sp.R, col: sp.col }))} />
      {trs.map((g, k) => g.map((t, i) => (i % 3 === 0 ? <Pulse key={'p' + k + '-' + i} arr={t.arr} col={t.col} dur={3200 + ((i * 700 + k * 900) % 2800)} delay={(i * 1300 + k * 700) % 5000} /> : null)))}
    </View>
  );
}
