import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Animated, Easing, PanResponder, Image, Platform, Text as RNText } from 'react-native';
import Svg, { G, Circle, Line, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from '../Press';
import { compare, pctLabel, RwItem } from '../../lib/rewind';
import { Fit } from './Fit';
import { COL, GOOD, WORSE, hexA, LineChart } from './Art';

// The Finance Rewind hologram, the same design as the approved mockup.
// The still parts of the base are three pictures made from the mockup itself (scripts/rewind-holo), so it looks exactly the same.
// Only what moves is drawn here: the turning rings and blades, ripples, the orbit, the lines to each panel, sparks and the six panels.
const BOTTOM = require('../../../assets/rewind/base_bottom.png');
const MID = require('../../../assets/rewind/base_mid.png');
const TOPL = require('../../../assets/rewind/base_top.png');
const VW = 316, VH = 424, CX = 158, BC = 345, OY = 138, RYO = 24, RX = 98, K = 0.175, TOPY = 14, PW = 128, PH = 122, STEP = (Math.PI * 2) / 6, SAMPLES = 12;

// Nothing inside an SVG is animated (that can crash Android). Every moving part is a plain picture inside an Animated.View that
// turns or grows on the phone's animation thread (native driver), the same way the Time Machine hologram moves.

// A value that runs 0 to 1 again and again, on the animation thread.
function useLoop(sec: number, still?: boolean) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (still) return; const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: sec * 1000, easing: Easing.linear, useNativeDriver: true })); a.start(); return () => a.stop(); }, [still]);
  return t;
}

const TICKS = Array.from({ length: 96 }, (_, t) => { const at = (t / 96) * Math.PI * 2, L = t % 8 === 0 ? 7 : 3.5, R = 114; return { x1: 120 + Math.cos(at) * (R - L), y1: 120 + Math.sin(at) * (R - L), x2: 120 + Math.cos(at) * R, y2: 120 + Math.sin(at) * R, major: t % 8 === 0 }; });
const P = (r: number, t: number) => (120 + Math.cos(t) * r).toFixed(1) + ',' + (120 + Math.sin(t) * r).toFixed(1);
const BLADES = Array.from({ length: 8 }, (_, b) => { const th = (b * Math.PI) / 4; return 'M' + P(26, th) + ' L' + P(78, th + 0.18) + ' L' + P(78, th + 0.66) + ' L' + P(26, th + 0.52) + ' Z'; });

// A round picture (240 x 240 units, centre 120,120) laid flat on the base: squashed to an ellipse and turning slowly.
// Strokes are drawn thicker because flattening makes the front and back of the ring thinner.
function Flat({ s, cy, sq, sec, dir, still, children }: { s: number; cy: number; sq: number; sec: number; dir: 1 | -1; still?: boolean; children: React.ReactNode }) {
  const t = useLoop(sec, still); const size = 240 * s;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX * s - size / 2, top: cy * s - size / 2, width: size, height: size, transform: [{ scaleY: sq }] }}>
      <Animated.View style={{ width: size, height: size, transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', dir * 360 + 'deg'] }) }] }}>
        <Svg width={size} height={size} viewBox="0 0 240 240">{children}</Svg>
      </Animated.View>
    </View>
  );
}
function Rings({ s, still }: { s: number; still?: boolean }) {
  return (
    <>
      <Flat s={s} cy={BC} sq={K} sec={120} dir={1} still={still}><G>{TICKS.map((k, i) => <Line key={i} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} stroke="#9fb4ff" strokeOpacity={k.major ? 0.8 : 0.4} strokeWidth={2.4} />)}</G></Flat>
      <Flat s={s} cy={BC} sq={K} sec={60} dir={-1} still={still}><Circle cx={120} cy={120} r={102} fill="none" stroke="#a58fe0" strokeWidth={6} strokeDasharray="70 36" strokeOpacity={0.8} /></Flat>
      <Flat s={s} cy={BC} sq={K} sec={40} dir={1} still={still}><Circle cx={120} cy={120} r={92} fill="none" stroke="#7f98e8" strokeWidth={3.4} strokeDasharray="2 7" strokeOpacity={0.9} /></Flat>
    </>
  );
}
function Blades({ s, still }: { s: number; still?: boolean }) {
  return <Flat s={s} cy={BC} sq={K} sec={144} dir={1} still={still}><G>{BLADES.map((d, i) => <Path key={i} d={d} fill="#52d1c4" fillOpacity={0.07} stroke="#7fe9de" strokeOpacity={0.55} strokeWidth={2} />)}</G></Flat>;
}
// Three ripples spreading out from the core: rings that grow and fade.
function Ripple({ s, delay, c, still }: { s: number; delay: number; c: string; still?: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (still) return; const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(t, { toValue: 1, duration: 8000, easing: Easing.linear, useNativeDriver: true }), Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true })])); a.start(); return () => a.stop(); }, [still]);
  const size = 224 * s;
  if (still) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX * s - size / 2, top: BC * s - size / 2, width: size, height: size, transform: [{ scaleY: K }] }}>
      <Animated.View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 5, borderColor: c, opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [40 / 112, 1] }) }] }} />
    </View>
  );
}
function Ripples({ s, still }: { s: number; still?: boolean }) {
  return (
    <>
      <Ripple s={s} delay={0} c="#6fe3d8" still={still} />
      <Ripple s={s} delay={2667} c="#6fe3d8" still={still} />
      <Ripple s={s} delay={5333} c="#7f98e8" still={still} />
      <Flat s={s * (RX / 112)} cy={OY * (112 / RX)} sq={RYO / RX} sec={40} dir={-1} still={still}><Circle cx={120} cy={120} r={112} fill="none" stroke="#6fe3d8" strokeOpacity={0.34} strokeWidth={2.4} strokeDasharray="3 7" /></Flat>
    </>
  );
}
// The lines from each panel down to the base and the dots on the orbit. Drawn as a plain picture again when the turn changes (a few times a second at most).
function Leads({ s, p, items, PHs }: { s: number; p: number; items: RwItem[]; PHs: number }) {
  const N = items.length;
  return (
    <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }} width={VW * s} height={VH * s} viewBox={'0 0 ' + VW + ' ' + VH}>
      {items.map((it, i) => {
        const a = (i - p) * STEP, sn = Math.sin(a), c = Math.cos(a), dp = (c + 1) / 2, sc = 0.74 + 0.26 * dp, on = dp > 0.93;
        return (
          <G key={it.key}>
            <Line x1={CX + sn * RX} y1={OY + c * RYO + PHs * sc * 0.5} x2={CX + sn * 30} y2={BC - 2} stroke={COL[it.key]} strokeOpacity={on ? 0.75 : 0.05 + 0.12 * dp} strokeDasharray="2 4" strokeWidth={1.1} />
            <Circle cx={CX + sn * RX} cy={OY + c * RYO} r={on ? 3.2 : 1.6} fill={COL[it.key]} fillOpacity={0.35 + 0.65 * dp} />
          </G>
        );
      })}
    </Svg>
  );
}

// A spark of light rising from the base and fading near the top.
function Spark({ s, x, delay, sec, size }: { s: number; x: number; delay: number; sec: number; size: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(t, { toValue: 1, duration: sec * 1000, easing: Easing.linear, useNativeDriver: true })])); a.start(); return () => a.stop(); }, []);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (CX + x * 0.4) * s, top: (BC - 4) * s, width: size, height: size, borderRadius: size, backgroundColor: '#dffffb', opacity: t.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 0.15, 0.7, 0] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -(BC - TOPY - 10) * s] }) }, { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, x * s] }) }] }} />;
}
// One floating panel gently bobbing up and down.
function Bob({ i, still, children }: { i: number; still?: boolean; children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (still) return; const a = Animated.loop(Animated.sequence([Animated.timing(t, { toValue: 1, duration: 4400 + i * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(t, { toValue: 0, duration: 4400 + i * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); a.start(); return () => a.stop(); }, [still]);
  return <Animated.View style={{ transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [-2.5, 2.5] }) }] }}>{children}</Animated.View>;
}

const SPARKS = [[-70, 0, 9, 1.4], [-35, 1.4, 10, 1.1], [0, 3, 8.5, 1.6], [30, 0.7, 9.5, 1.2], [62, 2.2, 10.5, 1.3], [-52, 4, 11, 1], [48, 5.1, 9, 1.5], [10, 6.2, 10, 1.1], [-18, 7.3, 9.5, 1.2], [80, 3.6, 11, 1]];
const Corner = ({ c, on, pos }: { c: string; on: boolean; pos: object }) => <View pointerEvents="none" style={[{ position: 'absolute', width: 7, height: 7, borderColor: c, opacity: on ? 0.95 : 0.35 }, pos]} />;

export function Holo({ w, items, fmt, onFront, reduce, go }: { w: number; items: RwItem[]; fmt: (v: number, room: number) => string; onFront: (i: number) => void; reduce?: boolean; go?: { i: number; k: number } }) {
  const s = w / VW, H = VH * s, N = items.length;
  const rot = useRef(new Animated.Value(0)).current;
  const st = useRef({ p: 0, target: 0, drag: false, last: 0, front: 0, sent: -1 }).current;
  const [front, setFront] = useState(0);
  // Each time a panel comes to the front: a dot of light rises from the base up its line (the data being sent), then a thin light
  // sweeps down the panel once (the panel loading). Both run once on the animation thread, and not at all with Reduce motion.
  const pulse = useRef(new Animated.Value(0)).current; const scan = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    pulse.setValue(0); scan.setValue(0);
    const a = Animated.sequence([
      Animated.delay(120),
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scan, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]);
    a.start(); return () => a.stop();
  }, [front, reduce]);
  const [leadP, setLeadP] = useState(0); const leadRef = useRef(0);
  const onFrontRef = useRef(onFront); onFrontRef.current = onFront;

  const wrap = (p: number) => ((p % N) + N) % N;
  useEffect(() => {
    const id = setInterval(() => {
      if (!st.drag && st.p !== st.target) { st.p += (st.target - st.p) * 0.12; if (Math.abs(st.target - st.p) < 0.002) st.p = st.target; }
      const wv = wrap(st.p); if (wv !== st.sent) { st.sent = wv; rot.setValue(wv); }
      const lp = Math.round(wv * 8) / 8; if (lp !== leadRef.current) { leadRef.current = lp; setLeadP(lp); }
      const f = wrap(Math.round(st.p));
      if (f !== st.front) { st.front = f; setFront(f); onFrontRef.current(f); }
    }, 33);
    return () => clearInterval(id);
  }, [N]);

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { st.drag = true; st.last = 0; },
    onPanResponderMove: (_e, g) => { const d = g.dx - st.last; st.last = g.dx; st.p -= (d * 0.012) / STEP; st.target = st.p; },
    onPanResponderRelease: () => { st.drag = false; st.target = Math.round(st.p); },
    onPanResponderTerminate: () => { st.drag = false; st.target = Math.round(st.p); },
  }), [N]);

  const bring = (i: number) => { let d = (((i - st.target) % N) + N) % N; if (d > N / 2) d -= N; st.target = st.target + d; };
  useEffect(() => { if (go) bring(go.i); }, [go && go.k]);

  // Where every panel, its line to the base and its orbit dot sit for each turning position (12 steps between two neighbours). Built once.
  const maps = useMemo(() => items.map((_, i) => {
    const m = { input: [] as number[], tx: [] as number[], ty: [] as number[], oy: [] as number[], sc: [] as number[], op: [] as number[], ry: [] as string[], lx1: [] as number[], ly1: [] as number[], lx2: [] as number[], lop: [] as number[], dr: [] as number[], dop: [] as number[] };
    for (let q = 0; q <= N * SAMPLES; q++) {
      const p = q / SAMPLES, a = (i - p) * STEP, sn = Math.sin(a), c = Math.cos(a), dp = (c + 1) / 2, sc = 0.74 + 0.26 * dp, on = dp > 0.93;
      m.input.push(p); m.tx.push(sn * RX * s); m.ty.push((OY + c * RYO) * s); m.oy.push(OY + c * RYO); m.sc.push(sc * s); m.op.push(0.4 + 0.6 * dp); m.ry.push(sn * -34 + 'deg');
      m.lx1.push(CX + sn * RX); m.ly1.push(OY + c * RYO + PH * sc * 0.5); m.lx2.push(CX + sn * 30); m.lop.push(on ? 0.75 : 0.05 + 0.12 * dp); m.dr.push(on ? 3.2 : 1.6); m.dop.push(0.35 + 0.65 * dp);
    }
    return m;
  }), [N, s]);
  const ip = (arr: number[] | string[], i: number) => rot.interpolate({ inputRange: maps[i].input, outputRange: arr as any }) as any;

  return (
    <View style={{ width: w, height: H, alignSelf: 'center', overflow: 'hidden', ...(Platform.OS === 'web' ? { userSelect: 'none' } : {}) } as any} {...pan.panHandlers}>
      <Image source={BOTTOM} style={{ position: 'absolute', left: 0, top: 0, width: w, height: H }} />
      <Rings s={s} still={reduce} />
      <Image source={MID} style={{ position: 'absolute', left: 0, top: 0, width: w, height: H }} />
      <Blades s={s} still={reduce} />
      <Image source={TOPL} style={{ position: 'absolute', left: 0, top: 0, width: w, height: H }} />
      <Ripples s={s} still={reduce} />
      <Leads s={s} p={leadP} items={items} PHs={PH} />
      {reduce || !items[front] ? null : (() => {
        const y0 = (BC - 4) * s, y1 = (OY + RYO + PH * 0.5) * s, fc = COL[items[front].key];
        return (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: CX * s - 7, top: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: hexA(fc, 0.35), alignItems: 'center', justifyContent: 'center',
            opacity: pulse.interpolate({ inputRange: [0, 0.08, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [y0 - 7, y1 - 7] }) }, { scale: pulse.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0.7, 1, 1.6] }) }] }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
          </Animated.View>
        );
      })()}
      {reduce ? null : SPARKS.map((p, i) => <Spark key={i} s={s} x={p[0]} delay={p[1] * 1000} sec={p[2]} size={p[3] * 2} />)}
      {items.map((it, i) => {
        const m = maps[i], cmp0 = compare(it.now, it.prev, it.good), cmp = it.open ? { ...cmp0, better: null } : cmp0, c = COL[it.key];
        const dist = Math.min(((i - front) % N + N) % N, ((front - i) % N + N) % N), on = i === front;
        const dc = cmp.better === null ? 'rgba(255,255,255,.62)' : cmp.better ? GOOD : WORSE;
        return (
          <View key={it.key} pointerEvents="box-none" style={{ position: 'absolute', left: CX * s - PW / 2, top: -PH / 2, width: PW, height: PH, zIndex: 10 - dist }}>
            <Bob i={i} still={reduce}>
              <Animated.View style={{ width: PW, height: PH, opacity: ip(m.op, i), transform: [{ perspective: 900 }, { translateX: ip(m.tx, i) }, { translateY: ip(m.ty, i) }, { rotateY: ip(m.ry, i) }, { scale: ip(m.sc, i) }] }}>
                <Pressable onPress={() => bring(i)} accessibilityLabel={it.label + ' ' + fmt(it.now, 12)} style={{ width: PW, height: PH, borderRadius: 9, overflow: 'hidden', borderWidth: 1, borderColor: on ? hexA(c, 0.95) : 'rgba(143,233,226,.22)' }}>
                  <LinearGradient colors={on ? ['rgba(18,32,80,.95)', 'rgba(9,16,48,.96)'] : ['rgba(18,30,76,.62)', 'rgba(8,14,44,.68)']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ flex: 1, paddingHorizontal: 8, paddingTop: 9, paddingBottom: 8 }}>
                    <LinearGradient colors={['rgba(0,0,0,0)', c, 'rgba(0,0,0,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 2, opacity: 0.9 }} />
                    {on ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: hexA(c, 0.06) }} /> : null}
                    {on && !reduce ? (
                      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 26,
                        opacity: scan.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                        transform: [{ translateY: scan.interpolate({ inputRange: [0, 1], outputRange: [-26, PH] }) }] }}>
                        <LinearGradient colors={['rgba(0,0,0,0)', hexA(c, 0.45), 'rgba(0,0,0,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ flex: 1 }} />
                        <View style={{ position: 'absolute', left: 0, right: 0, top: 12, height: 2, backgroundColor: c, shadowColor: c, shadowOpacity: 0.9, shadowRadius: 6 }} />
                      </Animated.View>
                    ) : null}
                    <Corner c={c} on={on} pos={{ left: 3, top: 4, borderLeftWidth: 1.3, borderTopWidth: 1.3 }} />
                    <Corner c={c} on={on} pos={{ right: 3, top: 4, borderRightWidth: 1.3, borderTopWidth: 1.3 }} />
                    <Corner c={c} on={on} pos={{ left: 3, bottom: 3, borderLeftWidth: 1.3, borderBottomWidth: 1.3 }} />
                    <Corner c={c} on={on} pos={{ right: 3, bottom: 3, borderRightWidth: 1.3, borderBottomWidth: 1.3 }} />
                    <RNText allowFontScaling={false} numberOfLines={1} style={{ color: 'rgba(255,255,255,.8)', fontSize: 10.5, fontWeight: '600', letterSpacing: 0.6 }}>{it.label.toUpperCase()}</RNText>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 4 }}>
                      <Fit t={fmt(it.now, 8)} size={15} min={9} weight="700" box={{ flex: 1, minWidth: 0 }} />
                      <View style={{ borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1, backgroundColor: cmp.better === null ? 'rgba(255,255,255,.08)' : hexA(cmp.better ? GOOD : WORSE, 0.14) }}><RNText allowFontScaling={false} numberOfLines={1} style={{ color: dc, fontSize: 10.5, fontWeight: '700' }}>{pctLabel(cmp.pct)}</RNText></View>
                    </View>
                    <View style={{ height: 38, marginTop: 6 }}><LineChart id={'hp' + i} h={it.history} prev={it.prev} c={c} w={110} ht={38} pad={4} /></View>
                    <RNText allowFontScaling={false} numberOfLines={1} style={{ color: 'rgba(255,255,255,.55)', fontSize: 10, marginTop: 'auto' }}>Last 6 months</RNText>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </Bob>
          </View>
        );
      })}
      <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: 6 }}><RNText allowFontScaling={false} style={{ color: 'rgba(120,210,200,.8)', fontSize: 11, letterSpacing: 0.8 }}>{'PANEL 0' + (front + 1) + '/0' + N}</RNText></View>
    </View>
  );
}
