import { BackIcon } from '../components/BackIcon';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Alert, Animated, Easing } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { InsightsBg } from '../components/PageBg';
import { Glass } from '../components/Glass';
import { Rise, FillBar } from '../components/Anim';
import { EqPills } from '../components/TabSlide';
import { TOP } from '../lib/layout';
import { useMonths, useMonthSeen } from '../lib/useMonth';
import { MSum, MSec, MRow, MTile, MCat, MDayCard, MWeek, MTrend, scoreTone } from '../lib/monthSummary';
import { monthPdf } from '../lib/monthPdf';
import { useName } from '../lib/store';
import { usePro } from '../lib/pro';
import { openPaywall, ProTag } from '../components/Paywall';
import { PlainWork } from '../components/LiveWork';
import { LineIcon } from '../components/LineIcon';

const DIM = 'rgba(255,255,255,.72)';
const GOOD = '#7df0c6', BAD = '#ff8fab';
const Head = ({ t, c = '#fff' }: { t: string; c?: string }) => <Text style={{ color: c, fontSize: 14, fontWeight: '800', marginTop: 18, marginBottom: 10, marginHorizontal: 4 }}>{t}</Text>;
// One slow colour cycle shared by every part: teal, blue, purple, pink, gold, and back to teal. Several gradient layers fade into each other, so it can use the native driver.
const PAL: [string, string][] = [['#8fe9e2', '#7c9cff'], ['#7c9cff', '#b794ff'], ['#b794ff', '#ff8fab'], ['#ff8fab', '#ffc46b'], ['#ffc46b', '#8fe9e2']];
const accT = new Animated.Value(0); let accUsers = 0; let accLoop: Animated.CompositeAnimation | null = null;
function useAccent() {
  useEffect(() => {
    if (accUsers++ === 0) { accT.setValue(0); accLoop = Animated.loop(Animated.timing(accT, { toValue: PAL.length, duration: 20000, easing: Easing.linear, useNativeDriver: true })); accLoop.start(); }
    return () => { if (--accUsers === 0 && accLoop) { accLoop.stop(); accLoop = null; } };
  }, []);
}
const AccentFill = ({ vertical }: { vertical?: boolean }) => {
  const N = PAL.length;
  return (
    <>
      {PAL.map((c, k) => (
        <Animated.View key={k} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: accT.interpolate(k === 0 ? { inputRange: [0, 1, N - 1, N], outputRange: [1, 0, 0, 1] } : { inputRange: [k - 1, k, k + 1], outputRange: [0, 1, 0] }) }}>
          <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={vertical ? { x: 0, y: 1 } : { x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
      ))}
    </>
  );
};
// Every part of the report is one box. Its head is a full-width band whose colour slowly changes (teal, blue, purple, pink, gold), then a fine line, then the part's cards inside.
const Part = ({ t, sub, children }: { t: string; sub: string; children: React.ReactNode }) => {
  useAccent();
  return (
    <Glass radius={28} style={{ marginTop: 16, padding: 16 }}>
      <View style={{ marginHorizontal: -16, marginTop: -16, paddingHorizontal: 18, paddingVertical: 16, overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.16)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: 0.3 }}><AccentFill /></View>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.2 }}>{t}</Text>
        <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12, lineHeight: 17, marginTop: 4 }}>{sub}</Text>
      </View>
      {children}
    </Glass>
  );
};
const Bar = ({ l, left, p, c, over }: { l: string; left: string; p: number; c: string; over?: boolean }) => (
  <View style={{ marginTop: 11 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#fff', fontSize: 12.5, flex: 1 }} numberOfLines={1}>{l}</Text><Text style={{ color: over ? BAD : DIM, fontSize: 12, marginLeft: 10, maxWidth: '60%', textAlign: 'right' }} numberOfLines={1}>{left}</Text></View>
    <View style={{ marginTop: 5 }}><FillBar p={Math.min(100, p)} color={over ? BAD : c} dep={l + p + left} /></View>
  </View>
);
const Delta = ({ d, good }: { d?: number | null; good?: boolean }) => (d !== undefined && d !== null && d !== 0
  ? <View style={{ alignSelf: 'flex-start', marginTop: 5, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 99, backgroundColor: good ? 'rgba(125,240,198,.16)' : 'rgba(255,143,171,.16)' }}><Text style={{ color: good ? GOOD : BAD, fontSize: 11, fontWeight: '800' }}>{(d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + '%'}</Text></View> : null);
// The score as a ring that fills up.
const AnimCircle = Animated.createAnimatedComponent(Circle);
// The score ring draws itself, the number counts up, a bright dot rides the tip, and a soft glow breathes behind it. Tap it to play again.
const Ring = ({ score }: { score: number }) => {
  const R = 44, C = 2 * Math.PI * R; const sc = Math.max(0, Math.min(100, score)); const tone = scoreTone(sc);
  const p = React.useRef(new Animated.Value(0)).current; const br = React.useRef(new Animated.Value(0)).current; const sp = React.useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  const play = () => { p.setValue(0); sp.setValue(0); Animated.parallel([Animated.timing(p, { toValue: 1, duration: 1700, easing: Easing.out(Easing.cubic), useNativeDriver: false }), Animated.sequence([Animated.delay(1500), Animated.timing(sp, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true })])]).start(); };
  useEffect(() => { const id = p.addListener(({ value }) => setN(Math.round(sc * value))); play(); return () => p.removeListener(id); }, [sc]);
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(br, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(br, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])); l.start(); return () => l.stop(); }, []);
  const off = p.interpolate({ inputRange: [0, 1], outputRange: [C, C * (1 - sc / 100)] });
  const rot = p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', (sc * 3.6) + 'deg'] });
  return (
    <Pressable onPress={play} accessibilityLabel={'Score ' + sc + ' out of 100. Tap to play again'} fx={false}>
      <View style={{ width: 104, height: 104 }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -6, top: -6, width: 116, height: 116, borderRadius: 58, backgroundColor: tone.a, opacity: br.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.2] }), transform: [{ scale: br.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.07] }) }] }} />
        <Svg width={104} height={104} viewBox="0 0 104 104">
          <Defs><SvgGrad id="rg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={tone.a} /><Stop offset="1" stopColor={tone.b} /></SvgGrad></Defs>
          <Circle cx={52} cy={52} r={R} fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.14)" strokeWidth={9} />
          {Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * Math.PI * 2; return <Path key={k} d={'M' + (52 + Math.sin(a) * 36.5).toFixed(2) + ' ' + (52 - Math.cos(a) * 36.5).toFixed(2) + 'L' + (52 + Math.sin(a) * 34).toFixed(2) + ' ' + (52 - Math.cos(a) * 34).toFixed(2)} stroke="rgba(255,255,255,.22)" strokeWidth={1} strokeLinecap="round" />; })}
          <AnimCircle cx={52} cy={52} r={R} fill="none" stroke="url(#rg)" strokeWidth={9} strokeLinecap="round" strokeDasharray={[C, C]} strokeDashoffset={off as any} transform="rotate(-90 52 52)" />
        </Svg>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 104, height: 104, transform: [{ rotate: rot }] }}>
          <View style={{ position: 'absolute', left: 46, top: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#fff', shadowColor: tone.a, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 }} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: '#fff', opacity: sp.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.7, 0] }), transform: [{ scale: sp.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.22] }) }] }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 32, fontWeight: '800', lineHeight: 36 }}>{n}</Text>
          <Text style={{ color: DIM, fontSize: 10 }}>out of 100</Text>
        </View>
      </View>
    </Pressable>
  );
};
// One thin bar for every day of the month: tall = a busy day, a dot = nothing logged.
const Strip = ({ daily, spendOnly }: { daily: number[]; spendOnly: number[] }) => (
  <View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 44, gap: 2.5, marginTop: 16 }}>
      {daily.map((x, i) => x >= 0 ? <View key={i} style={{ flex: 1, height: Math.max(5, x * 0.44), borderRadius: 2, backgroundColor: '#8fe9e2' }} /> : <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: spendOnly.indexOf(i + 1) >= 0 ? 'rgba(255,196,107,.75)' : 'rgba(255,255,255,.14)' }} />)}
    </View>
  </View>
);
const Tile = ({ t }: { t: MTile }) => (
  <View style={{ width: '48.5%', paddingVertical: 13, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
    <Text style={{ color: DIM, fontSize: 11, fontWeight: '600' }}>{t.l}</Text>
    <Text style={{ color: '#fff', fontSize: 21, fontWeight: '800', marginTop: 4 }}>{t.v}{t.u ? <Text style={{ fontSize: 11, fontWeight: '600', color: DIM }}>{' ' + t.u}</Text> : null}</Text>
    <Delta d={t.d} good={t.good} />
  </View>
);
const Card = ({ children, style }: { children: React.ReactNode; style?: any }) => <View style={{ marginTop: 14, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', ...style }}>{children}</View>;
const Mini = ({ t }: { t: string }) => <Text style={{ color: DIM, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.4 }}>{t}</Text>;

// The empty goal box slowly breathes: it grows a little and glows, then settles, so the goals feel alive.
const BreathBox = ({ c }: { c: string }) => {
  const a = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    l.start(); return () => l.stop();
  }, [a]);
  return (
    <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 22, height: 22, borderRadius: 8, backgroundColor: c, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.0, 0.32] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.25] }) }] }} />
      <Animated.View style={{ width: 16, height: 16, borderRadius: 5, borderWidth: 1.8, borderColor: c, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.12] }) }] }} />
    </View>
  );
};

const Item = ({ x, c, ic }: { x: string; c: string; ic: string }) => (
  <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 13, paddingHorizontal: 14, marginTop: 9, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,.15)', alignItems: 'flex-start' }}>
    <View style={{ width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c + '2e' }}>{ic === 'box' ? <BreathBox c={c} /> : <Text style={{ color: c, fontSize: 14, fontWeight: '800' }}>{ic}</Text>}</View>
    <Text style={{ flex: 1, color: 'rgba(255,255,255,.92)', fontSize: 13, lineHeight: 19 }}>{x}</Text>
  </View>
);
const Items = ({ items, c, ic }: { items: string[]; c: string; ic: string }) => <View style={{ marginTop: -9 }}>{items.map((x, i) => <Item key={i} x={x} c={c} ic={ic} />)}</View>;

const DayCard = ({ title, d, c }: { title: string; d: MDayCard; c: string }) => (
  <View style={{ flex: 1, padding: 13, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
    <Text style={{ color: c, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1 }}>{title}</Text>
    <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 5 }}>{d.d}</Text>
    <Text style={{ color: DIM, fontSize: 11.5, lineHeight: 16, marginTop: 4 }}>{d.line}</Text>
  </View>
);

const Money = ({ m, cats, spent }: { m: NonNullable<MSum['money']>; cats: MCat[]; spent: number }) => {
  const out = m.spent + m.bills; const tot = out + m.kept; const sp = tot > 0 ? Math.round((out / tot) * 100) : 0;
  return (
    <View>
      {m.income > 0 ? (
        <View>
          <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 12, gap: 2 }}>
            <View style={{ flex: Math.max(1, sp), backgroundColor: BAD }} />{m.kept > 0 ? <View style={{ flex: Math.max(1, 100 - sp), backgroundColor: GOOD }} /> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 7 }}>
            <Text style={{ color: DIM, fontSize: 11 }}><Text style={{ color: BAD }}>● </Text>{m.over > 0 ? 'Spending and bills were more than income' : 'Spent and bills ' + sp + '%'}</Text>
            {m.kept > 0 ? <Text style={{ color: DIM, fontSize: 11 }}><Text style={{ color: GOOD }}>● </Text>Kept {100 - sp}%</Text> : null}
          </View>
        </View>
      ) : null}
      {cats.length ? (
        <View style={{ marginTop: 14 }}>
          <Mini t="WHERE THE MONEY WENT" />
          {cats.map((c) => (
            <View key={c.l} style={{ marginTop: 9 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#fff', fontSize: 12.5, flex: 1 }} numberOfLines={1}>{c.l}</Text><Text style={{ color: DIM, fontSize: 12, marginLeft: 10 }}>{c.v + ' · ' + c.p + '%'}</Text></View>
              <View style={{ marginTop: 5 }}><FillBar p={c.p} color="#ffc46b" dep={c.l + c.p + spent} /></View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

// The money numbers in their own box, apart from the spending categories above them. Built from the same rows as before (found by name), so the report data is unchanged.
const MoneyNumbers = ({ rows }: { rows: MRow[] }) => {
  const by = (f: (r: MRow) => boolean) => rows.find(f);
  const income = by((r) => r.l === 'Income'); const spent = by((r) => r.l === 'Spent'); const bills = by((r) => r.l === 'Bills and loans paid');
  const due = by((r) => r.l === 'Bills not marked paid' || r.l === 'Bills due so far, not marked paid'); const over = by((r) => r.l === 'Over income by'); const left = by((r) => r.l === 'Left over') || over;
  const saved = by((r) => r.l === 'Put into savings goals'); const avg = by((r) => r.l === 'Average spending a day'); const big = by((r) => r.l === 'Biggest day');
  const days = by((r) => r.l === 'Days with spending recorded'); const nos = by((r) => r.l === 'Days with no spending recorded'); const subs = by((r) => /^Active subscriptions/.test(r.l));
  const used = [income, spent, bills, due, left, saved, avg, big, days, nos, subs]; const rest = rows.filter((r) => !used.includes(r));
  const dm = days ? /(\d+) of (\d+)/.exec(days.v) : null; const bm = bills ? /^(.*?) · (\d+) of (\d+)$/.exec(bills.v) : null;
  const sm = subs ? /^(\d+) · (.*?) a month$/.exec(subs.v) : null; const snote = subs ? (/\((.*)\)/.exec(subs.l) || [])[1] || 'as of today' : '';
  const bg = big ? /^(.*?) · (.*)$/.exec(big.v) : null;
  const tile = { flex: 1, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' } as const;
  const cap = (t: string, top = 20) => <Text style={{ color: DIM, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2, marginTop: top }}>{t}</Text>;
  const line = (k: string, first: boolean, l: string, v: string, sub?: string) => (
    <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: 'rgba(255,255,255,.1)', gap: 12 }}>
      <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13 }}>{l}</Text>{sub ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 1 }}>{sub}</Text> : null}</View>
      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', textAlign: 'right' }}>{v}</Text>
    </View>
  );
  const hasDays = !!(avg || big || days);
  return (
    <>
      <Text style={{ color: DIM, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>MONEY AT A GLANCE</Text>
      {left ? (
        <View style={{ marginTop: 10, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: over ? 'rgba(255,143,171,.4)' : 'rgba(94,231,181,.35)', backgroundColor: over ? 'rgba(255,143,171,.1)' : 'rgba(94,231,181,.12)' }}>
          <Text style={{ color: DIM, fontSize: 12 }}>{left.l}</Text>
          <Text style={{ color: over ? BAD : GOOD, fontSize: 30, fontWeight: '800', marginTop: 2 }}>{left.v}</Text>
          <Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>{over ? 'Spending and bills were more than income' : 'after spending and bills'}</Text>
        </View>
      ) : null}
      {income || spent ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          {income ? <View style={tile}><Text style={{ color: DIM, fontSize: 12 }}>Income</Text><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 3 }}>{income.v}</Text></View> : null}
          {spent ? (
            <View style={tile}><Text style={{ color: DIM, fontSize: 12 }}>Spent</Text><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 3 }}>{spent.v}</Text>
              {spent.d !== undefined && spent.d !== null && spent.d !== 0 ? <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: spent.good ? 'rgba(125,240,198,.16)' : 'rgba(255,143,171,.18)' }}><Text style={{ color: spent.good ? GOOD : BAD, fontSize: 11, fontWeight: '800' }}>{(spent.d > 0 ? '+' : '') + spent.d + '% vs last month'}</Text></View> : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {bills ? (
        <View style={{ ...tile, flex: 0, marginTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><Text style={{ color: DIM, fontSize: 12 }}>Bills and loans paid</Text><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 3 }}>{bm ? bm[1] : bills.v}</Text></View>
            {bm ? <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(142,168,255,.2)' }}><Text style={{ color: '#a9bcff', fontSize: 11.5, fontWeight: '800' }}>{bm[2] + ' of ' + bm[3] + ' paid'}</Text></View> : null}
          </View>
          {bm && +bm[3] > 0 ? <View style={{ marginTop: 10 }}><FillBar p={Math.round((+bm[2] / +bm[3]) * 100)} color="#8ea8ff" dep={'bills' + bills.v} /></View> : null}
          {due ? <Text style={{ color: '#ffd593', fontSize: 12, fontWeight: '700', marginTop: 8 }}>{due.l + ': ' + due.v}</Text> : null}
        </View>
      ) : null}
      {saved ? <View style={{ ...tile, flex: 0, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: DIM, fontSize: 12.5 }}>Put into savings goals</Text><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{saved.v}</Text></View> : null}
      {hasDays ? cap('YOUR DAYS') : null}
      {hasDays ? (
        <View style={{ marginTop: 4 }}>
          {avg ? line('avg', true, 'Average spending a day', avg.v) : null}
          {big ? line('big', !avg, 'Biggest day', bg ? bg[2] : big.v, bg ? bg[1] : undefined) : null}
          {days ? (
            <View style={{ paddingVertical: 12, borderTopWidth: avg || big ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, flex: 1 }}>Days with spending recorded</Text><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{days.v}</Text></View>
              {dm && +dm[2] > 0 ? <View style={{ marginTop: 10 }}><FillBar p={Math.round((+dm[1] / +dm[2]) * 100)} color="#ffc46b" dep={'days' + days.v} /></View> : null}
              {nos ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 6 }}>{'No spending recorded on ' + nos.v + (nos.v === '1' ? ' day' : ' days')}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : null}
      {subs ? cap('SUBSCRIPTIONS') : null}
      {subs ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(183,148,255,.2)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="repeat" c="#b794ff" size={20} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13 }}>{sm ? sm[1] + (sm[1] === '1' ? ' active subscription' : ' active subscriptions') : 'Active subscriptions'}</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 1 }}>{snote}</Text></View>
          </View>
          <View style={{ alignItems: 'flex-end' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{sm ? sm[2] : subs.v}</Text>{sm ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 1 }}>a month</Text> : null}</View>
        </View>
      ) : null}
      {rest.length ? <View style={{ marginTop: 14 }}>{rest.map((r, k) => line('x' + k, k === 0, r.l, r.v))}</View> : null}
    </>
  );
};

const Section = ({ s, sum }: { s: MSec; i?: number; sum: MSum }) => (
  <>
    {s.k === 'money' && s.rows.length ? <Card><MoneyNumbers rows={s.rows} /></Card> : null}
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.c }} />
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{s.title}</Text>
        </View>
        {s.pct !== undefined ? <Text style={{ color: s.c, fontSize: 14, fontWeight: '800' }}>{s.pct}<Text style={{ fontSize: 11, color: DIM }}> / 100</Text></Text> : null}
      </View>
      {s.pct !== undefined && s.k !== 'money' ? <View style={{ marginTop: 9 }}><FillBar p={s.pct} color={s.c} dep={s.title + s.pct} /></View> : null}
      {s.k === 'money' && sum.money ? <Money m={sum.money} cats={sum.cats} spent={sum.money.spent} /> : null}
      <View style={{ marginTop: 0 }}>
      {(s.k === 'money' ? [] : s.rows).map((r, k) => {
        // "Name (note)" is shown as the name with the note under it in smaller text, so a long label never wraps into three lines.
        const m = /^(.*?) \((.*)\)$/.exec(r.l); const name = m ? m[1] : r.l; const note = m ? m[2] : '';
        const hasD = r.d !== undefined && r.d !== null && r.d !== 0;
        return (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)', marginTop: k === 0 ? 8 : 0 }}>
          <View style={{ flex: 1, minWidth: 110 }}>
            <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 17 }}>{name}</Text>
            {note ? <Text style={{ color: DIM, fontSize: 11, lineHeight: 15, opacity: 0.8 }}>{note}</Text> : null}
          </View>
          <View style={{ alignItems: 'flex-end', maxWidth: '62%', flexShrink: 1 }}>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800', textAlign: 'right' }}>{r.v}</Text>
            {hasD ? <Text style={{ color: r.good ? GOOD : BAD, fontSize: 11.5, fontWeight: '800', marginTop: 1 }}>{((r.d as number) > 0 ? '+' : '') + r.d + '%'}</Text> : null}
          </View>
        </View>
        ); })}
      </View>
    </Card>
  </>
);

// Four weeks side by side: how busy you were with habits, and what you spent.
const Weeks = ({ w, rm }: { w: MWeek[]; rm: boolean }) => {
  const per = (x: MWeek) => x.spent / Math.max(1, x.n || 7); const mx = Math.max(1, ...w.map(per));
  return (
    <View style={{ marginTop: 10 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {w.map((x) => (
          <View key={x.l} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ height: 70, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
              <View style={{ width: '70%', height: x.p >= 0 ? Math.max(6, x.p * 0.7) : 4, borderRadius: 6, backgroundColor: x.p >= 0 ? '#8fe9e2' : 'rgba(255,255,255,.14)' }} />
            </View>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800', marginTop: 5 }}>{x.p >= 0 ? x.p : '-'}</Text>
            <Text style={{ color: DIM, fontSize: 10.5, marginTop: 1 }}>{x.l}</Text>
          </View>
        ))}
      </View>
      {rm && w.some((x) => x.spent > 0) ? (
        <View style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
          {w.map((x) => (
            <View key={x.l} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: '100%', height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.1)' }}><View style={{ width: Math.round((per(x) / mx) * 100) + '%', height: 5, borderRadius: 3, backgroundColor: '#ffc46b' }} /></View>
              <Text style={{ color: DIM, fontSize: 10, marginTop: 4 }} numberOfLines={1} adjustsFontSizeToFit>{Math.round(x.spent / Math.max(1, x.n || 7)).toLocaleString()}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={{ color: DIM, fontSize: 10.5, marginTop: 8 }}>{rm ? 'Bars: health score of each block of days. Amounts below: spending recorded, on average a day.' : 'Bars: health score of each block of days.'}</Text>
    </View>
  );
};

// Score of the last three months as three bars.
const Trend = ({ t }: { t: MTrend[] }) => (
  <View style={{ flexDirection: 'row', gap: 12, marginTop: 10, alignItems: 'flex-end' }}>
    {t.map((x, i) => (
      <View key={x.l} style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ color: i === 2 ? '#fff' : DIM, fontSize: 14, fontWeight: '800' }}>{x.s === null ? '-' : x.s}</Text>
        <View style={{ width: '100%', height: 60, justifyContent: 'flex-end', marginTop: 4 }}>
          <View style={{ height: x.s === null ? 4 : Math.max(6, x.s * 0.6), borderRadius: 8, backgroundColor: i === 2 ? '#8fe9e2' : 'rgba(143,233,226,.4)' }} />
        </View>
        <Text style={{ color: DIM, fontSize: 11, marginTop: 5 }}>{x.l}</Text>
        {x.s !== null && x.n ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10, marginTop: 1 }}>{x.n + (x.n === 1 ? ' area' : ' areas')}</Text> : null}
      </View>
    ))}
  </View>
);

function Body({ s }: { s: MSum }) {
  const [busy, setBusy] = useState(false); const owner = useName(); const pro = usePro();
  const share = async () => {
    if (busy) return; if (!pro) { openPaywall(); return; } setBusy(true);
    try { const ok = await monthPdf(s, owner || undefined); if (!ok) Alert.alert('Could not share', 'This phone cannot share files right now.'); } catch (e) { Alert.alert('Could not make the PDF', 'Please try again.'); }
    setBusy(false);
  };
  if (!s.hasData) {
    return (
      <Glass radius={26} style={{ marginTop: 16, padding: 20 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Nothing logged in {s.name} yet</Text>
        <Text style={{ color: DIM, fontSize: 13, lineHeight: 19, marginTop: 6 }}>{s.story}</Text>
      </Glass>
    );
  }
  let n = 1;
  const grade = s.score === null ? '' : s.score >= 80 ? 'A strong month' : s.score >= 60 ? 'A steady, solid month' : 'A building month';
  const diff = s.score !== null && s.prevScore !== null ? s.score - s.prevScore : null;
  const sec = (k: MSec['k']) => s.sections.find((x) => x.k === k);
  const health = sec('health'), money = sec('money'), accounts = sec('accounts'), tasks = sec('tasks'), habits = sec('habits');
  const life = s.sections.filter((x) => x.k === 'faith' || x.k === 'vehicle' || x.k === 'documents' || x.k === 'tax');
  const hasMoney = !!(money || accounts || s.budgets.length || s.debtList.length || s.savings.length);
  const moved = s.trend.length > 0 || s.weeks.length > 1 || s.patterns.length > 0;
  const gc = s.goalCheck; const gDone = gc ? gc.items.filter((x) => x.done).length : 0;
  const SMALL = 'rgba(255,255,255,.6)';
  return (
    <>
      {/* 1. Summary */}
      <Rise i={0}>
        <Glass radius={28} style={{ marginTop: 16, padding: 18 }}>
          <LinearGradient colors={['rgba(124,156,255,.42)', 'rgba(183,148,255,.26)', 'rgba(94,231,223,.2)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <LinearGradient colors={['#a78bfa', '#6d7dff', '#38d6e8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 54, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)' }}>
              <LinearGradient colors={['rgba(255,255,255,.3)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 24, borderRadius: 15 }} />
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v3M16 3v3" /><Path d="M8 17v-3M12 17v-5M16 17v-2" strokeWidth={2.4} /></Svg>
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <View style={{ alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(143,233,226,.18)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)' }}><Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>{s.partial ? 'MONTH SO FAR' : 'MONTHLY REPORT'}</Text></View>
              <Text style={{ color: '#c4b8ff', fontSize: 27, fontWeight: '900', marginTop: 5 }}>{s.label}</Text>
            </View>
          </View>
          <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 13, lineHeight: 18, marginTop: 12 }}>{s.partial ? 'Up to ' + s.upto + ' ' + s.name.slice(0, 3) + ': ' + s.upto + ' of ' + s.daysIn + ' days. Numbers will change as the month goes on.' : 'A look back at your whole month, ' + s.daysIn + ' days.'}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 12 }}>
            {s.score !== null ? <Ring score={s.score} /> : null}
            <View style={{ flex: 1 }}>
              <Mini t={s.partial ? 'MONTH SCORE SO FAR' : 'MONTH SCORE'} />
              <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', lineHeight: 24, marginTop: 3 }}>{s.score !== null ? grade : 'Not enough data yet'}</Text>
              {diff !== null && diff !== 0 ? (
                <View style={{ alignSelf: 'flex-start', marginTop: 7, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 99, backgroundColor: diff > 0 ? 'rgba(125,240,198,.18)' : 'rgba(255,143,171,.18)' }}>
                  <Text style={{ color: diff > 0 ? GOOD : BAD, fontSize: 11, fontWeight: '800' }}>{(diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff) + (Math.abs(diff) === 1 ? ' point' : ' points') + ' vs ' + s.cmpLabel}</Text>
                </View>
              ) : null}
            </View>
          </View>
          {s.parts.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {s.parts.map((x) => (
                <View key={x.k} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)' }}>
                  <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>{x.l + ' ' + x.v}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {s.scoreNote ? <Text style={{ color: SMALL, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{s.scoreNote}</Text> : null}
          <Text style={{ color: 'rgba(255,255,255,.9)', fontSize: 13, lineHeight: 20, marginTop: 14 }}>{s.story}</Text>
          {s.coverage.length ? (
            <Card>
              <Mini t="WHAT THIS REPORT IS BASED ON" />
              {s.coverage.map((x, k) => (
                <View key={x.l} style={{ paddingVertical: 9, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)', marginTop: k ? 0 : 6 }}>
                  <Text style={{ color: DIM, fontSize: 12, lineHeight: 16 }}>{x.l}</Text>
                  <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18, marginTop: 3 }}>{x.v}</Text>
                </View>
              ))}
              {s.notes.map((x, k) => <Text key={k} style={{ color: SMALL, fontSize: 11, lineHeight: 15, marginTop: 6 }}>{x}</Text>)}
            </Card>
          ) : null}
          {s.daily.length ? <Strip daily={s.daily} spendOnly={s.spendOnly} /> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}><Text style={{ color: SMALL, fontSize: 10.5 }}>1</Text><Text style={{ color: SMALL, fontSize: 10.5 }}>Health score each day{s.spendOnly.length ? ' · amber: spending only' : ''}</Text><Text style={{ color: SMALL, fontSize: 10.5 }}>{s.upto}</Text></View>
        </Glass>
      </Rise>

      {/* 2. Achievements */}
      <Rise i={n++}>
        <Part t="What went well" sub={gc ? 'Your goals from ' + s.prevName + ', and what stood out in the data.' : 'What stood out in the data you logged.'}>
          {gc ? (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Mini t={'GOALS FROM ' + s.prevName.toUpperCase()} />
                <Text style={{ color: gDone === gc.items.length ? GOOD : '#fff', fontSize: 12.5, fontWeight: '800' }}>{gDone + ' of ' + gc.items.length + (gc.final ? ' reached' : ' on track so far')}</Text>
              </View>
              {gc.items.map((g, k) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 10, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)', marginTop: k ? 0 : 8 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: g.done ? 'rgba(125,240,198,.2)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: g.done ? GOOD : 'rgba(255,255,255,.2)' }}><Text style={{ color: g.done ? GOOD : DIM, fontSize: 12, fontWeight: '800' }}>{g.done ? '✓' : gc.final ? '✗' : '…'}</Text></View>
                  <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 12.5, lineHeight: 17 }}>{g.text}</Text><Text style={{ color: g.done ? GOOD : DIM, fontSize: 11.5, marginTop: 2 }}>{(gc.final ? 'Result: ' : 'So far: ') + g.got}</Text></View>
                </View>
              ))}
            </Card>
          ) : null}
          <Head t="Highlights" c={GOOD} /><Items items={s.wins} c={GOOD} ic="✓" />
          {s.awards.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 14 }}>
              {s.awards.map((a) => (
                <View key={a.t} style={{ width: '48.5%', padding: 13, borderRadius: 20, backgroundColor: 'rgba(255,210,122,.1)', borderWidth: 1, borderColor: 'rgba(255,210,122,.28)' }}>
                  <Text style={{ fontSize: 22 }}>{a.e}</Text>
                  <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800', marginTop: 6 }}>{a.t}</Text>
                  <Text style={{ color: DIM, fontSize: 11.5, marginTop: 2, lineHeight: 15 }}>{a.s}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Part>
      </Rise>

      {/* 3. To improve */}
      <Rise i={n++}>
        <Part t="What to improve" sub="Only what the data you logged shows.">
          <View style={{ marginTop: 14 }}><Items items={s.improve} c="#ffc46b" ic="!" /></View>
        </Part>
      </Rise>

      {/* 4. Money */}
      {hasMoney ? (
        <Rise i={n++}>
          <Part t="Money" sub={'What came in and went out, bills paid and still to pay, and where you stood. Changes are against ' + s.cmpLabel + '.'}>
            {money ? <Section s={money} sum={s} /> : null}
            {s.budgets.length ? <Card><Mini t={s.partial ? 'SPENDING LIMITS' : 'SPENDING LIMITS (YOUR CURRENT LIMITS)'} />{s.budgets.map((b) => <Bar key={b.l} l={b.l} left={b.p > 100 ? 'Over by ' + Math.round(b.spent - b.limit).toLocaleString() : b.p + '% of ' + Math.round(b.limit).toLocaleString()} p={b.p} c="#ffc46b" over={b.p > 100} />)}</Card> : null}
            {s.debtList.length ? <Card><Mini t="LOANS AND DEBTS" />{s.debtList.map((d) => <Bar key={d.l} l={d.l} left={d.p + '% paid · ' + Math.round(d.left).toLocaleString() + ' left'} p={d.p} c="#7c9cff" />)}</Card> : null}
            {s.savings.length ? <Card><Mini t="SAVINGS GOALS" />{s.savings.map((g) => <Bar key={g.l} l={g.l} left={Math.round(g.saved).toLocaleString() + (g.target > 0 ? ' of ' + Math.round(g.target).toLocaleString() : '') + (g.added > 0 ? ' · +' + Math.round(g.added).toLocaleString() + ' this month' : '')} p={g.p} c={GOOD} />)}</Card> : null}
            {accounts ? <Section s={accounts} sum={s} /> : null}
            {accounts ? <Text style={{ color: SMALL, fontSize: 11, lineHeight: 15, marginTop: 8, marginHorizontal: 4 }}>Net position uses the same rule as Net worth in My Accounts: money in your accounts, less what you owe.</Text> : null}
          </Part>
        </Rise>
      ) : null}

      {/* 5. Health */}
      {health ? (
        <Rise i={n++}>
          <Part t="Health" sub={'Steps, water, sleep and mood on the days you logged. Changes are against ' + s.cmpLabel + '.'}>
            {s.tiles.length ? <View style={{ marginTop: 14 }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginBottom: 2 }}>Daily averages</Text><Text style={{ color: DIM, fontSize: 11.5, lineHeight: 16, marginBottom: 10 }}>Each average uses only the days that measure was recorded. Days without it are not counted as zero.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>{s.tiles.map((t) => <Tile key={t.l} t={t} />)}</View></View> : null}
            <Section s={health} sum={s} />
            {s.best || s.worst ? (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                {s.best ? <DayCard title="BEST DAY" d={s.best} c={GOOD} /> : null}
                {s.worst ? <DayCard title="QUIETEST DAY" d={s.worst} c="#ffc46b" /> : null}
              </View>
            ) : null}
          </Part>
        </Rise>
      ) : null}

      {/* 6. Productivity */}
      {tasks || habits ? (
        <Rise i={n++}>
          <Part t="Productivity" sub="Planner tasks and events, and your own habits and workouts.">
            {tasks ? <Section s={tasks} sum={s} /> : null}
            {habits ? <Section s={habits} sum={s} /> : null}
          </Part>
        </Rise>
      ) : null}

      {/* 7. Life records */}
      {life.length ? (
        <Rise i={n++}>
          <Part t="Life records" sub={life.map((x) => x.title).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.'}>
            {life.map((x) => <Section key={x.k} s={x} sum={s} />)}
          </Part>
        </Rise>
      ) : null}

      {/* 8. Trends */}
      {moved ? (
        <Rise i={n++}>
          <Part t="Trends" sub="Block by block through the month, the last three months, and links in what you logged.">
            {s.weeks.length > 1 ? <Card><Mini t="BLOCKS OF 7 DAYS" /><Weeks w={s.weeks} rm={!!s.money} /></Card> : null}
            {s.trend.length ? <Card><Mini t="MONTH SCORE, LAST 3 MONTHS" /><Trend t={s.trend} />{s.partial ? <Text style={{ color: SMALL, fontSize: 10.5, marginTop: 8 }}>{s.name.slice(0, 3) + ' is so far; the months before are complete.'}</Text> : null}</Card> : null}
            {s.patterns.length ? <><Head t="Patterns we found" c="#c3b0ff" /><Items items={s.patterns} c="#c3b0ff" ic="🔍" /><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, lineHeight: 15, marginTop: 8, marginHorizontal: 4 }}>These are links in what you logged. They do not prove a cause.</Text></> : null}
          </Part>
        </Rise>
      ) : null}

      {/* 9. Advice and goals */}
      <Rise i={n++}>
        <Part t={s.partial ? 'The rest of the month' : 'Next month'} sub="Advice tied to what this report found, and goals the next report will check.">
          {s.advice.length ? <><Head t="Tips and advice" c="#c3b0ff" /><Items items={s.advice} c="#c3b0ff" ic="💡" /></> : null}
          <Head t={s.partial ? 'Goals for the rest of the month' : 'Goals for next month'} c="#8fe9e2" /><Items items={s.focus} c="#8fe9e2" ic="box" />
        </Part>
      </Rise>
      {busy ? <PlainWork label="Making your report…" /> : null}
      <Rise i={n++}>
        <Pressable onPress={share} accessibilityLabel="Save the report as a PDF" style={({ pressed }) => ({ marginTop: 28, borderRadius: 999, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }], opacity: busy ? 0.6 : 1 })}>
          <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 13, alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{busy ? 'Making your PDF...' : 'Save report as PDF'}</Text>{!pro ? <ProTag s={9} /> : null}</View>
          </LinearGradient>
        </Pressable>
      </Rise>
    </>
  );
}

export default function Monthly() {
  const router = useRouter(); const m = useMonths(); const [, setSeen] = useMonthSeen();
  const [tab, setTab] = useState<number | null>(null);
  const idx = tab ?? (m.last.hasData || !m.cur.hasData ? 0 : 1);
  useEffect(() => { if (m.last.hasData) setSeen(m.last.ym); }, [m.last.ym, m.last.hasData]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = idx === 0 ? m.last : m.cur;
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <LinearGradient colors={['#0a0f2c', '#1a1048', '#0c2b4d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <InsightsBg noStars />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon c={'#fff'} /></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Your month</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 5 }}>Your life at a glance, month by month</Text></View>
          </View>
          <View style={{ marginTop: 16 }}>
            <EqPills tabs={['Last month', 'This month so far']} index={idx} onChange={(i) => setTab(i)} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
          </View>
          <Body key={idx} s={s} />
          <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, lineHeight: 17, marginTop: 18, marginHorizontal: 4 }}>Worked out on this phone from what you logged, using only the modules you keep on. It is a personal record, not medical or financial advice.</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
