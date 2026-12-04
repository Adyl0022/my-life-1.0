import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, Easing, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Blob } from './Bg';
import { GP, W } from './Ui';
import { useSession } from '../lib/auth';
import { useLicense } from '../lib/license';
import { OB_CARDS, ObPick, finishOnboarding, maybeNew, shouldShow } from '../lib/onboarding';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.72)';

// One simple drawn icon for each choice, in the same thin line style as the Dashboard.
function Ico({ k, c }: { k: ObPick; c: string }) {
  const p: any = { stroke: c, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {k === 'planner' && <><Rect x={3.5} y={5} width={17} height={15.5} rx={3} {...p} /><Path d="M8 3v4M16 3v4M3.5 10.5h17M8.5 15l2.2 2.2L15.5 13" {...p} /></>}
      {k === 'finance' && <><Path d="M3.5 7.5a2 2 0 0 1 2-2h12v3" {...p} /><Path d="M3.5 7.5v10.5a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9.5a1 1 0 0 0-1-1h-13a2 2 0 0 1-2-1" {...p} /><Circle cx={16} cy={14} r={1.3} {...p} /></>}
      {k === 'habit' && <><Path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.600 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z" {...p} /><Path d="M7.500 12.500h2.200l1.300-2.500 2 4.500 1.200-2h2.300" {...p} /></>}
      {k === 'documents' && <><Path d="M7 3h7l4 4v14H7z" {...p} /><Path d="M14 3v4h4M9.800 12h5.400M9.800 15.500h5.400" {...p} /></>}
      {k === 'islamic' && <Path d="M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z" {...p} />}
      {k === 'all' && <><Path d="M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900z" {...p} /><Path d="M18.500 16.500l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" {...p} /></>}
    </Svg>
  );
}

function Card({ k, name, sub, c, on, onPress, i }: { k: ObPick; name: string; sub: string; c: string; on: boolean; onPress: () => void; i: number }) {
  const v = useRef(new Animated.Value(0)).current; const s = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 520, delay: 160 + i * 70, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, []);
  useEffect(() => { Animated.spring(s, { toValue: on ? 1 : 0, friction: 7, tension: 120, useNativeDriver: ND }).start(); }, [on]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={name + '. ' + sub} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.975 : 1 }] })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13, borderRadius: 20, borderWidth: 1.5, borderColor: on ? c : 'rgba(255,255,255,.18)', backgroundColor: on ? c + '26' : 'rgba(255,255,255,.07)', overflow: 'hidden' }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c + '2e', borderWidth: 1, borderColor: c + '88', alignItems: 'center', justifyContent: 'center' }}><Ico k={k} c={on ? '#fff' : c} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{name}</Text>
            <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 17, marginTop: 2 }}>{sub}</Text>
          </View>
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c : 'rgba(255,255,255,.35)', backgroundColor: on ? c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
              <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12.500l4.500 4.500L19 7.500" stroke="#0a0f2c" strokeWidth={3.400} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </Animated.View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const Cover = () => (
  <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#0a0f2c', zIndex: 52, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#8fe9e2" /></View>
);

// Shown once, only to someone who has just registered and signed in for the first time. Everyone else goes straight to Home.
export function OnboardingGate() {
  const [sess] = useSession(); const lic = useLicense(); const ins = useSafeAreaInsets();
  const user = sess ? sess.user : null; const uid = user ? user.id : '';
  const active = !!user && lic.status === 'active';
  const [st, setSt] = useState<'idle' | 'check' | 'show' | 'out'>('idle');
  const [pick, setPick] = useState<ObPick[]>([]); const [busy, setBusy] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let alive = true; setPick([]); setBusy(false); fade.setValue(1);
    if (!active || !user || !maybeNew(user)) { setSt('idle'); return; }
    setSt('check');
    // The check may never take long: after a few seconds the person simply goes to Home.
    const timer = setTimeout(() => { if (alive) setSt((x) => (x === 'check' ? 'idle' : x)); }, 7000);
    shouldShow(user).then((yes) => { if (alive) setSt(yes ? 'show' : 'idle'); }).catch(() => { if (alive) setSt('idle'); });
    return () => { alive = false; clearTimeout(timer); };
  }, [uid, active]);

  if (!user || st === 'idle') return null;
  if (st === 'check') return <Cover />;

  const leave = async (picks: ObPick[]) => {
    if (busy) return; setBusy(true);
    try { await finishOnboarding(user, picks); } catch (e) { /* saved again at the next start */ }
    Animated.timing(fade, { toValue: 0, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start(() => setSt('idle'));
  };
  const toggle = (k: ObPick) => setPick((p) => (k === 'all' ? (p.includes('all') ? [] : ['all']) : p.includes(k) ? p.filter((x) => x !== k) : [...p.filter((x) => x !== 'all'), k]));
  const n = pick.filter((x) => x !== 'all').length;

  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 52, backgroundColor: '#0a0f2c', opacity: fade, overflow: 'hidden' }}>
      <LinearGradient colors={['#0a0f2c', '#1b1466', '#0a0f2c']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={260} color="rgba(138,123,255,.45)" style={{ left: -80, top: -60 }} />
      <Blob size={220} color="rgba(94,231,223,.28)" style={{ right: -90, top: 260 }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 12) + 28, paddingHorizontal: 20, paddingBottom: Math.max(ins.bottom, 14) + 190 }}>
        <Text style={{ color: W, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>Welcome to My Life 1.0 {'\u{1F44B}'}</Text>
        <Text style={{ color: DIM, fontSize: 14.5, lineHeight: 21, marginTop: 8 }}>Your whole life, all in one place. Let’s get started by choosing what matters most to you.</Text>
        <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginTop: 22 }}>CHOOSE ONE OR MORE</Text>
        {OB_CARDS.map((c, i) => <Card key={c.k} {...c} i={i} on={pick.includes(c.k)} onPress={() => toggle(c.k)} />)}
      </ScrollView>
      {/* The cards fade out under the footer instead of ending on a hard line. One clear main button, the other two choices are quiet text links. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(10,15,44,0)', 'rgba(10,15,44,.94)', '#0a0f2c']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ paddingHorizontal: 20, paddingTop: 34, paddingBottom: Math.max(ins.bottom, 14) + 4 }}>
          <Pressable onPress={() => leave(pick)} disabled={busy} accessibilityRole="button" accessibilityLabel="Get Started" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <View style={{ borderRadius: 28, shadowColor: '#7c9cff', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}>
              <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: busy ? 0.7 : 1 }}>
                {busy ? <ActivityIndicator color="#fff" /> : <>
                  <Text style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>Get Started</Text>
                  {n > 0 ? <View style={{ minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{n}</Text></View> : <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12h13M13 6l6 6-6 6" stroke="#fff" strokeWidth={2.600} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
                </>}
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
  );
}
