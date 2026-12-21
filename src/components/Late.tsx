import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet, Platform, Dimensions } from 'react-native';
import { useNavigation, useIsFocused, useRoute } from 'expo-router';
import { useReduceMotion } from './artMotion';

const ND = Platform.OS !== 'web';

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
 * The page slides in at once as a light copy of itself (its background and title only). The real screen is built underneath when the slide ends,
 * and once it has drawn, the light copy is simply removed in one frame; then the cards rise in.
 * The copy is not faded out: on Android a fading layer fades each of its parts on its own, so the title and the back button over the background
 * went dim for a moment and came back (the blink near the title). Both copies draw the same title in the same place, so the swap cannot be seen.
 */
export function Late({ shell, children }: { shell: React.ReactNode; children: React.ReactNode; delay?: number; fadeMs?: number }) {
  const [ready, setReady] = useState(false); const [gone, setGone] = useState(false); const [shown, setShown] = useState(false); const [done, setDone] = useState(false);
  const nav = useNavigation();
  // The full screen is built the moment the slide ends (or after 360 ms at most, for phones that do not report it), so there is no long empty wait.
  useEffect(() => {
    let off = false; const go = () => { if (!off) { off = true; setReady(true); } };
    const t = setTimeout(go, 360);
    let un: (() => void) | undefined; try { un = (nav as any)?.addListener?.('transitionEnd', (e: any) => { if (!e?.data?.closing) go(); }); } catch (e) {}
    return () => { off = true; clearTimeout(t); if (un) un(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Two frames for the real screen to draw, plus a short wait so its frosted back button has drawn its blur, then the copy goes and the cards start.
  useEffect(() => {
    if (!ready) return;
    let r1 = 0, r2 = 0, t1: any = 0, t2: any = 0, t3: any = 0;
    r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => { t1 = setTimeout(() => { setGone(true); t2 = setTimeout(() => { setShown(true); t3 = setTimeout(() => setDone(true), 1200); }, 16); }, SWAP); }); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [ready]);
  return (
    <View style={{ flex: 1 }}>
      {ready ? <LateCtx.Provider value={{ staged: true, shown, done }}>{children}</LateCtx.Provider> : null}
      {gone ? null : <View pointerEvents={ready ? 'none' : 'auto'} style={StyleSheet.absoluteFill}>{shell}</View>}
    </View>
  );
}
const SWAP = 80;

// The way My Life opens a page: the title is there while the page slides in; when the slide ends, the cards on screen rise and fade in one after
// another (90 ms apart, about 0.75 s for a full screen); cards further down wait and rise in the same way when you scroll to them. It plays once when a page opens, never
// when you come back to it, and phones set to reduce motion show the finished page at once.
const STEP = 90, DUR = 420, LIFT = 14, MAXD = 4; // gap between cards, length of one card's entrance, how far it rises, most cards that wait in line
const FIRST = 4; // sections built straight away: about one screen's worth
const LateCtx = createContext<{ staged: boolean; shown: boolean; done: boolean }>({ staged: false, shown: true, done: true });
// Empty slots keep their place, so a section that appears later never makes the ones after it start over.
type Slot = { k: string; el: React.ReactNode };
const flat = (c: React.ReactNode, path = ''): Slot[] => { const out: Slot[] = []; React.Children.forEach(c, (x: any, i: number) => { const k = path + i; if (x && x.type === React.Fragment) out.push(...flat(x.props.children, k + '.')); else if (x != null && x !== false && x !== true) out.push({ k, el: x }); }); return out; };

// Cards that are below the screen are checked a few times a second (only while any are waiting and their page is in front) and rise once they come into view.
// A card that never comes into view (for example inside a closed section) is simply shown after 30 seconds, so nothing can stay hidden.
type Wait = { check: () => void };
const waiting = new Set<Wait>(); let poll: any = null;
const tick = () => { waiting.forEach((w) => w.check()); if (!waiting.size && poll) { clearInterval(poll); poll = null; } };
const watch = (w: Wait) => { waiting.add(w); if (!poll) poll = setInterval(tick, 110); };
const unwatch = (w: Wait) => { waiting.delete(w); };

// Tells a part inside a card when its card has appeared, so a number can count up or a ring can fill at that moment (and not unseen before it).
const ShownCtx = createContext(true);
export const useWhenShown = () => useContext(ShownCtx);
/** 0 → 1 once, starting when the card holding it appears (style B: the card arrives, then its numbers count up and its ring fills).
 *  It redraws only when the value moves by 1 %, plays only once (later changes show at once) and is 1 straight away for reduce motion. */
export function useEntrance(dur = 900) {
  const shown = useContext(ShownCtx); const calm = useReduceMotion();
  const [k, setK] = useState(0); const done = useRef(false);
  useEffect(() => {
    if (done.current || !shown) return;
    if (calm) { done.current = true; setK(1); return; }
    done.current = true;
    const v = new Animated.Value(0); let last = -1;
    const id = v.addListener(({ value }) => { const r = Math.round(value * 100); if (r !== last) { last = r; setK(r / 100); } });
    const a = Animated.timing(v, { toValue: 1, duration: dur, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start(() => { v.removeListener(id); setK(1); });
    return () => { a.stop(); v.removeListener(id); setK(1); };
  }, [shown, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  return k;
}
/** Counts a number up once when its card appears: <CountUp v={total}>{(x) => <Text>{money(x)}</Text>}</CountUp> */
// iPhone: shows the final number straight away, because counting up redrew the card about 100 times while the page was sliding in.
const useCount = Platform.OS === 'ios' ? () => 1 : useEntrance;
export function CountUp({ v, children }: { v: number; children: (x: number) => React.ReactNode }) { const k = useCount(); return <>{children(v * k)}</>; }

function RiseItem({ i, start, calm, born, children }: { i: number; start: boolean; calm: boolean; born: boolean; children: React.ReactNode }) {
  // born: the page had already settled when this card appeared (a tab switch, a new item), so it is simply there with no entrance.
  const bornRef = useRef(born); const still = calm || bornRef.current;
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  const [fin, setFin] = useState(still); const [vis, setVis] = useState(still); const [anim, setAnim] = useState(false);
  const ref = useRef<View>(null); const played = useRef(still); const front = useRef(true);
  const focused = useIsFocused(); front.current = focused;
  const play = (delay: number) => {
    if (played.current) return; played.current = true; unwatch(me.current); setVis(true); setAnim(true);
    Animated.timing(v, { toValue: 1, duration: DUR, delay, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(({ finished }) => { if (finished) { setAnim(false); setFin(true); } });
  };
  const bornAt = useRef(Date.now());
  const look = (first: boolean) => {
    if (played.current || !ref.current) return;
    if (Date.now() - bornAt.current > 30000) { v.setValue(1); played.current = true; unwatch(me.current); setVis(true); setFin(true); return; }
    if (!front.current) return;
    (ref.current as any).measureInWindow?.((_x: number, y: number, w: number, h: number) => {
      if (played.current || (!w && !h)) return;
      if (y < Dimensions.get('window').height * 0.95) play(first ? Math.min(i, MAXD) * STEP : 0);
      else if (first) watch(me.current);
    });
  };
  const me = useRef<Wait>({ check: () => look(false) });
  me.current.check = () => look(false);
  useEffect(() => { if (start) look(true); }, [start]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => unwatch(me.current), []);
  // Reduce motion turned on (it is read a moment after the page opens): show the card as it is.
  useEffect(() => { if (still && !played.current) { played.current = true; unwatch(me.current); v.setValue(1); setVis(true); setFin(true); } }, [still]); // eslint-disable-line react-hooks/exhaustive-deps
  // The wrapper always stays (only its style goes once the card is in), so the card's content is never rebuilt.
  return (
    // While it fades, the card is drawn as one picture and that picture fades, so a card's shadow never shows through it as a dark box on Android.
    // The 14 px margin (taken back with padding, so nothing moves) keeps the shadow inside that picture.
    <Animated.View ref={ref as any} collapsable={false} needsOffscreenAlphaCompositing={anim} onLayout={fin ? undefined : () => { if (start) look(true); }} style={fin ? undefined : { margin: -14, padding: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [LIFT, 0] }) }] }}>
      <ShownCtx.Provider value={vis}>{children}</ShownCtx.Provider>
    </Animated.View>
  );
}

// When each open page finished sliding in, so a part of the page that appears later (another tab inside it) starts at once with no entrance.
const slidAt = new Map<string, number>();
// The page's own route key. (Reading the navigator's focused route instead gave the page underneath while a new page was still opening, so a
// new page's slide was recorded under the page it came from: tabs opened later on that page then played the full entrance from empty.)
const useRouteKey = (): string => { let k = ''; try { k = String((useRoute() as any)?.key || ''); } catch (e) {} return k; };
const settledPage = (k: string) => !!k && slidAt.has(k) && Date.now() - (slidAt.get(k) as number) > 1200;

/** Waits for the page's slide to finish (or 350 ms at most), so the cards rise on a page that has arrived. */
export function useSlideDone() {
  const nav = useNavigation(); const key = useRouteKey();
  const [ok, setOk] = useState(() => !!key && slidAt.has(key));
  useEffect(() => {
    if (ok) return;
    let off = false; const go = () => { if (!off) { off = true; if (key) { slidAt.set(key, Date.now()); if (slidAt.size > 200) slidAt.delete(slidAt.keys().next().value as string); } setOk(true); } };
    const t = setTimeout(go, 350);
    let un: (() => void) | undefined; try { un = (nav as any)?.addListener?.('transitionEnd', (e: any) => { if (!e?.data?.closing) go(); }); } catch (e) {}
    return () => { off = true; clearTimeout(t); if (un) un(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ok;
}

/** iPhone: a card wrapped in this is simply there when the page opens, with no rise or fade (the other cards still rise). */
export function NoRise({ children }: { children: React.ReactNode }) { return <>{children}</>; }

/** The cards of a page, rising in one after another. `start` says when (default: when the page has slid in). */
export function Cascade({ children, start }: { children: React.ReactNode; start?: boolean }) {
  const slid = useSlideDone(); const calm = useReduceMotion(); const key = useRouteKey();
  const go = start === undefined ? slid : start && slid;
  // A little after the cards have risen, the page counts as settled: cards that appear after that (another tab, a new entry) need no entrance.
  const [settled, setSettled] = useState(() => settledPage(key));
  useEffect(() => { if (!go || settled) return; const t = setTimeout(() => setSettled(true), 1200); return () => clearTimeout(t); }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = flat(children);
  return <>{items.map((c, i) => <RiseItem key={c.k} i={i} start={go} calm={calm} born={settled || (Platform.OS === 'ios' && !!c.el && (c.el as any).type === NoRise)}>{c.el}</RiseItem>)}</>;
}

// lead: how many of the first items belong to the page frame (a search bar, the tab bar, an intro card). The page's light copy already shows
// them, so they are simply there from the first frame and never rise in next to the title.
export function Reveal({ children, cascade, lead = 0 }: { children: React.ReactNode; cascade?: boolean; lead?: number }) {
  const { staged, shown, done } = useContext(LateCtx); const calm = useReduceMotion();
  const items = staged ? flat(children) : [];
  // The first screenful is built at once; the rest follow one per frame, so the phone never freezes and the lower part is ready before you scroll to it.
  const born = useRef(done); // true when the page was already settled at the start, so nothing needs to animate
  const [n, setN] = useState(born.current ? items.length : Math.min(Math.max(FIRST, lead), items.length));
  useEffect(() => {
    if (!staged || n >= items.length) return;
    let raf = 0; const t = setTimeout(() => { raf = requestAnimationFrame(() => setN((x) => x + 1)); }, 16);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [n, items.length, staged]);
  if (!staged) return cascade ? <Cascade>{children}</Cascade> : <>{children}</>;
  return <>{items.slice(0, n).map((c, i) => <RiseItem key={c.k} i={Math.max(0, i - lead)} start={shown} calm={calm} born={born.current || i < lead}>{c.el}</RiseItem>)}</>;
}

/** True once the page's light copy has gone (always true outside such a page), so an entrance can wait until it can be seen. */
export const useLateShown = () => { const c = useContext(LateCtx); return !c.staged || c.shown; };

/** Makes the sections inside appear one at a time again, for a tab that was opened after the page had settled (for example Home after AI Studio). */
export function Stage({ children }: { children: React.ReactNode }) {
  // Inside a page that is still covered by its light copy, wait until the copy has gone, so no card has started rising out of sight.
  const go = useLateShown();
  const [shown, setShown] = useState(false); const [done, setDone] = useState(false);
  useEffect(() => { if (!go) return; const a = setTimeout(() => setShown(true), 16); const b = setTimeout(() => setDone(true), 1200); return () => { clearTimeout(a); clearTimeout(b); }; }, [go]);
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
