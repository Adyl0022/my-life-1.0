import React from 'react';
import { PageIn } from '../../components/PageIn';
import { View, Platform, ScrollView, Animated, Easing } from 'react-native';
import { Pressable } from '../../components/Press';
import { Text } from '../../components/Txt';
import Svg, { Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Bg, Blob } from '../../components/Bg';
import { Glass } from '../../components/Glass';
import { useHidden, useModOrder } from '../../lib/hidden';
import { ProTag } from '../../components/Paywall';
import { usePro } from '../../lib/pro';
import { PlannerArt, IslamicArt, FinanceArt, RecordArt, DocumentsArt, HabitArt, HabitBanner, FamilyArt, ChipIcon, CARDS } from '../../components/dashArt';
import { SkyArt } from '../../components/SkyArt';
import { Orb, OrbSvg } from '../../components/Orb';
import { useUsage } from '../../lib/usage';
import { DashCard } from '../../components/DashCard';
import { QuickRemind, SearchMenu, Bell } from '../../components/QuickRemind';
import { Toast } from '../../components/Ui';
import { useName, useStored } from '../../lib/store';
import { HData, HEMPTY, getDay, cupsGoal } from '../../lib/habit';
import { THEMES, LINES, periodOf } from '../../lib/theme';
import { TOP } from '../../lib/layout';
import { useReduceMotion } from '../../components/artMotion';
import { numLoc } from '../../lib/numLoc';

const HALO: Record<string, string> = { Planner: '124,156,255', Islamic: '52,211,153', Finance: '255,196,107', Record: '255,143,171', Habit: '183,148,255', Family: '94,231,223', Documents: '86,176,255' };
const Halo = ({ k }: { k: string }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => <View key={i} style={{ position: 'absolute', left: -i * 2.2, right: -i * 2.2, top: -i * 1.4 + 2, bottom: -i * 3.2, borderRadius: 24 + i * 2.4, backgroundColor: 'rgba(' + HALO[k] + ',0.017)' }} />)}
  </View>
);
const ARTS: Record<string, () => React.ReactElement> = { Planner: PlannerArt, Islamic: IslamicArt, Finance: FinanceArt, Record: RecordArt, Habit: HabitArt, Family: FamilyArt, Documents: DocumentsArt };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function Drift({ dur, delay = 0, children }: { dur: number; delay?: number; children: React.ReactNode }) {
  const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: dur / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: dur / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true })]));
    a.start(); return () => a.stop();
  }, [v, dur, delay]);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '24deg'] }) }] }}>{children}</Animated.View>;
}

// The greeting comes in one piece at a time: each part fades up slowly, one after the other, so the page never appears all at once.
function Rise({ delay = 0, dy = 16, scale = 1, dur = 950, soft = false, from = 0, children, style }: { from?: number; soft?: boolean; delay?: number; dy?: number; dur?: number; scale?: number; children: React.ReactNode; style?: any }) {
  const calm = useReduceMotion();
  const v = React.useRef(new Animated.Value(calm ? 1 : 0)).current;
  React.useEffect(() => { if (calm) return; const a = Animated.timing(v, { toValue: 1, duration: dur, delay, easing: soft ? Easing.inOut(Easing.sin) : Easing.out(Easing.cubic), useNativeDriver: true }); a.start(); return () => a.stop(); }, []);
  return <Animated.View style={[style, { opacity: from ? v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) : v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) }] }]}>{children}</Animated.View>;
}

export default function Home() {
  const router = useRouter();
  const hid = useHidden(); const mord = useModOrder();
  const name = useName();
  const pro = usePro();
  const [hd] = useStored<HData>('ml_habit', HEMPTY); const ht = getDay(hd, 0); const hcg = cupsGoal(hd);
  // The Documents screen is loaded quietly in the background, so opening it from here is quick and smooth.
  React.useEffect(() => {
    const t1 = setTimeout(() => { try { require('../documents'); } catch (e) {} }, 3000);
    const t2 = setTimeout(() => { try { require('../record'); } catch (e) {} }, 3600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const go = (k: string) => { const r = ({ Planner: '/planner', Islamic: '/islamic', Finance: '/finance', Record: '/record', Habit: '/habit', Family: '/family', Documents: '/documents' } as Record<string, string>)[k]; if (r) router.push(r as any); };
  const usage = useUsage(16);
  const mins = Math.floor(usage.today.sec / 60);
  const now = new Date();
  const [force, setForce] = React.useState(-1);
  const [sm, setSm] = React.useState(false); const [qr, setQr] = React.useState(false); const [toast, setToast] = React.useState('');
  const insets = useSafeAreaInsets();
  // Documents never joins the grid of small cards. It sits beside Habit & Health in the bottom row, so the Dashboard keeps its shape.
  const docOn = hid.on('documents'); const habOn = hid.on('habit');
  // Beside each other, Habit & Health and My Documents are built exactly like the four cards above: picture, then a footer with name, short line and icon.
  const tile = (k: 'Habit' | 'Documents', title: string, sub: string, art: React.ReactElement) => {
    const c = CARDS.find((x) => x.k === k)!;
    return (
      <Pressable key={k} onPress={() => go(k)} accessibilityLabel={'Open ' + title} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
        <Halo k={k} />
        <Glass style={{ flex: 1 }}>
          <LinearGradient colors={[c.c1, c.c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>{art}</LinearGradient>
          <View style={{ height: 42, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{title}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: 'rgba(255,255,255,.72)', fontSize: 11, marginTop: 0 }}>{sub}</Text>
            </View>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k={k} /></View>
          </View>
        </Glass>
      </Pressable>
    );
  };
  const habitHalf0 = habOn ? tile('Habit', 'Habit & Health', 'Mood · Sleep · Water', <View pointerEvents="none" style={{ flex: 1, paddingVertical: 4 }}>{HabitBanner()}</View>) : null;
  // When Habit & Health sits alone on the last row it is long, and it gets its original long design: title and today's numbers on the left, the picture on the right.
  const habitWide = habOn ? (
    <Pressable key="Habit" onPress={() => go('Habit')} accessibilityLabel="Open Habit and Health" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Halo k="Habit" />
      <Glass style={{ flex: 1 }}>
        <LinearGradient colors={['rgba(183,148,255,.55)', 'rgba(94,231,223,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: 0, bottom: 0, width: '36%' }}>{HabitBanner()}</View>
        <View style={{ flex: 1, width: '62%', paddingLeft: 20, paddingVertical: 16, justifyContent: 'space-between' }}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k="Habit" /></View>
              <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>Habit & Health</Text>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 8 }}>Mood · Sleep · Water · Goals</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {[['💧', ht.cups + '/' + hcg], ['🌙', ht.sleep > 0 ? ht.sleep.toFixed(1) + 'h' : '–'], ['👟', ht.steps > 0 ? ht.steps.toLocaleString(numLoc()) : '–']].map((x) => (
              <View key={x[0]} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.25)' }}>
                <Text style={{ fontSize: 11 }}>{x[0]}</Text><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>{x[1]}</Text>
              </View>))}
          </View>
        </View>
      </Glass>
    </Pressable>
  ) : null;
  // The long card for any module: name, icon and short tags on the left, the picture in its own rounded panel on the right.
  const wideCard = (c: typeof CARDS[number]) => {
    const title = c.k === 'Documents' ? 'My Documents' : c.title;
    const sub = c.k === 'Documents' ? 'Papers · Cards · Expiry' : c.sub;
    return (
      <Pressable key={c.k} onPress={() => go(c.k)} accessibilityLabel={'Open ' + title} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <Halo k={c.k} />
        <Glass style={{ flex: 1 }}>
          <LinearGradient colors={[c.c1, c.c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
          <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 10, bottom: 10, width: '42%', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)' }}>
            <LinearGradient colors={[c.c1, c.c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>{ARTS[c.k]()}</LinearGradient>
          </View>
          <View style={{ flex: 1, width: '57%', paddingLeft: 16, paddingVertical: 10, justifyContent: 'space-between' }}>
            <View>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k={c.k} /></View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.2, marginTop: 5 }}>{title}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'nowrap', gap: 4, marginTop: 4 }}>
              {sub.split(' · ').map((x) => (
                <View key={x} style={{ flexShrink: 1, paddingVertical: 3, paddingHorizontal: 7, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.25)' }}><Text numberOfLines={1} style={{ color: '#fff', fontSize: 10.5, fontWeight: '700' }}>{x}</Text></View>))}
            </View>
          </View>
        </Glass>
      </Pressable>
    );
  };
  const docCard = docOn ? tile('Documents', 'My Documents', 'Papers · Expiry', DocumentsArt()) : null;
  const HEAD = insets.top > 0 ? insets.top + 30 : 56;
  const UP = Platform.OS === 'web' ? 12 : 0; // web (iPhone) only: lift the header a little away from the cards
  const NAMES = ['Morning', 'Afternoon', 'Evening', 'Night'] as const;
  const period = force >= 0 ? NAMES[force] : periodOf(now);
  const t = THEMES[period];
  return (
    <Bg period={period}>
      <Blob size={320} color={t.a} style={{ left: -90, top: -60, opacity: 0.6 }} />
      <Blob size={340} color={t.b} style={{ right: -110, top: 420, opacity: 0.4 }} />
      <Blob size={260} color={t.c} style={{ left: -40, top: 520, opacity: 0.4 }} />
      <SkyArt period={period} offset={HEAD - 56} />
      <Drift dur={11000}><View style={{ position: 'absolute', left: 18, top: 214, width: 74, height: 74, borderRadius: 37, borderWidth: 2, borderColor: 'rgba(255,255,255,.32)' }} /></Drift>
      <Drift dur={13000} delay={1500}><LinearGradient colors={['rgba(255,255,255,.35)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 316, top: 262, width: 58, height: 58, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.3)' }} /></Drift>
      <Drift dur={15000} delay={3000}><LinearGradient colors={['rgba(255,255,255,.28)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: 150, top: 300, width: 88, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)' }} /></Drift>
      <PageIn i={0}>
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
        <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: HEAD - UP, paddingBottom: 104 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Rise delay={80}><Text style={{ fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,.88)' }}>Good {period} · {DAYS[now.getDay()]}, {now.getDate()} {MON[now.getMonth()]} {now.getFullYear()}</Text></Rise>
              <Rise delay={260} dy={20}><Text style={{ marginTop: 5, fontSize: 21, fontWeight: '800', color: '#fff', letterSpacing: -0.3 }}>{name ? 'Hi ' + name + ',' : 'Hi,'}</Text></Rise>
              <Rise delay={460}><Text style={{ marginTop: 2, fontSize: 13, color: 'rgba(255,255,255,.88)' }}>{LINES[(now.getDate() - 1) % 31]}</Text></Rise>
            </View>
            <Rise delay={340} dy={0} scale={0.85} style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
              <Pressable onPress={() => router.push('/assistant')} accessibilityLabel="Ask My Life assistant"><Orb size={42} /></Pressable>
              <Pressable onPress={() => setSm(true)} accessibilityLabel="Search or quick reminder">
              <Glass radius={14} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <View><Svg width={20} height={20} viewBox="0 0 24 24"><Circle cx={11} cy={11} r={7} stroke="#fff" strokeWidth={1.8} fill="none" /><Path d="M20 20l-4-4" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" /></Svg></View>
              </Glass>
              <View pointerEvents="none" style={{ position: 'absolute', right: -5, top: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffc46b', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Bell c="#5a3300" z={11} /></View>
              </Pressable>
            </Rise>
          </View>
          <Rise delay={620} dy={10} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flexShrink: 1, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: '#d9fff9' }}>YOUR LIFE, ALL IN ONE PLACE</Text>
            <LinearGradient colors={['rgba(143,233,226,.6)', 'rgba(143,233,226,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, height: 1, minWidth: 6 }} />
            <Pressable onPress={() => setForce(force === 3 ? -1 : force < 0 ? 0 : force + 1)} accessibilityLabel="Preview time of day" style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', flexShrink: 0, backgroundColor: 'rgba(255,255,255,.14)', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999 }}>
              <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3 }}>{period}{force >= 0 ? '' : ' · auto'}</Text>
            </Pressable>
          </Rise>
          <View style={{ flex: 1, gap: 10, marginTop: 10 + UP, justifyContent: 'center' }}>
            {(() => {
              const gridCard = (c: typeof CARDS[number]) => (
              <Pressable key={c.k} onPress={() => go(c.k)} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                <Halo k={c.k} />
                <Glass style={{ flex: 1 }}>
                  <LinearGradient colors={[c.c1, c.c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
                    {ARTS[c.k]()}
                  </LinearGradient>
                  <View style={{ height: 42, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{c.title}</Text>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: 'rgba(255,255,255,.72)', fontSize: 11, marginTop: 0 }}>{c.sub}</Text>
                    </View>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k={c.k} /></View>
                  </View>
                </Glass>
                {c.k === 'Family' && !pro ? <View pointerEvents="none" style={{ position: 'absolute', top: 9, right: 9 }}><ProTag s={9.5} /></View> : null}
              </Pressable>
              );
              const keys = mord.habitTop ? ['Habit', 'Documents', ...mord.order] : [...mord.order, 'Habit', 'Documents'];
              const live = keys.filter((k) => k === 'Habit' ? habOn : k === 'Documents' ? docOn : (() => { const c = CARDS.find((x) => x.k.toLowerCase() === k); return !!c && hid.on(c.k.toLowerCase() as any); })());
              // When the last card sits alone on its row it becomes a long card, built like the long Habit & Health card.
              const lastKey = live[live.length - 1];
              const alone = live.length % 2 === 1;
              const L = keys.map((k) => {
                const isLast = alone && k === lastKey;
                if (k === 'Habit') return habOn ? (isLast ? habitWide : habitHalf0) : null;
                if (k === 'Documents') return docOn ? (isLast ? wideCard(CARDS.find((x) => x.k === 'Documents')!) : docCard) : null;
                const c = CARDS.find((x) => x.k.toLowerCase() === k);
                return c && hid.on(c.k.toLowerCase() as any) ? (isLast ? wideCard(c) : gridCard(c)) : null;
              }).filter(Boolean) as React.ReactElement[];
              const R: React.ReactElement[][] = []; for (let i = 0; i < L.length; i += 2) R.push(L.slice(i, i + 2));
              return R.map((row, ri) => <Rise key={ri} soft from={0.4} delay={120} dy={10} scale={0.985} dur={800} style={{ flex: 1, flexDirection: 'row', gap: 10, minHeight: 84, maxHeight: 236 }}>{row}</Rise>);
            })()}
          </View>
          <DashCard mins={mins} opens={usage.today.opens} series={usage.series} />
        </View>
      </SafeAreaView>
      </PageIn>
      {sm && <SearchMenu top={HEAD - UP + 48} onClose={() => setSm(false)} onSearch={() => { setSm(false); router.push('/search'); }} onRemind={() => { setSm(false); setQr(true); }} />}
      {qr && <QuickRemind onClose={() => setQr(false)} onDone={(m) => { setToast(m); setTimeout(() => setToast(''), 2200); }} />}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 96, height: 90 }}><Toast t={toast} /></View>
    </Bg>
  );
}
