import { holdAnim, calmWhile } from '../lib/liveGate';
import { printFile } from '../lib/printPdf';
import { fileStamp } from '../lib/exporter';
import { PlainWork } from './LiveWork';
import { SafeImage } from './SafeImage';
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform, Animated, Easing, PanResponder } from 'react-native';
import { Modal } from './AppModal';
import Svg, { Path, Line, Polygon, Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { EqPills } from './TabSlide';
import { Pressable } from './Press';
import { Text } from './Txt';
import { LinearGradient } from 'expo-linear-gradient';
import { Glass } from './Glass';
import { buildRecordHtml } from '../lib/recordPdf';
import { useName } from '../lib/store';
import { Inp, DateField, todayStr, W } from './Ui';
import { AmountField } from './AmountField';
import { cs, cu } from '../lib/region';

import { confirmDelete } from '../lib/dialog';
import { editBoxStyle, useSlideState, EaseIn } from './EditBox';
import { pn, pi, tryForm } from '../lib/num';
import { numLoc } from '../lib/numLoc';
export type Fu = { id: number; date: string; liters: number; amt: number; odo: number };
export type Pt = { id: number; name: string; date: string; odo: number; life: number };
export type Dc = { id: number; title: string; date: string; uri: string };
export type Ren = { roadtax?: string; insurance?: string; licence?: string };
export type Tk = { id: number; name: string; kind?: 'check' | 'part'; days?: number; km?: number; last: string; odo?: number; hist?: string[] };
export type Ext = { profile?: { model: string; plate: string }; renew?: Ren; fuel?: Fu[]; parts?: Pt[]; docs?: Dc[]; tasks?: Tk[]; trem?: boolean; oreadings?: { id: number; date: string; odo: number }[]; topup?: { tank?: number; price?: number; bars?: number } };
type P<T> = { d: T; upd: (fn: (x: any) => any) => void };

const PG = ['#ff8fab', '#b794ff'] as [string, string];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const num = (n: number) => n.toLocaleString(numLoc(), { maximumFractionDigits: 0 });
const dec = (n: number, k = 2) => n.toLocaleString(numLoc(), { minimumFractionDigits: k, maximumFractionDigits: k });
const fd = (s: string) => { const p = (s || '').split('-'); return p.length === 3 ? parseInt(p[2], 10) + ' ' + MO[parseInt(p[1], 10) - 1] + ' ' + p[0] : s; };
const dim = 'rgba(255,255,255,.65)';
const f = (s: string) => pn(s || '');
const daysTo = (s: string) => { const a = new Date(s + 'T00:00:00').getTime(); const n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((a - n.getTime()) / 86400000); };

export const Card = ({ title, sub, children, right }: { title: string; sub?: string; children: React.ReactNode; right?: React.ReactNode }) => (
  <Glass flat radius={24} style={{ marginTop: 12, padding: 14 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{title}</Text>{sub ? <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{sub}</Text> : null}</View>
      {right}
    </View>
    {children}
  </Glass>
);
export const Btn = ({ t, onPress, h = 42, w = 16 }: { t: string; onPress: () => void; h?: number; w?: number }) => <Pressable buzz onPress={onPress}><LinearGradient colors={PG} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: h, paddingHorizontal: w, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{t}</Text></LinearGradient></Pressable>;
export const Sq = ({ t, onPress, c = W, label }: { t: string; onPress: () => void; c?: string; label: string }) => <Pressable accessibilityLabel={label} onPress={onPress} style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c, fontSize: 14 }}>{t}</Text></Pressable>;
const Stat = ({ l, v }: { l: string; v: string }) => <View style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 10.5 }}>{l}</Text><Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 2 }} numberOfLines={1}>{v}</Text></View>;
const Row = ({ children, last }: { children: React.ReactNode; last?: boolean }) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: last ? 0 : 1, borderBottomColor: 'rgba(255,255,255,.1)' }}>{children}</View>;
export const Chip = ({ t, on, onPress }: { t: string; on?: boolean; onPress: () => void }) => <Pressable onPress={onPress} style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : 'rgba(255,255,255,.2)', backgroundColor: on ? '#b06ad8' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>{t}</Text></Pressable>;

// 7. Vehicle profile ---------------------------------------------------------
export function ProfileCard({ d, upd, name }: P<Ext> & { name: string }) {
  const [ed, setEd] = useState(false); const [m, setM] = useState(''); const [pl, setPl] = useState('');
  const pr = d.profile;
  return (
    <Glass flat radius={22} style={{ marginTop: 12, padding: 14 }}>
      {!ed ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5, fontWeight: '700', letterSpacing: 1.2 }}>{name.toUpperCase()}</Text>
            <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 2 }}>{pr && pr.model ? pr.model : 'Add model name'}</Text>
            <Text style={{ color: '#ffb3c6', fontSize: 13, fontWeight: '700', marginTop: 1, letterSpacing: 1 }}>{pr && pr.plate ? pr.plate : 'Plate number'}</Text>
          </View>
          <Sq t="✎" label="Edit profile" c="#ffd593" onPress={() => { setM(pr?.model || ''); setPl(pr?.plate || ''); setEd(true); }} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>Vehicle profile · {name}</Text>
          <Inp value={m} onChangeText={setM} placeholder="Model, e.g. Honda RS150R" />
          <Inp value={pl} onChangeText={(v: string) => setPl(v.toUpperCase())} autoCapitalize="characters" placeholder="Plate number, e.g. WXX 1234" />
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn t="Save" onPress={() => { upd((x) => ({ ...x, profile: { model: m.trim(), plate: pl.trim() } })); setEd(false); }} /><Pressable onPress={() => setEd(false)} style={{ height: 42, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>Cancel</Text></Pressable></View>
        </View>
      )}
    </Glass>
  );
}

// 2. Renewals ----------------------------------------------------------------
const RK: [keyof Ren, string][] = [['roadtax', 'Road tax'], ['insurance', 'Insurance'], ['licence', 'Driving licence']];
export const renewStatus = (s?: string) => {
  if (!s) return { txt: 'Not set', col: 'rgba(255,255,255,.6)', bg: 'rgba(255,255,255,.1)', n: 9999 };
  const n = daysTo(s);
  if (n < 0) return { txt: 'Expired ' + -n + (n === -1 ? ' day' : ' days') + ' ago', col: '#ffb3c6', bg: 'rgba(255,143,171,.25)', n };
  if (n <= 30) return { txt: n === 0 ? 'Today' : n + (n === 1 ? ' day left' : ' days left'), col: '#ffd593', bg: 'rgba(255,196,107,.25)', n };
  if (n <= 60) return { txt: n + ' days left', col: '#ffe9b0', bg: 'rgba(255,196,107,.14)', n };
  return { txt: n + ' days left', col: '#7df0c6', bg: 'rgba(94,231,181,.18)', n };
};
export function RenewRows({ d, upd }: P<Ext>) {
  const [ek, setEk] = useSlideState<keyof Ren | ''>(''); const [ev, setEv] = useState(todayStr());

  const r = d.renew || {};
  return (
    <View>
      <View style={{ marginTop: 6 }}>
        {RK.map(([k, label], i) => {
          const s = renewStatus(r[k]);
          if (ek === k) return (
            <View key={k} style={{ ...editBoxStyle, paddingVertical: 12 }}><EaseIn style={{ gap: 8 }}>
              <Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{label} expires on</Text>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><DateField value={ev} onChange={setEv} style={{ flex: 1 }} /><Btn t="Save" onPress={() => { upd((x) => ({ ...x, renew: { ...(x.renew || {}), [k]: ev } })); setEk(''); }} /><Sq t="✕" label="Cancel" onPress={() => setEk('')} /></View>
            </EaseIn></View>
          );
          return (
            <Row key={k} last={i === 2}>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '600' }}>{label}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>{r[k] ? 'Expires ' + fd(r[k] as string) : 'No date yet'}</Text></View>
              <View style={{ paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999, backgroundColor: s.bg }}><Text style={{ color: s.col, fontSize: 11, fontWeight: '800' }}>{s.txt}</Text></View>
              {r[k] ? <Sq t="✎" label="Edit" c="#ffd593" onPress={() => { setEv(r[k] as string); setEk(k); }} /> : <Btn t="+ Set" h={34} w={12} onPress={() => { setEv(todayStr()); setEk(k); }} />}
            </Row>
          );
        })}
      </View>
    </View>
  );
}
export const RenewCard = (p: P<Ext>) => <Card title="Road Tax, Insurance and Licence" sub="Enter the expiry date and see how many days are left"><RenewRows {...p} /></Card>;

// 3b. Top-up estimate: a fuel gauge with a moving needle. Tap the bars left, see about how much it costs to fill the tank. ---
const polar = (cx: number, cy: number, r: number, a: number) => ({ x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) });
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => { const p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1); return 'M' + p0.x.toFixed(2) + ' ' + p0.y.toFixed(2) + ' A ' + r + ' ' + r + ' 0 0 1 ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2); };
function Fade({ children, k }: { children: React.ReactNode; k: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(); }, [k]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}
function TopUpPanel({ d, upd, lastPrice }: { d: Ext; upd: (fn: (x: any) => any) => void; lastPrice: number | null }) {
  const t = d.topup || {};
  const [tank, setTank] = useState(t.tank ? String(t.tank) : ''); const [price, setPrice] = useState(t.price ? String(t.price) : (lastPrice ? dec(lastPrice) : '')); const [bars, setBars] = useState(String(t.bars || 8));
  const [left, setLeft] = useState<number | null>(null); const [pm, setPm] = useState(0); const [pct, setPct] = useState<number | null>(null);
  const tk = pn(tank, { min: 1, max: 300 }), pr = pn(price, { min: 0.1, max: 100 }), nb = pi(bars, { min: 2, max: 12 });
  useEffect(() => {
    const nt = tk > 0 ? tk : undefined, np = pr > 0 ? pr : undefined, nn = nb >= 2 ? nb : 8;
    if (nt === t.tank && np === t.price && nn === (t.bars || 8)) return;
    upd((x) => ({ ...x, topup: { tank: nt, price: np, bars: nn } }));
  }, [tank, price, bars]);
  const n = nb >= 2 ? nb : 8; const lf = left == null ? null : Math.min(left, n);
  const has = pm ? pct != null : lf != null; const frac = pm ? (pct == null ? 0 : pct / 100) : (lf == null ? 0 : lf / n); const full = has && frac >= 0.999; const ND = pm ? 10 : n;
  const ready = has && tk > 0 && pr > 0;
  const litres = ready ? tk * (1 - frac) : 0; const cost = litres * (pr > 0 ? pr : 0);
  // Hairline gauge + ruler: drag the handle (or tap) on the ruler. The ticks light up, the needle-less arc glides, and the amount counts up.
  const nd = useRef(new Animated.Value(0)).current; const amt = useRef(new Animated.Value(0)).current; const glow = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0); const [fr, setFr] = useState(0); const [rw, setRw] = useState(0);
  const [how, setHow] = useState(false); const [hh, setHh] = useState(0); const hv = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(hv, { toValue: how ? 1 : 0, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(); }, [how]); const [wb, setWb] = useState(0); const wob = useRef(new Animated.Value(0)).current;
  const mixC = (c1: number[], c2: number[], k: number) => 'rgb(' + c1.map((v, i) => Math.round(v + (c2[i] - v) * k)).join(',') + ')';
  const RED = [255, 77, 94], AMB = [255, 162, 56], GRN = [63, 224, 138];
  const col = !has ? 'rgba(255,255,255,.3)' : fr <= 0.25 ? mixC(RED, RED, 0) : fr < 0.31 ? mixC(RED, AMB, (fr - 0.25) / 0.06) : fr <= 0.5 ? mixC(AMB, AMB, 0) : fr < 0.56 ? mixC(AMB, GRN, (fr - 0.5) / 0.06) : mixC(GRN, GRN, 0);
  useEffect(() => { Animated.timing(nd, { toValue: frac, duration: (nd as any).__getValue() < 0.01 ? 1400 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => { if (finished) setFr(frac); if (!finished || frac < 0.001) return; wob.setValue(0); const st: [number, number][] = [[1.8, 130], [-1.3, 150], [0.8, 140], [-0.4, 130], [0, 130]]; Animated.sequence(st.map(([v, d]) => Animated.timing(wob, { toValue: v, duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: false }))).start(({ finished }) => { if (finished) setWb(0); }); }); }, [frac]);
  // The card is redrawn only when the change can be seen (a cent, half a percent of the gauge, a tenth of a degree), not on every frame.
  useEffect(() => { let la = -1, lb = -1, lc = 1e9; const a = amt.addListener(({ value }) => { const r = Math.round(value * 100); if (r !== la) { la = r; setShown(value); } }); const b = nd.addListener(({ value }) => { const r = Math.round(value * 200); if (r !== lb) { lb = r; setFr(value); } }); const c = wob.addListener(({ value }) => { const r = Math.round(value * 10); if (r !== lc) { lc = r; setWb(value); } }); return () => { amt.removeListener(a); nd.removeListener(b); wob.removeListener(c); }; }, []);
  useEffect(() => { const to = ready ? cost : 0; Animated.timing(amt, { toValue: to, duration: (amt as any).__getValue() < 0.01 ? 1100 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => { if (finished) setShown(to); }); }, [ready, cost]);
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); l.start(); return () => l.stop(); }, []);
  const GW = 280, GH = 190, cx = 140, cy = 140, NT = ND * 6;
  const lit = Math.round(fr * NT);
  const tickEls = Array.from({ length: NT + 1 }, (_, i) => {
    const a = ((200 - (220 * i) / NT) * Math.PI) / 180; const major = i % 6 === 0; const on = (i <= lit && fr > 0.001) || i === 0; const lead = on && i === lit && fr > 0.001;
    const ra = major ? 94 : 106, rb = major ? 126 : 121;
    const p1 = polar(cx, cy, ra, a), p2 = polar(cx, cy, rb, a);
    return <Line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={on ? col : 'rgba(255,255,255,' + (major ? 0.34 : 0.18) + ')'} strokeOpacity={on && !lead ? 0.5 + 0.5 * (i / Math.max(1, lit)) : 1} strokeWidth={major ? 2.8 : 1.5} strokeLinecap="round" />;
  });
  const nR = useRef(n); nR.current = n; const pmR = useRef(0); pmR.current = pm; const rwR = useRef(0); rwR.current = rw; const x0 = useRef(0);
  const setAt = (x: number) => { const w = rwR.current || 1; if (pmR.current) { setPct(Math.max(0, Math.min(100, Math.round((x / w) * 100)))); return; } const v = Math.max(0, Math.min(nR.current, Math.round((x / w) * nR.current))); setLeft(v); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { x0.current = e.nativeEvent.locationX; setAt(x0.current); },
    onPanResponderMove: (_, g) => setAt(x0.current + g.dx),
  })).current;
  const whole = Math.floor(shown), cents = String(Math.round((shown - whole) * 100)).padStart(2, '0');
  return (
    <View>
      <View style={{ alignItems: 'center', marginTop: 14 }}>
        <View style={{ width: GW, height: GH }}>
          <Svg width={GW} height={GH} viewBox={'0 0 ' + GW + ' ' + GH} style={{ position: 'absolute' }}>{tickEls}{has && fr > 0.001 ? (() => { const aa = ((200 - 220 * fr + wb) * Math.PI) / 180; const o = polar(cx, cy, 138, aa), tp = polar(cx, cy, 84, aa), l = polar(o.x, o.y, 2.2, aa + Math.PI / 2), r2 = polar(o.x, o.y, 2.2, aa - Math.PI / 2); return <><Polygon points={l.x + ',' + l.y + ' ' + r2.x + ',' + r2.y + ' ' + tp.x + ',' + tp.y} fill="#fff" fillOpacity={0.95} /><Circle cx={o.x} cy={o.y} r={3.2} fill="#fff" /></>; })() : null}</Svg>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 92, alignItems: 'center' }}>
            {ready && !full ? <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}><Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 17, fontWeight: '700', marginTop: 13, marginRight: 5 }}>{cs()}</Text><Text style={{ color: W, fontSize: 60, fontWeight: '300', letterSpacing: -1.5, lineHeight: 66, minWidth: 68, textAlign: 'center' }}>{whole}</Text><Text style={{ color: W, fontSize: 24, fontWeight: '700', marginTop: 14, marginLeft: 3 }}>{'.' + cents}</Text></View> : <Text style={{ color: W, fontSize: full ? 20 : 54, fontWeight: full ? '600' : '200', lineHeight: 60 }}>{full ? 'Tank is full' : '-'}</Text>}
            <Text style={{ color: dim, fontSize: 10.5, fontWeight: '700', letterSpacing: 2.2, marginTop: -2 }}>{ready && !full ? 'TO FILL THE TANK' : 'TOP-UP'}</Text>
          </View>
        </View>
      </View>
      <View style={{ marginTop: 8, height: 64, justifyContent: 'flex-end' }} onLayout={(e) => setRw(e.nativeEvent.layout.width)} {...pan.panHandlers}>
        <View pointerEvents="none" style={{ height: 24 }}>
          {Array.from({ length: ND * 5 + 1 }, (_, i) => <View key={i} style={{ position: 'absolute', left: (i * 100) / (ND * 5) + '%', bottom: 0, width: 1.5, marginLeft: i === ND * 5 ? -1.5 : 0, height: i % 5 === 0 ? 22 : 11, backgroundColor: 'rgba(255,255,255,' + (i % 5 === 0 ? 0.7 : 0.3) + ')' }} />)}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(rw, fr * rw)) - 1, bottom: 0, width: 2, height: 40, backgroundColor: col }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(rw, fr * rw)) - 12, bottom: 34, width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 3, borderColor: col }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Text style={{ color: dim, fontSize: 10.5, fontWeight: '700', letterSpacing: 2 }}>EMPTY</Text>
        <Text style={{ color: dim, fontSize: 10.5, fontWeight: '700', letterSpacing: 2 }}>{!has ? (pm ? 'DRAG TO SET % LEFT' : 'DRAG TO SET BARS LEFT') : pm ? pct + '% LEFT' : lf + ' / ' + n + ' BARS LEFT'}</Text>
        <Text style={{ color: dim, fontSize: 10.5, fontWeight: '700', letterSpacing: 2 }}>FULL</Text>
      </View>
      <View style={{ marginTop: 14 }}><EqPills tabs={['Bars on my gauge', 'Percent']} index={pm} onChange={setPm} colors={PG} /></View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        <View style={{ flex: 1 }}><Lbl t="Tank size (L)" /><Inp form="topup" need="the tank size" keyboardType="decimal-pad" value={tank} onChangeText={setTank} placeholder="e.g. 36" /></View>
        {!pm ? <View style={{ flex: 0.8 }}><Lbl t="Gauge bars" /><Inp form="topup" need="the bars" keyboardType="number-pad" value={bars} onChangeText={setBars} placeholder="8" /></View> : null}
      </View>
      <View style={{ marginTop: 8 }}><AmountField form="topup" label="Price per litre" value={price} onChangeText={setPrice} /></View>
      {ready && !full ? <Text style={{ color: W, fontSize: 12.5, textAlign: 'center', marginTop: 12 }}>{dec(litres, 1) + ' L to add at ' + cs() + dec(pr) + ' per litre'}</Text> : null}
      {ready && !full ? (() => { const hf = pm ? 0.05 : 0.5 / n; const lo = tk * Math.max(0, 1 - Math.min(1, frac + hf)) * pr, hi = tk * Math.min(1, 1 - Math.max(0, frac - hf)) * pr; return <View style={{ alignItems: 'center', marginTop: 4 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{'Likely between ' + cs() + dec(lo) + ' and ' + cs() + dec(hi)}</Text><Text style={{ color: dim, fontSize: 11, marginTop: 2 }}>{pm ? 'Allows for 5% either way' : 'Allows for half a bar either way'}</Text></View>; })() : null}
      {lastPrice && !t.price ? <Text style={{ color: dim, fontSize: 11, marginTop: 6 }}>{'Price filled from your last fill-up: ' + cs() + dec(lastPrice) + ' per litre.'}</Text> : null}
      <View style={{ marginTop: 14, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
        <LinearGradient colors={['rgba(255,143,171,.3)', 'rgba(183,148,255,.3)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Pressable buzz accessibilityLabel="How to use" onPress={() => setHow(!how)} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }}>
            <LinearGradient colors={PG} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>i</Text></LinearGradient>
            <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginLeft: 10, flex: 1 }}>How to use</Text>
            <Animated.Text style={{ color: W, fontSize: 20, fontWeight: '700', transform: [{ rotate: hv.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}>{'›'}</Animated.Text>
          </Pressable>
          <Animated.View style={{ height: hv.interpolate({ inputRange: [0, 1], outputRange: [0, hh] }), opacity: hv, overflow: 'hidden' }}>
            <View onLayout={(e) => setHh(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 14, paddingBottom: 14, gap: 8 }}>
              <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.2)', marginBottom: 2 }} />
              {['Enter your tank size in litres. You can find it in your car manual.', 'Check the price per litre. It comes from your last fill-up, and you can change it.', 'Look at the fuel gauge in the car, then drag the ruler to the same level. If your car has no bars, choose Percent.', 'Read the amount at the top. The range under it covers the small difference between the car gauge and the real fuel left.', 'For a closer estimate, use the exact tank size from your car manual, and compare the result with the real amount at the pump.'].map((s, i) => (
                <View key={i} style={{ flexDirection: 'row' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800', width: 18, lineHeight: 17 }}>{i + 1}</Text><Text style={{ color: 'rgba(255,255,255,.9)', fontSize: 12, lineHeight: 17, flex: 1 }}>{s}</Text></View>
              ))}
            </View>
          </Animated.View>
        </LinearGradient>
      </View>
      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, lineHeight: 15, marginTop: 8 }}>An estimate only. Gauge bars are not exact, so the pump may stop at a slightly different amount. Saved with your other vehicle details.</Text>
    </View>
  );
}

// 3. Fuel log ----------------------------------------------------------------
export function FuelCard({ d, upd }: P<Ext>) {
  const [tab, setTab] = useState(0);
  const [dt, setDt] = useState(todayStr()); const [li, setLi] = useState(''); const [rm, setRm] = useState(''); const [od, setOd] = useState('');
  const list = (d.fuel || []).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.odo - b.odo));
  // efficiency: distance since the previous fill, divided by litres of this fill (assumes you fill up each time)
  const eff: { id: number; kml: number; rpk: number }[] = [];
  for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; const dk = b.odo - a.odo; if (a.odo > 0 && b.odo > 0 && dk > 0 && b.liters > 0) eff.push({ id: b.id, kml: dk / b.liters, rpk: b.amt / dk }); }
  const avg = eff.length ? eff.reduce((s, x) => s + x.kml, 0) / eff.length : null;
  const avgR = eff.length ? eff.reduce((s, x) => s + x.rpk, 0) / eff.length : null;
  const last = eff.length ? eff[eff.length - 1].kml : null;
  const lf0 = list.length ? list[list.length - 1] : null; const lastPrice = lf0 && lf0.liters > 0 && lf0.amt > 0 ? Math.round((lf0.amt / lf0.liters) * 100) / 100 : null;
  const nw = new Date(); const key = (x: Date) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
  const cur = key(nw), prev = key(new Date(nw.getFullYear(), nw.getMonth() - 1, 1));
  const sp = (k: string) => list.filter((x) => x.date.slice(0, 7) === k).reduce((s, x) => s + x.amt, 0);
  const add = () => { const l = f(li), a = f(rm), o = pi(od, { max: 2000000 }); if (!(l > 0) || !(a > 0)) { tryForm('fuel'); return; } upd((x) => ({ ...x, fuel: [...(x.fuel || []), { id: Date.now(), date: dt || todayStr(), liters: l, amt: a, odo: o >= 0 ? o : 0 }] })); setLi(''); setRm(''); setOd(''); };
  return (
    <Card title="Fuel Log" sub={tab === 0 ? 'Fuel economy and cost per km' : 'Top-up estimate'} right={tab === 0 ? <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{cs()}{dec(list.reduce((s, x) => s + x.amt, 0))}</Text> : undefined}>
      <View style={{ marginTop: 12 }}><EqPills tabs={['Log', 'Top-up']} index={tab} onChange={setTab} colors={PG} /></View>
      {tab === 1 ? <Fade k="tu"><TopUpPanel d={d} upd={upd} lastPrice={lastPrice} /></Fade> : <>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Stat l="Average km/L" v={avg ? dec(avg, 1) : '-'} />
        <Stat l="Last fill km/L" v={last ? dec(last, 1) : '-'} />
        <Stat l="Cost / km" v={avgR ? cs() + dec(avgR) : '-'} />
      </View>
      <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 11.5, marginTop: 6 }}>{eff.length ? 'Based on ' + eff.length + ' fill-up' + (eff.length > 1 ? 's' : '') + '. This month ' + cs() + num(sp(cur)) + ', last month ' + cs() + num(sp(prev)) + '.' : 'Add at least two fill-ups with odometer readings to see km per litre. Fill the tank each time for the best result.'}</Text>
      <DateField value={dt} onChange={setDt} style={{ marginTop: 12 }} />
      <View style={{ marginTop: 8 }}><AmountField form="fuel" label="Amount paid" value={rm} onChangeText={setRm} /></View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <Inp form="fuel" need="the litres" style={{ flex: 1 }} keyboardType="decimal-pad" value={li} onChangeText={setLi} placeholder="Litres" />
        <Inp style={{ flex: 1.2 }} keyboardType="number-pad" value={od} onChangeText={setOd} placeholder="Odometer" />
      </View>
      <View style={{ marginTop: 8, alignItems: 'flex-end' }}><Btn t="+ Add fill-up" onPress={add} /></View>
      <View style={{ marginTop: 6 }}>
        {list.slice().reverse().slice(0, 5).map((x, i, a) => {
          const e = eff.find((y) => y.id === x.id);
          return (
            <Row key={x.id} last={i === a.length - 1}>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14 }}>{fd(x.date)}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>{dec(x.liters, 1)} L{x.odo > 0 ? ' · ' + num(x.odo) + ' km' : ''}{e ? ' · ' + dec(e.kml, 1) + ' km/L' : ''}</Text></View>
              <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{cs()}{dec(x.amt)}</Text>
              <Sq t="✕" label="Delete" c="#ff9aa9" onPress={() => confirmDelete('this fuel entry', () => upd((y) => ({ ...y, fuel: (y.fuel || []).filter((z: Fu) => z.id !== x.id) })))} />
            </Row>
          );
        })}
      </View>
      </>}
    </Card>
  );
}

// 4. Parts schedule ------------------------------------------------------------
const PRESET: [string, number][] = [['Front tyre', 15000], ['Rear tyre', 12000], ['Battery', 24000], ['Brake pads', 12000], ['Chain and sprocket', 20000], ['Spark plug', 8000]];
const Lbl = ({ t, s }: { t: string; s?: string }) => <View style={{ marginBottom: 4 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{t}</Text>{s ? <Text style={{ color: dim, fontSize: 11, marginTop: 1, lineHeight: 15 }}>{s}</Text> : null}</View>;
export function PartsCard({ d, upd, latest, addNow }: P<Ext> & { latest: number; addNow: (odo: number) => void }) {
  const [open, setOpen] = useState(false); const [nm, setNm] = useState(''); const [dt, setDt] = useState(todayStr()); const [od, setOd] = useState(''); const [life, setLife] = useState(''); const [cur, setCur] = useState('');
  const list = d.parts || [];
  const odN = pi(od, { max: 2000000 }); const tooHigh = latest > 0 && odN > latest;
  const pick = (n: string, l: number) => { setNm(n); setLife(String(l)); if (!od && latest > 0) setOd(String(latest)); };
  const save = () => { const o = pi(od, { max: 2000000 }), l = pi(life, { max: 2000000 }); if (!nm.trim() || !(o >= 0) || !(l > 0)) return; upd((x) => ({ ...x, parts: [...(x.parts || []), { id: Date.now(), name: nm.trim(), date: dt, odo: o, life: l }] })); setOpen(false); setNm(''); setOd(''); setLife(''); };
  const ok = !!nm.trim() && odN >= 0 && pi(life, { max: 2000000 }) > 0;
  return (
    <Card title="Parts Schedule" sub="Tyres, battery, brakes and chain" right={!open ? <Btn t="+ Add part" h={34} w={12} onPress={() => { setOpen(true); setDt(todayStr()); setNm(''); setLife(''); setOd(latest > 0 ? String(latest) : ''); }} /> : undefined}>
      {latest <= 0 && list.length > 0 ? (
        <View style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(124,156,255,.16)', borderWidth: 1, borderColor: 'rgba(124,156,255,.4)', gap: 8 }}>
          <Text style={{ color: '#a9bcff', fontSize: 12.5, fontWeight: '800' }}>One more step</Text>
          <Text style={{ color: 'rgba(255,255,255,.88)', fontSize: 12, lineHeight: 17 }}>To count how many km each part has left, My Record needs your current odometer. Type what your meter shows now.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}><Inp style={{ flex: 1 }} keyboardType="number-pad" value={cur} onChangeText={setCur} placeholder="Current odometer (km)" /><Btn t="Save" onPress={() => { const o = parseInt(cur, 10); if (o >= 0) { addNow(o); setCur(''); } }} /></View>
        </View>
      ) : null}
      {open ? (
        <View style={{ marginTop: 10, gap: 10 }}>
          <View style={{ padding: 12, borderRadius: 16, backgroundColor: 'rgba(94,231,181,.12)', borderWidth: 1, borderColor: 'rgba(94,231,181,.35)' }}>
            <Text style={{ color: '#7df0c6', fontSize: 12.5, fontWeight: '800' }}>How to fill this in</Text>
            <Text style={{ color: 'rgba(255,255,255,.88)', fontSize: 12, lineHeight: 18, marginTop: 4 }}>{'1. Tap a part below, or type your own.\n2. Pick the day you changed it (today if you just did).\n3. Type the km your meter showed on that day. Not sure? Use your current odometer.\n4. "Lasts" is how far the part usually goes before you change it. The suggested number is only a guide, so ask your mechanic or check your manual.'}</Text>
          </View>
          <View><Lbl t="Part" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>{PRESET.map(([n, l]) => <Chip key={n} t={n} on={nm === n} onPress={() => pick(n, l)} />)}</View><Inp value={nm} onChangeText={setNm} placeholder="Part name" /></View>
          <View><Lbl t="Date changed" /><DateField value={dt} onChange={setDt} /></View>
          <View><Lbl t="Odometer on that day (km)" s={latest > 0 ? 'Your latest reading is ' + num(latest) + ' km.' : 'Type the km shown on your meter.'} /><Inp keyboardType="number-pad" value={od} onChangeText={setOd} placeholder="e.g. 12500" />{tooHigh ? <Text style={{ color: '#ffd593', fontSize: 11.5, marginTop: 4 }}>This is higher than your latest odometer ({num(latest)} km). Please check the number.</Text> : null}</View>
          <View><Lbl t="Lasts about (km)" s="Distance before the next change." /><Inp keyboardType="number-pad" value={life} onChangeText={setLife} placeholder="e.g. 15000" /></View>
          <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ opacity: ok ? 1 : 0.5 }}><Btn t="Save part" onPress={save} /></View><Pressable onPress={() => setOpen(false)} style={{ height: 42, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>Cancel</Text></Pressable></View>
        </View>
      ) : null}
      {list.length === 0 && !open ? <Text style={{ marginTop: 10, color: dim, fontSize: 12, lineHeight: 18 }}>No parts yet. Tap + Add part, choose a part such as Rear tyre, and enter the date and odometer when you changed it. My Record then counts down the km left.</Text> : null}
      <View style={{ marginTop: 6 }}>
        {list.map((p, i) => {
          const used = latest > 0 ? Math.max(0, latest - p.odo) : 0; const left = p.life - used; const pct = latest > 0 ? Math.min(100, Math.round((used / p.life) * 100)) : 0;
          const st = latest <= 0 ? { t: 'Waiting for your current odometer', c: dim, b: '#7c9cff' } : p.odo > latest ? { t: 'Check the odometer: ' + num(p.odo) + ' km is higher than your current ' + num(latest) + ' km. Delete this part and add it again.', c: '#ffd593', b: '#ffc46b' } : left <= 0 ? { t: 'Overdue by ' + num(-left) + ' km', c: '#ffb3c6', b: '#ff5f8f' } : left <= p.life * 0.15 ? { t: 'Due soon · ' + num(left) + ' km left', c: '#ffd593', b: '#ffc46b' } : { t: num(left) + ' km left', c: '#7df0c6', b: '#34d399' };
          return (
            <View key={p.id} style={{ paddingVertical: 9, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: 'rgba(255,255,255,.1)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{p.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 4 }}>Changed {fd(p.date)} at {num(p.odo)} km · lasts about {num(p.life)} km</Text></View>
                <Sq t="✕" label="Delete" c="#ff9aa9" onPress={() => confirmDelete(p.name, () => upd((x) => ({ ...x, parts: (x.parts || []).filter((y: Pt) => y.id !== p.id) })))} />
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 7, overflow: 'hidden' }}><View style={{ width: pct + '%', height: '100%', backgroundColor: st.b }} /></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 8 }}>
                <Text style={{ flex: 1, color: st.c, fontSize: 11.5, fontWeight: '700' }}>{st.t}</Text>
                {latest > 0 ? <Pressable onPress={() => upd((x) => ({ ...x, parts: (x.parts || []).map((y: Pt) => y.id === p.id ? { ...y, date: todayStr(), odo: latest } : y) }))} style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 11, fontWeight: '700' }}>Just changed it</Text></Pressable> : null}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

// 5. Documents and receipts ----------------------------------------------------
async function pickImage(): Promise<string | null> {
  if (Platform.OS === 'android') { const { docFromGallery } = await import('../lib/photo'); return docFromGallery(); }
  const IP = await import('expo-image-picker');
  const r = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: Platform.OS === 'web' });
  if (r.canceled || !r.assets || !r.assets[0]) return null;
  const a: any = r.assets[0];
  if (Platform.OS === 'web') return a.base64 ? 'data:' + (a.mimeType || 'image/jpeg') + ';base64,' + a.base64 : a.uri;
  try {
    const FS = await import('expo-file-system/legacy');
    const dir = (FS.documentDirectory || '') + 'receipts/';
    await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const ext = (a.uri.split('.').pop() || 'jpg').split('?')[0];
    const to = dir + Date.now() + '.' + ext;
    await FS.copyAsync({ from: a.uri, to });
    return to;
  } catch (e) { return a.uri; }
}
export function DocsCard({ d, upd }: P<Ext>) {
  const [title, setTitle] = useState(''); const [view, setView] = useState<Dc | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const list = d.docs || [];
  const add = async (camera = false) => {
    setBusy(true); setMsg('');
    try { const uri = camera ? await (await import('../lib/photo')).scanDocument() : await pickImage(); if (uri) { upd((x) => ({ ...x, docs: [{ id: Date.now(), title: title.trim() || 'Receipt', date: todayStr(), uri }, ...(x.docs || [])] })); setTitle(''); } }
    catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings, or choose a photo from your gallery.' : 'Could not open your photos. Please allow photo access and try again.'); }
    setBusy(false);
  };
  return (
    <Card title="Documents and Receipts" sub="Service receipts, grant and insurance photos">
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
        <Inp style={{ flex: 1 }} value={title} onChangeText={setTitle} placeholder="Title, e.g. Oil change receipt" />
        <Btn t={busy ? 'Opening…' : 'Scan'} onPress={() => add(true)} />
        <Btn t={busy ? '…' : 'Gallery'} onPress={() => add(false)} />
      </View>
      {msg ? <Text style={{ color: '#ffb3c6', fontSize: 12, marginTop: 6 }}>{msg}</Text> : null}
      <Text style={{ marginTop: 10, color: dim, fontSize: 11.5, lineHeight: 16 }}>Photos stay on this phone and are not synced to a server. To keep them, save a backup in Settings (Backup JSON file). The backup carries up to 40 photos.</Text>
      {list.length === 0 ? <Text style={{ marginTop: 10, color: dim, fontSize: 12 }}>No documents yet. Type a title, tap Scan to scan the paper with the camera, or Gallery to pick a photo and clean it up with the scanner.</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {list.map((x) => (
          <Pressable key={x.id} onPress={() => setView(x)} style={{ width: '47%', flexGrow: 1 }}>
            <SafeImage source={{ uri: x.uri }} style={{ width: '100%', height: 110, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />
            <Text style={{ color: W, fontSize: 12.5, fontWeight: '700', marginTop: 4 }} numberOfLines={1}>{x.title}</Text>
            <Text style={{ color: dim, fontSize: 11 }}>{fd(x.date)}</Text>
          </Pressable>
        ))}
      </View>
      {view ? (
        <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={() => setView(null)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.92)', padding: 16, justifyContent: 'center' }}>
            <SafeImage source={{ uri: view.uri }} style={{ width: '100%', height: '72%' }} resizeMode="contain" />
            <Text style={{ color: W, fontSize: 15, fontWeight: '800', textAlign: 'center', marginTop: 10 }}>{view.title}</Text>
            <Text style={{ color: dim, fontSize: 12, textAlign: 'center' }}>{fd(view.date)}</Text>
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 14 }}>
              <Pressable onPress={() => confirmDelete('this document', () => { upd((x) => ({ ...x, docs: (x.docs || []).filter((y: Dc) => y.id !== view.id) })); setView(null); })} style={{ height: 42, paddingHorizontal: 20, borderRadius: 999, backgroundColor: 'rgba(255,107,129,.28)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffb3bf', fontSize: 13, fontWeight: '700' }}>Delete</Text></Pressable>
              <Btn t="Close" onPress={() => setView(null)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </Card>
  );
}

// 6. PDF export -----------------------------------------------------------------
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function buildHtml(name: string, d: any, latest: number, owner = ''): string { return buildRecordHtml(name, d, latest, owner); }
export function ExportCard({ name, d, latest }: { name: string; d: any; latest: number }) {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const owner = useName();
  const go = async () => {
    setBusy(true); setMsg('');
    try {
      const html = buildHtml(name, d, latest, owner); const Print = await import('expo-print');
      if (Platform.OS === 'web') await Print.printAsync({ html });
      else { const r = await printFile(html); const Sh = await import('expo-sharing'); let uri = r.uri; const fn = 'Vehicle-my-life-export-' + (name || 'vehicle').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + fileStamp() + '.pdf'; try { const FS = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + fn; await FS.deleteAsync(to, { idempotent: true }); await FS.copyAsync({ from: r.uri, to }); uri = to; } catch (e) { /* keep name */ } await holdAnim(); if (await Sh.isAvailableAsync()) await Sh.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: fn }); else setMsg('PDF saved.'); }
    } catch (e) { setMsg('Could not create the PDF. Please try again.'); }
    setBusy(false);
  };
  return (
    <Card title="Export Report" sub="One PDF with readings, spending, parts and fuel">
      <View style={{ marginTop: 12 }}><Btn t={busy ? 'Preparing…' : 'Export ' + name + ' as PDF'} onPress={go} h={46} /></View>
      {busy ? <PlainWork label="Making the PDF…" /> : null}
      {msg ? <Text style={{ color: '#ffb3c6', fontSize: 12, marginTop: 6 }}>{msg}</Text> : null}
    </Card>
  );
}
