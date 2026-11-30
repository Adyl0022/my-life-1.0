import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Glass } from './Glass';
import { HeadIcon } from './HabitIcons';
import { Toggle } from './Toggle';
import type { Watch, Sev } from '../lib/healthWatch';

const T = '#5ee7df'; const W = '#fff'; const DIM = 'rgba(255,255,255,.7)';
const AC: any = Animated.createAnimatedComponent(Circle);
const SC: Record<Sev, string> = { important: '#ff8fab', care: '#ffc46b', info: '#8fe9e2' };
const SN: Record<Sev, string> = { important: 'IMPORTANT', care: 'WATCH', info: 'NOTE' };
const SHOW = 3;

// The score ring fills slowly and the number counts up. It runs again whenever the score changes.
function Ring({ score, color }: { score: number | null; color: string }) {
  const v = useRef(new Animated.Value(0)).current; const pulse = useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  const SZ = 118, R = 48, C = 2 * Math.PI * R;
  useEffect(() => {
    const id = v.addListener(({ value }) => setN(Math.round(value * 100)));
    Animated.timing(v, { toValue: score == null ? 0 : score / 100, duration: 1600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [score]);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true })]));
    loop.start(); return () => loop.stop();
  }, []);
  return (
    <View style={{ width: SZ, height: SZ, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: SZ - 8, height: SZ - 8, borderRadius: SZ, backgroundColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.2] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.04] }) }] }} />
      <Svg width={SZ} height={SZ} viewBox={'0 0 ' + SZ + ' ' + SZ} style={{ position: 'absolute' }}>
        <Defs><SvgGrad id="hwg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor="#b794ff" /></SvgGrad></Defs>
        <Circle cx={SZ / 2} cy={SZ / 2} r={R} stroke="rgba(255,255,255,.14)" strokeWidth={10} fill="none" />
        <AC cx={SZ / 2} cy={SZ / 2} r={R} stroke="url(#hwg)" strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [C, 0] })} transform={'rotate(-90 ' + SZ / 2 + ' ' + SZ / 2 + ')'} />
      </Svg>
      <Text style={{ color: W, fontSize: score == null ? 15 : 30, fontWeight: '800' }}>{score == null ? 'No data' : n}</Text>
      {score == null ? null : <Text style={{ color: DIM, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: -2 }}>OUT OF 100</Text>}
    </View>
  );
}

function Bar({ label, v, color, delay }: { label: string; v: number | null; color: string; delay: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: v == null ? 0 : v / 100, duration: 1300, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [v]);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: DIM, fontSize: 11, fontWeight: '700' }}>{label}</Text><Text style={{ color: W, fontSize: 11, fontWeight: '800' }}>{v == null ? '-' : v + '%'}</Text></View>
      <View style={{ height: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 5, overflow: 'hidden' }}>
        <Animated.View style={{ height: 7, borderRadius: 999, backgroundColor: color, width: a.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
      </View>
    </View>
  );
}

// New items fade and slide in slowly, so opening the list never feels sudden.
function Soft({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 650, easing: Easing.out(Easing.ease), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}

export function HealthInsightsCard({ hw, remOn, onRem, onToday, onPlanner }: { hw: Watch; remOn: boolean; onRem: () => void; onToday: () => void; onPlanner: () => void }) {
  const [open, setOpen] = useState(''); const [all, setAll] = useState(false);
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <HeadIcon k="rheart" />
        <View style={{ flex: 1 }}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Health Insights</Text>
          <Text style={{ color: DIM, fontSize: 12 }}>Last 7 days · sleep, work, heart, money and habits</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
        <Ring score={hw.score} color={hw.enough ? LC : 'rgba(255,255,255,.4)'} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: hw.enough ? LC : W, fontSize: 16, fontWeight: '800' }}>{hw.head}</Text>
          <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>{hw.line}</Text>
          {hw.enough && hw.modes ? <Text style={{ color: DIM, fontSize: 11.5, marginTop: 6 }}>{'This week: ' + hw.modes}</Text> : null}
        </View>
      </View>
      {hw.enough ? <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
        <Bar label="Sleep" v={hw.sub.sleep} color="#b794ff" delay={0} />
        <Bar label="Body" v={hw.sub.body} color="#5ee7df" delay={150} />
        <Bar label="Mind" v={hw.sub.mind} color="#ffc46b" delay={300} />
      </View> : null}
      {hw.enough && hw.outlook.length ? (
        <View style={{ marginTop: 14, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
          <Text style={{ color: T, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>NEXT 3 DAYS · IF YOU CARRY ON</Text>
          {hw.outlook.map((o) => (
            <View key={o.id} style={{ marginTop: 9 }}>
              <Text style={{ color: SC[o.sev], fontSize: 13.5, fontWeight: '800', lineHeight: 19 }}>{o.title}</Text>
              <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{o.body}</Text>
            </View>
          ))}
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
