import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, Easing, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { GP, W } from './Ui';
import { StillBg, Pat } from './RecordHubUi';
import { useSession } from '../lib/auth';
import { useLicense } from '../lib/license';
import { FREEMIUM } from '../lib/edition';
import { OB_CARDS, ObPick, finishOnboarding, maybeNew, shouldShow } from '../lib/onboarding';
import { MOD_INTRO, MAIN_MODS, EXTRAS, ModKey, markSeen, modColor, isExtra } from '../lib/modIntro';
import { Ico } from './ObIcons';
import { ObRegion } from './ObRegion';
import { ObHead } from './ObHead';
import { OrbSvg } from './Orb';
import { SOFT_BOLD, SOFT_MED, useSoftFont } from '../lib/softFont';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.74)';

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

// Step 2: one page for each module the person chose. What it is for, the three things worth knowing, and a button to try it now.
export function Guide({ list, ins, onDone }: { list: ModKey[]; ins: { top: number; bottom: number }; onDone: (path?: string, seen?: ModKey[]) => void }) {
  const soft = useSoftFont(); const [w, setW] = useState(0); const [i, setI] = useState(0); const sx = useRef(new Animated.Value(0)).current; const ref = useRef<any>(null); const max = useRef(0);
  const last = i === list.length - 1; const m = MOD_INTRO[list[i]]; const col = modColor(list[i]);
  const go = (n: number) => { if (!w) return; ref.current && ref.current.scrollTo({ x: n * w, animated: true }); setI(n); max.current = Math.max(max.current, n); };
  const seen = () => list.slice(0, max.current + 1);
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Math.max(ins.top, 12) + 14 }}>
        <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>{isExtra(list[i]) ? 'ALSO INSIDE' : 'YOUR GUIDE'}  ·  {i + 1} OF {list.length}</Text>
        <Pressable onPress={() => onDone(undefined, seen())} accessibilityRole="button" accessibilityLabel="Skip the guide" hitSlop={10}><Text style={{ color: DIM, fontSize: 14, fontWeight: '700' }}>Skip</Text></Pressable>
      </View>
      {w ? (
        <Animated.ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: sx } } }], { useNativeDriver: ND })} onMomentumScrollEnd={(e) => { const n = Math.round(e.nativeEvent.contentOffset.x / w); setI(n); max.current = Math.max(max.current, n); }} style={{ flex: 1 }}>
          {list.map((k, pi) => {
            const mi = MOD_INTRO[k]; const c = modColor(k);
            const rg = [(pi - 1) * w, pi * w, (pi + 1) * w];
            return (
              <Animated.View key={k} style={{ width: w, opacity: sx.interpolate({ inputRange: rg, outputRange: [0, 1, 0], extrapolate: 'clamp' }), transform: [{ scale: sx.interpolate({ inputRange: rg, outputRange: [0.93, 1, 0.93], extrapolate: 'clamp' }) }, { translateY: sx.interpolate({ inputRange: rg, outputRange: [14, 0, 14], extrapolate: 'clamp' }) }] }}><ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: Math.max(ins.bottom, 14) + 200 }}>
                {k === 'assistant'
                  ? <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}><OrbSvg size={72} uid="gdorb" spin={7} /></View>
                  : <View style={{ width: 76, height: 76, borderRadius: 26, backgroundColor: c + '30', borderWidth: 1.5, borderColor: c + 'aa', alignItems: 'center', justifyContent: 'center' }}><Ico k={k} c="#fff" size={38} /></View>}
                <Text style={{ color: W, fontSize: 29, lineHeight: 36, ...(soft ? { fontFamily: SOFT_BOLD } : { fontWeight: '800' as const }), marginTop: 18 }}>{mi.title}</Text>
                <Text style={{ color: DIM, fontSize: 15.5, lineHeight: 22, marginTop: 6, ...(soft ? { fontFamily: SOFT_MED } : null) }}>{mi.tag}</Text>
                {mi.points.map((pt, j) => (
                  <View key={pt[0]} style={{ flexDirection: 'row', gap: 12, marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c + '38', borderWidth: 1, borderColor: c + 'aa', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{j + 1}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{pt[0]}</Text>
                      <Text style={{ color: DIM, fontSize: 13, lineHeight: 18.5, marginTop: 3 }}>{pt[1]}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView></Animated.View>
            );
          })}
        </Animated.ScrollView>
      ) : <View style={{ flex: 1 }} />}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(11,20,48,0)', 'rgba(11,20,48,.92)', 'rgba(11,20,48,.98)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ paddingHorizontal: 20, paddingTop: 30, paddingBottom: Math.max(ins.bottom, 14) + 4 }}>
          {list.length > 1 ? <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 7, marginBottom: 14 }}>{list.map((k, j) => <View key={k} style={{ width: j === i ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: j === i ? col : 'rgba(255,255,255,.3)' }} />)}</View> : null}
          <Pressable onPress={() => (last ? onDone(undefined, seen()) : go(i + 1))} accessibilityRole="button" accessibilityLabel={last ? 'Start using My Life 1.0' : 'Next'} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <View style={{ borderRadius: 28, shadowColor: '#7c9cff', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}>
              <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <Text style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>{last ? 'Start using My Life 1.0' : 'Next'}</Text>
                {last ? null : <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12h13M13 6l6 6-6 6" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
              </LinearGradient>
            </View>
          </Pressable>
          <Pressable onPress={() => onDone(m.path, seen())} accessibilityRole="button" accessibilityLabel={'Try it now: ' + m.first} hitSlop={6} style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
            <Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>Try it now  ·  {m.first}</Text>
          </Pressable>
        </View>
      </View>
    </View>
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
  const gated = !!user && (FREEMIUM || lic.status === 'active') && maybeNew(user);
  const [res, setRes] = useState<{ uid: string; phase: Phase } | null>(null);
  const [pick, setPick] = useState<ObPick[]>([]); const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<'region' | 'pick'>('region');   // step 1 is the country, step 2 the modules
  const [gl, setGl] = useState<ModKey[] | null>(null);   // the modules explained in step 2, or null while still choosing
  const closing = useRef(false);   // a second tap while the screen is fading out must do nothing
  const fade = useRef(new Animated.Value(1)).current; const was = useRef(false); const body = useRef(new Animated.Value(0)).current;
  const xf = useRef(new Animated.Value(0)).current; const xg = useRef(new Animated.Value(0)).current; const [regGone, setRegGone] = useState(false);   // country -> modules, modules -> guide: the old page and the new one cross-fade, never a blank gap
  useEffect(() => {
    let alive = true; closing.current = false; setPick([]); setBusy(false); setGl(null); setStep('region'); setRegGone(false); xf.setValue(0); xg.setValue(0); was.current = false; fade.setValue(1); body.setValue(0);
    if (!gated || !user) return;
    // The check may never take long: after a few seconds the person simply goes to Home.
    const timer = setTimeout(() => { if (alive) setRes((r) => (r && r.uid === uid ? r : { uid, phase: 'hide' })); }, 7000);
    shouldShow(user).then((yes) => { if (alive) setRes({ uid, phase: yes ? 'show' : 'hide' }); }).catch(() => { if (alive) setRes({ uid, phase: 'hide' }); });
    return () => { alive = false; clearTimeout(timer); };
  }, [uid, gated]);
  const phase: Phase | 'check' = res && res.uid === uid ? res.phase : 'check';
  useEffect(() => {
    if (phase === 'show') { was.current = true; Animated.timing(body, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }
    if (phase === 'hide') Animated.timing(fade, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }).start(() => setRes((r) => (r && r.uid === uid ? { uid, phase: 'gone' } : r)));
  }, [phase]);

  if (!gated || !user || phase === 'gone') return null;

  // Saves the answer first (so closing the app halfway never asks again), then either explains the chosen modules or goes to Home.
  const next = async (picks: ObPick[]) => {
    if (busy) return; setBusy(true);
    try { await finishOnboarding(user, picks); } catch (e) { /* saved again at the next start */ }
    let chosen: ModKey[] = picks.includes('all') ? MAIN_MODS : (picks.filter((x) => x !== 'all') as ModKey[]);
    // "Documents & Records" also explains My Record (vehicle and collection), right after Documents.
    if (chosen.includes('documents') && !chosen.includes('record')) { const at = chosen.indexOf('documents') + 1; chosen = [...chosen.slice(0, at), 'record', ...chosen.slice(at)]; }
    if (!chosen.length) { setRes({ uid, phase: 'hide' }); return; }
    setGl([...chosen, ...EXTRAS]); xg.setValue(0);
    Animated.timing(xg, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start(() => setBusy(false));
  };
  const done = (path?: string, seen?: ModKey[]) => {
    if (closing.current) return; closing.current = true;
    markSeen(uid, seen || []).catch(() => {});
    setRes({ uid, phase: 'hide' });
    if (path) setTimeout(() => { try { router.push(path as any); } catch (e) { /* stays on Home */ } }, 380);
  };
  const leave = async (picks: ObPick[]) => {
    if (busy || closing.current) return; closing.current = true; setBusy(true);
    try { await finishOnboarding(user, picks); } catch (e) { /* saved again at the next start */ }
    setRes({ uid, phase: 'hide' });
  };
  // The country page fades away slowly, then the module page fades in.
  const toPick = () => { setStep('pick'); xf.setValue(0); Animated.timing(xf, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start(() => setRegGone(true)); };
  const toggle = (k: ObPick) => setPick((p) => (k === 'all' ? (p.includes('all') ? [] : ['all']) : p.includes(k) ? p.filter((x) => x !== k) : [...p.filter((x) => x !== 'all'), k]));
  const n = pick.filter((x) => x !== 'all').length;
  const showBody = phase === 'show' || (phase === 'hide' && was.current);

  return (
    <Animated.View pointerEvents="auto" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 52, backgroundColor: '#0a0f2c', opacity: fade, overflow: 'hidden' }}>
      <StillBg animate={false} />
      {phase === 'check' ? <LateSpin /> : null}
      {showBody ? (
        <Animated.View style={{ flex: 1, opacity: body, transform: [{ translateY: body.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: body.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }] }}>
          {step === 'pick' ? (
            <Animated.View pointerEvents={gl ? 'none' : 'auto'} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: Animated.multiply(xf, xg.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })), transform: [{ translateX: xf.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }) }, { translateX: xg.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>
          <>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 12) + 26, paddingHorizontal: 20, paddingBottom: Math.max(ins.bottom, 14) + 172 }}>
            <ObHead step={2} label="Step 2 of 2" lead="Welcome to " accent="My Life 1.0" sub="Your whole life in one place. Choose what matters most to you." />
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginTop: 22 }}>CHOOSE ONE OR MORE</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {OB_CARDS.map((c, i) => <Card key={c.k} {...c} i={i} on={pick.includes(c.k)} onPress={() => toggle(c.k)} />)}
            </View>
          </ScrollView>
          {/* The cards fade out under the footer instead of ending on a hard line. One clear main button, the other two choices are quiet text links. */}
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <LinearGradient pointerEvents="none" colors={['rgba(11,20,48,0)', 'rgba(11,20,48,.92)', 'rgba(11,20,48,.98)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ paddingHorizontal: 20, paddingTop: 34, paddingBottom: Math.max(ins.bottom, 14) + 4 }}>
              <Pressable onPress={() => (pick.length ? next(pick) : leave([]))} disabled={busy} accessibilityRole="button" accessibilityLabel="Get Started" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                <View style={{ borderRadius: 28, shadowColor: '#7c9cff', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}>
                  <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: busy ? 0.75 : 1 }}>
                    <Text style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>Get Started</Text>
                    {n > 0 ? <View style={{ minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{n}</Text></View> : <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12h13M13 6l6 6-6 6" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>}
                  </LinearGradient>
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
                <Pressable onPress={() => next(['all'])} disabled={busy} accessibilityRole="button" accessibilityLabel="Explore All Features" hitSlop={6} style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
                  <Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>Explore All Features</Text>
                </Pressable>
                <View style={{ width: 1, height: 16, backgroundColor: 'rgba(255,255,255,.25)' }} />
                <Pressable onPress={() => leave([])} disabled={busy} accessibilityRole="button" accessibilityLabel="Skip for Now" hitSlop={6} style={({ pressed }) => ({ paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
                  <Text style={{ color: DIM, fontSize: 14, fontWeight: '700' }}>Skip for Now</Text>
                </Pressable>
              </View>
            </View>
          </View>
          </>
            </Animated.View>
          ) : null}
          {step === 'region' || !regGone ? (
            <Animated.View pointerEvents={step === 'region' ? 'auto' : 'none'} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: xf.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateX: xf.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>
              <ObRegion ins={ins} onNext={toPick} />
            </Animated.View>
          ) : null}
          {gl ? (
            <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: xg, transform: [{ translateX: xg.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }) }] }}>
              <Guide list={gl} ins={ins} onDone={done} />
            </Animated.View>
          ) : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
