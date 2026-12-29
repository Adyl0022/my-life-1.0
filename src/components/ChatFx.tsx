import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { Text } from './Txt';
import { Glass } from './Glass';
import { OrbSvg } from './Orb';
import { RichText, FADE } from './RichText';
import { pace } from '../lib/pace';

// The movement of the chat: how a message arrives, how the orb thinks, how it writes and how a result comes in.
// Everything that ticks keeps its own state here, so the rest of the chat is not drawn again on every letter.

/** A message slides in from the side it belongs to. */
export function Arrive({ me, still, children }: { me?: boolean; still?: boolean; children: React.ReactNode }) {
  const a = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => { if (!still) Animated.timing(a, { toValue: 1, duration: me ? 300 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [me ? 18 : -10, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }}>{children}</Animated.View>;
}

/** Counts the letters written so far. cps gives a steady speed (letters a second) for the place reached; without it the curve above is used. */
export function useTyper(total: number, start: boolean, all: boolean, onDone: () => void, cps?: (at: number) => number) {
  const [n, setN] = useState(0); const done = useRef(false); const cb = useRef(onDone); cb.current = onDone; const pos = useRef({ at: 0, v: 30 });
  useEffect(() => {
    if (done.current || (!start && !all)) return;
    const fin = () => { done.current = true; setN(1e6); cb.current(); };
    if (all) { fin(); return; }
    let id = 0, was = 0;
    const step = (now: number) => {
      id = requestAnimationFrame(step);
      if (!was) { was = now; return; }
      const dt = Math.min(0.1, (now - was) / 1000); if (dt < 0.03) return; was = now; // about thirty steps a second look even
      const p = pos.current; if (cps) p.at = Math.min(total, p.at + cps(p.at) * dt); else pace(p, total, dt);
      if (p.at >= total) { cancelAnimationFrame(id); fin(); } else setN(Math.floor(p.at));
    };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [start, all]);
  return n;
}

/** The orb writes the answer. The bubble has its full size from the start, so nothing jumps, and the newest words come in softly. Tap to see it all. */
export function Written({ text, now, onPick, onDone }: { text: string; now?: boolean; onPick?: (t: string) => void; onDone: () => void }) {
  const [go, setGo] = useState(false); const [all, setAll] = useState(!!now);
  useEffect(() => { const w = setTimeout(() => setGo(true), 260); return () => clearTimeout(w); }, []);
  const n = useTyper(text.length, go, all, onDone);
  if (all || n >= text.length) return <RichText text={text} onPick={onPick} />;
  return (
    <Pressable onPress={() => setAll(true)} accessibilityLabel={text}>
      <View style={{ opacity: 0 }} importantForAccessibility="no-hide-descendants"><RichText text={text} /></View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0 }}><RichText text={soft(text.slice(0, n))} /></View>
    </Pressable>
  );
}
const soft = (s: string) => { const w = [...s.matchAll(/\S+/g)]; const k = Math.min(3, Math.max(0, w.length - 1)); let r = s; [11, 7, 3].slice(3 - k).reverse().forEach((lv, j) => { const m = w[w.length - 1 - j]; r = r.slice(0, m.index!) + FADE[lv] + r.slice(m.index!); }); return r; };

/** Things under the answer (buttons, links, source) come in once it is written. */
export function After({ show, children }: { show: boolean; children: React.ReactNode }) {
  const a = useRef(new Animated.Value(show ? 1 : 0)).current;
  useEffect(() => { if (show) Animated.timing(a, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [show]);
  return <Animated.View pointerEvents={show ? 'auto' : 'none'} style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>;
}

/** The big number of an answer counts up and its bar fills. */
export function BigNumber({ big, label, pct, color, bar }: { big: string; label: string; pct: number; color: string; bar: boolean }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t0 = Date.now(); const t = setInterval(() => { const x = Math.min(1, (Date.now() - t0) / 950); setP(1 - Math.pow(1 - x, 3)); if (x >= 1) clearInterval(t); }, 33); return () => clearInterval(t); }, []);
  const m = /\d[\d,]*(?:\.\d+)?/.exec(String(big)); let show = String(big);
  if (m && p < 1) { const v = parseFloat(m[0].replace(/,/g, '')); const dec = (m[0].split('.')[1] || '').length; const s = (v * p).toFixed(dec); show = big.slice(0, m.index) + (m[0].includes(',') ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s) + big.slice(m.index + m[0].length); }
  return (
    <View style={{ marginBottom: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,.25)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <View><Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', opacity: 0 }}>{big}</Text><Text style={{ position: 'absolute', left: 0, width: 300, top: 0, color: '#fff', fontSize: 26, fontWeight: '800' }}>{show}</Text></View>
        <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 11.5, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
      </View>
      {bar ? <View style={{ height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden', marginTop: 8 }}><View style={{ height: 7, borderRadius: 4, width: (Math.min(100, pct) * p + '%') as any, backgroundColor: color }} /></View> : null}
    </View>
  );
}

/** The orb beside an answer. When something was saved, a tick pops on it. */
export function OrbSide({ uid, last, saved }: { uid: string; last: boolean; saved: boolean }) {
  const k = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (saved) Animated.sequence([Animated.delay(350), Animated.spring(k, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true })]).start(); }, [saved]);
  return (
    <View style={{ width: 32, height: 32 }}><OrbSvg size={32} uid={uid} spin={last ? 10 : undefined} />
      {saved ? <Animated.View style={{ position: 'absolute', right: -3, bottom: -3, width: 15, height: 15, borderRadius: 8, backgroundColor: '#7df0c6', alignItems: 'center', justifyContent: 'center', transform: [{ scale: k }] }}><Svg width={9} height={9} viewBox="0 0 24 24"><Path d="M5 12.500l4.500 4.500L19 7" stroke="#04201f" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View> : null}
    </View>
  );
}

/** The orb while it works: it breathes and a light runs round it. */
export function OrbThink() {
  const r = useRef(new Animated.Value(0)).current, b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const x = Animated.loop(Animated.timing(r, { toValue: 1, duration: 1300, easing: Easing.linear, useNativeDriver: true }));
    const y = Animated.loop(Animated.sequence([Animated.timing(b, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(b, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    x.start(); y.start(); return () => { x.stop(); y.stop(); };
  }, []);
  return (
    <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 42, height: 42, transform: [{ rotate: r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={42} height={42} viewBox="0 0 42 42"><Path d="M21 2a19 19 0 0 1 19 19" stroke="#8fe9e2" strokeOpacity={0.35} strokeWidth={1.6} fill="none" strokeLinecap="round" /><Path d="M34.400 7.600A19 19 0 0 1 40 21" stroke="#8fe9e2" strokeWidth={2} fill="none" strokeLinecap="round" /><Circle cx={40} cy={21} r={2} fill="#fff" /></Svg>
      </Animated.View>
      <Animated.View style={{ transform: [{ scale: b.interpolate({ inputRange: [0, 1], outputRange: [0.86, 0.98] }) }] }}><OrbSvg size={32} uid="thk" spin={3} /></Animated.View>
    </View>
  );
}

function Wave({ i }: { i: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.delay(i * 130), Animated.timing(t, { toValue: 1, duration: 340, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(t, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }), Animated.delay((3 - i) * 130 + 120)])); l.start(); return () => l.stop(); }, []);
  return <Animated.View style={{ width: 7, height: 7, borderRadius: 4, overflow: 'hidden', opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [2, -5] }) }, { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.2] }) }] }}><LinearGradient colors={['#8fe9e2', '#b794ff']} style={{ flex: 1 }} /></Animated.View>;
}
/** What the orb is really doing right now, in a few words. After a few seconds it counts, so the screen never looks frozen. */
export function Thinking({ stage, ms }: { stage: string; ms: boolean }) {
  const [sec, setSec] = useState(0); useEffect(() => { const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const a = useRef(new Animated.Value(0)).current; useEffect(() => { a.setValue(0); Animated.timing(a, { toValue: 1, duration: 320, useNativeDriver: true }).start(); }, [stage]);
  const w = stage === 'wiki' ? (ms ? 'Mencari di Wikipedia' : 'Looking on Wikipedia') : stage === 'online' ? (ms ? 'Bertanya AI dalam talian' : 'Asking Online AI') : stage === 'device' ? (ms ? 'AI dalam telefon berfikir' : 'The AI on your phone is thinking') : stage === 'points' ? (ms ? 'Memilih isi penting' : 'Picking the main points') : (ms ? 'Berfikir' : 'Thinking');
  return (
    <Arrive><Glass flat radius={20} style={{ paddingVertical: 13, paddingHorizontal: 16, borderBottomLeftRadius: 6, backgroundColor: 'rgba(78,60,164,.42)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Wave i={0} /><Wave i={1} /><Wave i={2} /><Animated.View style={{ opacity: a, marginLeft: 6, flexShrink: 1 }}><Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 13, fontWeight: '600' }}>{w + (sec >= 4 ? '  ' + sec + 's' : '')}</Text></Animated.View></View>
      {sec >= 8 && stage === 'device' ? <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 7, lineHeight: 16 }}>{ms ? 'Ini boleh ambil masa sehingga seminit, terutama kali pertama.' : 'This can take up to a minute, especially the first time.'}</Text> : null}
    </Glass></Arrive>
  );
}

/** The answer of the AI on the phone while it is still coming in. */
export function LiveText({ chat }: { chat: any }) {
  const [t, setT] = useState(String(chat.liveNow || ''));
  useEffect(() => { chat.onLive = (x: string) => setT(x); return () => { chat.onLive = null; }; }, []);
  return <RichText text={soft(t)} />;
}
