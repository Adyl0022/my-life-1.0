// The moving art on the Files card (My Record). One clock drives everything, so the parts always stay in step:
//  1 two lights run across the traces into the chip (slowly), 2 the chip beats twice, 3 three small files (picture, document, video) fly out along the
//  three lines on the right into the round button, 4 a wave goes back across the card and lights the traces on its way, 5 the folder opens and a paper rises.
// It runs only while My Record is the page in front, and not at all when the phone asks for less motion. It slows at the start and speeds up at the end.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { useReduceMotion } from './artMotion';

const AP: any = Animated.createAnimatedComponent(Path as any), AR: any = Animated.createAnimatedComponent(Rect as any), AE: any = Animated.createAnimatedComponent(Ellipse as any);
export const FILES_T = 12.6;
type KF = [number, number][];
const eio = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), eout = (x: number) => 1 - Math.pow(1 - x, 3), lin = (x: number) => x;
const back = (x: number) => 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2);
const ip = (t: Animated.Value, k: KF): any => t.interpolate({ inputRange: k.map((x) => x[0]), outputRange: k.map((x) => x[1]), extrapolate: 'clamp' });
/** Keyframes from time a to b going from v0 to v1 with an easing curve. */
const ez = (a: number, b: number, v0: number, v1: number, f: (x: number) => number = eio, n = 10): KF => Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, v0 + (v1 - v0) * f(i / n)] as [number, number]);
/** A value that rests at `rest`, then follows the pieces in order (each piece must start at or after the end of the one before). */
const track = (rest: number, ...pieces: KF[]): KF => { const out: KF = [[0, rest]]; pieces.forEach((p) => { out.push([p[0][0], out[out.length - 1][1]]); p.forEach((q) => out.push(q)); }); out.push([FILES_T, out[out.length - 1][1]]); return out; };
/** Rises quickly to `peak` at time a, then falls back to 0 over `dec` seconds. */
const bump = (a: number, att: number, dec: number, peak: number, rest = 0): KF => [...ez(a, a + att, rest, peak, eout, 4), ...ez(a + att, a + att + dec, peak, rest, eio, 6)];

export function useFilesClock(): Animated.Value | null {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion(); const front = useIsFocused(); const [on, setOn] = useState(false);
  useEffect(() => {
    if (calm || !front) { setOn(false); return; }
    v.setValue(0); setOn(true);
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: FILES_T, duration: FILES_T * 1000, easing: Easing.linear, useNativeDriver: false }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: false }), Animated.delay(6000)]));
    const tm = setTimeout(() => a.start(), 900); return () => { clearTimeout(tm); a.stop(); setOn(false); };
  }, [calm, front]);
  return on ? v : null;
}

const ICE = '#d6fbf8';
const CX = 350, CY = 47; // the middle of the round button, where the three lines end
const RXU = 19.6, RYU = 16.2; // the button's size in the card's own units (the picture is stretched a little more across than up)
// left traces (same paths as the card) with their lengths and where each ends on the right
const LEFT: { d: string; len: number; end: number }[] = [
  { d: 'M0 16H70l8 8H150', len: 153, end: 150 }, { d: 'M0 26H56l8 -8H190l10 10H238', len: 245, end: 238 }, { d: 'M0 66H60l8 8H130', len: 133, end: 130 },
  { d: 'M0 78H90l8 -8H200l10 -10H238', len: 245, end: 238 }, { d: 'M0 8H120l8 8H210', len: 213, end: 210 }, { d: 'M0 86H150l8 -8H260', len: 263, end: 260 },
];
const RIGHT = ['M280 38H320l8 -8H350', 'M280 47H350', 'M280 56H320l8 8H350'], RIGHT_LEN = [73.3, 70, 73.3];
const POLY: [number, number][][] = [[[280, 38], [320, 38], [328, 30], [338, 30]], [[280, 47], [333, 47]], [[280, 56], [320, 56], [328, 64], [338, 64]]];
function along(poly: [number, number][], p: number): [number, number] {
  const seg = poly.slice(1).map((q, i) => Math.hypot(q[0] - poly[i][0], q[1] - poly[i][1])); const tot = seg.reduce((a, b) => a + b, 0); let d = p * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 0; return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * k, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * k]; } d -= seg[i]; }
  return poly[poly.length - 1];
}
// times, in seconds: slow at the start, quicker at the end
const RUN_A = [0.5, 4.9], RUN_B = [0.8, 5.2], BEAT = [5.5, 6.3], FLY = [7.0, 7.25, 7.5], FLY_DUR = 1.5, WAVE = 9.5, WAVE_DUR = 1.4, FOLD = 10.3, NUDGE = 11.9;

/** The parts that are drawn inside the card's picture (viewBox 350 x 94). Put it inside the same <Svg> as the traces. */
export function FilesLive({ t }: { t: Animated.Value }) {
  const dash = (a: number, b: number, len: number, dl: number, rev = false): { o: any; op: any } => ({
    o: ip(t, track(rev ? -len : dl, ez(a, b, rev ? -len : dl, rev ? dl : -len, eio, 14))),
    op: ip(t, [[0, 0], [a, 0], [a + 0.001, 1], [b, 1], [b + 0.001, 0], [FILES_T, 0]]),
  });
  const runA = dash(RUN_A[0], RUN_A[1], 245, 14), runB = dash(RUN_B[0], RUN_B[1], 245, 14);
  const glow = ip(t, track(0, bump(4.5, 0.3, 0.7, 0.4), bump(BEAT[0], 0.18, 0.55, 0.5), bump(BEAT[1], 0.18, 0.55, 0.4)));
  const ringD = (a: number) => ({ d: ip(t, [[0, 0], [a, 0], ...ez(a, a + 0.8, 0, 7, eout, 6)]), op: ip(t, [[0, 0], [a, 0.8], ...ez(a, a + 0.8, 0.8, 0, lin, 6), [FILES_T, 0]]) });
  const r1 = ringD(BEAT[0]), r2 = ringD(BEAT[1]);
  const packs = [0, 1, 2].map((i) => {
    const a = FLY[i], b = a + FLY_DUR;
    return { run: dash(a, b, RIGHT_LEN[i], 12), b };
  });
  const rip = packs.map((p) => ({ rx: ip(t, [[0, RXU], [p.b, RXU], ...ez(p.b, p.b + 0.7, RXU, RXU + 14, eout, 6)]), op: ip(t, [[0, 0], [p.b, 0.75], ...ez(p.b, p.b + 0.7, 0.75, 0, lin, 6), [FILES_T, 0]]) }));
  const wv = { rx: ip(t, [[0, RXU], [WAVE, RXU], ...ez(WAVE, WAVE + WAVE_DUR, RXU, 400, eout, 14)]), ry: ip(t, [[0, RYU], [WAVE, RYU], ...ez(WAVE, WAVE + WAVE_DUR, RYU, 400 * 0.83, eout, 14)]),
    op: ip(t, [[0, 0], [WAVE, 0.85], ...ez(WAVE, WAVE + WAVE_DUR, 0.85, 0, lin, 10), [FILES_T, 0]]), sw: ip(t, [[0, 2.4], [WAVE, 2.4], [WAVE + WAVE_DUR, 0.4], [FILES_T, 0.4]]) };
  return (
    <>
      <AP d={'M0 26H56l8 -8H190l10 10H238'} stroke={ICE} strokeWidth={1.8} strokeLinecap="round" fill="none" strokeDasharray={[14, 1000] as any} strokeDashoffset={runA.o} opacity={runA.op} />
      <AP d={'M0 78H90l8 -8H200l10 -10H238'} stroke={ICE} strokeWidth={1.8} strokeLinecap="round" fill="none" strokeDasharray={[14, 1000] as any} strokeDashoffset={runB.o} opacity={runB.op} />
      <AR x={238} y={30} width={42} height={34} rx={6} fill={ICE} fillOpacity={glow} />
      {[r1, r2].map((r, i) => <AR key={i} x={r.d.interpolate({ inputRange: [0, 7], outputRange: [238, 231] })} y={r.d.interpolate({ inputRange: [0, 7], outputRange: [30, 23] })} width={r.d.interpolate({ inputRange: [0, 7], outputRange: [42, 56] })} height={r.d.interpolate({ inputRange: [0, 7], outputRange: [34, 48] })} rx={9} fill="none" stroke={ICE} strokeWidth={1.4} opacity={r.op} />)}
      {RIGHT.map((d, i) => <AP key={'r' + i} d={d} stroke={ICE} strokeWidth={1.9} strokeLinecap="round" fill="none" strokeDasharray={[12, 1000] as any} strokeDashoffset={packs[i].run.o} opacity={packs[i].run.op} />)}
      {rip.map((r, i) => <AE key={'e' + i} cx={CX} cy={CY} rx={r.rx} ry={r.rx.interpolate({ inputRange: [RXU, RXU + 14], outputRange: [RYU, RYU + 11.6] })} fill="none" stroke="#ffffff" strokeWidth={1.6} opacity={r.op} />)}
      <AE cx={CX} cy={CY} rx={wv.rx} ry={wv.ry} fill="none" stroke="#e9fffd" strokeWidth={wv.sw} opacity={wv.op} />
      {LEFT.map((l, i) => { const a = WAVE + (CX - l.end) * 0.0037, b = a + 1.15; const d = dash(a, b, l.len, 56, true); return <AP key={'w' + i} d={l.d} stroke="#f2fffe" strokeWidth={1.9} strokeLinecap="round" fill="none" strokeDasharray={[56, 1000] as any} strokeDashoffset={d.o} opacity={d.op} />; })}
    </>
  );
}

/** The round button gets a little push as each file lands, a bigger one with the wave, and nudges forward at the end. */
export function ChevLive({ t, children }: { t: Animated.Value | null; children: React.ReactNode }) {
  if (!t) return <>{children}</>;
  const sc = ip(t, track(1, bump(FLY[0] + FLY_DUR, 0.08, 0.15, 1.12, 1), bump(FLY[1] + FLY_DUR, 0.08, 0.15, 1.12, 1), bump(FLY[2] + FLY_DUR, 0.08, 0.15, 1.12, 1), bump(WAVE, 0.15, 0.6, 1.22, 1)));
  const nx = ip(t, track(0, ez(NUDGE, NUDGE + 0.25, 0, 5, eout, 5), ez(NUDGE + 0.25, NUDGE + 0.55, 5, 0, eio, 5)));
  return <Animated.View style={{ transform: [{ translateX: nx }, { scale: sc }] }}>{children}</Animated.View>;
}

/** The yellow folder in the tile. Closed it looks exactly like the plain folder; when the wave arrives the front lifts and a paper rises, then it closes again. */
export function FolderLive({ t }: { t: Animated.Value | null }) {
  const BODY = 'M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.2H18.5A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z';
  const SHUT = 'M3 10.2A2.2 2.2 0 0 1 5.2 8H18.8A2.2 2.2 0 0 1 21 10.2V17.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z';
  const OPEN = 'M4.2 12.2H19.8L21.6 17.5A2.5 2.5 0 0 1 19.2 20.6H4.8A2.5 2.5 0 0 1 2.4 17.5z';
  if (!t) return <Svg width={26} height={26} viewBox="0 0 24 24"><Path d={BODY} fill="#ffd24a" /></Svg>;
  const open = ip(t, track(0, ez(FOLD, FOLD + 0.35, 0, 1, eout, 5), ez(FOLD + 1.4, FOLD + 1.85, 1, 0, eio, 5)));
  const paperY = ip(t, track(11, ez(FOLD + 0.1, FOLD + 0.65, 11, 3.4, back, 10), ez(FOLD + 1.4, FOLD + 1.85, 3.4, 11, eio, 6)));
  const paperOp = ip(t, track(0, ez(FOLD + 0.1, FOLD + 0.2, 0, 1, lin, 2), ez(FOLD + 1.7, FOLD + 1.85, 1, 0, lin, 2)));
  const scale = ip(t, track(1, bump(FOLD - 0.05, 0.3, 1.6, 1.1, 1)));
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Svg width={26} height={26} viewBox="0 0 24 24">
        <Path d={BODY} fill="#ffd24a" />
        <AR x={6} y={paperY} width={12} height={9} rx={1} fill="#ffffff" opacity={paperOp} />
        <AR x={8} y={paperY.interpolate({ inputRange: [-100, 100], outputRange: [-96.6, 103.4] })} width={8} height={0.9} rx={0.45} fill="#9db4d6" opacity={paperOp} />
        <AR x={8} y={paperY.interpolate({ inputRange: [-100, 100], outputRange: [-94, 106] })} width={5} height={0.9} rx={0.45} fill="#9db4d6" opacity={paperOp} />
        <AP d={SHUT} fill="#ffd24a" opacity={open.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })} />
        <AP d={OPEN} fill="#ffe27a" opacity={open} />
      </Svg>
    </Animated.View>
  );
}

/** The three small files (picture, document, video) that fly from the chip into the round button. They are real small icons, drawn over the card
 *  (not inside its picture) so they keep their shape. The card's picture is 350 x 94 units, so a place on it is a share of the card's width and height. */
export function FilesPackets({ t }: { t: Animated.Value }) {
  const pct = (n: number, of: number) => (n / of * 100).toFixed(2) + '%';
  const icon = (i: number) => (i === 0
    ? <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M2 20 9 9l5 7 3-4 5 8z" fill="#ffd24a" /><Circle cx={17} cy={7} r={2.6} fill="#fff" /></Svg>
    : i === 1 ? <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M5 2h9l5 5v15H5z" fill="#fff" /><Path d="M8 12h8M8 16h8M8 8.5h4" stroke="#7aa0d8" strokeWidth={1.8} strokeLinecap="round" /></Svg>
      : <Svg width={16} height={16} viewBox="0 0 24 24"><Rect x={2} y={5} width={20} height={14} rx={3.5} fill="#ff8aa5" /><Path d="M10 9l5.5 3-5.5 3z" fill="#fff" /></Svg>);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>
      {[0, 1, 2].map((i) => {
        const a = FLY[i], b = a + FLY_DUR; const pts = ez(a, b, 0, 1, eio, 16); const xy = pts.map((q) => along(POLY[i], q[1]));
        const left = t.interpolate({ inputRange: [0, ...pts.map((q) => q[0])], outputRange: [pct(xy[0][0], 350), ...xy.map((q) => pct(q[0], 350))], extrapolate: 'clamp' });
        const top = t.interpolate({ inputRange: [0, ...pts.map((q) => q[0])], outputRange: [pct(xy[0][1], 94), ...xy.map((q) => pct(q[1], 94))], extrapolate: 'clamp' });
        const op = ip(t, [[0, 0], [a, 0], [a + 0.25, 1], [b - 0.25, 1], [b, 0], [FILES_T, 0]]);
        const sc = ip(t, [[0, 0.4], [a, 0.4], [a + 0.3, 1], [b - 0.3, 1], [b, 0.35], [FILES_T, 0.35]]);
        return (
          <Animated.View key={i} style={{ position: 'absolute', left, top, width: 24, height: 24, marginLeft: -12, marginTop: -12, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(14,30,70,.72)', borderWidth: 1.2, borderColor: ICE, opacity: op, transform: [{ scale: sc }] }}>
            {icon(i)}
          </Animated.View>
        );
      })}
    </View>
  );
}
