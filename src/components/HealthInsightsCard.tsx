import React, { useEffect, useRef, useState } from 'react';
import { useWhenShown } from './Late';
import { View, Animated, Easing } from 'react-native';
import Svg, { Path, Rect, Circle, Line, Defs, RadialGradient, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Glass } from './Glass';
import { Toggle } from './Toggle';
import { Chevron } from './Chevron';
import { LineIcon } from './LineIcon';
import type { Watch, Sev, Calc } from '../lib/healthWatch';

const T = '#5ee7df'; const W = '#fff'; const DIM = 'rgba(255,255,255,.7)';
const AC: any = Animated.createAnimatedComponent(Circle);
const SC: Record<Sev, string> = { important: '#ff8fab', care: '#ffc46b', info: '#8fe9e2' };
const SN: Record<Sev, string> = { important: 'IMPORTANT', care: 'CAUTION', info: 'NOTE' };
const SHOW = 3;

// The score ring: a ring of 60 small ticks that light up one by one, a glowing arc inside it and a bright dot at the tip. The arc fills slowly and the number counts up, again whenever the score changes.
const TICKS = 60;
function Ring({ score, color }: { score: number | null; color: string }) {
  const v = useRef(new Animated.Value(0)).current; const pulse = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current; const beat = useRef(new Animated.Value(0)).current; const rip = useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  const SZ = 190, M = SZ / 2, R = 62, C = 2 * Math.PI * R;
  const shown = useWhenShown(); // starts when this card has appeared on screen
  useEffect(() => {
    if (!shown) return;
    // The number counts up quickly and the ring is redrawn only when the whole number changes, so opening the page stays smooth.
    let last = -1; const id = v.addListener(({ value }) => { const r = Math.round(value * 100); if (r !== last) { last = r; setN(r); } });
    Animated.timing(v, { toValue: score == null ? 0 : score / 100, duration: 1600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [score, shown]);
  // Alive: the whole ring slowly breathes in and out, it gives a soft double heartbeat every couple of seconds, and a thin ripple spreads out from it.
  useEffect(() => {
    const nd = { useNativeDriver: true } as const;
    const b = Animated.loop(Animated.sequence([Animated.timing(breathe, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), ...nd }), Animated.timing(breathe, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), ...nd })]));
    const h = Animated.loop(Animated.sequence([
      Animated.timing(beat, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), ...nd }), Animated.timing(beat, { toValue: 0.25, duration: 130, ...nd }),
      Animated.timing(beat, { toValue: 0.8, duration: 130, easing: Easing.out(Easing.quad), ...nd }), Animated.timing(beat, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.ease), ...nd }),
      Animated.delay(1300),
    ]));
    const r = Animated.loop(Animated.sequence([Animated.timing(rip, { toValue: 1, duration: 2800, easing: Easing.out(Easing.cubic), ...nd }), Animated.timing(rip, { toValue: 0, duration: 0, ...nd }), Animated.delay(400)]));
    b.start(); h.start(); r.start(); return () => { b.stop(); h.stop(); r.stop(); };
  }, []);
  const lit = Math.round((n / 100) * TICKS);
  const ang = ((n / 100) * 360 - 90) * (Math.PI / 180);
  const ticks = Array.from({ length: TICKS }, (_, i) => { const a = (i / TICKS) * 2 * Math.PI - Math.PI / 2; const big = i % 5 === 0; const r1 = 78, r2 = big ? 88 : 84; return { i, x1: M + r1 * Math.cos(a), y1: M + r1 * Math.sin(a), x2: M + r2 * Math.cos(a), y2: M + r2 * Math.sin(a), on: i < lit, big }; });
  return (
    <View style={{ width: SZ, height: SZ, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 124, height: 124, borderRadius: 62, backgroundColor: color, opacity: beat.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.34] }), transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] }) }] }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, borderWidth: 1.5, borderColor: color, opacity: rip.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] }), transform: [{ scale: rip.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1.38] }) }] }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: SZ, height: SZ, transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1.035] }) }] }}>
      <Svg width={SZ} height={SZ} viewBox={'0 0 ' + SZ + ' ' + SZ}>
        <Defs><SvgGrad id="hwg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor="#b794ff" /></SvgGrad></Defs>
        {ticks.map((t) => <Line key={t.i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.on ? color : 'rgba(255,255,255,.2)'} strokeWidth={t.big ? 2.6 : 1.8} strokeLinecap="round" opacity={t.on ? 1 : 0.9} />)}
        <Circle cx={M} cy={M} r={R} stroke="rgba(255,255,255,.12)" strokeWidth={13} fill="none" />
        <AC cx={M} cy={M} r={R} stroke={color} strokeOpacity={0.22} strokeWidth={22} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [C, 0] })} transform={'rotate(-90 ' + M + ' ' + M + ')'} />
        <AC cx={M} cy={M} r={R} stroke="url(#hwg)" strokeWidth={13} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [C, 0] })} transform={'rotate(-90 ' + M + ' ' + M + ')'} />
        {score != null && n > 1 ? <><Circle cx={M + R * Math.cos(ang)} cy={M + R * Math.sin(ang)} r={9} fill={color} opacity={0.35} /><Circle cx={M + R * Math.cos(ang)} cy={M + R * Math.sin(ang)} r={4.5} fill="#fff" /></> : null}
      </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) }] }}>
      <Text style={{ color: W, fontSize: score == null ? 16 : 44, lineHeight: score == null ? 20 : 48, fontWeight: '800', letterSpacing: -1, includeFontPadding: false, textAlign: 'center' }}>{score == null ? 'No data' : Math.round(n)}</Text>
      {score == null ? null : <Text style={{ color: DIM, fontSize: 9, lineHeight: 12, fontWeight: '800', letterSpacing: 1.4, marginTop: 1, includeFontPadding: false, textAlign: 'center' }}>OUT OF 100</Text>}
      </Animated.View>
    </View>
  );
}

function Bar({ label, v, color, delay, trend, on, onPress }: { label: string; v: number | null; color: string; delay: number; trend: number | null; on: boolean; onPress: () => void }) {
  const a = useRef(new Animated.Value(0)).current;
  const shown = useWhenShown();
  useEffect(() => { if (!shown) return; Animated.timing(a, { toValue: v == null ? 0 : v / 100, duration: 1400, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v, shown]);
  const tc = trend == null || trend === 0 ? DIM : trend > 0 ? '#7df0c6' : '#ff8fab';
  return (
    <Pressable onPress={onPress} accessibilityLabel={label + ' ' + (v == null ? 'no data' : v + ' percent') + ', tap to see how it is worked out'} style={{ flex: 1 }}>
      <View style={{ paddingVertical: 11, paddingHorizontal: 10, borderRadius: 16, backgroundColor: on ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: on ? color : 'rgba(255,255,255,.06)' }}>
        <Text style={{ color: DIM, fontSize: 11, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: W, fontSize: 19, fontWeight: '800', marginTop: 2 }}>{v == null ? '-' : v + '%'}</Text>
        <View style={{ height: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 8, overflow: 'hidden' }}>
          <Animated.View style={{ height: 6, borderRadius: 999, backgroundColor: color, width: a.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
        </View>
        <Text style={{ color: tc, fontSize: 10.5, fontWeight: '700', marginTop: 6 }}>{trend == null ? 'No last week' : trend === 0 ? 'Same as last week' : (trend > 0 ? '▲ +' : '▼ −') + Math.abs(trend) + ' vs last week'}</Text>
      </View>
    </Pressable>
  );
}

// "How it is worked out": Step 1, 2, 3 with a small total at the end of each step, and the result in colour at the bottom.
function CalcView({ c, color }: { c: Calc; color: string }) {
  return (
    <Soft>
      <View style={{ marginTop: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(0,0,0,.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,.24)' }}>
        <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6, paddingLeft: 2 }}>HOW IT IS WORKED OUT</Text>
        {c.steps.map((st, i) => {
          const k = st.sum ? st.sum.lastIndexOf(' ') : -1; const sl = k > 0 ? st.sum!.slice(0, k) : st.sum || ''; const sv = k > 0 ? st.sum!.slice(k + 1) : '';
          return (
            <View key={st.t} style={{ marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: T + '30', borderWidth: 1, borderColor: T + '88', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: T, fontSize: 11.5, fontWeight: '800' }}>{i + 1}</Text></View>
                <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '800' }}>Step {i + 1}  ·  {st.t}</Text>
              </View>
              <View style={{ marginTop: 6 }}>
                {st.rows.map((r, j) => (
                  <View key={j} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 7, borderTopWidth: j ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                    <Text style={{ flex: 1, color: DIM, fontSize: 12, lineHeight: 17 }}>{r[0]}</Text>
                    <Text style={{ color: 'rgba(255,255,255,.92)', fontSize: 12, fontWeight: '700', lineHeight: 17, textAlign: 'right', flexShrink: 1, maxWidth: '62%' }}>{r[1]}</Text>
                  </View>
                ))}
              </View>
              {st.sum ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingTop: 9, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.25)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{'= ' + sl}</Text><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{sv}</Text></View> : null}
              {st.note ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 15, marginTop: 7 }}>{st.note}</Text> : null}
            </View>
          );
        })}
        <View style={{ marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: color + '26', borderWidth: 1, borderColor: color + '88' }}>
          <Text style={{ color, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>RESULT</Text>
          <Text style={{ color, fontSize: 19, fontWeight: '800', marginTop: 2 }}>{c.result}</Text>
          <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 11.5, lineHeight: 16, marginTop: 4 }}>{c.note}</Text>
        </View>
        {c.raise && c.raise.length ? (
          <View style={{ marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)' }}>
            <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>FASTEST WAY UP</Text>
            <Text style={{ color: DIM, fontSize: 11.5, lineHeight: 16, marginTop: 3 }}>Clear these and the score rises by about:</Text>
            {c.raise.map((r, j) => (
              <View key={j} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 5 }}>
                <Text style={{ flex: 1, color: 'rgba(255,255,255,.9)', fontSize: 12, lineHeight: 17 }}>{r[0]}</Text>
                <Text style={{ color: '#7df0c6', fontSize: 12, fontWeight: '800' }}>{r[1]}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Soft>
  );
}

// New items fade and slide in slowly, so opening the list never feels sudden.
function Soft({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}

export function HealthInsightsCard({ hw, remOn, onRem, onToday, onPlanner }: { hw: Watch; remOn: boolean; onRem: () => void; onToday: () => void; onPlanner: () => void }) {
  const [open, setOpen] = useState(''); const [all, setAll] = useState(false); const [ex, setEx] = useState('');
  const pick = (k: string) => setEx(ex === k ? '' : k);
  const LC = ['#7df0c6', '#ffc46b', '#ff8fab'][hw.level];
  const list = all ? hw.alerts : hw.alerts.slice(0, SHOW); const more = hw.alerts.length - SHOW;
  const row = (a: Watch['alerts'][number]) => { const o = open === a.id; return (
    <Pressable key={a.id} onPress={() => setOpen(o ? '' : a.id)} accessibilityLabel={a.title} style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.09)', borderLeftWidth: 3, borderLeftColor: SC[a.sev] }}>
      <Text style={{ color: SC[a.sev], fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>{SN[a.sev]}</Text>
      <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', lineHeight: 19, marginTop: 2 }}>{a.title}</Text>
      <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{a.body}</Text>
      {o ? <View style={{ marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(0,0,0,.2)' }}>
        <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>WHAT YOU CAN DO</Text>
        <Text style={{ color: 'rgba(255,255,255,.9)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>{a.tip}</Text>
        {a.go === 'today' || a.go === 'planner' ? <Pressable onPress={() => (a.go === 'planner' ? onPlanner() : onToday())} style={{ marginTop: 8 }}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{a.go === 'planner' ? 'Open Daily Planner  ›' : 'Open Today  ›'}</Text></Pressable> : null}
      </View> : <Text style={{ color: T, fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>Tap for what you can do</Text>}
    </Pressable>
  ); };
  return (
    <Glass radius={24} style={{ marginTop: 12, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ borderRadius: 18, shadowColor: '#ff8fab', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 6 }}>
          <Svg width={56} height={56} viewBox="0 0 56 56">
            <Defs>
              <SvgGrad id="hib" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#3a2c80" /><Stop offset="1" stopColor="#1b1450" /></SvgGrad>
              <SvgGrad id="hir" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ff9db6" /><Stop offset="1" stopColor="#b794ff" /></SvgGrad>
              <SvgGrad id="hih" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffb3c6" /><Stop offset="0.55" stopColor="#ff7fa1" /><Stop offset="1" stopColor="#a67bff" /></SvgGrad>
              <RadialGradient id="hig" cx="0.5" cy="0.55" r="0.6"><Stop offset="0" stopColor="#ff8fab" stopOpacity="0.5" /><Stop offset="1" stopColor="#ff8fab" stopOpacity="0" /></RadialGradient>
            </Defs>
            <Rect x={1} y={1} width={54} height={54} rx={18} fill="url(#hib)" stroke="url(#hir)" strokeWidth={1.6} />
            <Rect x={1} y={1} width={54} height={54} rx={18} fill="url(#hig)" />
            <Path d="M10 17q6-8 18-8" fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
            <Path d="M28 44s-13-8.200-13-18.200A7 7 0 0 1 28 21.500a7 7 0 0 1 13 4.300C41 35.800 28 44 28 44z" fill="url(#hih)" />
            <Path d="M16.500 30h6.500l2.600-5.500 4 9.500 2.600-4h7.300" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={44} cy={12} r={1.6} fill="#fff" opacity={0.8} /><Circle cx={48} cy={18} r={1} fill="#fff" opacity={0.5} />
          </Svg>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: W, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>Health Insights</Text>
          <Text style={{ color: DIM, fontSize: 12, marginTop: 2, lineHeight: 16 }}>Your week at a glance</Text>
        </View>
        <View style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(94,231,223,.55)', backgroundColor: 'rgba(94,231,223,.12)' }}>
          <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>7 DAYS</Text>
        </View>
      </View>
      <View style={{ marginTop: 16, paddingVertical: 20, paddingHorizontal: 14, borderRadius: 24, backgroundColor: 'rgba(0,0,0,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)', alignItems: 'center' }}>
        <Ring score={hw.score} color={hw.enough ? LC : 'rgba(255,255,255,.4)'} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)' }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: hw.enough ? LC : 'rgba(255,255,255,.4)' }} />
          <Text style={{ color: hw.enough ? LC : W, fontSize: 14.5, fontWeight: '800' }}>{hw.head}</Text>
        </View>
        <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 18, marginTop: 10, textAlign: 'center', paddingHorizontal: 6 }}>{hw.line}</Text>
        {hw.enough && hw.modes ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 }}>
          {hw.modes.split(' · ').map((m) => <View key={m} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: DIM, fontSize: 11, fontWeight: '700' }}>{m}</Text></View>)}
        </View> : null}
        {hw.calc.score ? <Pressable onPress={() => pick('score')} accessibilityLabel={'How is ' + hw.score + ' worked out'} style={({ pressed }) => ({ marginTop: 16, alignSelf: 'stretch', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingLeft: 14, paddingRight: 8, borderRadius: 999, borderWidth: 1, borderColor: ex === 'score' ? LC + 'aa' : 'rgba(255,255,255,.26)', backgroundColor: ex === 'score' ? LC + '22' : 'rgba(255,255,255,.1)' }}>
            <LineIcon name="chart" c={ex === 'score' ? LC : T} size={20} />
            <Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '800' }}>{ex === 'score' ? 'Hide the working' : 'See how ' + hw.score + ' is worked out'}</Text>
            <Chevron open={ex === 'score'} size={28} />
          </View>
        </Pressable> : null}
      </View>
      {ex === 'score' && hw.calc.score ? <CalcView c={hw.calc.score} color={LC} /> : null}
      {hw.enough ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Bar label="Sleep" v={hw.sub.sleep} color="#b794ff" delay={0} trend={hw.trend.sleep} on={ex === 'sleep'} onPress={() => pick('sleep')} />
        <Bar label="Body" v={hw.sub.body} color="#5ee7df" delay={150} trend={hw.trend.body} on={ex === 'body'} onPress={() => pick('body')} />
        <Bar label="Mind" v={hw.sub.mind} color="#ffc46b" delay={300} trend={hw.trend.mind} on={ex === 'mind'} onPress={() => pick('mind')} />
      </View> : null}
      {hw.enough ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 8, textAlign: 'center' }}>Tap Sleep, Body or Mind to see how it is worked out</Text> : null}
      {ex === 'sleep' && hw.calc.sleep ? <CalcView c={hw.calc.sleep} color="#b794ff" /> : null}
      {ex === 'body' && hw.calc.body ? <CalcView c={hw.calc.body} color="#5ee7df" /> : null}
      {ex === 'mind' && hw.calc.mind ? <CalcView c={hw.calc.mind} color="#ffc46b" /> : null}
      {hw.enough && hw.outlook.length ? (
        <View style={{ marginTop: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(0,0,0,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
          <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>NEXT 3 DAYS · IF YOU CARRY ON</Text>
          {hw.outlook.map((o) => (
            <View key={o.id} style={{ marginTop: 9 }}>
              <Text style={{ color: SC[o.sev], fontSize: 13.5, fontWeight: '800', lineHeight: 19 }}>{o.title}</Text>
              <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{o.body}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {hw.enough && hw.learn.length ? (
        <View style={{ marginTop: 12, padding: 14, borderRadius: 18, backgroundColor: 'rgba(0,0,0,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
          <Text style={{ color: '#b794ff', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>WHAT YOUR RECORDS SHOW ABOUT YOU</Text>
          {hw.learn.map((l) => (
            <View key={l.id} style={{ marginTop: 9 }}>
              <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', lineHeight: 19 }}>{l.title}</Text>
              <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{l.body}</Text>
            </View>
          ))}
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, marginTop: 8 }}>From your last 30 days. This does not change your score.</Text>
        </View>
      ) : null}
      {list.map((a, i) => (all && i >= SHOW ? <Soft key={a.id}>{row(a)}</Soft> : row(a)))}
      {more > 0 ? (
        <Pressable onPress={() => setAll(!all)} accessibilityLabel={all ? 'Show fewer warnings' : 'Show all warnings'} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
          <Text style={{ color: T, fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show fewer  ▲' : 'Show all (' + hw.alerts.length + ')  ▼'}</Text>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.12)' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>Remind me about Important warnings</Text>
          <Text style={{ color: DIM, fontSize: 11, lineHeight: 15, marginTop: 2 }}>One notification at 6 pm. It only says "Health check from My Life 1.0".</Text>
        </View>
        <Toggle on={remOn} label="Remind me about Important warnings" onPress={onRem} />
      </View>
      <Text style={{ color: '#ffd593', fontSize: 11, lineHeight: 15, marginTop: 10 }}>A guide from your own records, not a diagnosis or medical advice. The score and outlook only follow your recent pattern, they are not a medical prediction. Worked out on your phone. If you feel unwell, see a doctor.</Text>
    </Glass>
  );
}
