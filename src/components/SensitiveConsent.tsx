import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, Linking, ActivityIndicator, Animated, Easing, AccessibilityInfo, Platform, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGrad, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { StillBg } from './RecordHubUi';
import { useSession } from '../lib/auth';
import { useLicense } from '../lib/license';
import { PRIVACY_URL } from '../lib/legal';
import { loadConsent, setConsent, useConsent, hasOnlineCopy } from '../lib/consent';
import { showAlert } from '../lib/dialog';
import { FREEMIUM } from '../lib/edition';

const ND = Platform.OS !== 'web';
const TXT = '#eef0ff', DIM = '#aeb4e2', ACC = '#7b7cf5', TEAL = '#8fe9e2';

// The seal is drawn like security printing: a fine guilloche rosette inside a ring of micro-print that reads "only you can see this".
// Three layers turn slowly (the rosette one way, its inner twin and the micro-print the other way); the rings and the lock stay still.
const RING_TEXT = 'ONLY YOU CAN SEE THIS  -  ';
const RING_N = 130; // characters around the ring (5 repeats)
const tilt = (a: number) => `rotate(${a} 150 150)`;
const fill: any = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };

function Seal({ size, spin }: { size: number; spin: [Animated.Value, Animated.Value, Animated.Value] }) {
  const big = useMemo(() => Array.from({ length: 30 }, (_, i) => i * 6), []);
  const small = useMemo(() => Array.from({ length: 24 }, (_, i) => 4 + i * 7.5), []);
  const chars = useMemo(() => Array.from({ length: RING_N }, (_, i) => ({ i, c: RING_TEXT[i % RING_TEXT.length] })).filter((x) => x.c !== ' '), []);
  const turn = (v: Animated.Value, dir: 1 | -1) => ({ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: dir === 1 ? ['0deg', '360deg'] : ['0deg', '-360deg'] }) }] });
  const L = (children: React.ReactNode, style?: any) => <Animated.View pointerEvents="none" style={[fill, style]}><Svg width={size} height={size} viewBox="0 0 300 300">{children}</Svg></Animated.View>;
  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel="A lock inside a seal that reads: only you can see this">
      {L(<><Defs><RadialGradient id="glow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#6c8cff" stopOpacity={0.3} /><Stop offset="1" stopColor="#6c8cff" stopOpacity={0} /></RadialGradient></Defs><Circle cx={150} cy={150} r={148} fill="url(#glow)" /></>)}
      {L(<><Defs><SvgGrad id="gr" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#8fe9e2" /><Stop offset="1" stopColor="#b9a5ff" /></SvgGrad></Defs>
        <G fill="none" stroke="url(#gr)" strokeWidth={0.7} opacity={0.7}>{big.map((a) => <Ellipse key={a} cx={150} cy={150} rx={108} ry={36} transform={tilt(a)} />)}</G></>, turn(spin[0], 1))}
      {L(<G fill="none" stroke="#cfc8ff" strokeWidth={0.6} opacity={0.28}>{small.map((a) => <Ellipse key={a} cx={150} cy={150} rx={82} ry={28} transform={tilt(a)} />)}</G>, turn(spin[1], -1))}
      {L(<G fill="none" stroke="#8fe9e2"><Circle cx={150} cy={150} r={136} strokeOpacity={0.55} strokeWidth={0.8} /><Circle cx={150} cy={150} r={112} strokeOpacity={0.35} strokeWidth={0.6} /></G>)}
      {L(<G>{chars.map((x) => <SvgText key={x.i} x={150} y={29} fontSize={6.1} fontWeight="700" fill="#8fe9e2" fillOpacity={0.85} textAnchor="middle" transform={tilt((x.i * 360) / RING_N)}>{x.c === '-' ? '–' : x.c}</SvgText>)}</G>, turn(spin[2], -1))}
      {L(<><Defs><SvgGrad id="gd" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#8fe9e2" /><Stop offset="1" stopColor="#b9a5ff" /></SvgGrad></Defs>
        <Circle cx={150} cy={150} r={52} fill="#0b1430" /><Circle cx={150} cy={150} r={52} fill="none" stroke="url(#gd)" strokeWidth={1.4} /><Circle cx={150} cy={150} r={46} fill="none" stroke="#8fe9e2" strokeOpacity={0.3} strokeWidth={0.6} />
        <G transform="translate(150 150)" fill="none" stroke="#8fe9e2" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M0-27l22 9v14c0 14-9 25-22 31-13-6-22-17-22-31v-14z" /><Circle cx={0} cy={-3} r={5} /><Path d="M0 2v10" />
        </G></>)}
    </View>
  );
}

const IC: Record<string, string> = {
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  hand: 'M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L9 15.5V11',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 8h-3',
};
const Ic = ({ k }: { k: 'lock' | 'hand' | 'undo' }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Path d={IC[k]} /></Svg>
);
const ROWS: { k: 'lock' | 'hand' | 'undo'; t: string; d: string }[] = [
  { k: 'lock', t: 'Only you can see them', d: 'Our service providers store them for you.' },
  { k: 'hand', t: 'Off until you say yes', d: 'Nothing goes online before you choose.' },
  { k: 'undo', t: 'Change your mind in Settings', d: 'Turning it off deletes the online copy.' },
];

function Body() {
  const ins = useSafeAreaInsets(); const { height } = useWindowDimensions();
  const size = Math.round(Math.min(236, Math.max(150, (height - ins.top - ins.bottom) * 0.28)));
  const [busy, setBusy] = useState<'' | 'yes' | 'no'>('');
  const spin = useRef<[Animated.Value, Animated.Value, Animated.Value]>([new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]).current;
  const enter = useRef(new Animated.Value(0)).current;
  const rows = useRef(ROWS.map(() => new Animated.Value(0))).current;
  const foot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let dead = false; const loops: Animated.CompositeAnimation[] = [];
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((calm) => {
      if (dead) return;
      // People who ask their phone for less motion get the finished screen at once, and the seal stays still.
      if (calm) { enter.setValue(1); rows.forEach((r) => r.setValue(1)); foot.setValue(1); return; }
      // One short entrance: the seal settles, the three promises follow one by one, then the buttons.
      Animated.parallel([
        Animated.timing(enter, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
        ...rows.map((r, i) => Animated.timing(r, { toValue: 1, duration: 420, delay: 420 + i * 130, easing: Easing.out(Easing.cubic), useNativeDriver: ND })),
        Animated.timing(foot, { toValue: 1, duration: 420, delay: 900, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
      ]).start();
      [48000, 64000, 90000].forEach((ms, i) => { const l = Animated.loop(Animated.timing(spin[i], { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: ND })); loops.push(l); l.start(); });
    });
    return () => { dead = true; loops.forEach((l) => l.stop()); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = async (a: 'granted' | 'declined') => { if (busy) return; setBusy(a === 'granted' ? 'yes' : 'no'); await setConsent(a); setBusy(''); };
  // Someone who already synced these records (on another phone) is warned before the online copy is deleted. A first-time user, who has none, is not.
  const keepLocal = async () => {
    if (busy) return; setBusy('no');
    const has = await hasOnlineCopy(); setBusy('');
    if (has === false) { answer('declined'); return; }
    showAlert('Delete the online copy?', 'Your health and faith records are already saved online. If you keep them on this phone only, that online copy is deleted and will not come to this phone. Records on your other phones stay on those phones.', [
      { text: 'Go back', style: 'cancel' },
      { text: 'Delete online copy', style: 'destructive', onPress: () => { answer('declined'); } },
    ], { stack: true });
  };
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#0a0f2c', zIndex: 50, overflow: 'hidden' }}>
      <StillBg />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: Math.max(ins.top, 12) + 14, paddingBottom: 12 }}>
        <Animated.View style={{ alignItems: 'center', opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
          <Seal size={size} spin={spin} />
        </Animated.View>
        <Text style={{ color: TXT, fontSize: 25, fontWeight: '800', textAlign: 'center', lineHeight: 30, marginTop: 12 }}>Sync your health and faith records?</Text>
        <Text style={{ color: '#c3c8f0', fontSize: 13.5, lineHeight: 20, textAlign: 'center', marginTop: 10, alignSelf: 'center', maxWidth: 330 }}>Habits, sleep, workouts and your daily worship records, on every phone you use.</Text>
        <View style={{ marginTop: 20 }}>
          {ROWS.map((r, i) => (
            <Animated.View key={r.k} style={{ opacity: rows[i], transform: [{ translateY: rows[i].interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }], flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 13, paddingHorizontal: 2, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(143,233,226,.33)', alignItems: 'center', justifyContent: 'center' }}><Ic k={r.k} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: TXT, fontSize: 14.5, fontWeight: '700' }}>{r.t}</Text>
                <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 17, marginTop: 2 }}>{r.d}</Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </ScrollView>
      <Animated.View style={{ paddingHorizontal: 24, paddingBottom: Math.max(ins.bottom, 14) + 20, paddingTop: 8, opacity: foot }}>
        <Pressable onPress={() => answer('granted')} disabled={!!busy} accessibilityRole="button" accessibilityLabel="Allow sync" style={{ height: 52, borderRadius: 16, backgroundColor: ACC, alignItems: 'center', justifyContent: 'center' }}>
          {busy === 'yes' ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Allow sync</Text>}
        </Pressable>
        <Pressable onPress={keepLocal} disabled={!!busy} accessibilityRole="button" accessibilityLabel="Keep on this phone only" style={{ height: 52, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
          {busy === 'no' ? <ActivityIndicator color="#fff" /> : <Text style={{ color: TXT, fontSize: 15, fontWeight: '700' }}>Keep on this phone only</Text>}
        </Pressable>
        <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8} accessibilityRole="link" style={{ alignItems: 'center', marginTop: 20, paddingVertical: 6 }}>
          <Text style={{ color: TEAL, fontSize: 13, fontWeight: '700' }}>Read the Privacy Policy</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** Shown once, after sign-in (and activation on the GitHub edition; Play accounts have no licence row), until this account has answered. Nothing sensitive goes online before then. */
export function SensitiveConsent() {
  const [sess] = useSession(); const lic = useLicense(); const st = useConsent();
  const [ready, setReady] = useState(false);
  useEffect(() => { loadConsent().then(() => setReady(true)); }, []);
  if (!ready || !sess || (!FREEMIUM && lic.status !== 'active') || st !== 'unset') return null;
  return <Body />;
}
