import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, Easing, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { GP, W } from './Ui';
import { StillBg, Pat } from './RecordHubUi';
import { useSession } from '../lib/auth';
import { useLicense } from '../lib/license';
import { OB_CARDS, ObPick, finishOnboarding, maybeNew, shouldShow } from '../lib/onboarding';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.74)';

// One simple drawn icon for each choice, in the same thin line style as the Dashboard.
function Ico({ k, c }: { k: ObPick; c: string }) {
  const p: any = { stroke: c, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {k === 'planner' && <><Rect x={3.5} y={5} width={17} height={15.5} rx={3} {...p} /><Path d="M8 3v4M16 3v4M3.5 10.5h17M8.5 15l2.2 2.2L15.5 13" {...p} /></>}
      {k === 'finance' && <><Path d="M3.5 7.5a2 2 0 0 1 2-2h12v3" {...p} /><Path d="M3.5 7.5v10.5a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9.5a1 1 0 0 0-1-1h-13a2 2 0 0 1-2-1" {...p} /><Circle cx={16} cy={14} r={1.3} {...p} /></>}
      {k === 'habit' && <><Path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" {...p} /><Path d="M7.5 12.5h2.2l1.3-2.5 2 4.5 1.2-2h2.3" {...p} /></>}
      {k === 'documents' && <><Path d="M7 3h7l4 4v14H7z" {...p} /><Path d="M14 3v4h4M9.8 12h5.4M9.8 15.5h5.4" {...p} /></>}
      {k === 'islamic' && <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" {...p} />}
      {k === 'all' && <><Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" {...p} /><Path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" {...p} /></>}
    </Svg>
  );
}

// A choice card: two sit side by side so all six fit on one screen. Fine rings in the corner, a ring that turns into a tick when chosen.
function Card({ k, name, sub, c, on, onPress, i }: { k: ObPick; name: string; sub: string; c: string; on: boolean; onPress: () => void; i: number }) {
  const v = useRef(new Animated.Value(0)).current; const s = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 560, delay: 200 + i * 80, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, []);
  useEffect(() => { Animated.spring(s, { toValue: on ? 1 : 0, friction: 7, tension: 120, useNativeDriver: ND }).start(); }, [on]);
  return (
    <Animated.View style={{ width: '48.4%', marginTop: 12, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={name + '. ' + sub} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <View style={{ flex: 1, minHeight: 142, padding: 13, borderRadius: 22, borderWidth: 1.5, borderColor: on ? c : 'rgba(255,255,255,.2)', backgroundColor: on ? c + '2a' : 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: on ? 0.9 : 0.45 }} pointerEvents="none"><Pat kind="rings" /></View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: c + '30', borderWidth: 1, borderColor: c + '99', alignItems: 'center', justifyContent: 'center' }}><Ico k={k} c={on ? '#fff' : c} /></View>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c : 'rgba(255,255,255,.4)', backgroundColor: on ? c : 'rgba(255,255,255,.06)', alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View style={{ opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
                <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0a0f2c" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Animated.View>
            </View>
          </View>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 11 }}>{name}</Text>
          <Text style={{ color: DIM, fontSize: 12, lineHeight: 16.5, marginTop: 3 }}>{sub}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// The spinner only appears if the check is slow, so a quick check is never a visible flash.
function LateSpin() {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 1200); return () => clearTimeout(t); }, []);
  return on ? <View style={{ position: 'absolute', left: 0, right: 0, top: '48%', alignItems: 'center' }}><ActivityIndicator color="#8fe9e2" /></View> : null;
}

type Phase = 'show' | 'hide' | 'gone';
// Shown once, only to someone who has just registered and signed in for the first time. Everyone else goes straight to Home.
// The covering layer is decided while rendering (not one frame later), so Home never shows for a moment first. It always leaves with a slow fade.
export function OnboardingGate() {
  const [sess] = useSession(); const lic = useLicense(); const ins = useSafeAreaInsets();
  const user = sess ? sess.user : null; const uid = user ? user.id : '';
  const gated = !!user && lic.status === 'active' && maybeNew(user);
  const [res, setRes] = useState<{ uid: string; phase: Phase } | null>(null);
  const [pick, setPick] = useState<ObPick[]>([]); const [busy, setBusy] = useState(false);
  const fade = useRef(new Animated.Value(1)).current; const was = useRef(false); const body = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let alive = true; setPick([]); setBusy(false); was.current = false; fade.setValue(1); body.setValue(0);
    if (!gated || !user) return;
    // The check may never take long: after a few seconds the person simply goes to Home.
    const timer = setTimeout(() => { if (alive) setRes((r) => (r && r.uid === uid ? r : { uid, phase: 'hide' })); }, 7000);
    shouldShow(user).then((yes) => { if (alive) setRes({ uid, phase: yes ? 'show' : 'hide' }); }).catch(() => { if (alive) setRes({ uid, phase: 'hide' }); });
    return () => { alive = false; clearTimeout(timer); };
  }, [uid, gated]);
  const phase: Phase | 'check' = res && res.uid === uid ? res.phase : 'check';
  useEffect(() => {
    if (phase === 'show') { was.current = true; Animated.timing(body, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }
    if (phase === 'hide') Animated.timing(fade, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }).start(() => setRes((r) => (r && r.uid === uid ? { uid, phase: 'gone' } : r)));
  }, [phase]);

  if (!gated || !user || phase === 'gone') return null;

  const leave = async (picks: ObPick[]) => {
    if (busy) return; setBusy(true);
    try { await finishOnboarding(user, picks); } catch (e) { /* saved again at the next start */ }
    setRes({ uid, phase: 'hide' });
  };
  const toggle = (k: ObPick) => setPick((p) => (k === 'all' ? (p.includes('all') ? [] : ['all']) : p.includes(k) ? p.filter((x) => x !== k) : [...p.filter((x) => x !== 'all'), k]));
  const n = pick.filter((x) => x !== 'all').length;
  const showBody = phase === 'show' || (phase === 'hide' && was.current);

  return (
    <Animated.View pointerEvents={phase === 'hide' ? 'none' : 'auto'} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 52, backgroundColor: '#0a0f2c', opacity: fade, overflow: 'hidden' }}>
      <StillBg />
      {phase === 'check' ? <LateSpin /> : null}
      {showBody ? (
        <Animated.View style={{ flex: 1, opacity: body }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 12) + 26, paddingHorizontal: 20, paddingBottom: Math.max(ins.bottom, 14) + 172 }}>
            <Text style={{ color: W, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>Welcome to My Life 1.0 {'\u{1F44B}'}</Text>
            <Text style={{ color: DIM, fontSize: 14.5, lineHeight: 21, marginTop: 8 }}>Your whole life, all in one place. Let’s get started by choosing what matters most to you.</Text>
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginTop: 20 }}>CHOOSE ONE OR MORE</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {OB_CARDS.map((c, i) => <Card key={c.k} {...c} i={i} on={pick.includes(c.k)} onPress={() => toggle(c.k)} />)}
            </View>
          </ScrollView>
          {/* The cards fade out under the footer instead of ending on a hard line. One clear main button, the other two choices are quiet text links. */}
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <LinearGradient pointerEvents="none" colors={['rgba(11,20,48,0)', 'rgba(11,20,48,.92)', 'rgba(11,20,48,.98)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ paddingHorizontal: 20, paddingTop: 34, paddingBottom: Math.max(ins.bottom, 14) + 4 }}>
              <Pressable onPress={() => leave(pick)} disabled={busy} accessibilityRole="button" accessibilityLabel="Get Started" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                <View style={{ borderRadius: 28, shadowColor: '#7c9cff', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}>
                  <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: busy ? 0.75 : 1 }}>
                    <Text style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>Get Started</Text>
                    {n > 0 ? <View style={{ minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{n}</Text></View> : <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12h13M13 6l6 6-6 6" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
                  </LinearGradient>
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
                <Pressable onPress={() => leave(['all'])} disabled={busy} accessibilityRole="button" accessibilityLabel="Explore All Features" hitSlop={6} style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
                  <Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>Explore All Features</Text>
                </Pressable>
                <View style={{ width: 1, height: 16, backgroundColor: 'rgba(255,255,255,.25)' }} />
                <Pressable onPress={() => leave([])} disabled={busy} accessibilityRole="button" accessibilityLabel="Skip for Now" hitSlop={6} style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
                  <Text style={{ color: DIM, fontSize: 14, fontWeight: '700' }}>Skip for Now</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
