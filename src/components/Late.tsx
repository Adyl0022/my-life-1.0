import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

/** A soft pulsing block that stands in for a card while the screen is being built. */
export function Skel({ h, w, r = 20, style }: { h: number; w?: number | string; r?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); a.start(); return () => a.stop(); }, []);
  return <Animated.View style={[{ height: h, width: (w as any) || '100%', borderRadius: r, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.07)', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }, style]} />;
}
export const SkelPage = () => null;   // only the page title shows while the sections are being built; they fill in one by one
export const SkelPageOld = () => (
  <View style={{ paddingTop: 6 }}>
    <Skel h={74} r={22} />
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}><Skel h={120} w="48.5%" /><Skel h={120} w="48.5%" /></View>
    <Skel h={96} style={{ marginTop: 12 }} />
    <Skel h={150} style={{ marginTop: 12 }} />
  </View>
);

/**
 * Shows a light page with soft placeholders at once. The real screen is built behind it, then the placeholders fade away.
 * The screen slides in without waiting, and nothing blank flashes in between.
 */
export function Late({ shell, children, delay = 90 }: { shell: React.ReactNode; children: React.ReactNode; delay?: number }) {
  const [ready, setReady] = useState(false); const [gone, setGone] = useState(false); const [shown, setShown] = useState(false); const [done, setDone] = useState(false); const [lay, setLay] = useState(false); const [keepH, setKeepH] = useState(false); const fade = useRef(new Animated.Value(1)).current;
  // The page slides in first with its light shell. The heavy screen is built only after the slide has finished, so the slide never stutters.
  useEffect(() => { const t = setTimeout(() => setReady(true), Math.max(delay, 420)); return () => clearTimeout(t); }, []);
  useEffect(() => {
    // Wait until the real screen has really been laid out and drawn (not only started), so the title never blinks between the two.
    if (!ready || !lay) return;
    const t = setTimeout(() => { setKeepH(true); setShown(true); setTimeout(() => setDone(true), 3200); Animated.timing(fade, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start(() => { setGone(true); setTimeout(() => setKeepH(false), 450); }); }, 160);
    return () => clearTimeout(t);
  }, [ready, lay]);
  useEffect(() => { if (!ready) return; const t = setTimeout(() => setLay(true), 1800); return () => clearTimeout(t); }, [ready]);  // safety: never wait forever
  return (
    <View style={{ flex: 1 }}>
      {ready ? <View style={{ flex: 1 }} onLayout={() => setLay(true)}><LateCtx.Provider value={{ staged: true, shown, done }}>{children}</LateCtx.Provider></View> : null}
      {gone ? null : <Animated.View pointerEvents={ready ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { opacity: fade }]}>{shell}</Animated.View>}
      {keepH && React.isValidElement(shell) ? <View pointerEvents="none" style={StyleSheet.absoluteFill}>{React.cloneElement(shell as any, { headerOnly: true, children: null })}</View> : null}
    </View>
  );
}

// While a heavy screen is opening, its sections wait here, then rise in one at a time (soft fade and a small slide up).
const LateCtx = createContext<{ staged: boolean; shown: boolean; done: boolean }>({ staged: false, shown: true, done: true });
// Empty slots keep their place, so a section that appears later never makes the ones after it start over.
type Slot = { k: string; el: React.ReactNode };
const flat = (c: React.ReactNode, path = ''): Slot[] => { const out: Slot[] = []; React.Children.forEach(c, (x: any, i: number) => { const k = path + i; if (x && x.type === React.Fragment) out.push(...flat(x.props.children, k + '.')); else if (x != null && x !== false && x !== true) out.push({ k, el: x }); }); return out; };
function RiseItem({ i, shown, done, children }: { i: number; shown: boolean; done: boolean; children: React.ReactNode }) {
  // done here means: this section was already there when the page had settled, so it needs no entrance.
  const v = useRef(new Animated.Value(done ? 1 : 0)).current;
  const [fin, setFin] = useState(done);
  useEffect(() => {
    if (!shown || done) return;
    const a = Animated.timing(v, { toValue: 1, duration: 900, delay: Math.min(i, 9) * 130, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    a.start(({ finished }) => { if (finished) setFin(true); }); return () => a.stop();
  }, [shown]);
  // When it has settled, the wrapper keeps no opacity or movement at all, so nothing is left to be drawn through a layer.
  return <Animated.View style={fin || done ? undefined : { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>{children}</Animated.View>;
}
export function Reveal({ children }: { children: React.ReactNode }) {
  const { staged, done } = useContext(LateCtx);
  const items = staged ? flat(children) : [];
  // Sections are built one at a time, so the phone never freezes while a big page opens and each one appears as soon as it is ready.
  // They keep coming one at a time even after the page has settled, so a long page never drops its lower half in all at once.
  const born = useRef(done); // true when the page was already settled at the start, so nothing needs to animate
  const [n, setN] = useState(born.current ? items.length : Math.min(1, items.length));
  useEffect(() => {
    if (!staged || n >= items.length) return;
    const t = setTimeout(() => setN((x) => x + 1), 150); return () => clearTimeout(t);
  }, [n, items.length, staged]);
  if (!staged) return <>{children}</>;
  return <>{items.slice(0, n).map((c) => <RiseItem key={c.k} i={0} shown done={born.current}>{c.el}</RiseItem>)}</>;
}

/** Makes the sections inside appear one at a time again, for a tab that was opened after the page had settled (for example Home after AI Studio). */
export function Stage({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState(false); const [done, setDone] = useState(false);
  useEffect(() => { const a = setTimeout(() => setShown(true), 30); const b = setTimeout(() => setDone(true), 2600); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  return <LateCtx.Provider value={{ staged: true, shown, done }}>{children}</LateCtx.Provider>;
}

// Decorative art that comes in very slowly: mounted after a delay, then faded in with a long gentle curve on the native thread.
export function SlowArt({ children, delay = 900, duration = 2400, fill = true }: { children: React.ReactNode; delay?: number; duration?: number; fill?: boolean }) {
  const [on, setOn] = React.useState(false); const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    let a: Animated.CompositeAnimation | null = null;
    const t = setTimeout(() => { setOn(true); setTimeout(() => { a = Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }); a.start(); }, 60); }, delay);
    return () => { clearTimeout(t); a && a.stop(); };
  }, []);
  return on ? <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[fill ? { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } : { flex: 1 }, { opacity: v }]}>{children}</Animated.View> : null;
}
