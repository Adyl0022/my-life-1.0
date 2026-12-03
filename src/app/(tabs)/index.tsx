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

export default function Home() {
  const router = useRouter();
  const hid = useHidden(); const mord = useModOrder();
  const name = useName();
  const [hd] = useStored<HData>('ml_habit', HEMPTY); const ht = getDay(hd, 0); const hcg = cupsGoal(hd);
  const go = (k: string) => { const r = ({ Planner: '/planner', Islamic: '/islamic', Finance: '/finance', Record: '/record', Habit: '/habit', Family: '/family', Documents: '/documents' } as Record<string, string>)[k]; if (r) router.push(r as any); };
  const usage = useUsage(16);
  const mins = Math.floor(usage.today.sec / 60);
  const now = new Date();
  const [force, setForce] = React.useState(-1);
  const [sm, setSm] = React.useState(false); const [qr, setQr] = React.useState(false); const [toast, setToast] = React.useState('');
  const insets = useSafeAreaInsets();
  // Documents never joins the grid of small cards. It sits beside Habit & Health in the bottom row, so the Dashboard keeps its shape.
  const docOn = hid.on('documents'); const habOn = hid.on('habit'); const half = docOn && habOn;
  // Beside Documents, Habit & Health is the same size and shape: picture on top, name and today's numbers below.
  const habitHalf = habOn && half ? (
    <Pressable onPress={() => go('Habit')} accessibilityLabel="Open Habit and Health" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <Halo k="Habit" />
      <Glass style={{ height: 132 }}>
        <LinearGradient colors={['rgba(183,148,255,.55)', 'rgba(94,231,223,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
        <View pointerEvents="none" style={{ height: 62, marginTop: 6 }}>{HabitBanner()}</View>
        <View style={{ flex: 1, paddingHorizontal: 11, justifyContent: 'center', gap: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '700' }}>Habit & Health</Text>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k="Habit" /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {[['💧', ht.cups + '/' + hcg], ['🌙', ht.sleep > 0 ? ht.sleep.toFixed(1) + 'h' : '–'], ['👟', ht.steps > 0 ? (ht.steps >= 1000 ? (ht.steps / 1000).toFixed(1) + 'k' : String(ht.steps)) : '–']].map((x) => (
              <View key={x[0]} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.25)' }}>
                <Text style={{ fontSize: 9.5 }}>{x[0]}</Text><Text numberOfLines={1} style={{ color: '#fff', fontSize: 10.5, fontWeight: '700' }}>{x[1]}</Text>
              </View>))}
          </View>
        </View>
      </Glass>
    </Pressable>
  ) : null;
  const habitCard = (habOn ? <Pressable onPress={() => go('Habit')} style={({ pressed }) => ({ flex: half ? 1.45 : 1, marginTop: 0, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <Halo k="Habit" />
              <Glass style={{ height: 132 }}>
                <LinearGradient colors={['rgba(183,148,255,.55)', 'rgba(94,231,223,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
                {half ? null : <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: 0, bottom: 0, width: '36%' }}>{HabitBanner()}</View>}
                <View style={{ flex: 1, width: half ? '100%' : '62%', paddingLeft: half ? 14 : 20, paddingVertical: 16, justifyContent: 'space-between' }}>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k="Habit" /></View>
                      <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>Habit & Health</Text>
                    </View>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 8 }}>Mood · Sleep · Water · Goals</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: half ? 4 : 5 }}>
                    {[['💧', ht.cups + '/' + hcg], ['🌙', ht.sleep > 0 ? ht.sleep.toFixed(1) + 'h' : '–'], ['👟', ht.steps > 0 ? ht.steps.toLocaleString('en-MY') : '–']].map((x) => (
                      <View key={x[0]} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.25)' }}>
                        <Text style={{ fontSize: 11 }}>{x[0]}</Text><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>{x[1]}</Text>
                      </View>))}
                  </View>
                </View>
              </Glass>
            </Pressable> : null);
  const docCard = docOn ? (
    <Pressable onPress={() => go('Documents')} accessibilityLabel="Open My Documents" style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <Halo k="Documents" />
      <Glass style={{ height: 132 }}>
        <LinearGradient colors={['rgba(86,176,255,.55)', 'rgba(94,231,223,.3)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
        <View pointerEvents="none" style={{ height: 78, marginTop: 4 }}>{DocumentsArt()}</View>
        <View style={{ flex: 1, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>My Documents</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: 'rgba(255,255,255,.72)', fontSize: 11 }}>Papers · Expiry</Text>
          </View>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><ChipIcon k="Documents" /></View>
        </View>
      </Glass>
    </Pressable>
  ) : null;
  const habitBanner = habitCard || docCard ? <View style={{ flexDirection: 'row', gap: 10 }}>{half ? habitHalf : habitCard}{docCard}</View> : null;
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
              <Text style={{ fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,.88)' }}>Good {period} · {DAYS[now.getDay()]}, {now.getDate()} {MON[now.getMonth()]} {now.getFullYear()}</Text>
              <Text style={{ marginTop: 5, fontSize: 21, fontWeight: '800', color: '#fff', letterSpacing: -0.3 }}>{name ? 'Hi ' + name + ',' : 'Hi,'}</Text>
              <Text style={{ marginTop: 2, fontSize: 13, color: 'rgba(255,255,255,.88)' }}>{LINES[(now.getDate() - 1) % 31]}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
              <Pressable onPress={() => router.push('/assistant')} accessibilityLabel="Ask My Life assistant"><Orb size={42} /></Pressable>
              <Pressable onPress={() => setSm(true)} accessibilityLabel="Search or quick reminder">
              <Glass radius={14} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <View><Svg width={20} height={20} viewBox="0 0 24 24"><Circle cx={11} cy={11} r={7} stroke="#fff" strokeWidth={1.8} fill="none" /><Path d="M20 20l-4-4" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" /></Svg></View>
              </Glass>
              <View pointerEvents="none" style={{ position: 'absolute', right: -5, top: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffc46b', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Bell c="#5a3300" z={11} /></View>
              </Pressable>
            </View>
          </View>
          <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flexShrink: 1, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: '#d9fff9' }}>YOUR LIFE, ALL IN ONE PLACE</Text>
            <LinearGradient colors={['rgba(143,233,226,.6)', 'rgba(143,233,226,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, height: 1, minWidth: 6 }} />
            <Pressable onPress={() => setForce(force === 3 ? -1 : force < 0 ? 0 : force + 1)} accessibilityLabel="Preview time of day" style={{ borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', flexShrink: 0, backgroundColor: 'rgba(255,255,255,.14)', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999 }}>
              <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '700', letterSpacing: 0.3 }}>{period}{force >= 0 ? '' : ' · auto'}</Text>
            </Pressable>
          </View>
          <View style={{ flex: 1, gap: 10, marginTop: 10 + UP, justifyContent: 'center' }}>
            {mord.habitTop ? habitBanner : null}
            {(() => { const L = mord.order.map((k) => CARDS.find((c) => c.k.toLowerCase() === k)!).filter((c) => c && c.k !== 'Documents' && hid.on(c.k.toLowerCase() as any)); const R: typeof L[] = []; for (let i = 0; i < L.length; i += 2) R.push(L.slice(i, i + 2)); return R; })().map((row, ri) => (
              <View key={ri} style={{ flex: 1, flexDirection: 'row', gap: 10, minHeight: 100, maxHeight: 236 }}>
            {row.map((c) => (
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
              </Pressable>
            ))}
              </View>
            ))}
            {!mord.habitTop ? habitBanner : null}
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
