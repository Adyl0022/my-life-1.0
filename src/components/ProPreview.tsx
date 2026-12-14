import React from 'react';
import { View, Pressable, ScrollView, AccessibilityInfo, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop, Path, Line } from 'react-native-svg';
import { Holo } from './rewind/Holo';
import type { RwItem } from '../lib/rewind';
import { Text } from './Txt';
import { Blob } from './Bg';
import { LineIcon } from './LineIcon';
import { openPaywall, Shine } from './Paywall';
import { PER, usePrice } from '../lib/purchase';
import { TOP } from '../lib/layout';
import { useHidden } from '../lib/hidden';

// Locked Forecast and Finance Rewind (Google Play edition). Each page shows a made-up sample of what is inside,
// drawn with the real screen's colours, so a person can see what the subscription gives before paying.
// Nothing here is the person's data: labels only, with blank bars where numbers would be.

const GOLD = '#ffc46b', GREEN = '#7df0c6', TEAL = '#8fe9e2', PURP = '#b794ff', BLUE = '#7c9cff';
const STARS: [number, number, number, number][] = Array.from({ length: 26 }, (_, i) => [(i * 41 + 9) % 100, (i * 59 + 5) % 96, 0.6 + ((i * 7) % 5) / 10, 0.2 + ((i * 11) % 5) / 10]);

const Bar = ({ w, o = 0.24, h = 8 }: { w: number | string; o?: number; h?: number }) => <View style={{ height: h, width: w as any, borderRadius: h / 2, backgroundColor: 'rgba(255,255,255,' + o + ')' }} />;

function Card({ icon, c, title, sub, children }: { icon: string; c: string; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <View style={{ marginTop: 10, borderRadius: 20, padding: 13, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: c + '2e', borderWidth: 1, borderColor: c + '55' }}><LineIcon name={icon} c={c} size={18} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '800' }}>{title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 11.5, marginTop: 1 }}>{sub}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

function Tick({ on, t }: { on: boolean; t: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? GREEN : 'transparent', borderWidth: 1.5, borderColor: on ? GREEN : 'rgba(255,255,255,.45)' }}>{on ? <LineIcon name="check" c="#10261f" size={11} /> : null}</View>
      <Text style={{ color: on ? 'rgba(255,255,255,.65)' : '#fff', fontSize: 12, fontWeight: '600' }}>{t}</Text>
    </View>
  );
}

function Bottom({ list }: { list: string[] }) {
  const PRICE = usePrice();
  return (
    <>
      <View style={{ marginTop: 16, gap: 7 }}>
        {list.map((t) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9 }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, marginTop: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(125,240,198,.2)' }}><LineIcon name="check" c={GREEN} size={11} /></View>
            <Text style={{ flex: 1, color: 'rgba(255,255,255,.86)', fontSize: 13, lineHeight: 18 }}>{t}</Text>
          </View>
        ))}
      </View>
      <Pressable onPress={openPaywall} accessibilityRole="button" accessibilityLabel={'Subscribe, ' + PRICE + ' ' + PER} style={{ marginTop: 20, borderRadius: 999, overflow: 'hidden', shadowColor: PURP, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        <LinearGradient colors={[BLUE, PURP]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>Subscribe · {PRICE} {PER}</Text>
        </LinearGradient>
        <Shine />
      </Pressable>
      <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11.5, textAlign: 'center', marginTop: 10 }}>Sample only, not your data. Cancel anytime in Google Play.</Text>
    </>
  );
}

function Shell({ bg, blobs, badge, title, text, children }: { bg: [string, string, string]; blobs: [string, string]; badge: string; title: string; text: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: bg[0] }}>
      <LinearGradient colors={bg} locations={[0, 0.5, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={320} color={blobs[0]} style={{ right: -110, top: -30 }} />
      <Blob size={340} color={blobs[1]} style={{ left: -130, bottom: 60 }} />
      <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0 }}>
        {STARS.map((t, i) => <Circle key={i} cx={t[0] + '%'} cy={t[1] + '%'} r={t[2]} fill="#fff" opacity={t[3]} />)}
      </Svg>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 12 + TOP, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()} accessibilityLabel="Back" style={{ alignSelf: 'flex-start', paddingVertical: 8, paddingRight: 16 }}><Text style={{ color: TEAL, fontSize: 15, fontWeight: '700' }}>Back</Text></Pressable>
          <View style={{ alignItems: 'center', marginTop: 4 }}>
            <View style={{ paddingVertical: 4, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(183,148,255,.2)', borderWidth: 1, borderColor: 'rgba(183,148,255,.55)' }}><Text style={{ color: '#d8c8ff', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>{badge}</Text></View>
            <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 10, textAlign: 'center' }}>{title}</Text>
            <Text style={{ color: 'rgba(255,255,255,.74)', fontSize: 14, marginTop: 6, textAlign: 'center', lineHeight: 20, maxWidth: 320 }}>{text}</Text>
          </View>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// A smooth line through points (Catmull-Rom turned into curves), so the sample picture looks drawn, not jagged.
function smooth(pts: [number, number][]): string {
  let d = 'M' + pts[0][0] + ',' + pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0] + ',' + p2[1];
  }
  return d;
}
const CURVE: [number, number][] = [[30, 52], [70, 44], [110, 58], [150, 84], [185, 98], [225, 70], [262, 40], [290, 34]];
const LOW = CURVE[4];
const PINS: [number, string][] = [[30, 'Today'], [90, '1 week'], [150, '1 month'], [210, '3 months'], [270, '1 year']];

/** Locked Forecast: a picture of looking ahead in time, what it looks at, and a sample Gentle Day. */
export function ForecastUnlock() {
  const faith = useHidden().on('islamic'); // Faith shows only for people who use Islamic Hub
  const areas: [string, string, string, string][] = [
    ['wallet', GOLD, 'Money', 'Lowest point and goal slips'],
    ['pulse', PURP, 'Health', 'Sleep and rest, step by step'],
    ['checks', BLUE, 'Tasks', 'What may pile up'],
    ['motorcycle', '#ff9fbf', 'Vehicle', 'Service and running costs'],
    ['file', '#6fc3ff', 'Papers', 'Renewals coming up'],
    ...(faith ? [['moon', '#5fe0b5', 'Faith', 'Qadha, Quran and zakat'] as [string, string, string, string]] : []),
    ['swap', TEAL, 'Links between areas', 'How one affects another'],
  ];
  const d = smooth(CURVE);
  return (
    <Shell bg={['#1a1030', '#2a1747', '#3a1d3d']} blobs={['rgba(255,196,107,.32)', 'rgba(183,148,255,.3)']} badge="MY LIFE PRO" title="Forecast"
      text="See where your life is heading, up to a year ahead, and try a what-if to change it.">
      <View style={{ marginTop: 18, borderRadius: 24, padding: 14, paddingBottom: 12, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,196,107,.35)' }}>
        <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Life on a date</Text>
        <Text style={{ color: 'rgba(255,255,255,.66)', fontSize: 12, marginTop: 2 }}>Pick any day, see money, debt and tasks for it.</Text>
        <View style={{ marginTop: 20 }}>
          <Svg width="100%" height={118} viewBox="0 0 300 118" preserveAspectRatio="none">
            <Defs>
              <SvgGrad id="fcLine" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={TEAL} /><Stop offset="0.6" stopColor={PURP} /><Stop offset="1" stopColor={GOLD} /></SvgGrad>
              <SvgGrad id="fcFill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={PURP} stopOpacity={0.28} /><Stop offset="1" stopColor={PURP} stopOpacity={0} /></SvgGrad>
            </Defs>
            {PINS.map(([x]) => <Line key={x} x1={x} y1={10} x2={x} y2={108} stroke="rgba(255,255,255,.12)" strokeWidth={1} strokeDasharray="2 4" />)}
            <Path d={d + ' L290,108 L30,108 Z'} fill="url(#fcFill)" />
            <Path d={d} stroke="url(#fcLine)" strokeWidth={3} fill="none" strokeLinecap="round" />
            <Line x1={LOW[0]} y1={24} x2={LOW[0]} y2={LOW[1] - 9} stroke={GOLD} strokeOpacity={0.7} strokeWidth={1.2} strokeDasharray="3 3" />
            <Circle cx={30} cy={CURVE[0][1]} r={5} fill={TEAL} />
            <Circle cx={LOW[0]} cy={LOW[1]} r={10} fill="rgba(255,196,107,.22)" />
            <Circle cx={LOW[0]} cy={LOW[1]} r={5} fill={GOLD} />
          </Svg>
          <View pointerEvents="none" style={{ position: 'absolute', left: (LOW[0] / 300) * 100 + '%', top: 0, marginLeft: -44, width: 88, alignItems: 'center' }}>
            <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(255,196,107,.16)', borderWidth: 1, borderColor: 'rgba(255,196,107,.6)' }}><Text style={{ color: GOLD, fontSize: 10.5, fontWeight: '800' }}>Lowest point</Text></View>
          </View>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {PINS.map(([x, t], i) => <Text key={x} style={{ flex: 1, textAlign: 'center', color: i === 0 ? TEAL : 'rgba(255,255,255,.7)', fontSize: 11, fontWeight: i === 0 ? '800' : '600' }}>{t}</Text>)}
        </View>
      </View>

      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20 }}>What it looks at</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 9 }}>
        {areas.map(([icon, c, t, sub], i) => (
          <View key={t} style={{ width: areas.length % 2 === 1 && i === areas.length - 1 ? '100%' : '48.5%', borderRadius: 18, padding: 11, backgroundColor: c + '14', borderWidth: 1, borderColor: c + '40' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: c + '2e' }}><LineIcon name={icon} c={c} size={15} /></View>
              <Text style={{ flex: 1, color: '#fff', fontSize: 13, fontWeight: '800' }} numberOfLines={1}>{t}</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, lineHeight: 15, marginTop: 7 }}>{sub}</Text>
          </View>
        ))}
      </View>

      <Card icon="heart" c={GOLD} title="Gentle Day" sub="A few small things for today, nothing to fill in">
        <Tick on t="Drink a glass of water" /><Tick on t="Do one thing from your list" /><Tick on={false} t="Write one line" />
      </Card>
      <Bottom list={['Every forecast shows its working, step by step', 'Worked out on your phone from what you already saved']} />
    </Shell>
  );
}

/** Locked Finance Rewind: a sample of comparing two months, the six parts and the Future guess. */
const SAMPLE_ITEMS: RwItem[] = ([
  ['income', 'Income', 'up', [52, 55, 54, 58, 57, 62], 62, 57],
  ['spent', 'Spent', 'down', [40, 44, 41, 46, 43, 39], 39, 43],
  ['savings', 'Savings', 'up', [12, 11, 13, 12, 14, 18], 18, 14],
  ['categories', 'Categories', 'down', [8, 9, 8, 9, 8, 7], 7, 8],
  ['commitments', 'Commitments', 'down', [20, 20, 21, 20, 19, 19], 19, 20],
  ['accounts', 'Accounts', 'up', [30, 33, 35, 38, 41, 47], 47, 41],
] as const).map(([key, label, good, history, now, prev]) => ({ key, label, title: label, now, prev, good, share: null, history: [...history], rows: [] } as RwItem));

export function RewindUnlock() {
  const { width } = useWindowDimensions();
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {}); }, []);
  // The last 6 months up to this one, so the sample always shows real month names.
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const now = new Date(); const six = [5, 4, 3, 2, 1, 0].map((b) => MN[(now.getMonth() - b + 12) % 12]);
  const tiles: [string, string, boolean][] = [['Income', GREEN, true], ['Spent', '#ff8fab', false], ['Savings', GREEN, true], ['Categories', GOLD, false], ['Commitments', PURP, false], ['Accounts', TEAL, true]];
  return (
    <Shell bg={['#070b22', '#0e1346', '#0b2347']} blobs={['rgba(124,156,255,.35)', 'rgba(94,231,223,.22)']} badge="MY LIFE PRO" title="Finance Rewind"
      text="Compare any two months of your money, and see a careful guess of how this month may end. Your finance records stay free in My Finance.">
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 18 }}>
        {six.map((m, i) => (
          <View key={m} style={{ paddingVertical: 6, paddingHorizontal: 9, borderRadius: 12, backgroundColor: i === 5 ? BLUE : i === 4 ? 'rgba(183,148,255,.35)' : 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: i >= 4 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.12)' }}><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: i >= 4 ? '800' : '600' }}>{m}</Text></View>
        ))}
      </View>
      {/* The real Finance Rewind hologram, with made-up shapes and hidden amounts, so nothing here is the person's money. */}
      <View style={{ marginTop: 8 }}>
        <Holo w={Math.min(width - 40, 380)} items={SAMPLE_ITEMS} fmt={() => '••••'} onFront={() => {}} reduce={reduce} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {tiles.map(([t, c, up]) => (
          <View key={t} style={{ width: '31.5%', borderRadius: 14, padding: 9, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
            <Text style={{ color: c, fontSize: 10.5, fontWeight: '800' }}>{t.toUpperCase()}</Text>
            <View style={{ marginTop: 7 }}><Bar w="80%" o={0.3} h={9} /></View>
            <Text style={{ color: up ? GREEN : GOLD, fontSize: 11, fontWeight: '800', marginTop: 6 }}>{up ? '▲' : '▼'} vs {six[4]}</Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 12, borderRadius: 18, padding: 12, backgroundColor: 'rgba(183,148,255,.12)', borderWidth: 1, borderColor: 'rgba(183,148,255,.4)' }}>
        <Text style={{ color: '#e4d7ff', fontSize: 12.5, fontWeight: '800' }}>Future · End of {FULL[now.getMonth()]}</Text>
        {['Step 1 · Spent so far', 'Step 2 · Daily pace × days left', 'Step 3 · Bills still to come'].map((t) => (
          <View key={t} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}><Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 11.5 }}>{t}</Text><Bar w={52} o={0.28} /></View>
        ))}
      </View>
      <Bottom list={['Compare any two months: income, spending, savings, commitments and accounts', 'Six months of history for each, with the highest and lowest month', 'Future: a careful guess of how this month ends, with a likely range']} />
    </Shell>
  );
}
