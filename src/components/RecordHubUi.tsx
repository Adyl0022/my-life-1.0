import { BackIcon } from './BackIcon';
import React, { useEffect, useRef, useState } from 'react';
import { Reveal } from './Late';
import { View, ScrollView, Animated, Easing, Platform } from 'react-native';
const AnimPath: any = Animated.createAnimatedComponent(Path as any);
import { Pressable } from './Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGrad, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useRouter, useFocusEffect, useIsFocused } from 'expo-router';
import { Text } from './Txt';
import { KbScroll } from './KbScroll';
import { Glass } from './Glass';
import { Blob } from './Bg';
import { Sky } from './AuthScreen';
import { W } from './Ui';
import { TOP } from '../lib/layout';
import { useReduceMotion } from './artMotion';
import { FilesLive, FilesPackets, FolderLive, ChevLive, useFilesClock } from './FilesLive';


// Slow, quiet motion for the My Record screens.
function useCycle(dur: number, delay = 0, back = true) {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => {
    if (calm) return;
    const a = back
      ? Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]))
      : Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    const t = setTimeout(() => a.start(), back ? delay : 0);
    return () => { clearTimeout(t); a.stop(); };
  }, [calm]);
  return v;
}
function Drift({ dx, dy, dur, delay = 0, children }: { dx: number; dy: number; dur: number; delay?: number; children: React.ReactNode }) {
  const v = useCycle(dur, delay);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }) }] }}>{children}</Animated.View>;
}
function Twinkle({ x, y, s, delay }: { x: string; y: string; s: number; delay: number }) {
  const v = useCycle(1700 + s * 500, delay);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x as any, top: y as any, width: s, height: s, borderRadius: s, backgroundColor: '#ffe3c2', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.6] }) }} />;
}
const SPARKS: [string, string, number][] = [['8%', '12%', 3], ['24%', '30%', 2], ['47%', '9%', 3], ['70%', '22%', 2], ['90%', '36%', 3], ['14%', '52%', 2], ['62%', '58%', 3], ['86%', '70%', 2], ['30%', '78%', 3], ['52%', '90%', 2], ['8%', '92%', 2], ['78%', '94%', 3]];
// A soft band of light that crosses a card now and then.
function Sheen({ delay = 0 }: { delay?: number }) {
  const [w, setW] = useState(0);
  const v = useCycle(5200, delay, false);
  return (
    <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 1 }}>
      {w > 0 ? <Animated.View style={{ position: 'absolute', top: -20, bottom: -20, width: 70, transform: [{ translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-120, w + 60, w + 60] }) }, { skewX: '-18deg' }] }}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.14)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View> : null}
    </View>
  );
}

// Personal Collection: a few tiny stars that fade in and out one after another.
function Twinkles() {
  const spots: [number, number, number, number][] = [[0.22, 0.2, 0, 4200], [0.7, 0.3, 2500, 4800], [0.4, 0.62, 5000, 4400]];
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 1 }}>{spots.map((s, i) => <Star key={i} x={s[0]} y={s[1]} delay={s[2]} dur={s[3]} />)}</View>;
}
function Star({ x, y, delay, dur }: { x: number; y: number; delay: number; dur: number }) {
  const v = useCycle(dur, delay);
  return (
    <Animated.View style={{ position: 'absolute', left: (x * 100) + '%', top: (y * 100) + '%', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.1] }) }] }}>
      <Svg width={10} height={10} viewBox="0 0 24 24"><Path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill="#fff" /></Svg>
    </Animated.View>
  );
}
// A bright dash that runs along one circuit line of the My Vehicle card.
// It can only be drawn on the JS side, so it runs only while My Record is the page in front: opening Documents stops it at once,
// and the page you open gets the phone's full attention.
function Run({ d, len, dur, delay, color = '#fff1dc', gap = 2.2 }: { d: string; len: number; dur: number; delay: number; color?: string; gap?: number }) {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion(); const front = useIsFocused();
  useEffect(() => {
    if (calm || !front) return;
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.quad), useNativeDriver: false }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: false }), Animated.delay(dur * gap)]));
    const t = setTimeout(() => a.start(), delay); return () => { clearTimeout(t); a.stop(); };
  }, [calm, front]);
  if (calm) return null;
  return <AnimPath d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" fill="none" strokeDasharray={[12, 1000] as any} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [12, -len] }) as any} />;
}
function Spin({ dur, children, style }: { dur: number; children: React.ReactNode; style?: any }) {
  const v = useCycle(dur, 0, false);
  return <Animated.View pointerEvents="none" style={[style, { transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>{children}</Animated.View>;
}

// The soft dark-pink page used by every My Record screen.
/** The moving page art only runs while this page is the one on screen. When another page opens on top of it, the art is removed
 *  a moment after the page has slid in, so the phone is not drawing two busy pages at once (a very sharp screen froze on this). It comes back on return. */
function Gate({ children, pause }: { children: React.ReactNode; pause?: boolean }) {
  const [on, setOn] = useState(true); const tm = useRef<any>(null); const onRef = useRef(true);
  const fade = useRef(new Animated.Value(1)).current;
  useFocusEffect(React.useCallback(() => {
    if (tm.current) clearTimeout(tm.current);
    // Coming back: the art fades in softly while the page slides back, instead of appearing all at once.
    if (!onRef.current) { onRef.current = true; fade.setValue(0); setOn(true); Animated.timing(fade, { toValue: 1, duration: 360, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(); }
    return () => { if (tm.current) clearTimeout(tm.current); tm.current = setTimeout(() => { onRef.current = false; setOn(false); }, 900); };
  }, [fade]));
  // pause: a full screen sheet covers this page. The page is still "in front" for the navigator, so its art would keep moving unseen behind the sheet.
  const was = useRef(false);
  useEffect(() => {
    if (!!pause === was.current) return; was.current = !!pause;
    if (tm.current) clearTimeout(tm.current);
    if (pause) { tm.current = setTimeout(() => { onRef.current = false; setOn(false); }, 700); return; }
    if (!onRef.current) { onRef.current = true; fade.setValue(0); setOn(true); Animated.timing(fade, { toValue: 1, duration: 360, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(); }
  }, [pause, fade]);
  useEffect(() => () => { if (tm.current) clearTimeout(tm.current); }, []);
  return on ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: fade }}>{children}</Animated.View> : null;
}

export function RecordPage({ title, sub, children, art, right, bg, tone, footer, noBack, onBack, still, cascade, lead, noHead, pause }: { pause?: boolean; noHead?: boolean; lead?: number; cascade?: boolean; still?: boolean; onBack?: () => void; noBack?: boolean; title: string; sub: string; children: React.ReactNode; art?: boolean; right?: React.ReactNode; footer?: React.ReactNode; bg?: React.ReactNode; tone?: { base: string; grad: [string, string, string]; a: string; b: string } }) {
  const router = useRouter();
  // The phone's top and bottom gaps are read from the app's own measurements (ready from the first frame). The native SafeAreaView measured them
  // only after its first frame on Android, so a page that had just opened was drawn one frame too high (the flash above the title, top left).
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: still ? '#0f1a33' : tone ? tone.base : '#1b0f26' }}>
      <LinearGradient colors={still ? ['#0b1430', '#13234a', '#0b3546'] : tone ? tone.grad : ['#1b0f26', '#2c1340', '#10244a']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Gate pause={pause}>
      {still ? (<></>) : (<>
      <Drift dx={-28} dy={26} dur={7000}><Blob size={320} color={tone ? tone.a : "rgba(255,143,171,.38)"} style={{ right: -100, top: -40 }} /></Drift>
      <Drift dx={30} dy={-24} dur={8500} delay={1200}><Blob size={340} color={tone ? tone.b : "rgba(124,156,255,.2)"} style={{ left: -120, bottom: -150 }} /></Drift></>)}
      {still ? <StillArt animate={false} /> : null}
      {art ? <PageArt /> : null}
      {bg}
      {art ? <Sky shooting={false} /> : null}
      {art ? SPARKS.map(([x, y, sz], i) => <Twinkle key={i} x={x} y={y} s={sz} delay={i * 260} />) : null}
      </Gate>
      <View style={{ flex: 1, paddingTop: ins.top, paddingBottom: ins.bottom, paddingLeft: ins.left, paddingRight: ins.right }}>
        <KbScroll topKey={title + '|' + sub} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: footer ? 180 : 60 }}>
          {noHead ? null : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {noBack ? null : <Pressable onPress={() => (onBack ? onBack() : router.back())} accessibilityLabel={onBack ? 'Close' : 'Back'}><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></Glass></Pressable>}
            <View style={{ flex: 1 }}>
              <Text style={{ color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text>
              <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, marginTop: 1 }}>{sub}</Text>
            </View>
            {right}
          </View>}
          {onBack ? <View style={{ height: 18 }} /> : null}
          <Reveal cascade={cascade} lead={lead}>{children}</Reveal>
        </KbScroll>
      </View>
      {footer}
    </View>
  );
}

// A quiet pattern laid over a coloured card. kind picks the shape.
export function Pat({ kind }: { kind: 'dots' | 'lines' | 'rings' | 'grid' }) {
  const id = 'p' + kind;
  return (
    <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: 0.55 }}>
      <Defs>
        {kind === 'dots' ? <Pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse"><Circle cx="7" cy="7" r="1.3" fill="rgba(255,255,255,.4)" /></Pattern> : null}
        {kind === 'lines' ? <Pattern id={id} width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><Line x1="0" y1="0" x2="0" y2="13" stroke="rgba(255,255,255,.26)" strokeWidth="1.5" /></Pattern> : null}
        {kind === 'grid' ? <Pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse"><Line x1="0" y1="0" x2="16" y2="0" stroke="rgba(255,255,255,.2)" strokeWidth="1" /><Line x1="0" y1="0" x2="0" y2="16" stroke="rgba(255,255,255,.2)" strokeWidth="1" /></Pattern> : null}
      </Defs>
      {kind === 'rings' ? [24, 46, 68, 90].map((r) => <Circle key={r} cx="100%" cy="0" r={r} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" fill="none" />) : <Rect width="100%" height="100%" fill={'url(#' + id + ')'} />}
    </Svg>
  );
}

export function ModCard({ e, title, sub, chip, colors, pat, onPress }: { e: string; title: string; sub: string; chip?: string; colors: [string, string]; pat: 'dots' | 'lines' | 'rings' | 'grid'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + title} style={({ pressed }) => ({ marginTop: 14, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.26)' }}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16, minHeight: 124, justifyContent: 'center' }}>
          <Pat kind={pat} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 2, elevation: 2 }}>
            <GlassTile><Text style={{ fontSize: 27 }}>{e}</Text></GlassTile>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: W, fontSize: 19, fontWeight: '800', letterSpacing: -0.2 }}>{title}</Text>
              <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, marginTop: 3, lineHeight: 17 }}>{sub}</Text>
              {chip ? <View style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(6,16,40,.38)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}><Text style={{ color: W, fontSize: 11, fontWeight: '800' }}>{chip}</Text></View> : null}
            </View>
            <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 26 }}>›</Text>
          </View>
        </LinearGradient>
      </View>
    </Pressable>
  );
}

// Quiet decoration behind the hub: a faint grid at the top and dots fading up from the bottom.
// A calm wallpaper that never moves: soft glows, thin rings, a light beam, a quiet wave and still stars.
const DOTS: [number, number, number, number][] = [[6, 8, 1.6, .5], [18, 4, 1, .35], [31, 11, 1.4, .45], [44, 6, 1, .3], [58, 13, 1.8, .55], [72, 5, 1.2, .4], [86, 10, 1.5, .5], [94, 20, 1, .3], [10, 24, 1.1, .3], [26, 33, 1.7, .45], [40, 27, 1, .3], [66, 31, 1.3, .35], [80, 38, 1.8, .5], [92, 46, 1.1, .3], [5, 48, 1.4, .4], [20, 58, 1, .3], [48, 52, 1.5, .35], [74, 60, 1, .3], [88, 68, 1.6, .45], [12, 74, 1.7, .5], [34, 82, 1, .3], [56, 76, 1.3, .35], [70, 88, 1.8, .5], [90, 92, 1.1, .35], [22, 94, 1.4, .4], [46, 96, 1, .3]];
/** The calm page background of PDF Tools (blue gradient with fine line art). Used behind every full screen sheet of Documents. */
export function StillBg({ animate = true }: { animate?: boolean } = {}) {
  return (
    <>
      <LinearGradient colors={['#0b1430', '#13234a', '#0b3546']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <StillArt animate={animate} />
    </>
  );
}
// animate={false}: the same picture, but the dots stay still and the rings do not turn. Pages full of fields and previews use it, so the phone does not redraw five full-screen layers on every frame.
export function StillArt({ animate = true }: { animate?: boolean } = {}) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        <Defs>
          <RadialGradient id="g1" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#6c8cff" stopOpacity="0.5" /><Stop offset="1" stopColor="#6c8cff" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="g2" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#2fd6c8" stopOpacity="0.38" /><Stop offset="1" stopColor="#2fd6c8" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="g3" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#a47bff" stopOpacity="0.34" /><Stop offset="1" stopColor="#a47bff" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Circle cx="92%" cy="6%" r="230" fill="url(#g1)" />
        <Circle cx="4%" cy="46%" r="210" fill="url(#g3)" />
        <Circle cx="82%" cy="96%" r="250" fill="url(#g2)" />
        <G fill="none" stroke="#bcd0ff" strokeOpacity={0.13} strokeWidth={1.2}>
          <Circle cx="94%" cy="7%" r="96" /><Circle cx="94%" cy="7%" r="190" strokeOpacity={0.07} />
          <Circle cx="2%" cy="90%" r="110" />
        </G>
        <Path d="M0 640 C 90 600, 160 690, 260 650 S 380 610, 400 640" fill="none" stroke="#7df0e6" strokeOpacity={0.18} strokeWidth={1.4} strokeDasharray="1 7" />
        <Path d="M0 668 C 100 630, 170 716, 270 676 S 380 640, 400 668" fill="none" stroke="#b9a0ff" strokeOpacity={0.14} strokeWidth={1.4} strokeDasharray="1 7" />
        {animate ? null : (<>
          <Circle cx="94%" cy="7%" r={140} fill="none" stroke="#bcd0ff" strokeOpacity={0.13} strokeWidth={1.2} strokeDasharray="2 8" />
          <Circle cx="2%" cy="90%" r={160} fill="none" stroke="#bcd0ff" strokeOpacity={0.13} strokeWidth={1.2} strokeDasharray="2 8" />
          {DOTS.map((d, i) => <Circle key={i} cx={d[0] + '%'} cy={d[1] + '%'} r={d[2]} fill="#dfe8ff" opacity={d[3] * 0.55} />)}
        </>)}
      </Svg>
      {animate ? (<>
        <StillTwinkle />
        <SpinRing left="94%" top="7%" r={140} secs={150} />
        <SpinRing left="2%" top="90%" r={160} secs={190} rev />
      </>) : null}
    </View>
  );
}

// The little white dots fade out and back in, very slowly and never bright. They are in three groups so only three layers fade (native driver, nothing is redrawn).
function TwinkleGroup({ dots, ms, delay }: { dots: [number, number, number, number][]; ms: number; delay: number }) {
  const a = useRef(new Animated.Value(0.1)).current; const calm = useReduceMotion();
  useEffect(() => {
    if (calm) { a.setValue(1); return; }
    const l = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(a, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    l.start(); return () => l.stop();
  }, [a, ms, delay, calm]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: a }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        {dots.map((d, i) => <Circle key={i} cx={d[0] + '%'} cy={d[1] + '%'} r={d[2]} fill="#dfe8ff" opacity={d[3]} />)}
      </Svg>
    </Animated.View>
  );
}
function StillTwinkle() {
  return (
    <>
      <TwinkleGroup dots={DOTS.filter((_, i) => i % 3 === 0)} ms={5200} delay={0} />
      <TwinkleGroup dots={DOTS.filter((_, i) => i % 3 === 1)} ms={6400} delay={1800} />
      <TwinkleGroup dots={DOTS.filter((_, i) => i % 3 === 2)} ms={7600} delay={3600} />
    </>
  );
}
// A dotted ring that turns once in a few minutes. One native layer, so it costs the phone almost nothing.
function SpinRing({ left, top, r, secs, rev }: { left: string; top: string; r: number; secs: number; rev?: boolean }) {
  const a = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => {
    if (calm) return;
    const l = Animated.loop(Animated.timing(a, { toValue: 1, duration: secs * 1000, easing: Easing.linear, useNativeDriver: true }));
    l.start(); return () => l.stop();
  }, [a, secs, calm]);
  const d = 2 * r + 4;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: left as any, top: top as any, width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2, transform: [{ rotate: a.interpolate({ inputRange: [0, 1], outputRange: rev ? ['360deg', '0deg'] : ['0deg', '360deg'] }) }] }}>
      <Svg width={d} height={d}><Circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="#bcd0ff" strokeOpacity={0.13} strokeWidth={1.2} strokeDasharray="2 8" /></Svg>
    </Animated.View>
  );
}

function PageArt() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        <Defs>
          <Pattern id="pg" width="26" height="26" patternUnits="userSpaceOnUse"><Line x1="0" y1="0" x2="26" y2="0" stroke="rgba(255,255,255,.05)" strokeWidth="1" /><Line x1="0" y1="0" x2="0" y2="26" stroke="rgba(255,255,255,.05)" strokeWidth="1" /></Pattern>
          <Pattern id="pd" width="18" height="18" patternUnits="userSpaceOnUse"><Circle cx="9" cy="9" r="1.3" fill="rgba(255,255,255,.22)" /></Pattern>
        </Defs>
        <Rect width="100%" height="50%" fill="url(#pg)" />
        {[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} y={(64 + i * 6) + '%'} width="100%" height="6.2%" fill="url(#pd)" opacity={0.12 + i * 0.16} />)}
      </Svg>
    </View>
  );
}

// Top banner of My Record: same shape as the Daily Planner banner, in this page's pink and violet.
export function Intro({ title, text, colors, plain }: { title: string; text: string; colors?: [string, string]; plain?: boolean }) {
  // The colour sits behind the words as its own layer, so the words are never drawn inside the gradient view itself.
  return (
    <View style={{ marginTop: 16, borderRadius: 26, ...(Platform.OS === 'ios' ? { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 12 } : null) }}>
      <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
        <LinearGradient colors={colors || ['rgba(255,143,171,.5)', 'rgba(150,120,255,.42)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        {plain ? null : <Spin dur={40000} style={{ position: 'absolute', right: -34, top: -40, width: 150, height: 150 }}>
          <Svg width={150} height={150} viewBox="0 0 150 150">
            <G fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={1.2}>
              <Circle cx={75} cy={75} r={70} strokeDasharray="2 9" /><Circle cx={75} cy={75} r={52} strokeDasharray="3 5" /><Circle cx={75} cy={75} r={34} />
            </G>
          </Svg>
        </Spin>}
        <View style={{ paddingHorizontal: 18, paddingVertical: 20 }}>
          <Text style={{ color: W, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 14, marginTop: 4 }}>{text}</Text>
        </View>
      </View>
    </View>
  );
}

// A raised glass tile for the icon: lighter on top, a bright rim and a soft shadow under it.
export function GlassTile({ size = 56, radius = 19, tint = 'rgba(255,255,255,.14)', rim = 'rgba(255,255,255,.4)', children }: { size?: number; radius?: number; tint?: string; rim?: string; children: React.ReactNode }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.32, shadowRadius: 9, elevation: 7 }}>
      <View style={{ flex: 1, borderRadius: radius, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: tint, borderWidth: 1, borderColor: rim }}>
        <LinearGradient colors={['rgba(255,255,255,.36)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: 2, height: size * 0.38, borderRadius: radius, backgroundColor: 'rgba(255,255,255,.12)' }} />
        {children}
      </View>
    </View>
  );
}

export function Chev() {
  return <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' }}><Text style={{ color: W, fontSize: 20, marginTop: -2 }}>›</Text></View>;
}

// Documents and Personal Collection: gradient, a pattern, a big faint picture and the icon tile.
export function PicCard({ e, title, sub, colors, pat, onPress, sheen = 0 }: { sheen?: number; e: string; title: string; sub: string; colors: [string, string]; pat: 'dots' | 'lines' | 'rings' | 'grid'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + title} style={({ pressed }) => ({ marginTop: 12, marginBottom: 2, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 28, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.26, shadowRadius: 8, elevation: 5 }}>
      <View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 94, paddingHorizontal: 16, justifyContent: 'center' }}>
          <Sheen delay={sheen} />
          <LinearGradient colors={['rgba(255,255,255,.1)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44 }} />
          <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.12)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 30 }} />
          <Pat kind={pat} />
          <Text style={{ position: 'absolute', right: -4, bottom: -10, fontSize: 66, opacity: 0.2, transform: [{ rotate: '-10deg' }] }}>{e}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 2, elevation: 2 }}>
            <GlassTile size={46} radius={16}><Text style={{ fontSize: 23 }}>{e}</Text></GlassTile>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>{title}</Text>
              <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.82)', fontSize: 12, marginTop: 3 }}>{sub}</Text>
            </View>
            <Chev />
          </View>
        </LinearGradient>
      </View>
      </View>
    </Pressable>
  );
}

// Documents and Personal Collection sit side by side, so each one is a tall half-width card.
export function HalfCard({ e, title, sub, colors, pat, onPress, sheen = 0, live }: { e: string; title: string; sub: string; colors: [string, string]; pat: 'dots' | 'lines' | 'rings' | 'grid'; onPress: () => void; sheen?: number; live?: 'stars' }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + title} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 26, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.26, shadowRadius: 8, elevation: 5 }}>
        <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
          <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 160, padding: 14, justifyContent: 'space-between' }}>
            <Sheen delay={sheen} />
            {live === 'stars' ? <Twinkles /> : null}
            <LinearGradient colors={['rgba(255,255,255,.1)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44 }} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.12)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 30 }} />
            <Pat kind={pat} />
            <Text style={{ position: 'absolute', right: -6, bottom: -12, fontSize: 70, opacity: 0.18, transform: [{ rotate: '-10deg' }] }}>{e}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 2, elevation: 2 }}>
              <GlassTile size={46} radius={16}><Text style={{ fontSize: 23 }}>{e}</Text></GlassTile>
              <Chev />
            </View>
            <View style={{ zIndex: 2, elevation: 2 }}>
              <Text numberOfLines={2} style={{ color: W, fontSize: 16, fontWeight: '800', letterSpacing: -0.2, lineHeight: 20 }}>{title}</Text>
              <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.82)', fontSize: 12, marginTop: 3 }}>{sub}</Text>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Pressable>
  );
}

// My Vehicle: dark rose gold, circuit-board lines and a glass speedometer tile.
export function VehicleCard({ onPress, sheen = 0 }: { onPress: () => void; sheen?: number }) {
  const gold = '#ffe3c2';
  return (
    <Pressable onPress={onPress} accessibilityLabel="Open My Vehicle" style={({ pressed }) => ({ marginTop: 12, marginBottom: 2, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 28, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.26, shadowRadius: 8, elevation: 5 }}>
      <View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
        <LinearGradient colors={['#8c5468', '#5b2d4e', '#2d1840']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 94, paddingHorizontal: 16, justifyContent: 'center' }}>
          <Sheen delay={sheen} />
          <LinearGradient colors={['rgba(255,255,255,.1)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44 }} />
          <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.12)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 30 }} />
          <Svg width="48%" height="100%" viewBox="0 0 160 112" preserveAspectRatio="none" style={{ position: 'absolute', right: 0, top: 0 }}>
            <Defs>
              <SvgGrad id="rd" x1="0" y1="0" x2="160" y2="0" gradientUnits="userSpaceOnUse"><Stop offset="0.15" stopColor={gold} stopOpacity={0} /><Stop offset="0.55" stopColor={gold} stopOpacity={0.62} /><Stop offset="1" stopColor={gold} stopOpacity={0.7} /></SvgGrad>
            </Defs>
            <G stroke="url(#rd)" strokeWidth={1.2} fill="none">
              <Path d="M0 20H50L64 34H110L124 20H160" /><Path d="M0 56H40L52 68H96L108 56H160" /><Path d="M0 92H60L72 80H120L132 92H160" /><Path d="M80 0V34M80 112V80M140 34V56M30 56V20" />
            </G>
            <G fill="url(#rd)">
              <Circle cx={50} cy={20} r={2.5} /><Circle cx={110} cy={34} r={2.5} /><Circle cx={96} cy={68} r={2.5} /><Circle cx={72} cy={80} r={2.5} /><Circle cx={140} cy={56} r={2.5} /><Circle cx={80} cy={34} r={2.5} />
            </G>
            <Run d="M0 20H50L64 34H110L124 20H160" len={175} dur={3600} delay={400} /><Run d="M0 56H40L52 68H96L108 56H160" len={175} dur={4200} delay={1800} /><Run d="M0 92H60L72 80H120L132 92H160" len={175} dur={3900} delay={3000} />
          </Svg>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 2, elevation: 2 }}>
            <GlassTile size={46} radius={16} rim="rgba(255,227,194,.55)">
              <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#fff1dc" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M3.8 17.5a9 9 0 1 1 16.4 0" /><Path d="M12 16L15.8 9.6" /><Circle cx={12} cy={16.3} r={1.4} /><Path d="M6.2 12.4l1 .6M9 8.4l.6 1M15 8.4l-.6 1M17.8 12.4l-1 .6M12 6.4v1.2" />
              </Svg>
            </GlassTile>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>My Vehicle</Text>
              <Text numberOfLines={1} style={{ color: 'rgba(255,236,214,.85)', fontSize: 12, marginTop: 3 }}>Mileage, service and road tax</Text>
            </View>
            <Chev />
          </View>
        </LinearGradient>
      </View>
      </View>
    </Pressable>
  );
}

export function TipStrip({ text }: { text: string }) {
  return (
    <View style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
      <Text style={{ fontSize: 22 }}>💡</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#8fe9e2', fontSize: 9.5, fontWeight: '800', letterSpacing: 1 }}>TIP</Text>
        <Text style={{ color: W, fontSize: 12.5, fontWeight: '700', marginTop: 2, lineHeight: 17 }}>{text}</Text>
      </View>
    </View>
  );
}

/** The door to Files: same size as My Vehicle. Traces run across the whole card into a small chip. A light travels along them and the chip glows when it arrives. */
export function FilesCard({ onPress, sheen = 0 }: { onPress: () => void; sheen?: number }) {
  const ice = '#d6fbf8'; const clock = useFilesClock();
  const TRACES = ['M0 16H70l8 8H150', 'M0 26H56l8 -8H190l10 10H238', 'M0 66H60l8 8H130', 'M0 78H90l8 -8H200l10 -10H238', 'M0 8H120l8 8H210', 'M0 86H150l8 -8H260', 'M280 38H320l8 -8H350', 'M280 47H350', 'M280 56H320l8 8H350', 'M268 20V31', 'M268 74V63'];
  const NODES: [number, number][] = [[150, 24], [238, 28], [238, 60], [130, 74], [210, 16], [260, 78], [350, 30], [350, 47], [350, 64], [268, 20], [268, 74]];
  return (
    <Pressable onPress={onPress} accessibilityLabel="Open Files" style={({ pressed }) => ({ marginTop: 12, marginBottom: 2, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 28, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.26, shadowRadius: 8, elevation: 5 }}>
        <View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
          <LinearGradient colors={['#3a8196', '#2d5a9c', '#2c2a78']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 94, paddingHorizontal: 16, justifyContent: 'center' }}>
            <LinearGradient colors={['rgba(255,255,255,.1)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44 }} />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.12)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 30 }} />
            <Svg width="100%" height="100%" viewBox="0 0 350 94" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
              <Defs>
                <SvgGrad id="fc" x1="0" y1="0" x2="350" y2="0" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={ice} stopOpacity={0.16} /><Stop offset="0.35" stopColor={ice} stopOpacity={0.12} /><Stop offset="0.7" stopColor={ice} stopOpacity={0.55} /><Stop offset="1" stopColor={ice} stopOpacity={0.7} /></SvgGrad>
              </Defs>
              <G stroke="url(#fc)" strokeWidth={1.2} fill="none">{TRACES.map((d, i) => <Path key={i} d={d} />)}</G>
              <G fill="url(#fc)">{NODES.map((n, i) => <Circle key={i} cx={n[0]} cy={n[1]} r={2.4} />)}</G>
              <Rect x={238} y={30} width={42} height={34} rx={6} fill="rgba(214,251,248,.1)" stroke={ice} strokeOpacity={0.7} strokeWidth={1.3} />
              <Rect x={249} y={39} width={20} height={16} rx={3} fill="none" stroke={ice} strokeOpacity={0.6} strokeWidth={1} />
              {[0, 1, 2].map((k) => <G key={k} stroke={ice} strokeOpacity={0.7} strokeWidth={1}><Line x1={246 + k * 13} y1={30} x2={246 + k * 13} y2={26} /><Line x1={246 + k * 13} y1={64} x2={246 + k * 13} y2={68} /></G>)}
              {clock ? <FilesLive t={clock} /> : null}
            </Svg>
            {clock ? <FilesPackets t={clock} /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 2, elevation: 2 }}>
              <GlassTile size={46} radius={16} rim="rgba(214,251,248,.55)">
                <FolderLive t={clock} />
              </GlassTile>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 }}>Files</Text>
                <Text numberOfLines={1} style={{ color: 'rgba(225,245,250,.88)', fontSize: 12, marginTop: 3, maxWidth: 130 }}>Pictures and files</Text>
              </View>
              <ChevLive t={clock}><Chev /></ChevLive>
            </View>
          </LinearGradient>
        </View>
      </View>
    </Pressable>
  );
}
