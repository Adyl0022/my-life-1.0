import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, LayoutAnimation, Platform, UIManager, Easing, PanResponder, TextInput, Keyboard, findNodeHandle, Modal, Dimensions } from 'react-native';
import { PopCard } from '../components/PopCard';
import { Chevron } from '../components/Chevron';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { useTabSlide, EqPills } from '../components/TabSlide';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, RadialGradient, Stop, Path } from 'react-native-svg';
import { useRouter, useFocusEffect } from 'expo-router';
import { Cascade, useWhenShown } from '../components/Late';
import { photoSyncOn } from '../lib/sync';
import { W_EMPTY, progressOf, statsOf, ymd, type WStore, type WItem } from '../lib/watch';
import { WIcon } from '../components/WatchViews';
import { Glass } from '../components/Glass';
import { Blob } from '../components/Bg';
import { PlannerArt } from '../components/PlannerArt';
import { GlowField } from '../components/Shine';
import { Inp, DateField, TimeField, time12, pickDate, Pill, SBtn, Sheet, Toast, todayStr, W, GP } from '../components/Ui';
import { parseQuick } from '../lib/quickParse';
import { useStored } from '../lib/store';
import { holsIn, type MyHol } from '../lib/myHolidays';
import { TOP } from '../lib/layout';
import { useRegion, regionCountry, weekStart } from '../lib/region';
import { upcomingMy, fetchMy, EMPTY_CACHE, MyCache, useHolFix, holFixKey } from '../lib/myEvents';
import { usePrayer } from '../lib/prayer';
import { useHidden } from '../lib/hidden';
import { HData, HEMPTY, getDay, cupsGoal, keyOfDate, dateOf } from '../lib/habit';
import { SubStore, SUB_EMPTY, live, dayN } from '../lib/subs';
import { DocStore, EMPTY_DOCS } from '../lib/documents';

import { confirmDelete, showAlert } from '../lib/dialog';
import { remText } from '../lib/taskRemind';
import { DayBar } from '../components/DayBar';
import { SheetHead, Lbl, GInp, Field, RepeatPicker, ReminderPicker, rptText, PrioToggle, QuickDays, CategoryPicker, LoadHint, BigBtn, FormScroll } from '../components/TaskSheet';
type Ev = { id: number; name: string; date: string; remind: string; done: boolean; doneAt?: string; time?: string; prio?: string };
type Tk = { id: number; name: string; note: string; prio: string; due: string; cat: string; status: 'todo' | 'doing' | 'done'; doneAt?: string; auto?: string; steps?: { t: string; done: boolean }[]; repeat?: string; time?: string; remind?: string };
type Data = { events: Ev[]; tasks: Tk[]; cats: string[]; nextId: number };
const EMPTY: Data = { events: [], tasks: [], cats: ['Tasks'], nextId: 1 };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const Mn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REM = ['None', 'On the day', '1 day before', '1 week before'];
const TREM = ['None', 'At the time', '10 minutes before', '1 hour before', '1 day before'];
// Two choices only: a task is a Priority or it is not. Older tasks marked High stay Priority, the rest are normal.
const isP = (p: string) => p === 'High';
const rk = (x: { prio: string }) => (isP(x.prio) ? 0 : 1);
const PC = '#ffa06b'; const PB = 'rgba(255,160,107,.2)';
// Small Priority pill shown beside the day and time chip on a priority task or event.
const PrioFlag = ({ mt = 8 }: { mt?: number }) => (<View style={{ marginTop: mt, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: PB, borderWidth: 1, borderColor: PC + '88', alignSelf: 'center' }}><Text style={{ color: PC, fontSize: 11, fontWeight: '800' }}>Priority</Text></View>);
// A task named like these can tick itself from the matching module.
const autoOf = (n: string) => { const t = (n || '').toLowerCase(); if (/\b(drink|water)\b/.test(t)) return 'water'; if (/\b(walk|steps?)\b/.test(t)) return 'steps'; if (/\b(log|record|add|enter)\b.*\b(spend|spending|expenses?)\b/.test(t)) return 'spend'; if (/\bsleep\b/.test(t)) return 'sleep'; return ''; };
const AUTO_HINT: any = { water: 'Ticks itself when you reach your water goal in Habit & Health.', steps: 'Ticks itself when you reach your step goal in Habit & Health.', spend: 'Ticks itself when you log a spending today.', sleep: 'Ticks itself when you log your sleep in Habit & Health.' };
const durTxt = (m: number) => { const h = Math.floor(m / 60), r = m % 60; const a = h ? h + (h === 1 ? ' hour' : ' hours') : ''; const b = r || !h ? r + (r === 1 ? ' minute' : ' minutes') : ''; return (a + (a && b ? ' ' : '') + b).trim(); };
const dueText = (d: string) => { const p = (d || '').split('-'); return p.length === 3 ? parseInt(p[2], 10) + ' ' + Mn[parseInt(p[1], 10) - 1] : ''; };
const DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parseD = (s: string) => { const p = (s || '').split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
const fmtD = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (s: string, n: number) => { const d = parseD(s); d.setDate(d.getDate() + n); return fmtD(d); };
const AC = Animated.createAnimatedComponent(View);
const RPT: any = { none: 'Never', day: 'Every day', week: 'Every week', month: 'Every month' };
const hhmm = (d: Date) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
// The next due date (and time, for hourly repeats) of a repeating task: one step on, and always after now.
const stepNext = (x: { due: string; time?: string; repeat?: string }, today: string): { due: string; time?: string } => {
  const r = x.repeat || 'none'; const m = /^([hd]):(\d+)$/.exec(r);
  if (m && m[1] === 'h') {
    const step = +m[2] * 3600000; const now = Date.now();
    let t = x.due && x.time ? new Date(parseD(x.due).getTime() + (+x.time.split(':')[0]) * 3600000 + (+x.time.split(':')[1]) * 60000).getTime() : now;
    let g = 0; do { t += step; } while (t <= now && g++ < 5000);
    const d = new Date(t); return { due: fmtD(d), time: hhmm(d) };
  }
  const one = (y: string) => { const t = parseD(y); if (m) t.setDate(t.getDate() + +m[2]); else if (r === 'day') t.setDate(t.getDate() + 1); else if (r === 'week') t.setDate(t.getDate() + 7); else t.setMonth(t.getMonth() + 1); return fmtD(t); };
  let n = one(x.due || today); let g = 0; while (n <= today && g++ < 400) n = one(n); return { due: n, time: x.time };
};
// Finish tasks. A repeating task leaves a fresh copy for its next date, with its steps unticked.
const finish = (base: Data, ids: number[]): Data => {
  let nid = base.nextId; const add: Tk[] = []; const t0 = todayStr();
  const tasks = base.tasks.map((x) => {
    if (!ids.includes(x.id) || x.status === 'done') return x;
    if (x.repeat && x.repeat !== 'none') add.push({ ...x, id: nid++, ...stepNext(x, t0), status: 'todo', doneAt: undefined, steps: (x.steps || []).map((z) => ({ ...z, done: false })) });
    return { ...x, status: 'done' as const, doneAt: t0 };
  });
  return { ...base, tasks: [...tasks, ...add], nextId: nid };
};
// Swipe right to finish, swipe left to move. The colour behind shows what will happen.
const SwipeRow = ({ onDone, onMove, children }: { onDone: () => void; onMove: () => void; children: React.ReactNode }) => {
  const x = useRef(new Animated.Value(0)).current;
  const cb = useRef({ onDone, onMove }); cb.current = { onDone, onMove };
  const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) => x.setValue(Math.max(-150, Math.min(150, g.dx))),
    onPanResponderRelease: (_e, g) => {
      if (g.dx > 90) Animated.timing(x, { toValue: 420, duration: 170, useNativeDriver: true }).start(() => { cb.current.onDone(); x.setValue(0); });
      else if (g.dx < -90) { cb.current.onMove(); back(); } else back();
    },
    onPanResponderTerminate: back,
  })).current;
  return (
    <View style={{ overflow: 'hidden', borderRadius: 20 }}>
      <AC pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, right: 0, backgroundColor: '#2dd4bf', opacity: x.interpolate({ inputRange: [0, 50], outputRange: [0, 0.55], extrapolate: 'clamp' }), justifyContent: 'center', paddingLeft: 18 }}><Text style={{ color: '#06241d', fontSize: 13, fontWeight: '800' }}>✓  Done</Text></AC>
      <AC pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, right: 0, backgroundColor: '#7c9cff', opacity: x.interpolate({ inputRange: [-50, 0], outputRange: [0.55, 0], extrapolate: 'clamp' }), justifyContent: 'center', alignItems: 'flex-end', paddingRight: 18 }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>Move to another day</Text></AC>
      <AC {...pan.panHandlers} style={{ transform: [{ translateX: x }] }}>{children}</AC>
    </View>
  );
};
// The Right Now card changes colour with the moment: red for a priority, gold near prayer, orange when something is late, green when all is clear, indigo at night.
const MOODS: Record<string, { k: string; g: [string, string]; a: string; b: string }> = {
  normal: { k: 'normal', g: ['rgba(45,212,191,.3)', 'rgba(142,168,255,.2)'], a: '#5eead4', b: 'rgba(143,233,226,.4)' },
  urgent: { k: 'urgent', g: ['rgba(255,70,95,.58)', 'rgba(255,140,90,.26)'], a: '#ff9fb0', b: 'rgba(255,140,150,.65)' },
  late: { k: 'late', g: ['rgba(255,170,80,.52)', 'rgba(255,107,129,.24)'], a: '#ffc48a', b: 'rgba(255,190,120,.6)' },
  prayer: { k: 'prayer', g: ['rgba(255,210,125,.42)', 'rgba(94,231,181,.26)'], a: '#ffd27d', b: 'rgba(255,210,125,.65)' },
  clear: { k: 'clear', g: ['rgba(52,211,153,.42)', 'rgba(45,212,191,.2)'], a: '#7df0a0', b: 'rgba(125,240,160,.55)' },
  night: { k: 'night', g: ['rgba(124,156,255,.44)', 'rgba(183,148,255,.3)'], a: '#b8c6ff', b: 'rgba(160,170,255,.6)' },
  morning: { k: 'morning', g: ['rgba(255,176,128,.56)', 'rgba(255,121,176,.4)'], a: '#fff0dc', b: 'rgba(255,205,160,.7)' },
  health: { k: 'health', g: ['rgba(56,189,248,.44)', 'rgba(129,140,248,.26)'], a: '#9edcff', b: 'rgba(125,211,252,.62)' },
};
const RightNow = ({ mood, children }: { mood: typeof MOODS.normal; children: React.ReactNode }) => {
  const [prev, setPrev] = useState(mood); const [cur, setCur] = useState(mood);
  const f = useRef(new Animated.Value(1)).current; const br = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (mood.k === cur.k) return; setPrev(cur); setCur(mood); f.setValue(0); Animated.timing(f, { toValue: 1, duration: 700, useNativeDriver: true }).start(); }, [mood.k]);
  useEffect(() => { const d2 = mood.k === 'urgent' ? 1300 : 2600; const l = Animated.loop(Animated.sequence([Animated.timing(br, { toValue: 1, duration: d2, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(br, { toValue: 0, duration: d2, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])); l.start(); return () => l.stop(); }, [mood.k]);
  const fill = { position: 'absolute' as const, left: 0, top: 0, right: 0, bottom: 0 };
  return (
    <View style={{ marginTop: 10 }}>
    <AC pointerEvents="none" style={{ position: 'absolute', left: -10, right: -10, top: -10, bottom: -10, borderRadius: 36, backgroundColor: cur.a, opacity: br.interpolate({ inputRange: [0, 1], outputRange: [0.02, 0.09] }) }} />
    <AC pointerEvents="none" style={{ position: 'absolute', left: -5, right: -5, top: -5, bottom: -5, borderRadius: 31, backgroundColor: cur.a, opacity: br.interpolate({ inputRange: [0, 1], outputRange: [0.04, 0.17] }) }} />
    <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1.2, borderColor: cur.b, backgroundColor: '#1b2360', padding: 16 }}>
      <LinearGradient colors={prev.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={fill} />
      <AC pointerEvents="none" style={[fill, { opacity: f }]}><LinearGradient colors={cur.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={fill} /></AC>
      <AC pointerEvents="none" style={[fill, { backgroundColor: cur.a, opacity: br.interpolate({ inputRange: [0, 1], outputRange: [0.02, 0.3] }) }]} />
      <AC pointerEvents="none" style={[fill, { borderRadius: 26, borderWidth: 1.2, borderColor: cur.a, opacity: br.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.9] }) }]} />
      {children}
    </View>
    </View>
  );
};
// The Today Story card on the Today tab: a slow drifting glow, a few twinkling stars and a soft light that sweeps across now and then. Everything moves on the native side, slowly, so it stays calm and light.
const StoryCard = ({ score, chips, onPress }: { score: number | null; chips: { l: string; v: string }[]; onPress: () => void }) => {
  const [w, setW] = useState(360);
  const d1 = useRef(new Animated.Value(0)).current; const d2 = useRef(new Animated.Value(0)).current; const tw = useRef(new Animated.Value(0)).current; const sw = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const loop = (v: Animated.Value, dur: number) => Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: dur, easing: ease, useNativeDriver: true })]));
    const a = [loop(d1, 9000), loop(d2, 12000), loop(tw, 2600)];
    const sweep = Animated.loop(Animated.sequence([Animated.delay(2600), Animated.timing(sw, { toValue: 1, duration: 2800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(sw, { toValue: 0, duration: 0, useNativeDriver: true })]));
    a.forEach((x) => x.start()); sweep.start();
    return () => { a.forEach((x) => x.stop()); sweep.stop(); };
  }, []);
  const head = score == null ? 'A quiet day' : score >= 80 ? 'A strong day' : score >= 55 ? 'A steady day' : 'A gentle day';
  const R = 27, C = 2 * Math.PI * R, pc = score == null ? 0 : Math.max(0.02, Math.min(1, score / 100));
  const stars = [[0.62, 14, 3], [0.74, 30, 2], [0.86, 12, 2.5], [0.55, 40, 2], [0.93, 38, 2]];
  return (
    <Pressable onPress={onPress} accessibilityLabel="Open Today Story" style={{ marginTop: 12 }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1.2, borderColor: 'rgba(143,233,226,.38)', backgroundColor: '#1b2360', padding: 16 }}>
        <LinearGradient colors={['#1c2766', '#2a2f80', '#1a3d6e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <AC pointerEvents="none" style={{ position: 'absolute', left: -50, top: -70, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(94,234,212,.17)', transform: [{ translateX: d1.interpolate({ inputRange: [0, 1], outputRange: [0, 46] }) }, { translateY: d1.interpolate({ inputRange: [0, 1], outputRange: [0, 18] }) }] }} />
        <AC pointerEvents="none" style={{ position: 'absolute', right: -60, bottom: -90, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(183,148,255,.22)', transform: [{ translateX: d2.interpolate({ inputRange: [0, 1], outputRange: [0, -40] }) }, { translateY: d2.interpolate({ inputRange: [0, 1], outputRange: [0, -20] }) }] }} />
        {stars.map((st, i) => (
          <AC key={i} pointerEvents="none" style={{ position: 'absolute', left: w * st[0], top: st[1], width: st[2] * 2, height: st[2] * 2, borderRadius: st[2], backgroundColor: '#fff', opacity: i % 2 ? tw.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.85] }) : tw.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0.15] }) }} />
        ))}
        <AC pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 130, transform: [{ translateX: sw.interpolate({ inputRange: [0, 1], outputRange: [-150, w + 20] }) }, { skewX: '-18deg' }] }}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.14)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </AC>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>TODAY STORY</Text>
            <Text style={{ color: W, fontSize: 24, fontWeight: '800', marginTop: 4 }}>{head}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}><Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 13, fontWeight: '700' }}>See how your day went</Text><Chevron dir="right" size={20} /></View>
          </View>
          {score != null ? (
            <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute' }}>
                <Defs><SvgGrad id="tsr" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#5eead4" /><Stop offset="1" stopColor="#9db4ff" /></SvgGrad></Defs>
                <Circle cx={35} cy={35} r={R} stroke="rgba(255,255,255,.16)" strokeWidth={6} fill="none" />
                <Circle cx={35} cy={35} r={R} stroke="url(#tsr)" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={C + ' ' + C} strokeDashoffset={C * (1 - pc)} rotation={-90} origin="35,35" />
              </Svg>
              <Text style={{ color: W, fontSize: 19, fontWeight: '800' }}>{score}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          {chips.map((c) => (
            <View key={c.l} style={{ flex: 1, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{c.v}</Text>
              <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 10.5, fontWeight: '700', marginTop: 2 }}>{c.l}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
};
// The Watchlist card on the Today tab (owner only): same size as the Today Story card. Bold and colourful: a pink, orange and violet mix, a giant faint "E4" that follows the title you are on (the first letter for a movie), a play button with the progress ring around it, and glass tiles.
const WatchCard = ({ it, chips, onPress }: { it: WItem | undefined; chips: { l: string; v: string }[]; onPress: () => void }) => {
  const [w, setW] = useState(360); const [hh, setHh] = useState(175);
  const dr = useRef(new Animated.Value(0)).current; const hl = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const a = [
      Animated.loop(Animated.sequence([Animated.timing(dr, { toValue: 1, duration: 10000, easing: ease, useNativeDriver: true }), Animated.timing(dr, { toValue: 0, duration: 10000, easing: ease, useNativeDriver: true })])),
      Animated.loop(Animated.sequence([Animated.timing(hl, { toValue: 1, duration: 2800, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(hl, { toValue: 0, duration: 0, useNativeDriver: true }), Animated.delay(600)])),
    ];
    a.forEach((x) => x.start());
    return () => { a.forEach((x) => x.stop()); };
  }, []);
  const R = 32, C = 2 * Math.PI * R; const pc = it && it.kind === 'tv' && it.eps ? Math.max(0.03, Math.min(1, it.episode / it.eps)) : 0;
  const mark = it ? (it.kind === 'tv' && it.episode > 0 ? 'E' + it.episode : ((it.title.match(/[A-Za-z0-9]/) || ['W'])[0]).toUpperCase()) : 'W';
  const mfs = mark.length >= 3 ? 96 : 140;
  return (
    <Pressable onPress={onPress} accessibilityLabel="Open Watchlist" style={{ marginTop: 12 }}>
      <View onLayout={(e) => { setW(e.nativeEvent.layout.width); setHh(e.nativeEvent.layout.height); }} style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1.2, borderColor: 'rgba(255,255,255,.16)', backgroundColor: '#0d0818', padding: 16 }}>
        <LinearGradient colors={['#1a0a22', '#0f0b2a', '#0a1430']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <AC pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: hh, transform: [{ translateX: dr.interpolate({ inputRange: [0, 1], outputRange: [0, 26] }) }] }}>
          <Svg width={w + 26} height={hh} style={{ position: 'absolute', left: -26, top: 0 }}>
            <Defs>
              <RadialGradient id="wb1" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#6a3dff" stopOpacity="0.6" /><Stop offset="1" stopColor="#6a3dff" stopOpacity="0" /></RadialGradient>
              <RadialGradient id="wb2" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#14b8c4" stopOpacity="0.34" /><Stop offset="1" stopColor="#14b8c4" stopOpacity="0" /></RadialGradient>
              <RadialGradient id="wb3" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#ff2e5b" stopOpacity="0.55" /><Stop offset="1" stopColor="#ff2e5b" stopOpacity="0" /></RadialGradient>
            </Defs>
            <Circle cx={w * 0.95} cy={hh} r={150} fill="url(#wb1)" />
            <Circle cx={w * 0.12} cy={hh + 15} r={120} fill="url(#wb2)" />
            <Circle cx={w * 0.62} cy={-10} r={110} fill="url(#wb3)" />
          </Svg>
        </AC>
        <Text pointerEvents="none" numberOfLines={1} style={{ position: 'absolute', right: 10, top: mark.length >= 3 ? 8 : -14, fontSize: mfs, lineHeight: mfs, fontWeight: '900', letterSpacing: -6, color: 'rgba(255,255,255,.09)' }}>{mark}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={{ color: '#ffc83d', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>{it ? 'CONTINUE WATCHING' : 'WATCHLIST'}</Text>
            <Text numberOfLines={1} style={{ color: W, fontSize: 24, fontWeight: '800', marginTop: 4 }}>{it ? it.title : 'Your watchlist'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.8)', fontSize: 13, fontWeight: '700', flexShrink: 1 }}>{it ? (progressOf(it) || ('Movie' + (it.year ? ' · ' + it.year : ''))) : 'Movies and series you follow'}</Text><Chevron dir="right" size={20} /></View>
          </View>
          <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
            <AC pointerEvents="none" style={{ position: 'absolute', width: 54, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: '#fff', opacity: hl.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: hl.interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] }) }] }} />
            {pc > 0 ? (
              <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute' }}>
                <Circle cx={35} cy={35} r={R} stroke="rgba(255,255,255,.22)" strokeWidth={4} fill="none" />
                <Circle cx={35} cy={35} r={R} stroke="#ff4d6d" strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={C + ' ' + C} strokeDashoffset={C * (1 - pc)} rotation={-90} origin="35,35" />
              </Svg>
            ) : null}
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M8 5v14l11-7z" fill="#ff3d6e" /></Svg>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          {chips.map((c) => (
            <View key={c.l} style={{ flex: 1, paddingVertical: 9, paddingHorizontal: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.11)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{c.v}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: 'rgba(255,255,255,.7)', fontSize: 10.5, fontWeight: '700', marginTop: 2 }}>{c.l}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
};
// Today Story in a proper card: the day score, then a tile for each part of the day, then a look at tomorrow.
type SItem = { id: number | string; name: string; done: boolean; sub: string; task: Tk };
type STile = { t: string; v: string; sub: string; r: number | null; c: string; items?: SItem[] };
// A finished task: the tick pops, a few sparks and dust drift away, the row fades and folds up, then it moves to Done. Slow on purpose so it feels smooth.
try { if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true); } catch (e) {}
const SNAP_MS = 1500, SNAP_FOLD = 0;
const SPARK = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ a: (i / 8) * Math.PI * 2, d: 26 + (i % 3) * 8, c: i % 2 ? '#ffd24a' : '#5ee7df' }));
// Fine dust: many tiny specks of different size that leave one after another, drift up with a little sway and fade, like real dust.
const rnd = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const DUST = Array.from({ length: 22 }, (_, i) => ({ x: 8 + rnd(i, 1) * 80, y: 20 + rnd(i, 2) * 60, d: 16 + rnd(i, 3) * 34, s: 2 + rnd(i, 4) * 3.4, st: rnd(i, 5) * 0.32, sw: (rnd(i, 6) - 0.5) * 22, o: 0.45 + rnd(i, 7) * 0.4 }));
function Snap({ on, children }: { on: boolean; children: React.ReactNode }) {
  const p = useRef(new Animated.Value(0)).current; const h = useRef(new Animated.Value(1)).current; const [ht, setHt] = useState(0);
  useEffect(() => {
    if (!on) { p.setValue(0); h.setValue(1); return; }
    const a = Animated.timing(p, { toValue: 1, duration: SNAP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }); a.start(); return () => a.stop();
  }, [on]);
  return (
    <Animated.View>
      <Animated.View onLayout={(e) => { if (!on) setHt(Math.round(e.nativeEvent.layout.height)); }} style={{ opacity: p.interpolate({ inputRange: [0, 0.4, 0.95], outputRange: [1, 0.85, 0] }) }}>
        {children}
        {on ? <>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18, backgroundColor: 'rgba(94,231,223,.2)', opacity: p.interpolate({ inputRange: [0, 0.2, 0.6, 1], outputRange: [0, 1, 0.4, 0] }) }} />
        {SPARK.map((q, i) => (
          <Animated.View key={'s' + i} pointerEvents="none" style={{ position: 'absolute', left: 38, top: '50%', width: 6, height: 6, borderRadius: 3, backgroundColor: q.c, opacity: p.interpolate({ inputRange: [0, 0.1, 0.6, 1], outputRange: [0, 1, 0.8, 0] }), transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(q.a) * q.d] }) }, { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(q.a) * q.d] }) }, { scale: p.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.2, 0.3] }) }] }} />
        ))}
        {DUST.map((q, i) => (
          <Animated.View key={'d' + i} pointerEvents="none" style={{ position: 'absolute', left: q.x + '%', top: q.y + '%', width: q.s, height: q.s, borderRadius: q.s / 2, backgroundColor: 'rgba(255,255,255,.9)', opacity: p.interpolate({ inputRange: [0, q.st, q.st + 0.12, 0.85, 1], outputRange: [0, 0, q.o, q.o * 0.25, 0] }), transform: [{ translateY: p.interpolate({ inputRange: [0, q.st, 1], outputRange: [0, 0, -q.d] }) }, { translateX: p.interpolate({ inputRange: [0, q.st, 0.6, 1], outputRange: [0, 0, q.sw, q.sw * 1.7] }) }, { scale: p.interpolate({ inputRange: [0, q.st, 1], outputRange: [0.6, 1, 0.3] }) }] }} />
        ))}
        </> : null}
      </Animated.View>
    </Animated.View>
  );
}
// A task that has just moved to Done grows in softly instead of appearing all at once.
function Enter({ on, children }: { on: boolean; children: React.ReactNode }) {
  const p = useRef(new Animated.Value(on ? 0 : 1)).current;
  useEffect(() => { if (!on) return; p.setValue(0); const a = Animated.timing(p, { toValue: 1, duration: 1100, delay: 350, easing: Easing.out(Easing.cubic), useNativeDriver: true }); a.start(); return () => a.stop(); }, [on]);
  return <Animated.View style={{ opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }, { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] }}>{children}</Animated.View>;
}
const StoryPop = ({ open, onClose, score, plan, body, tomorrow, tips, onOpenTask, onMove }: { open: boolean; onClose: () => void; score: number | null; plan: STile[]; body: STile[]; tomorrow: string; tips: string[]; onOpenTask: (x: Tk) => void; onMove: (ids: number[]) => void }) => {
  const [pick, setPick] = useState<string | null>(null); const [last, setLast] = useState<STile | null>(null); const [moved, setMoved] = useState('');
  useEffect(() => { if (!moved) return; const t = setTimeout(() => setMoved(''), 3200); return () => clearTimeout(t); }, [moved]);
  const ins = useSafeAreaInsets(); const scrollMax = Math.max(150, Dimensions.get('window').height - ins.top - ins.bottom - 48 - 300);
  const a = useRef(new Animated.Value(0)).current; const c = useRef(new Animated.Value(1)).current; const [vis, setVis] = useState(open); const [closing, setClosing] = useState(false);
  // Opens slowly and softly: the dark backdrop fades in and the card rises from below. It closes more quietly: the card stays where it is, loses its glow and fades away while the backdrop fades out. Nothing slides, so there is no second copy of the card on the way out.
  useEffect(() => {
    if (open) { setClosing(false); c.setValue(1); setVis(true); a.setValue(0); Animated.timing(a, { toValue: 1, duration: 620, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true }).start(); }
    else {
      setClosing(true);
      Animated.parallel([
        Animated.timing(c, { toValue: 0, duration: 420, easing: Easing.bezier(0.4, 0, 0.6, 1), useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 520, easing: Easing.bezier(0.4, 0, 0.6, 1), useNativeDriver: true }),
      ]).start(({ finished }) => { if (finished) { setVis(false); setClosing(false); } });
    }
  }, [open, a, c]);
  if (!vis) return null;
  const head = score == null ? 'A quiet day' : score >= 80 ? 'A strong day' : score >= 55 ? 'A steady day' : 'A gentle day';
  const note = score == null ? 'Nothing logged yet today.' : score >= 80 ? 'You looked after your body and got things done.' : score >= 55 ? 'A good base. A little more tomorrow adds up.' : 'Rest counts too. Start small tomorrow.';
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingTop: ins.top + 16, paddingBottom: ins.bottom + 16 }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5,8,24,.72)', opacity: a }} />
        <Pressable onPress={onClose} accessibilityLabel="Close Today Story" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <Animated.View pointerEvents={closing ? 'none' : 'auto'} style={{ width: '100%', maxWidth: 400, opacity: closing ? c : 1, transform: [{ translateY: closing ? 0 : a.interpolate({ inputRange: [0, 1], outputRange: [Dimensions.get('window').height * 0.45, 0] }) }, { scale: closing ? c.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) : a.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
          <View>
            <PopCard tone="info" flat={closing} badge={false}>
              {/* The day score as a glowing ring, in place of a round icon. */}
              <View style={{ alignItems: 'center', marginBottom: 10 }}>
                <View style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}>
                  <Svg width={84} height={84} viewBox="0 0 84 84" style={{ position: 'absolute' }}>
                    <Defs><SvgGrad id="tsp" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#5eead4" /><Stop offset="1" stopColor="#9db4ff" /></SvgGrad></Defs>
                    <Circle cx={42} cy={42} r={36} stroke="rgba(255,255,255,.12)" strokeWidth={7} fill="none" />
                    {score != null && score > 0 ? <Circle cx={42} cy={42} r={36} stroke="url(#tsp)" strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={2 * Math.PI * 36 + ' ' + 2 * Math.PI * 36} strokeDashoffset={2 * Math.PI * 36 * (1 - Math.min(score, 100) / 100)} rotation={-90} origin="42,42" /> : null}
                  </Svg>
                  <Text style={{ color: W, fontSize: 26, fontWeight: '800' }}>{score != null ? score : '–'}</Text>
                </View>
              </View>
              <Text style={{ color: W, fontSize: 21, fontWeight: '800', textAlign: 'center' }}>Today Story</Text>
              <Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800', textAlign: 'center', marginTop: 6 }}>{head + (score != null ? ' · ' + score + ' of 100' : '')}</Text>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 4 }}>{note}</Text>
              <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: scrollMax }}>
              {[['YOUR PLAN', plan], ['YOUR BODY', body]].map((g: any) => (g[1].length ? (
                <View key={g[0]}>
                  <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1, marginTop: 16, marginBottom: 8, marginLeft: 2 }}>{g[0] === 'YOUR PLAN' ? 'YOUR PLAN · TAP A BOX TO SEE IT' : g[0]}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {g[1].map((x: STile) => {
                      const tap = !!x.items; const on = pick === x.t;
                      return (
                        <Pressable key={x.t} disabled={!tap} onPress={() => { if (on) setPick(null); else { setPick(x.t); setLast(x); } }} accessibilityLabel={tap ? 'Show ' + x.t : x.t} style={{ width: g[1].length === 3 ? '31%' : '48%', flexGrow: 1 }}>
                          <View style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: on ? 'rgba(143,233,226,.14)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: on ? 'rgba(143,233,226,.7)' : 'rgba(255,255,255,.14)' }}>
                            <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 }}>{x.t.toUpperCase()}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ flex: 1, color: W, fontSize: 18, fontWeight: '800' }}>{x.v}</Text>
                              {tap ? <Chevron open={on} size={18} /> : null}
                            </View>
                            <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 1 }}>{x.sub}</Text>
                            {x.r != null ? <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 8, overflow: 'hidden' }}><View style={{ width: Math.max(4, Math.round(Math.min(x.r, 1) * 100)) + '%', height: 5, borderRadius: 3, backgroundColor: x.c }} /></View> : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  {g[0] === 'YOUR PLAN' ? (
                    <Expand open={!!pick} swap={pick || ''}>
                      <View style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(143,233,226,.3)', gap: 2 }}>
                        <Text style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '800', marginBottom: 4 }}>{last ? last.t + ' · ' + (last.items || []).length : ''}</Text>
                        {last && (last.items || []).length ? (last.items || []).map((it) => (
                          <Pressable key={String(it.id)} onPress={() => onOpenTask(it.task)} accessibilityLabel={'Open ' + it.name}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                              <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: it.done ? '#2dd4bf' : 'rgba(143,233,226,.7)', backgroundColor: it.done ? '#2dd4bf' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{it.done ? <Text style={{ color: '#06241d', fontSize: 11, fontWeight: '900' }}>✓</Text> : null}</View>
                              <View style={{ flex: 1 }}>
                                <Text style={{ color: W, fontSize: 13.5, fontWeight: '700', opacity: it.done ? 0.6 : 1, textDecorationLine: it.done ? 'line-through' : 'none' }}>{it.name}</Text>
                                {it.sub ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 1 }}>{it.sub}</Text> : null}
                              </View>
                              <Chevron dir="right" size={16} />
                            </View>
                          </Pressable>
                        )) : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, paddingVertical: 6 }}>Nothing here. That is good.</Text>}
                        {last && (last.t === 'Carried over' || last.t === 'Late') && (last.items || []).some((z) => !z.done) ? (
                          <Pressable buzz onPress={() => { const ids = (last.items || []).filter((z) => !z.done).map((z) => z.task.id); onMove(ids); setMoved(ids.length + (ids.length === 1 ? ' task' : ' tasks') + ' moved to tomorrow'); setPick(null); }} accessibilityLabel="Move all to tomorrow" style={{ marginTop: 8 }}>
                            <View style={{ paddingVertical: 11, borderRadius: 999, alignItems: 'center', backgroundColor: 'rgba(143,233,226,.16)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)' }}><Text style={{ color: '#bff5ef', fontSize: 13, fontWeight: '800' }}>Move all to tomorrow</Text></View>
                          </Pressable>
                        ) : null}
                      </View>
                    </Expand>
                  ) : null}
                </View>
              ) : null))}
              {moved ? <Text style={{ color: '#7df0c6', fontSize: 12.5, fontWeight: '800', textAlign: 'center', marginTop: 12 }}>{'✓  ' + moved}</Text> : null}
              <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(143,233,226,.1)', borderWidth: 1, borderColor: 'rgba(143,233,226,.3)' }}>
                <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 }}>TOMORROW</Text>
                {tomorrow.split('\n').map((part, i) => (<Text key={i} style={{ color: W, fontSize: 13.5, fontWeight: '700', lineHeight: 20, marginTop: i ? 2 : 3 }}>{part}</Text>))}
                {tips.length ? (
                  <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(143,233,226,.22)', gap: 7 }}>
                    <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7 }}>TIPS FOR TOMORROW</Text>
                    {tips.map((t) => (<View key={t} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ color: '#8fe9e2', fontSize: 13 }}>•</Text><Text style={{ flex: 1, color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 18 }}>{t}</Text></View>))}
                  </View>
                ) : null}
              </View>
              </ScrollView>
              <Pressable buzz onPress={onClose} accessibilityLabel="Close" style={{ marginTop: 18 }}>
                <View style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Close</Text></View>
              </Pressable>
            </PopCard>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};
// Opens and closes downwards: the height and the fade are driven by one smooth animation.
const Expand = ({ open, children, swap }: { open: boolean; children: React.ReactNode; swap?: string }) => {
  const a = useRef(new Animated.Value(open ? 1 : 0)).current; const hv = useRef(new Animated.Value(0)).current; const c = useRef(new Animated.Value(1)).current;
  const hRef = useRef(0); const openRef = useRef(open); openRef.current = open;
  const ease = Easing.bezier(0.33, 1, 0.68, 1);
  useEffect(() => { Animated.timing(a, { toValue: open ? 1 : 0, duration: 420, easing: ease, useNativeDriver: false }).start(); Animated.timing(hv, { toValue: open ? hRef.current : 0, duration: 420, easing: ease, useNativeDriver: false }).start(); }, [open]);
  useEffect(() => { if (!openRef.current) return; c.setValue(0.25); Animated.timing(c, { toValue: 1, duration: 360, easing: ease, useNativeDriver: false }).start(); }, [swap]);
  const onH = (h: number) => { const first = hRef.current === 0; hRef.current = h; if (!openRef.current) return; if (first) hv.setValue(h); else Animated.timing(hv, { toValue: h, duration: 360, easing: ease, useNativeDriver: false }).start(); };
  return (
    <Animated.View style={{ height: hv, opacity: a.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0.6, 1] }), overflow: 'hidden' }}>
      <Animated.View onLayout={(e) => onH(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: c }}>{children}</Animated.View>
    </Animated.View>
  );
};
// One stop on the day line. The "now" stop pulses softly.
const TNode = ({ s, ic }: { s: 'done' | 'now' | 'next' | 'far' | 'late'; ic: string }) => {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (s !== 'now') return; const a = Animated.loop(Animated.timing(p, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true })); a.start(); return () => a.stop(); }, [s]);
  const bg = s === 'done' ? '#2dd4bf' : s === 'now' ? '#8ea8ff' : '#10153a';
  const bd = s === 'done' ? '#2dd4bf' : s === 'now' ? '#c7d2ff' : s === 'next' ? 'rgba(142,168,255,.55)' : s === 'late' ? '#ff6b81' : 'rgba(255,255,255,.3)';
  return (
    <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      {s === 'now' ? <AC pointerEvents="none" style={{ position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: '#8ea8ff', opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] }} /> : null}
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: bg, borderWidth: 2, borderColor: bd, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: s === 'done' ? 13 : 12, color: s === 'done' ? '#06241d' : W, fontWeight: '800' }}>{s === 'done' ? '✓' : ic}</Text>
      </View>
    </View>
  );
};
// Two rings: body (water, steps, sleep) outside, tasks inside. The number in the middle is the day score.
const DayRing = ({ body, work, score, onPress, more }: { body: number | null; work: number | null; score: number | null; onPress: () => void; more: boolean }) => {
  const C1 = 2 * Math.PI * 52, C2 = 2 * Math.PI * 36;
  // The rings fill up and the number counts up when the screen opens, and again (from where they were) when the score changes.
  const tgt = { b: body || 0, w: work || 0, s: score == null ? 0 : score };
  const from = useRef({ b: 0, w: 0, s: 0 }).current; const p = useRef(new Animated.Value(1)).current; const [t, setT] = useState(0);
  const shown = useRef({ b: 0, w: 0, s: 0 }).current; const seen = useWhenShown(); // fills once its card has appeared
  useEffect(() => {
    if (!seen) return;
    from.b = shown.b; from.w = shown.w; from.s = shown.s; p.setValue(0);
    // Redrawn only when the fill moves by a whole percent (not every frame), and quicker, so the planner opens smoothly.
    let lastStep = -1;
    const id = p.addListener(({ value }) => { const st = Math.round(value * 100); if (st === lastStep) return; lastStep = st; shown.b = from.b + (tgt.b - from.b) * value; shown.w = from.w + (tgt.w - from.w) * value; shown.s = from.s + (tgt.s - from.s) * value; setT(value); });
    Animated.timing(p, { toValue: 1, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => { p.removeListener(id); setT(1); });
    return () => { p.removeListener(id); };
  }, [tgt.b, tgt.w, tgt.s, seen]);
  const bv = t >= 1 ? tgt.b : shown.b, wv = t >= 1 ? tgt.w : shown.w, sv = t >= 1 ? tgt.s : shown.s;
  return (
    <Pressable fx={false} onPress={onPress} accessibilityLabel={more ? 'Show less' : 'Show more'} style={{ alignItems: 'center' }}>
      <View style={{ width: 84, height: 84 }}>
        <Svg width={84} height={84} viewBox="0 0 120 120">
          <Circle cx={60} cy={60} r={52} stroke="rgba(255,255,255,.13)" strokeWidth={11} fill="none" />
          <Circle cx={60} cy={60} r={36} stroke="rgba(255,255,255,.13)" strokeWidth={11} fill="none" />
          {bv > 0.5 ? <Circle cx={60} cy={60} r={52} stroke="#2dd4bf" strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={C1} strokeDashoffset={C1 * (1 - bv / 100)} transform="rotate(-90 60 60)" /> : null}
          {wv > 0.5 ? <Circle cx={60} cy={60} r={36} stroke="#8ea8ff" strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={C2} strokeDashoffset={C2 * (1 - wv / 100)} transform="rotate(-90 60 60)" /> : null}
        </Svg>
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, fontWeight: '800' }}>{score == null ? '–' : Math.round(sv)}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 12 }}>
        <Text style={{ color: 'rgba(255,255,255,.88)', fontSize: 11, fontWeight: '800' }}>{more ? 'Show less' : 'Show more'}</Text>
        <Chevron open={more} size={16} />
      </View>
    </Pressable>
  );
};
// The load ring: how many tasks are planned compared with how many you usually finish in a day.
const LoadCard = ({ planned, usual, moveN, onMove }: { planned: number; usual: number; moveN: number; onMove: () => void }) => {
  const f = useRef(new Animated.Value(0)).current;
  useEffect(() => { f.setValue(0); Animated.timing(f, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [planned, usual]);
  const over = planned > usual; const r = 46, C = 2 * Math.PI * r, g = 7;
  const a = over ? (usual / planned) * C : (Math.min(planned, usual) / Math.max(usual, 1)) * C; const b = over ? C - a : 0;
  const tone = over ? '#ff8fab' : '#8fe9e2';
  return (
    <View style={{ marginTop: 14, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: over ? 'rgba(255,140,150,.5)' : 'rgba(143,233,226,.5)', backgroundColor: '#1e2560', padding: 18 }}>
      <LinearGradient colors={[tone + '55', tone + '00']} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <AC style={{ opacity: f, transform: [{ scale: f.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }, { rotate: f.interpolate({ inputRange: [0, 1], outputRange: ['-60deg', '0deg'] }) }] }}>
          <Svg width={116} height={116} viewBox="0 0 120 120">
            <Defs>
              <SvgGrad id="lt" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#8fe9e2" /><Stop offset="1" stopColor="#7c9cff" /></SvgGrad>
              <SvgGrad id="lw" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffc46b" /><Stop offset="1" stopColor="#ff6b81" /></SvgGrad>
            </Defs>
            <Circle cx={60} cy={60} r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={11} />
            {a > g ? <Circle cx={60} cy={60} r={r} fill="none" stroke="#7c9cff" strokeOpacity={0.25} strokeWidth={17} strokeLinecap="round" strokeDasharray={(a - g) + ' ' + C} transform="rotate(-90 60 60)" /> : null}
            {a > g ? <Circle cx={60} cy={60} r={r} fill="none" stroke="url(#lt)" strokeWidth={11} strokeLinecap="round" strokeDasharray={(a - g) + ' ' + C} transform="rotate(-90 60 60)" /> : null}
            {b > g ? <Circle cx={60} cy={60} r={r} fill="none" stroke="#ff6b81" strokeOpacity={0.25} strokeWidth={17} strokeLinecap="round" strokeDasharray={(b - g) + ' ' + C} strokeDashoffset={-a} transform="rotate(-90 60 60)" /> : null}
            {b > g ? <Circle cx={60} cy={60} r={r} fill="none" stroke="url(#lw)" strokeWidth={11} strokeLinecap="round" strokeDasharray={(b - g) + ' ' + C} strokeDashoffset={-a} transform="rotate(-90 60 60)" /> : null}
          </Svg>
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: W, fontSize: 30, fontWeight: '800' }}>{planned}</Text>
            <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 9.5, fontWeight: '700', letterSpacing: 0.8 }}>PLANNED</Text>
          </View>
        </AC>
        <View style={{ flex: 1 }}>
          <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.5 }}>YOUR LOAD</Text>
          <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{over ? 'Busier than your usual' : 'Nicely balanced'}</Text>
          <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 17, marginTop: 4 }}>{over ? 'You usually finish ' + usual + ' a day. This is ' + (planned - usual) + ' more.' : planned < usual ? planned + ' planned. You can fit ' + (usual - planned) + ' more if you want.' : planned + ' planned, about what you usually finish.'}</Text>
          <View style={{ flexDirection: 'row', gap: 7, marginTop: 10, flexWrap: 'wrap' }}>
            <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(143,233,226,.2)' }}><Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800' }}>{'● Usual ' + usual}</Text></View>
            {over ? <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(255,140,120,.22)' }}><Text style={{ color: '#ffb08a', fontSize: 11, fontWeight: '800' }}>{'● Extra ' + (planned - usual)}</Text></View> : null}
          </View>
        </View>
      </View>
      {over && moveN > 0 ? <Pressable onPress={onMove} style={{ marginTop: 16 }}><LinearGradient colors={['#ff8fab', '#ffc46b']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 13, borderRadius: 99, alignItems: 'center' }}><Text style={{ color: '#2a1030', fontSize: 13.5, fontWeight: '800' }}>{'Move ' + moveN + ' to tomorrow'}</Text></LinearGradient></Pressable> : null}
    </View>
  );
};
const cyc = (a: string[], v: string) => a[(a.indexOf(v) + 1) % a.length];

// One Malaysia-event card. It slides/fades in when it appears and fades/collapses out when its day has passed.
const MyRow = ({ leaving, fresh, children }: { leaving: boolean; fresh: boolean; children: React.ReactNode }) => {
  const p = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  useEffect(() => { Animated.timing(p, { toValue: leaving ? 0 : 1, duration: 500, useNativeDriver: false }).start(); }, [leaving]);
  return (
    <Animated.View style={{ maxHeight: p.interpolate({ inputRange: [0, 1], outputRange: [0, 140] }), marginBottom: p.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }), opacity: p, overflow: 'hidden', transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [leaving ? 40 : -40, 0] }) }] }}>{children}</Animated.View>
  );
};
const Sec = ({ t, hint, right, c = '#8ea8ff', n }: { t: string; hint: string; right?: React.ReactNode; c?: string; n?: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 8, marginHorizontal: 2 }}>
    <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 10, paddingRight: 12, borderRadius: 999, backgroundColor: c + '30', borderWidth: 1, borderColor: c + '66' }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c, shadowColor: c, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 3 }} />
      <Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800', flexShrink: 1 }}>{t}</Text>
      {n != null ? <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0b1030', fontSize: 11, fontWeight: '800' }}>{n}</Text></View> : null}
    </View>
    <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginLeft: 10, flex: 1 }}>{hint.charAt(0).toUpperCase() + hint.slice(1)}</Text>{right}
  </View>
);
const Empty = ({ t, c = '#8ea8ff' }: { t: string; c?: string }) => (
  <View style={{ borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,.05)', borderWidth: 1.5, borderStyle: 'dashed', borderColor: c + '55' }}>
    <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12.5 }}>{t}</Text>
  </View>
);
const Raise = ({ c, dim, children }: { c: string; dim?: boolean; children: React.ReactNode }) => (
  <View style={{ borderRadius: 22, backgroundColor: dim ? '#171c47' : '#1b2158', shadowColor: c, shadowOpacity: dim ? 0.12 : 0.38, shadowRadius: 16, shadowOffset: { width: 0, height: 9 }, elevation: dim ? 2 : 8 }}>
    <LinearGradient colors={[c + (dim ? '38' : '55'), c + '1c', 'rgba(255,255,255,.08)']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, borderWidth: 1.2, borderColor: 'rgba(255,255,255,.28)', borderTopColor: 'rgba(255,255,255,.55)', paddingVertical: 20, paddingLeft: 18, paddingRight: 14, minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 10, bottom: 10, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: c }} />
      {children}
    </LinearGradient>
  </View>
);
// One day in the month grid: the number, then little dots (blue for your events, yellow for a public holiday).
const CalCell = ({ day, c, ne, nh, on }: { day: number; c: string; ne: number; nh: number; on?: boolean }) => (
  <>
    <Text style={{ color: c, fontSize: 14.5, fontWeight: '700' }}>{day}</Text>
    <View style={{ flexDirection: 'row', gap: 3, height: 6 }}>
      {Array.from({ length: Math.min(ne, 3) }, (_, i) => <View key={'e' + i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? '#fff' : '#8ea8ff' }} />)}
      {nh ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#ffd24a' }} /> : null}
    </View>
  </>
);
const Ic = ({ t, onPress, label }: { t: string; onPress: () => void; label: string }) => <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 14 }}>{t}</Text></Pressable>;

export default function Planner() {
  const router = useRouter();
  const [wst] = useStored<WStore>('ml_watch', W_EMPTY);
  const [d, setD, ok] = useStored<Data>('ml_planner', EMPTY);
  const [gs, setGs] = useStored<Record<string, boolean>>('ml_planner_groups', {});
  const [tab, setTab] = useState<'today' | 'tasks' | 'cal'>('today');
  const [cat, setCat] = useState(-1);
  const [moveFor, setMoveFor] = useState<Tk | null>(null); const [moveTime, setMoveTime] = useState('');
  useEffect(() => { setMoveTime(moveFor ? moveFor.time || '' : ''); }, [moveFor ? moveFor.id : 0]);
  const [stepIn, setStepIn] = useState(''); const [cardIn, setCardIn] = useState<Record<number, string>>({});
  const slide = useTabSlide(tab === 'today' ? 0 : tab === 'tasks' ? 2 + cat : 100);
  const [sel, setSel] = useState(todayStr());
  const [qa, setQa] = useState(''); const [qf, setQf] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  // The glow follows real focus: it goes out when you tap somewhere else, hide the keyboard or leave this screen.
  const qref = useRef<any>(null); const pageRef = useRef<any>(null); const holRef = useRef<any>(null);
  const qoff = () => { try { qref.current?.blur?.(); } catch (e) {} setQf(false); };
  useEffect(() => { const h = Keyboard.addListener('keyboardDidHide', qoff); return () => h.remove(); }, []);
  useFocusEffect(React.useCallback(() => qoff, []));
  const [showDone, setShowDone] = useState(false);
  const [fold, setFold] = useState(false);
  const [addingCat, setAddingCat] = useState(false); const [catIn, setCatIn] = useState('');
  const [edit, setEdit] = useState<any>(null);
  const [add, setAdd] = useState<any>(null);
  const [calM, setCalM] = useState(todayStr().slice(0, 7)); const [calSel, setCalSel] = useState(todayStr()); const [holMore, setHolMore] = useState(false);
  const [toast, setToast] = useState('');
  const say = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1800); };
  const [today, setToday] = useState(todayStr());
  useEffect(() => { const i = setInterval(() => { const t = todayStr(); setToday((p) => (p === t ? p : t)); }, 15000); return () => clearInterval(i); }, []);
  // When the date changes while this screen is open (past midnight), a day that was showing today moves on to the new today. A day you picked yourself stays.
  const prevDay = useRef(today);
  useEffect(() => { const p = prevDay.current; if (p === today) return; prevDay.current = today; setSel((s) => (s === p ? today : s)); setCalSel((s) => (s === p ? today : s)); setCalM((m) => (m === p.slice(0, 7) ? today.slice(0, 7) : m)); }, [today]);
  const curCat = d.cats[cat] || d.cats[0] || 'Tasks';

  const openAdd = () => { setEdit(null); setStepIn(''); setAdd({ kind: tab === 'cal' ? 'event' : 'task', name: '', note: '', prio: 'Normal', due: tab === 'today' ? sel : '', cat: curCat, date: tab === 'cal' ? calSel : sel, remind: '1 day before', trem: 'None', steps: [], repeat: 'none', time: '' }); };
  const quickAdd = () => {
    const q = qa.trim(); if (!q) return;
    const r = parseQuick(q, today, tab === 'today' ? sel : '');
    if (!r.name) return;
    if (hasTask(r.name, r.due || '', r.time || '')) { setQa(''); say('This task is already in your list'); return; }
    setD({ ...d, nextId: d.nextId + 1, tasks: [...d.tasks, { id: d.nextId, name: r.name, note: '', prio: r.prio, due: r.due, cat: curCat, status: 'todo', ...(r.time ? { time: r.time } : {}), ...(r.remind ? { remind: r.remind } : {}), ...(autoOf(r.name) ? { auto: autoOf(r.name) } : {}) }] });
    setQa(''); say((r.prio === 'High' ? 'Priority task added' : 'Task added') + (r.due ? ' for ' + (r.due === today ? 'today' : r.due === addDays(today, 1) ? 'tomorrow' : dueText(r.due)) : '') + (r.time ? ' at ' + time12(r.time) : '') + (r.remind ? '. Reminder ' + remText(r.remind).toLowerCase() : r.remNote ? '. ' + r.remNote : ''));
  };
  const same = (a: string, b: string) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
  const hasTask = (name: string, due: string, time: string) => d.tasks.some((t) => t.status !== 'done' && same(t.name, name) && (t.due || '') === due && (t.time || '') === time);
  const hasEvent = (name: string, date: string, time: string) => d.events.some((e) => same(e.name, name) && e.date === date && (e.time || '') === time);
  const saveAdd = () => {
    const name = (add.name || '').trim(); if (!name) return;
    // The same thing on the same day and time must not be added twice.
    if (add.kind === 'event' ? hasEvent(name, add.date, add.time || '') : hasTask(name, add.due || '', add.time || '')) { setAdd(null); say(add.kind === 'event' ? 'This event is already on that day' : 'This task is already in your list'); return; }
    if (add.kind === 'event') setD({ ...d, nextId: d.nextId + 1, events: [...d.events, { id: d.nextId, name, date: add.date, remind: add.remind, done: false, ...(add.time ? { time: add.time } : {}), ...(isP(add.prio) ? { prio: 'High' } : {}) }] });
    else setD({ ...d, nextId: d.nextId + 1, tasks: [...d.tasks, { id: d.nextId, name, note: (add.note || '').trim(), prio: add.prio, due: add.due || '', cat: add.cat || 'Tasks', status: 'todo', ...(add.time ? { time: add.time } : {}), ...(add.trem && add.trem !== 'None' ? { remind: add.trem } : {}), ...((add.steps || []).length ? { steps: add.steps } : {}), ...(add.repeat && add.repeat !== 'none' ? { repeat: add.repeat, due: add.due || todayStr() } : {}), ...(autoOf(name) ? { auto: autoOf(name) } : {}) }] });
    if (add.kind === 'event' && add.date) { setCalM(add.date.slice(0, 7)); setCalSel(add.date); }
    setAdd(null); say(add.kind === 'event' ? 'Event added' + (add.date ? ' on ' + dueText(add.date) : '') : 'Task added' + (add.due ? ' for ' + dueText(add.due) : ''));
  };
  const setStatus = (id: number, status: Tk['status']) => { if (status === 'done') setD(finish(d, [id])); else setD({ ...d, tasks: d.tasks.map((x) => (x.id === id ? { ...x, status, doneAt: undefined } : x)) }); setEdit(null); };
  const editOf = (x: Tk) => ({ id: x.id, kind: 'task', cat: x.cat || 'Tasks', name: x.name, note: x.note, prio: x.prio, date: x.due, remind: 'None', trem: x.remind || 'None', steps: x.steps || [], repeat: x.repeat || 'none', time: x.time || '' });
  const saveEdit = () => {
    const name = edit.name.trim() || 'Untitled';
    if (edit.kind === 'event') setD({ ...d, events: d.events.map((x) => (x.id === edit.id ? { ...x, name, date: edit.date, remind: edit.remind, time: edit.time || undefined, prio: isP(edit.prio) ? 'High' : undefined } : x)) });
    else setD({ ...d, tasks: d.tasks.map((x) => (x.id === edit.id ? { ...x, name, note: edit.note.trim(), prio: edit.prio, cat: edit.cat || x.cat, due: edit.date || (edit.repeat && edit.repeat !== 'none' ? todayStr() : ''), time: edit.time || undefined, remind: edit.trem && edit.trem !== 'None' ? edit.trem : undefined, auto: autoOf(name) || undefined, steps: (edit.steps || []).filter((z: any) => (z.t || '').trim()), repeat: edit.repeat && edit.repeat !== 'none' ? edit.repeat : undefined } : x)) });
    setEdit(null);
  };

  const renameCat = (from: string, to: string) => {
    setD({ ...d, cats: d.cats.map((c) => (c === from ? to : c)), tasks: d.tasks.map((x) => ((x.cat || 'Tasks') === from ? { ...x, cat: to } : x)) });
    if (add && add.cat === from) setAdd({ ...add, cat: to });
    if (edit && edit.cat === from) setEdit({ ...edit, cat: to });
  };
  const newCat = (n: string, set: (c: string) => void) => { setD({ ...d, cats: [...d.cats, n] }); set(n); };
  const addCardStep = (id: number) => { const t = (cardIn[id] || '').trim(); if (!t) return; setD({ ...d, tasks: d.tasks.map((y) => (y.id === id ? { ...y, steps: [...(y.steps || []), { t, done: false }] } : y)) }); setCardIn({ ...cardIn, [id]: '' }); };
  const addStepNew = () => { const t = stepIn.trim(); if (!t) return; setAdd({ ...add, steps: [...(add.steps || []), { t, done: false }] }); setStepIn(''); };
  const addStep = () => { const t = stepIn.trim(); if (!t) return; setEdit({ ...edit, steps: [...(edit.steps || []), { t, done: false }] }); setStepIn(''); };

  const editBox = (kind: 'event' | 'task') => (
    <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
      <SheetHead kind="edit" title={kind === 'event' ? 'Edit event' : 'Edit task'} onClose={() => setEdit(null)} right={(
        <Pressable buzz onPress={() => (kind === 'task' ? confirmDelete('this task', () => { setD({ ...d, tasks: d.tasks.filter((y) => y.id !== edit.id) }); setEdit(null); }) : confirmDelete('this event', () => { setD({ ...d, events: d.events.filter((y) => y.id !== edit.id) }); setEdit(null); }))} accessibilityLabel={kind === 'task' ? 'Delete task' : 'Delete event'}>
          <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,95,115,.18)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)' }}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ff8fa3" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" /></Svg>
          </View>
        </Pressable>
      )} />
      <FormScroll>
      <Lbl t={kind === 'event' ? 'Event name' : 'Remind me to'} />
      <GInp value={edit.name} onChangeText={(v: string) => setEdit({ ...edit, name: v })} placeholder={kind === 'event' ? 'Event name' : 'What needs doing?'} />
      <Lbl t="on" />
      <DateField value={edit.date} onChange={(v) => setEdit({ ...edit, date: v })} style={{ alignSelf: 'stretch' }} />
      <QuickDays today={today} value={edit.date} onPick={(v) => setEdit({ ...edit, date: v })} />
      <Lbl t="at (optional)" />
      <TimeField value={edit.time || ''} onChange={(v) => setEdit({ ...edit, time: v })} />
      {kind === 'task' ? (<>
        <Lbl t="reminder" />
        <ReminderPicker value={edit.trem} onChange={(v) => setEdit({ ...edit, trem: v })} hasTime={!!edit.time} />
        <Lbl t="repeat" />
        <RepeatPicker value={edit.repeat} onChange={(v) => setEdit({ ...edit, repeat: v })} />
        <Lbl t="in" />
        <CategoryPicker cats={d.cats} value={edit.cat || 'Tasks'} onChange={(c) => setEdit({ ...edit, cat: c })} onAdd={(n) => newCat(n, (c) => setEdit({ ...edit, cat: c }))} onRename={renameCat} />
        <Lbl t="priority" />
        <PrioToggle on={isP(edit.prio)} onPress={() => setEdit({ ...edit, prio: isP(edit.prio) ? 'Normal' : 'High' })} />
        <Lbl t="note (optional)" />
        <GInp value={edit.note} onChangeText={(v: string) => setEdit({ ...edit, note: v })} placeholder="Anything to remember" />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, marginHorizontal: 2 }}>
          <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.4 }}>CHECKLIST</Text>
          {(edit.steps || []).length ? <Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{(edit.steps || []).filter((z: any) => z.done).length + ' of ' + (edit.steps || []).length}</Text> : null}
        </View>
        {(edit.steps || []).length ? <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 8 }}><LinearGradient colors={['#8fe9e2', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5, borderRadius: 3, width: Math.round(((edit.steps || []).filter((z: any) => z.done).length / (edit.steps || []).length) * 100) + '%' }} /></View> : null}
        <View style={{ gap: 10, marginTop: 10 }}>
          {(edit.steps || []).map((z: any, i: number) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable onPress={() => setEdit({ ...edit, steps: edit.steps.map((q: any, j: number) => (j === i ? { ...q, done: !q.done } : q)) })} hitSlop={8} accessibilityLabel="Tick item"><View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#8fe9e2', backgroundColor: z.done ? '#2dd4bf' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{z.done ? <Text style={{ color: '#06241d', fontSize: 12, fontWeight: '800' }}>✓</Text> : null}</View></Pressable>
              <Text style={{ flex: 1, color: W, fontSize: 14.5, opacity: z.done ? 0.55 : 1, textDecorationLine: z.done ? 'line-through' : 'none' }}>{z.t}</Text>
              <Ic t="✕" label="Delete item" onPress={() => confirmDelete('this checklist item', () => setEdit({ ...edit, steps: edit.steps.filter((_: any, j: number) => j !== i) }))} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <View style={{ flex: 1 }}><GInp value={stepIn} onChangeText={setStepIn} placeholder="Add a checklist item" returnKeyType="done" blurOnSubmit={false} onSubmitEditing={addStep} /></View>
            <Ic t="+" label="Add checklist item" onPress={addStep} />
          </View>
        </View>
      </>) : (<>
        <Lbl t="reminder" />
        <ReminderPicker event value={edit.remind} onChange={(v) => setEdit({ ...edit, remind: v })} hasTime={!!edit.time} />
        <Lbl t="priority" />
        <PrioToggle on={isP(edit.prio)} onPress={() => setEdit({ ...edit, prio: isP(edit.prio) ? 'Normal' : 'High' })} />
      </>)}
      </FormScroll>
      <BigBtn t="Save" onPress={saveEdit} />
    </PopCard>
  );

  const EventRow = ({ x }: { x: Ev }) => {
    const p = x.date.split('-'); const okd = p.length === 3;
    const dl = okd ? Math.round((new Date(+p[0], +p[1] - 1, +p[2]).getTime() - new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)).getTime()) / 86400000) : null;
    const late = !x.done && dl != null && (dl < 0 || passedT(x.date, x.time));
    const dc = dl == null ? null : late ? '#ff6b81' : soonY(x.date, x.time) ? '#ffd24a' : '#5ee7b5';
    const isOpen = openId === 'e' + x.id;
    const dt = dl == null ? '' : dl < 0 ? (-dl === 1 ? 'Overdue 1 day' : 'Overdue ' + -dl + ' days') : dl === 0 ? (late ? 'Overdue' : 'Today') : dl === 1 ? 'Tomorrow' : dl + ' days left';
    const cc = !x.done && dc ? dc : '#d4c8ff'; const whenTxt = [!x.done && dc ? dt : '', x.time ? time12(x.time) : ''].filter(Boolean).join(' · ');
    return (
      <View>
        <View style={{ paddingVertical: 14, paddingLeft: 14, paddingRight: 12, borderRadius: 26, overflow: 'hidden', backgroundColor: 'rgba(28,38,92,.55)', borderWidth: 1, borderColor: x.done ? 'rgba(255,255,255,.16)' : late ? 'rgba(255,107,129,.55)' : cc + '55', opacity: x.done ? 0.65 : 1 }}>
          <LinearGradient colors={['rgba(255,255,255,.18)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <LinearGradient colors={[(x.done ? '#5ee7df' : cc) + '3d', (x.done ? '#5ee7df' : cc) + '00']} start={{ x: 0, y: 0.5 }} end={{ x: 0.85, y: 0.5 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable buzz onPress={() => setD({ ...d, events: d.events.map((y) => (y.id === x.id ? { ...y, done: !y.done, doneAt: !y.done ? todayStr() : undefined } : y)) })} hitSlop={8} accessibilityLabel={x.done ? 'Bring back event' : 'Mark event done'}>
              <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: x.done ? '#2dd4bf' : cc, backgroundColor: x.done ? '#2dd4bf' : cc + '1f', alignItems: 'center', justifyContent: 'center' }}>{x.done ? <Text style={{ color: '#06241d', fontSize: 14, fontWeight: '900' }}>✓</Text> : null}</View>
            </Pressable>
            <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setOpenId(isOpen ? '' : 'e' + x.id)} accessibilityLabel={(isOpen ? 'Hide details of ' : 'Show details of ') + x.name}>
              <Text numberOfLines={isOpen ? 4 : 2} style={{ color: W, fontSize: 16, fontWeight: '800', textDecorationLine: x.done ? 'line-through' : 'none' }}>{x.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 11 }}>{whenTxt ? <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 0, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999, backgroundColor: cc + '33', borderWidth: 1, borderColor: cc + '88' }}><Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={cc} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></Svg><Text style={{ color: cc, fontSize: 11, fontWeight: '800' }}>{whenTxt}</Text></View> : null}{isP(x.prio || '') && !x.done ? <PrioFlag mt={0} /> : null}</View>
            </Pressable>
            <Pressable onPress={() => setOpenId(isOpen ? '' : 'e' + x.id)} hitSlop={14} accessibilityLabel={(isOpen ? 'Hide' : 'Show') + ' details of ' + x.name}><Chevron open={isOpen} size={22} /></Pressable>
          </View>
          <Expand open={isOpen}>{panel([
            infoRow('d', 'Date', okd ? +p[2] + ' ' + MONN[+p[1] - 1] + ' ' + p[0] : x.date),
            ...(x.time ? [infoRow('t', 'Time', time12(x.time))] : []),
            ...(isP(x.prio || '') ? [infoRow('p', 'Priority', 'Yes', PC)] : []),
            infoRow('r', 'Reminder', remText(x.remind)),
            ...(!x.done && dt ? [infoRow('s', 'Status', dt, dc || undefined)] : []),
          ], [actBtn('Edit', () => setEdit({ id: x.id, kind: 'event', name: x.name, note: '', prio: x.prio || 'Normal', date: x.date, remind: x.remind, time: x.time || '' }), true), actBtn('Delete', () => confirmDelete('this event', () => setD({ ...d, events: d.events.filter((y) => y.id !== x.id) }), { title: 'Delete this event?', message: 'This event is removed from your planner.', yes: 'Delete' }), false, true)])}</Expand>
        </View>
      </View>
    );
  };
  const TaskRow = ({ x }: { x: Tk }) => {
    const done = x.status === 'done'; const overdue = !done && x.due && x.due < today;
    const parts: string[] = []; if (x.due) parts.push((overdue ? 'Overdue · ' : 'Due ') + dueText(x.due)); if (x.note) parts.push(x.note);
    if (!parts.length) parts.push(x.status === 'doing' ? 'In progress' : done ? 'Completed' : 'No due date');
    return (
      <Pressable onPress={() => setStatus(x.id, x.status === 'todo' ? 'doing' : 'todo')}>
        <Raise c={done ? '#7df0a0' : x.status === 'doing' ? '#5ee7df' : '#b794ff'} dim={done}>
          <Pressable accessibilityLabel="Mark done" onPress={() => setStatus(x.id, done ? 'todo' : 'done')} hitSlop={8}>
            <LinearGradient colors={done ? ['#34d399', '#5ee7df'] : x.status === 'doing' ? ['rgba(94,231,181,.22)', 'rgba(94,231,181,.22)'] : ['transparent', 'transparent']} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: done ? 'transparent' : x.status === 'doing' ? '#5ee7b5' : 'rgba(255,255,255,.5)', alignItems: 'center', justifyContent: 'center' }}>
              {done ? <Text style={{ color: '#06241d', fontSize: 13, fontWeight: '800' }}>✓</Text> : null}
            </LinearGradient>
          </Pressable>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15.5, fontWeight: '700', textDecorationLine: done ? 'line-through' : 'none' }}>{x.name}</Text><Text style={{ color: overdue ? '#ffb3c0' : 'rgba(255,255,255,.72)', fontSize: 11.5, marginTop: 4 }}>{parts.join(' · ')}</Text></View>
          {isP(x.prio) ? <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: PB }}><Text style={{ color: PC, fontSize: 11, fontWeight: '700' }}>Priority</Text></View> : null}
          <Ic t="✎" label="Edit" onPress={() => setEdit(editOf(x))} />
        </Raise>
      </Pressable>
    );
  };

  const sorted = d.events.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const upcoming = sorted.filter((x) => !x.done), completed = sorted.filter((x) => x.done);
  const [mc, setMc, mcOk] = useStored<MyCache>('ml_myevents', EMPTY_CACHE);
  const [mh, setMh] = useStored<{ list: MyHol[]; next: number }>('ml_my_holidays', { list: [], next: 1 });
  const [hfix, setHfix] = useHolFix(); const [fixFor, setFixFor] = useState<{ e: any; date: string } | null>(null);
  const [hAdd, setHAdd] = useState<{ name: string; date: string; yearly: boolean } | null>(null);
  const [rg] = useRegion();
  useEffect(() => { if (!mcOk) return; fetchMy(mc, today, false, rg.cc).then((n) => { if (n) setMc(n); }); }, [mcOk, today, rg.cc]);
  const my = upcomingMy(today, 5, mc, rg.cc);
  const mk = (e: any) => e.date + '|' + e.name;
  // Calendar tab: the month in view, the day picked, the dots on each day, and what is coming in the next 30 days.
  const cy = +calM.slice(0, 4), cmn = +calM.slice(5, 7);
  const dim = new Date(cy, cmn, 0).getDate(); const lead = (new Date(cy, cmn - 1, 1).getDay() - weekStart() + 7) % 7;
  const monthHol: any[] = [...upcomingMy(calM + '-01', 70, mc, rg.cc).filter((e) => e.date.slice(0, 7) === calM), ...holsIn(mh.list, calM + '-01', calM + '-31')];
  const holOn = (dt: string) => monthHol.filter((e) => e.date === dt);
  const evOn = (dt: string) => d.events.filter((x) => x.date === dt);
  const goMonth = (n: number) => { const m = fmtD(new Date(cy, cmn - 1 + n, 1)).slice(0, 7); setCalM(m); setCalSel(m === today.slice(0, 7) ? today : m + '-01'); };
  const goToday = () => { setCalM(today.slice(0, 7)); setCalSel(today); };
  const dayDiff = (dt: string) => Math.round((parseD(dt).getTime() - parseD(today).getTime()) / 86400000);
  const diffTxt = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 0 ? n + ' days' : n === -1 ? 'Yesterday' : -n + ' days ago');
  const horizon = addDays(today, 30);
  const calSoon = [...d.events.filter((x) => !x.done && x.date >= today && x.date <= horizon).map((x) => ({ date: x.date, name: x.name, c: '#8ea8ff' })), ...upcomingMy(today, 12, mc, rg.cc).filter((e) => e.date <= horizon).map((e) => ({ date: e.date, name: e.name, c: '#ffd24a' })), ...holsIn(mh.list, today, horizon).map((e) => ({ date: e.date, name: e.name, c: '#ffd24a' }))].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(0, 5);
  const myMore = upcomingMy(today, 25, mc, rg.cc).slice(5);
  const addHol = (e: any) => { setD({ ...d, nextId: d.nextId + 1, events: [...d.events, { id: d.nextId, name: e.name, date: e.date, remind: '1 day before', done: false }] }); say('Added to your events'); };
  const [shown, setShown] = useState<{ e: any; leaving: boolean; fresh: boolean }[]>(() => my.map((e) => ({ e, leaving: false, fresh: false })));
  const myKey = my.map(mk).join(',');
  useEffect(() => {
    setShown((prev) => {
      const now = new Set(my.map(mk)); const had = new Set(prev.filter((x) => !x.leaving).map((x) => mk(x.e)));
      const kept = prev.filter((x) => !x.leaving || !now.has(mk(x.e))).map((x) => (now.has(mk(x.e)) ? { e: my.find((m) => mk(m) === mk(x.e)), leaving: false, fresh: false } : { ...x, leaving: true }));
      const added = my.filter((e) => !had.has(mk(e)) && !kept.some((x) => mk(x.e) === mk(e))).map((e) => ({ e, leaving: false, fresh: true }));
      return [...kept, ...added].sort((a, b) => (a.e.date < b.e.date ? -1 : a.e.date > b.e.date ? 1 : 0));
    });
    const t = setTimeout(() => setShown((prev) => prev.filter((x) => !x.leaving)), 700);
    return () => clearTimeout(t);
  }, [myKey]);
  // Tasks tab: what is in view (All or one category), grouped by when it is due.
  const inCat = cat < 0 ? d.tasks : d.tasks.filter((x) => (x.cat || 'Tasks') === curCat);
  // Something planned for a time today is overdue once that time has passed and it is not done.
  // Gold when it is close: within 8 hours of its time, or on its day when it has no time.
  const soonY = (date: string, time?: string) => { if (!date) return false; if (!time) return date === today; const n = new Date(); const t = new Date(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +time.slice(0, 2), +time.slice(3)); const h = (t.getTime() - n.getTime()) / 3600000; return h >= 0 && h <= 8; };
  const passedT = (date: string, time?: string) => { const n = new Date(); return date === today && !!time && +time.slice(0, 2) * 60 + +time.slice(3) < n.getHours() * 60 + n.getMinutes(); };
  const pendAll = inCat.filter((x) => x.status !== 'done');
  const doneAll = inCat.filter((x) => x.status === 'done');
  const total = inCat.length, pct = total ? Math.round((doneAll.length / total) * 100) : 0;
  const tmr = addDays(today, 1), wk7 = addDays(today, 7);
  const byDue = (a2: Tk, b2: Tk) => (a2.due || '9999').localeCompare(b2.due || '9999') || rk(a2) - rk(b2);
  const groups = [
    { k: 'late', t: 'LATE', c: '#ff9fb0', l: pendAll.filter((x) => x.due && (x.due < today || passedT(x.due, x.time))).sort(byDue) },
    { k: 'today', t: 'TODAY', c: '#8fe9e2', l: pendAll.filter((x) => x.due === today && !passedT(x.due, x.time)).sort(byDue) },
    { k: 'tmr', t: 'TOMORROW', c: '#b8c6ff', l: pendAll.filter((x) => x.due === tmr).sort(byDue) },
    { k: 'week', t: 'THIS WEEK', c: '#b8c6ff', l: pendAll.filter((x) => x.due > tmr && x.due <= wk7).sort(byDue) },
    { k: 'later', t: 'LATER', c: '#b8c6ff', l: pendAll.filter((x) => x.due > wk7).sort(byDue) },
    { k: 'none', t: 'NO DATE', c: 'rgba(255,255,255,.65)', l: pendAll.filter((x) => !x.due).sort(byDue) },
  ].filter((g) => g.l.length);
  const catCount = (n: string) => d.tasks.filter((x) => x.status !== 'done' && (x.cat || 'Tasks') === n).length;
  const saveCat = () => {
    const n = catIn.trim(); setAddingCat(false); setCatIn(''); if (!n) return;
    const ex = d.cats.findIndex((c) => c.toLowerCase() === n.toLowerCase());
    if (ex >= 0) { setTab('tasks'); setCat(ex); return; }
    setD({ ...d, cats: [...d.cats, n] }); setCat(d.cats.length); setTab('tasks'); setEdit(null);
  };

  // Today: what is planned for the chosen day, what is late, and how heavy the day is compared with what you usually finish.
  const dayEv = d.events.filter((x) => x.date === sel);
  const dayTk = d.tasks.filter((x) => x.due === sel).sort((a, b) => (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0) || rk(a) - rk(b));
  const late = sel === today ? d.tasks.filter((x) => x.status !== 'done' && x.due && x.due < today) : [];
  const doneBy: Record<string, number> = {}; d.tasks.forEach((x) => { if (x.status === 'done' && x.doneAt) doneBy[x.doneAt] = (doneBy[x.doneAt] || 0) + 1; });
  const hist = Object.keys(doneBy).filter((k) => k < today && k >= addDays(today, -30));
  const usual = hist.length >= 3 ? Math.max(2, Math.round(hist.reduce((t, k) => t + doneBy[k], 0) / hist.length)) : 4;
  const dayLeft = dayTk.filter((x) => x.status !== 'done');
  const planned = dayTk.length; const dayDone = planned - dayLeft.length;
  const spill = Math.min(Math.max(0, planned - usual), dayLeft.length);
  const moveList = dayLeft.slice().sort((a, b) => rk(b) - rk(a)).slice(0, spill);
  const moveTomorrow = () => showAlert('Move ' + moveList.length + (moveList.length === 1 ? ' task' : ' tasks') + ' to tomorrow?', moveList.map((x) => '• ' + x.name).join('\n'), [{ text: 'Cancel', style: 'cancel' }, { text: 'Move', onPress: () => { const ids = new Set(moveList.map((x) => x.id)); setD({ ...d, tasks: d.tasks.map((x) => (ids.has(x.id) ? { ...x, due: addDays(sel, 1) } : x)) }); say('Moved to tomorrow'); } }]);
  const pullLate = () => { const ids = new Set(late.map((x) => x.id)); setD({ ...d, tasks: d.tasks.map((x) => (ids.has(x.id) ? { ...x, due: today } : x)) }); say('Moved to today'); };
  const wk = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(today, n - ((parseD(today).getDay() - weekStart() + 7) % 7)));
  const sd = parseD(sel);
  const [snap, setSnap] = useState<string | null>(null); const [justDone, setJustDone] = useState<string | null>(null);
  const snapFn = (key: string, fn: () => void) => { if (snap) return; setSnap(key); setTimeout(() => { try { LayoutAnimation.configureNext({ duration: 650, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } }); } catch (e) {} setJustDone(key); fn(); setSnap(null); setTimeout(() => setJustDone(null), 1800); }, SNAP_MS + 30); };
  const toggleTk = (x: Tk) => setStatus(x.id, x.status === 'done' ? 'todo' : 'done');
  const doneTk = (x: Tk) => (x.status === 'done' ? toggleTk(x) : snapFn('t' + x.id, () => toggleTk(x)));
  const doneEv = (x: Ev) => (x.done ? toggleEv(x) : snapFn('e' + x.id, () => toggleEv(x)));
  const toggleEv = (x: Ev) => setD({ ...d, events: d.events.map((y) => (y.id === x.id ? { ...y, done: !y.done, doneAt: !y.done ? todayStr() : undefined } : y)) });
  const Check = ({ on, onPress, warn, gold }: { on: boolean; onPress: () => void; warn?: boolean; gold?: boolean }) => (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={on ? 'Mark not done' : 'Mark done'}>
      <LinearGradient colors={on ? ['#34d399', '#5ee7df'] : ['transparent', 'transparent']} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? 'transparent' : warn ? '#ff9fb0' : gold ? '#ffd24a' : '#8fe9e2', alignItems: 'center', justifyContent: 'center' }}>{on ? <Text style={{ color: '#06241d', fontSize: 13, fontWeight: '800' }}>✓</Text> : null}</LinearGradient>
    </Pressable>
  );

  // What the other modules know about today: prayer times, water, steps, sleep, spending, payments and documents.
  const pr = usePrayer(true);
  const hid = useHidden();
  const [hd, setHd] = useStored<HData>('ml_habit', HEMPTY);
  const [fin] = useStored<{ spends?: { date: string; cat: string; amt: number }[] }>('ml_finance', {});
  const [subS] = useStored<SubStore>('ml_subs', SUB_EMPTY);
  const [docS] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [clock, setClock] = useState(0);
  useEffect(() => { const i = setInterval(() => setClock((c) => c + 1), 30000); return () => clearInterval(i); }, []);
  const [skip, setSkip] = useState<string[]>([]);
  const [why, setWhy] = useState(false);
  const [openId, setOpenId] = useState('');
  const hx = getDay(hd, 0); const cg = cupsGoal(hd); const sg = hd.goal || 8000;
  const spentToday = (fin.spends || []).filter((x) => x.date === today && x.cat !== 'Savings');
  const spentAmt = spentToday.reduce((t, x) => t + (x.amt || 0), 0);
  const autoMet = (k: string) => (k === 'water' ? hx.cups >= cg : k === 'steps' ? hx.steps >= sg : k === 'spend' ? spentToday.length > 0 : k === 'sleep' ? hx.sleep > 0 : false);
  const autoProg = (k: string): { v: number; t: string } => (k === 'water' ? { v: Math.min(1, hx.cups / cg), t: hx.cups + ' of ' + cg + ' glasses' } : k === 'steps' ? { v: Math.min(1, hx.steps / sg), t: hx.steps.toLocaleString() + ' of ' + sg.toLocaleString() + ' steps' } : k === 'spend' ? { v: spentToday.length ? 1 : 0, t: spentToday.length ? spentToday.length + ' logged today' : 'Nothing logged yet' } : { v: hx.sleep > 0 ? 1 : 0, t: hx.sleep > 0 ? 'Slept ' + Math.floor(hx.sleep) + 'h ' + String(Math.round((hx.sleep % 1) * 60)).padStart(2, '0') + 'm' : 'Not logged yet' });
  const autoGo = (k: string) => (k === 'spend' ? '/finance' : '/habit');
  // A task that is linked to a module ticks itself the moment the goal is met.
  const autoIds = ok ? d.tasks.filter((x) => x.auto && x.due === today && x.status !== 'done' && autoMet(x.auto)).map((x) => x.id).join(',') : '';
  useEffect(() => { if (!autoIds) return; const ids = autoIds.split(',').map(Number); setD(finish(d, ids)); }, [autoIds]);
  const nowD = new Date(); const nowM = nowD.getHours() * 60 + nowD.getMinutes();
  const clock12 = ((nowD.getHours() % 12) || 12) + ':' + String(nowD.getMinutes()).padStart(2, '0') + ' ' + (nowD.getHours() < 12 ? 'AM' : 'PM');
  const solat = hid.on('islamic') ? pr.times.filter((t) => t.key !== 'syuruk') : [];
  const nextP = solat.find((t) => t.h * 60 + t.m > nowM);
  const toNext = nextP ? nextP.h * 60 + nextP.m - nowM : 0;
  const isToday = sel === today;
  const pend = dayTk.filter((x) => x.status !== 'done');
  const bodyPct = hx.cups || hx.steps || hx.sleep ? Math.round(((Math.min(hx.cups / cg, 1) + Math.min(hx.steps / sg, 1) + Math.min(hx.sleep / 7, 1)) / 3) * 100) : null;
  const workPct = planned ? Math.round((dayDone / planned) * 100) : null;
  const parts = [bodyPct, workPct].filter((v) => v != null) as number[];
  const score = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
  const lowD: number[] = [], okD: number[] = [];
  Object.keys(hd.days || {}).forEach((k) => { const h = hd.days[k]; if (k >= today || k < addDays(today, -90) || !(h.sleep > 0)) return; (h.sleep < 6 ? lowD : okD).push(doneBy[k] || 0); });
  const avg = (a: number[]) => a.reduce((t, v) => t + v, 0) / (a.length || 1);
  const whyTxt = lowD.length >= 2 && okD.length >= 2 ? 'On days you sleep under 6 hours you finish about ' + Math.round(avg(lowD)) + ' tasks, against ' + Math.round(avg(okD)) + ' on other days.' : 'Keep logging sleep and finishing tasks. After a couple of weeks this shows how your sleep changes your day.';
  // Payments and documents: due today go in the day line, the next ones go under Coming up.
  const subDue = subS.subs.filter((x) => live(x) && x.next);
  const docDue = docS.docs.filter((x) => x.expiry);
  const aheadN = (ds: string) => dayN(ds) - dayN(today);
  type Ahead = { key: string; ic: string; name: string; sub: string; days: number; go: string; tag: string };
  const ahead: Ahead[] = [
    ...subDue.map((x) => ({ key: 's' + x.id, ic: '💳', name: x.name, sub: x.price ? 'Payment · ' + x.price : 'Payment', days: aheadN(x.next), go: '/subscriptions', tag: 'Payment' })),
    ...docDue.map((x) => ({ key: 'd' + x.id, ic: '📄', name: x.title, sub: 'Document', days: aheadN(x.expiry as string), go: '/documents', tag: 'Expires' })),
  ];
  const dueToday = ahead.filter((a) => a.days === 0);
  // Your daily rhythm, worked out from when you woke up (used by Right Now and the tips).
  let wk0 = 7 * 60, bd0 = -1;
  // A wake time logged for today that is still ahead of the clock cannot be right yet, so the last real one is used.
  for (let k = 0; k >= -6; k--) { const z = getDay(hd, k); if (/^\d{1,2}:\d{2}$/.test(z.wake || '') && !(k === 0 && +(z.wake as string).split(':')[0] * 60 + +(z.wake as string).split(':')[1] > nowM + 30)) { wk0 = +(z.wake as string).split(':')[0] * 60 + +(z.wake as string).split(':')[1]; if (/^\d{1,2}:\d{2}$/.test(z.bed || '')) bd0 = +(z.bed as string).split(':')[0] * 60 + +(z.bed as string).split(':')[1]; break; } }
  let bed = wk0 + 16 * 60;
  if (bd0 >= 0) { let b = bd0; while (b < wk0 + 10 * 60) b += 1440; if (b <= wk0 + 20 * 60) bed = b; }
  // Shift work: when your bedtime is after midnight (or you sleep in the morning), the early hours still belong to the day you woke up in. nowA counts on past midnight so wind down and the tips stay in order.
  const nowA = nowM < wk0 && nowM + 1440 <= bed + 120 ? nowM + 1440 : nowM;
  // Right Now: scores everything that could be done next and picks the best for this moment.
  type Sug = { key: string; title: string; body: string; task?: Tk; ev?: Ev; go?: string; score: number; kind?: 'soon' | 'wind'; med?: { id: string; name: string; dose: string; time: string }; medLate?: boolean };
  const ctx = (extra: string) => [nextP && toNext <= 240 ? nextP.name + ' in ' + durTxt(toNext) + '.' : '', nextP && toNext > 15 && toNext <= 240 ? durTxt(toNext - 10) + ' free.' : '', extra].filter(Boolean).join(' ');
  const tmin = (z: { time?: string }) => (z.time ? +z.time.slice(0, 2) * 60 + +z.time.slice(3) : null);
  const tired = hx.sleep > 0 && hx.sleep < 6; const lateNight = nowA >= bed - 90;
  const gapShort = !!nextP && toNext < 30; const gapLong = !nextP || toNext >= 60;
  const cands: Sug[] = [];
  if (isToday) {
    // 1. Something with a time that is about to start, or just started.
    [...dayEv.filter((x) => !x.done), ...pend].forEach((x: any) => { const m = tmin(x); if (m == null) return; const df = m - nowM; if (df < -720 || df > 90) return; const ev = x.date !== undefined; cands.push({ key: (ev ? 'e' : 't') + x.id, title: x.name, body: (df > 0 ? 'Starts in ' + durTxt(df) + ' (' + time12(x.time) + ').' : df === 0 ? 'Starts now.' : 'Overdue by ' + durTxt(-df) + ' (' + time12(x.time) + ').') + (nextP && toNext <= 120 ? ' ' + nextP.name + ' is in ' + durTxt(toNext) + '.' : ''), ...(ev ? { ev: x } : { task: x }), score: df < 0 ? Math.max(85, 100 + df / 3) : 100 - df / 3, kind: 'soon' }); });
    // 2. Payments and documents due today.
    dueToday.forEach((a) => cands.push({ key: a.key, title: a.tag === 'Payment' ? 'Pay ' + a.name : a.name + ' expires today', body: a.sub + ' is due today.', go: a.go, score: 90 }));
    // 3. Winding down before bed.
    if (nowA >= bed - 60 && nowA <= bed + 120) cands.push({ key: 'wind', title: 'Wind down for sleep', body: 'Dim the lights and lower the screen brightness. Aim for 7 hours or more.', score: 88, kind: 'wind' });
    // 4. Tasks, late ones, events with no time.
    pend.filter((x) => !tmin(x)).forEach((x) => {
      const pr = isP(x.prio); const od = !!x.due && x.due < today; const stp = (x.steps || []).length;
      let sc = x.auto ? 40 : pr ? 80 : od ? 75 : 50;
      if (!x.auto) { if (gapShort && stp >= 2) sc -= 15; if (gapLong && stp >= 2) sc += 8; if (tired && !pr && !od) sc -= 10; if (lateNight && !pr) sc -= 25; }
      const why = x.auto ? autoProg(x.auto).t + '.' : od ? 'Late since ' + dueText(x.due) + '.' : pr ? 'This is a priority.' : x.note;
      const tip = !x.auto && tired && sc < 60 ? ' You slept little, so keep it light.' : !x.auto && lateNight && !pr ? ' It is late. This can wait until tomorrow.' : !x.auto && gapShort && stp >= 2 ? ' A short gap: a quicker task may suit better.' : '';
      cands.push({ key: 't' + x.id, title: x.name, body: ctx(why) + tip, go: x.auto ? autoGo(x.auto) : undefined, task: x, score: sc });
    });
    late.filter((x) => !x.auto && !pend.some((p) => p.id === x.id)).forEach((x) => cands.push({ key: 't' + x.id, title: x.name, body: ctx('Late since ' + dueText(x.due) + '.'), task: x, score: 75 }));
    dayEv.filter((x) => !x.done && !x.time).forEach((x) => cands.push({ key: 'e' + x.id, title: x.name, body: ctx('This event is today.'), ev: x, score: 60 }));
    // 5. Body: water on pace, steps behind, spending not logged.
    const dayFrac = Math.max(0, Math.min(1, (nowA - wk0) / (bed - wk0 || 1)));
    if (!pend.some((x) => x.auto === 'water') && hx.cups < cg && nowA >= wk0 + 60 && nowA < bed - 60) cands.push({ key: 'water', title: 'Drink some water', body: ctx(hx.cups + ' of ' + cg + ' glasses so far.') + (hx.cups < cg * dayFrac - 1 ? ' You are behind for this time of day.' : ''), go: '/habit', score: hx.cups < cg * dayFrac - 1 ? 66 : 38 });
    if (!pend.some((x) => x.auto === 'steps') && sg - hx.steps > 500 && nowA >= wk0 + 480 && hx.steps < sg * dayFrac * 0.8) cands.push({ key: 'steps', title: 'Take a walk', body: ctx((sg - hx.steps).toLocaleString() + ' steps to your goal. A short walk helps.'), go: '/habit', score: 55 });
    if (hid.on('finance') && spentToday.length === 0 && nowA >= bed - 180) cands.push({ key: 'spend', title: 'Log today\'s spending', body: 'Nothing logged yet today. It takes under a minute.', go: '/finance', score: 52 });
    cands.sort((a, b) => b.score - a.score);
  }
  const sug = isToday ? cands.find((c) => skip.indexOf(c.key) < 0) : undefined;
  const soon = isToday && nextP && toNext <= 15;
  const overNow = !!sug && ((!!sug.task && (sug.task.due < today || passedT(sug.task.due, sug.task.time))) || (!!sug.ev && passedT(sug.ev.date, sug.ev.time)));
  const mood = overNow ? MOODS.urgent : soon ? MOODS.prayer : sug && sug.kind === 'soon' ? MOODS.prayer : sug && sug.kind === 'wind' ? MOODS.night : sug && sug.task && isP(sug.task.prio) ? MOODS.urgent : sug && sug.task && sug.task.due < today ? MOODS.late : !sug ? MOODS.clear : nowD.getHours() >= 21 ? MOODS.night : sug && (sug.key === 'water' || sug.key === 'steps' || (sug.task && (sug.task.auto === 'water' || sug.task.auto === 'steps'))) ? MOODS.health : nowD.getHours() >= 5 && nowD.getHours() < 11 ? MOODS.morning : MOODS.normal;
  const coming = ahead.filter((a) => (a.days >= 1 && a.days <= 7) || (a.key[0] === 'd' && a.days >= 1 && a.days <= 30)).sort((a, b) => a.days - b.days).slice(0, 3);
  // The day line: finished and passed things first, then what is left to do, then the prayers still to come.
  type TI = { key: string; cap: string; name: string; sub?: string; ic: string; tag?: string; tagc?: string; done: boolean; passed?: boolean; check?: () => void; edit?: () => void; go?: string; prog?: { v: number; t: string }; tap?: () => void; min?: number; sug?: boolean; dismiss?: () => void; late?: boolean; missed?: boolean };
  const head: TI[] = [], mid: TI[] = [], tail: TI[] = [], miss: TI[] = [];
  if (isToday) solat.forEach((t) => { const it: TI = { key: 'p' + t.key, cap: t.time12.toUpperCase(), name: t.name, ic: '🕌', tag: 'Prayer', tagc: '#8ea8ff', done: false, min: t.h * 60 + t.m, passed: t.h * 60 + t.m <= nowM }; (it.passed ? head : tail).push(it); });
  // When your day runs past midnight (shift work), the prayers after midnight, such as Subuh, still belong to this day, so they sit in the line too.
  if (isToday && bed > 1440 && nowA < 1440 && hid.on('islamic')) pr.tomorrow.filter((t) => t.key !== 'syuruk' && 1440 + t.h * 60 + t.m <= bed).forEach((t) => { const mn = 1440 + t.h * 60 + t.m; tail.push({ key: 'pn' + t.key, cap: 'TOMORROW ' + t.time12.toUpperCase(), name: t.name, ic: '🕌', tag: 'Prayer', tagc: '#8ea8ff', done: false, min: mn, passed: mn <= nowA }); });
  // Events that passed without being ticked in the last 14 days stay on Today as Missed, until you tick or move them.
  if (isToday) d.events.filter((x) => !x.done && x.date < today && x.date >= addDays(today, -14)).sort((p1, p2) => (p1.date + (p1.time || '')).localeCompare(p2.date + (p2.time || ''))).forEach((x) => miss.push({ key: 'e' + x.id, missed: true, cap: (+x.date.slice(8, 10)) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+x.date.slice(5, 7) - 1].toUpperCase() + ' ' + x.date.slice(0, 4), name: x.name, sub: x.time ? time12(x.time) : undefined, ic: '📌', tag: 'Missed', tagc: '#ff6b81', done: false, check: () => doneEv(x), edit: () => setEdit({ id: x.id, kind: 'event', name: x.name, note: '', prio: x.prio || 'Normal', date: x.date, remind: x.remind, time: x.time || '' }) }));
  dayEv.forEach((x) => { const it: TI = { key: 'e' + x.id, cap: x.done ? 'DONE' : 'EVENT', name: x.name, sub: remText(x.remind) === 'None' ? undefined : 'Reminder ' + remText(x.remind).toLowerCase(), ic: '📌', tag: isP(x.prio || '') && !x.done ? 'Priority' : undefined, tagc: PC, done: x.done, check: () => doneEv(x), edit: () => setEdit({ id: x.id, kind: 'event', name: x.name, note: '', prio: x.prio || 'Normal', date: x.date, remind: x.remind, time: x.time || '' }) }; if (x.time && !x.done) { it.cap = time12(x.time); it.min = +x.time.slice(0, 2) * 60 + +x.time.slice(3); if (isToday && it.min < nowM) { it.tag = 'Overdue'; it.tagc = '#ff6b81'; it.late = true; } } (x.done ? head : isToday && it.min != null && it.min > nowM ? tail : mid).push(it); });
  dayTk.forEach((x) => { const dn = x.status === 'done'; const it: TI = { key: 't' + x.id, cap: dn ? 'DONE' : x.auto ? 'ALL DAY' : 'TASK', name: x.name, sub: x.auto ? undefined : x.cat !== 'Tasks' ? x.cat : x.note || undefined, ic: '📝', tag: x.auto ? 'Auto' : isP(x.prio) ? 'Priority' : undefined, tagc: x.auto ? '#5eead4' : PC, done: dn, check: () => doneTk(x), prog: x.auto && !dn ? autoProg(x.auto) : undefined, edit: () => setEdit(editOf(x)) }; if (x.time && !dn) { it.cap = time12(x.time); it.min = +x.time.slice(0, 2) * 60 + +x.time.slice(3); if (isToday && it.min < nowM) { it.tag = 'Overdue'; it.tagc = '#ff6b81'; it.late = true; } } (dn ? head : isToday && it.min != null && it.min > nowM ? tail : mid).push(it); });
  if (isToday) dueToday.forEach((a) => mid.push({ key: a.key, cap: 'DUE TODAY', name: a.name, sub: a.sub, ic: a.ic, tag: a.tag, tagc: '#ffb36b', done: false, go: a.go }));
  // Daily tips, worked out from when you woke up. They never sit within an hour of something you planned for a time.
  const [tipSt, setTipSt] = useStored<{ off: boolean; hide: string[] }>('ml_plan_tips', { off: false, hide: [] });
  const tipsOn = isToday && !tipSt.off && hid.on('habit');
  let tipsPassed = 0; // tips that were due earlier today or were dismissed: they count as settled on the day bar
  if (tipsOn) {
    const left = sg - hx.steps;
    // Meals are named by the clock, not by how long you have been awake: a meal at 8 AM is breakfast even after a short night, and one at 2 AM is a light night meal.
    const clk = (m: number) => ((m % 1440) + 1440) % 1440;
    const mealOf = (m: number) => { const c = clk(m); return c >= 300 && c < 660 ? 'Breakfast' : c >= 660 && c < 960 ? 'Lunch' : c >= 960 && c < 1320 ? 'Dinner' : 'A light meal'; };
    const meal1 = mealOf(wk0 + 75); const meal2raw = mealOf(wk0 + 300); const meal2 = meal2raw === meal1 ? 'A healthy snack' : meal2raw;
    const mealSub = (n: string, first: boolean) => (n === 'A light meal' ? 'At night, keep it light and skip heavy, oily food so you stay alert and sleep better later.' : n === 'A healthy snack' ? 'Fruit, nuts or yoghurt keeps you going until your next proper meal.' : first ? 'A good time to eat, about an hour after you woke up.' : 'A proper meal keeps your energy steady for the hours ahead.');
    const wc = clk(wk0); const lightName = wc >= 300 && wc < 720 ? 'Water and morning light' : wc >= 720 && wc < 1020 ? 'Water and daylight' : 'Water and bright light';
    const lightSub = wc >= 300 && wc < 1020 ? 'A glass of water, then a few minutes outside in daylight.' : 'A glass of water, then bright lights on. Light soon after waking helps your body clock on shift work.';
    const noPr = pend.length >= 2 && !pend.some((z) => isP(z.prio));
    const wkEnd = (weekStart() + 6) % 7 === parseD(today).getDay();
    const tips: { id: string; at: number; ic: string; name: string; sub: string }[] = [
      { id: 'wake', at: wk0 + 15, ic: '☀️', name: lightName, sub: lightSub },
      ...(noPr ? [{ id: 'top', at: wk0 + 30, ic: '🎯', name: 'Pick your one key task', sub: 'You have ' + pend.length + ' tasks today. Mark the one that matters most as a priority, so Right Now puts it first.' }] : []),
      { id: 'brk', at: wk0 + 75, ic: meal1 === 'A light meal' ? '🥪' : '🍳', name: meal1, sub: mealSub(meal1, true) },
      ...(late.length ? [{ id: 'lat', at: wk0 + 90, ic: '⏰', name: late.length === 1 ? 'Clear your late task' : 'Clear one late task', sub: late.length === 1 ? '"' + late[0].name + '" is still waiting. Do it now, or move it to a day that works.' : 'You have ' + late.length + ' late tasks. Do one now and move the rest to new days.' }] : []),
      { id: 'eye', at: wk0 + 180, ic: '👀', name: 'Rest your eyes', sub: 'Every 20 minutes on a screen, look at something far away for 20 seconds.' },
      { id: 'lun', at: wk0 + 300, ic: meal2 === 'A healthy snack' ? '🍎' : meal2 === 'A light meal' ? '🥪' : '🍽️', name: meal2, sub: mealSub(meal2, false) },
      { id: 'wlk', at: wk0 + 330, ic: '🚶', name: 'Short walk', sub: 'Ten minutes after a meal is an easy way to add steps.' },
      ...(tired ? [{ id: 'nap', at: wk0 + 420, ic: '😌', name: 'Short nap if you can', sub: 'You slept under 6 hours. A 15 to 20 minute nap helps. Longer naps can leave you groggy.' }] : []),
      ...(left > 500 ? [{ id: 'stp', at: wk0 + 600, ic: '👟', name: left.toLocaleString() + ' steps to your goal', sub: 'Two short walks are enough to get there.' }] : []),
      { id: 'caf', at: bed - 480, ic: '☕', name: 'Last coffee or tea', sub: 'Caffeine stays in your body for hours. Stop about 8 hours before bed.' },
      { id: 'din', at: bed - 180, ic: '🍲', name: 'Last big meal', sub: 'Finish heavy meals a few hours before you sleep.' },
      { id: 'mov', at: wk0 + 240, ic: '🧍', name: 'Stand up and stretch', sub: 'If you have been sitting for a while, move around for a couple of minutes.' },
      ...(hx.cups < cg / 2 ? [{ id: 'wtr', at: wk0 + 360, ic: '💧', name: 'Have a glass of water', sub: 'You have had ' + hx.cups + ' of ' + cg + ' glasses so far today.' }] : []),
      { id: 'exr', at: wk0 + 480, ic: '🏃', name: 'A good time to exercise', sub: 'Walk, or do some strength work like squats and push-ups. Finish hard workouts a few hours before bed.' },
      ...(hx.cups < cg ? [{ id: 'wt2', at: wk0 + 660, ic: '💧', name: (cg - hx.cups) + (cg - hx.cups === 1 ? ' glass of water to go' : ' glasses of water to go'), sub: 'Spread them out so you are not drinking a lot right before bed.' }] : []),
      ...(hid.on('finance') && spentToday.length === 0 ? [{ id: 'spd', at: bed - 240, ic: '🧾', name: 'Log today\'s spending', sub: 'Nothing logged yet today. It takes under a minute.' }] : []),
      ...(wkEnd ? [{ id: 'wkr', at: bed - 150, ic: '🗓️', name: 'Look back at your week', sub: 'See what you finished, then put the important things for next week in the planner.' }] : []),
      { id: 'pln', at: bed - 90, ic: '📝', name: 'Plan tomorrow', sub: (() => { const n = d.tasks.filter((z) => z.due === tmr && z.status !== 'done').length; return n ? n + (n === 1 ? ' task is planned for tomorrow.' : ' tasks are planned for tomorrow.') : 'Nothing is planned for tomorrow yet. Add a few things so you can switch off.'; })() },
      { id: 'wnd', at: bed - 60, ic: '🌙', name: 'Wind down', sub: 'Dim the lights and lower the screen brightness.' },
      { id: 'phn', at: bed - 30, ic: '📵', name: 'Phone away from the bed', sub: 'Keep screens out of the bedroom so you fall asleep more easily.' },
      { id: 'slp', at: bed, ic: '😴', name: 'Time to sleep', sub: 'Aim for 7 hours or more, at the same time each night.' },
    ];
    const busy = [...dayEv, ...dayTk].filter((x: any) => x.time && !(x.done || x.status === 'done')).map((x: any) => +x.time.slice(0, 2) * 60 + +x.time.slice(3));
    const hidden = new Set(tipSt.hide.filter((h) => h.slice(0, 10) === today).map((h) => h.slice(11)));
    // One choice of tips for the whole day, so the day bar count stays steady as the hours pass. Spread over blocks of 4 hours from when you wake up, at most two a block, the most useful first. The sleep tips are always kept.
    const okT = tips.sort((x, y) => x.at - y.at).filter((t) => !hidden.has(t.id) && !busy.some((b) => Math.abs(b - t.at) < 60 || Math.abs(b + 1440 - t.at) < 60)).filter((t, i, arr) => !arr.slice(0, i).some((q) => Math.abs(q.at - t.at) < 25));
    const PR: Record<string, number> = { wnd: 100, phn: 100, slp: 100, stp: 80, pln: 75, nap: 72, wtr: 70, wt2: 70, lat: 68, top: 65, wkr: 62, spd: 60, exr: 55, wake: 50, din: 50, brk: 48, lun: 46, caf: 45, wlk: 40, eye: 38, mov: 35 };
    const per: Record<number, number> = {}; const keepT = new Set<string>();
    [...okT].sort((x, y) => (PR[y.id] || 40) - (PR[x.id] || 40) || x.at - y.at).forEach((t) => { const sl = Math.floor((t.at - wk0) / 240); const sleepy = t.id === 'wnd' || t.id === 'phn' || t.id === 'slp'; if (keepT.size >= 12) return; if (sleepy || (per[sl] || 0) < 2) { keepT.add(t.id); if (!sleepy) per[sl] = (per[sl] || 0) + 1; } });
    tipsPassed = okT.filter((t) => t.at <= nowA && keepT.has(t.id)).length + hidden.size;
    okT.filter((t) => t.at > nowA && keepT.has(t.id)).forEach((t) => {
      const ro = t.at - (nowA >= 1440 ? 1440 : 0); tail.push({ key: 'tip' + t.id, cap: (ro >= 1440 ? 'TOMORROW ' : '') + time12((String(Math.floor((ro % 1440) / 60)).padStart(2, '0')) + ':' + String(ro % 60).padStart(2, '0')), name: t.name, sub: t.sub, ic: t.ic, tag: 'Tip', tagc: '#5eead4', done: false, min: ro, sug: true, dismiss: () => setTipSt({ ...tipSt, hide: [...tipSt.hide.filter((h) => h.slice(0, 10) === today), today + '|' + t.id] }) });
    });
  }
  tail.sort((a, b) => (a.min == null ? 99999 : a.min) - (b.min == null ? 99999 : b.min));
  mid.sort((a, b) => (a.min == null ? 99999 : a.min) - (b.min == null ? 99999 : b.min));
  const line: TI[] = [...miss, ...head, ...mid, ...tail];
  // What is shown: finished and passed things fold into one row, and a long list shows the next few things plus the nearest tip.
  const [doneOpen, setDoneOpen] = useState(false); const [moreOpen, setMoreOpen] = useState(false);
  const headShow: TI[] = head.length >= 2 && !doneOpen ? [{ key: 'fold', cap: 'EARLIER TODAY', name: head.length + (head.length === 1 ? ' item' : ' items') + ' finished or passed', sub: 'Tap to show them', ic: '✓', done: true, tap: () => setDoneOpen(true) }] : head.length >= 2 && doneOpen ? [{ key: 'fold', cap: 'EARLIER TODAY', name: 'Hide earlier items', sub: 'Tap to fold them away', ic: '↑', done: true, tap: () => setDoneOpen(false) }, ...head] : head;
  // Everything after now sits in one time order, so a tip that falls after midnight never jumps in before the evening prayers. Late things come first, things with no time sit half an hour from now, so something that starts in the next few minutes is never pushed down.
  const sk = (z: TI) => (z.min == null ? nowM + 30 : z.min);
  const body: TI[] = [...mid, ...tail].map((x, i) => ({ x, i })).sort((a, b) => sk(a.x) - sk(b.x) || a.i - b.i).map((z) => z.x);
  let bodyShow = body;
  // A long list shows the next five, plus the next prayer and the nearest tip if they are further down.
  if (body.length > 5 && !moreOpen) { const pick = new Set(body.slice(0, 5)); const p1 = body.find((z) => z.ic === '🕌'); const t1 = body.find((z) => z.sug); if (p1) pick.add(p1); if (t1) pick.add(t1); bodyShow = body.filter((z) => pick.has(z)); }
  const hiddenN = body.length - bodyShow.length;
  const view: TI[] = [...miss, ...headShow, ...bodyShow];
  const nowIdx = isToday ? (() => { const k = view.findIndex((z, i) => i >= miss.length + headShow.length); return k < 0 ? -1 : k; })() : -1;
  // The day bar counts everything on the day line (tasks, events, prayers and tips): done or passed things are settled, and the rest are still ahead.
  const daySettled = head.length + tipsPassed; const dayAll = line.length + tipsPassed;
  // Story day: after midnight on a late waking day it summarises the day that is still going on (yesterday's date), otherwise today.
  const sOff = nowA >= 1440 ? -1 : 0; const sDate = sOff ? addDays(today, -1) : today; const sTmr = sOff ? today : tmr;
  const sx = getDay(hd, sOff);
  const sTk = sOff ? d.tasks.filter((x) => x.due === sDate) : dayTk; const sLeft = sTk.filter((x) => x.status !== 'done');
  const sPlanned = sTk.length; const sDone = sPlanned - sLeft.length;
  const sSpent = (fin.spends || []).filter((x) => x.date === sDate && x.cat !== 'Savings'); const sSpentAmt = sSpent.reduce((t, x) => t + (x.amt || 0), 0);
  const sBody = sx.cups || sx.steps || sx.sleep ? Math.round(((Math.min(sx.cups / cg, 1) + Math.min(sx.steps / sg, 1) + Math.min(sx.sleep / 7, 1)) / 3) * 100) : null;
  const sParts = [sBody, sPlanned ? Math.round((sDone / sPlanned) * 100) : null].filter((v) => v != null) as number[];
  const sScore = sParts.length ? Math.round(sParts.reduce((a, b) => a + b, 0) / sParts.length) : null;
  const story = isToday && (nowA >= 1440 ? nowA >= bed - 180 && nowA < bed : bed - 180 < 1440 && nowM >= bed - 180) ? [sDone + (sDone === 1 ? ' task' : ' tasks') + ' done', sSpent.length ? rg.cur + ' ' + sSpentAmt.toFixed(2) + ' spent' : '', sx.steps ? sx.steps.toLocaleString() + ' steps' : '', sx.sleep ? 'slept ' + Math.floor(sx.sleep) + 'h ' + String(Math.round((sx.sleep % 1) * 60)).padStart(2, '0') + 'm' : '', sx.cups ? sx.cups + ' of ' + cg + ' glasses of water' : ''].filter(Boolean).join(' · ') : '';
  const prTk = sTk.filter((x) => isP(x.prio)); const prDone = prTk.filter((x) => x.status === 'done').length;
  const lateN = d.tasks.filter((x) => x.status !== 'done' && x.due && x.due < sDate).length;
  const carryN = sLeft.length; const carryPr = sLeft.filter((x) => isP(x.prio)).length;
  const lateTk = d.tasks.filter((x) => x.status !== 'done' && x.due && x.due < sDate);
  const itm = (x: Tk): SItem => ({ id: x.id, name: x.name, done: x.status === 'done', sub: x.status === 'done' ? 'Done' : x.due && x.due < today ? 'Due ' + dueText(x.due) : x.time ? time12(x.time) : '', task: x });
  const storyPlan: STile[] = [
    { t: 'Tasks', v: sPlanned ? sDone + ' of ' + sPlanned : 'Nothing', sub: sPlanned ? (sDone === sPlanned ? 'All done' : sPlanned - sDone + ' left') : 'A free day', r: sPlanned ? sDone / sPlanned : null, c: '#8ea8ff', items: sTk.map(itm) },
    { t: 'Priority', v: prTk.length ? prDone + ' of ' + prTk.length : 'None', sub: prTk.length ? (prDone === prTk.length ? 'All done' : prTk.length - prDone + ' left') : 'No priority tasks', r: prTk.length ? prDone / prTk.length : null, c: '#ff8a6b', items: prTk.map(itm) },
    { t: 'Carried over', v: carryN ? String(carryN) : 'Nothing', sub: carryN ? (carryPr ? carryPr + ' of them priority' : (carryN === 1 ? 'task not finished' : 'tasks not finished')) : 'All clear', r: null, c: '#ffd27d', items: sLeft.map(itm) },
    { t: 'Late', v: lateN ? String(lateN) : 'Nothing', sub: lateN ? (lateN === 1 ? 'task past its date' : 'tasks past their date') : 'Nothing is late', r: null, c: '#ff6b81', items: lateTk.map(itm) },
  ];
  const sleepTxt = sx.sleep ? Math.floor(sx.sleep) + 'h ' + String(Math.round((sx.sleep % 1) * 60)).padStart(2, '0') + 'm' : 'Not logged';
  const storyBody: STile[] = [
    { t: 'Steps', v: sx.steps ? sx.steps.toLocaleString() : '0', sub: 'Goal ' + sg.toLocaleString(), r: sx.steps / sg, c: '#2dd4bf' },
    { t: 'Sleep', v: sleepTxt, sub: 'Goal 7h', r: sx.sleep ? sx.sleep / 7 : null, c: '#b794ff' },
    { t: 'Water', v: sx.cups + ' of ' + cg, sub: sx.cups === 1 ? 'glass' : 'glasses', r: sx.cups / cg, c: '#5eb8ff' },
    ...(fin.spends && sSpent.length ? [{ t: 'Spent', v: rg.cur + ' ' + sSpentAmt.toFixed(2), sub: sSpent.length + (sSpent.length === 1 ? ' payment' : ' payments'), r: null, c: '#ffd27d' } as STile] : []),
  ];
  const tmTk = d.tasks.filter((x) => x.due === sTmr && x.status !== 'done').length; const tmEv = d.events.filter((e) => e.date === sTmr && !e.done).length;
  const tmFirst = [...d.tasks.filter((x) => x.due === sTmr && x.status !== 'done' && x.time).map((x) => ({ n: x.name, t: x.time as string })), ...d.events.filter((e) => e.date === sTmr && !e.done && e.time).map((e) => ({ n: e.name, t: e.time as string }))].sort((a, b) => (a.t < b.t ? -1 : 1))[0];
  const subuhT = solat.find((t) => t.key === 'subuh');
  const tmCount = [tmTk ? tmTk + (tmTk === 1 ? ' task' : ' tasks') : '', tmEv ? tmEv + (tmEv === 1 ? ' event' : ' events') : ''].filter(Boolean).join(' and ');
  const tmAll = [...d.tasks.filter((x) => x.due === sTmr && x.status !== 'done').map((x) => ({ n: x.name, t: (x.time as string) || '' })), ...d.events.filter((e) => e.date === sTmr && !e.done).map((e) => ({ n: e.name, t: (e.time as string) || '' }))].sort((a, b) => (a.t && b.t ? (a.t < b.t ? -1 : 1) : a.t ? -1 : b.t ? 1 : 0));
  const storyTomorrow = [(subuhT ? 'Starts with Subuh around ' + subuhT.time12 + (tmCount ? ', then ' + tmCount + '.' : '.') : tmCount ? tmCount + ' planned.' : ''), ...tmAll.map((x, k) => (k + 1) + '. ' + x.n + (x.t ? ' at ' + time12(x.t) : ' (no time set)')), (!tmCount ? (subuhT ? 'Nothing planned yet. Add a few things so you can switch off.' : 'Nothing planned yet. Add a few things so you can switch off.') : '')].filter(Boolean).join('\n');
  // Tips for tomorrow come only from the planner: what is carried over, what is late, how heavy tomorrow looks and whether it has a plan.
  const tmList = d.tasks.filter((x) => x.due === sTmr && x.status !== 'done');
  const carriedPr = sLeft.filter((x) => isP(x.prio))[0];
  const storyTips: string[] = [];
  if (!tmTk && !tmEv) storyTips.push('Plan two or three things tonight, so tomorrow starts with a clear first step.');
  if (carriedPr) storyTips.push('Start with "' + carriedPr.name + '". It is a priority you did not finish today.');
  if (lateN) storyTips.push(lateN === 1 ? 'Clear your late task early, so it stops following you.' : 'Pick one of your ' + lateN + ' late tasks and clear it first. Move the rest to another day.');
  if (carryN >= 4) storyTips.push(carryN + ' tasks are carried over. Choose the two that matter most and move the others later in the week.');
  if (tmTk > usual) storyTips.push('Tomorrow has ' + tmTk + ' tasks and you usually finish ' + usual + '. Move ' + (tmTk - usual) + ' to another day.');
  if (tmList.length && !tmList.some((x) => isP(x.prio)) && !carriedPr) storyTips.push('Mark the one task that matters most as a priority, so Right Now shows it first.');
  if (tmFirst) storyTips.push('Your first item is ' + tmFirst.n + ' at ' + time12(tmFirst.t) + '. Get ready for it tonight.');
  if (tmTk + tmEv > 0 && !storyTips.length) storyTips.push('Tomorrow looks light and clear. Keep one gap free for anything unexpected.');
  storyTips.splice(3);
  // A card shows only the title and when. Tap it to see everything that was set, with the buttons to edit.
  const infoRow = (k: string, label: string, val: string, col?: string) => (
    <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, paddingVertical: 6 }}>
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{label}</Text>
      <Text style={{ flex: 1, textAlign: 'right', color: col || W, fontSize: 13, fontWeight: '700', lineHeight: 18 }}>{val}</Text>
    </View>
  );
  const actBtn = (label: string, onPress: () => void, primary?: boolean, danger?: boolean) => (
    <Pressable key={label} buzz onPress={onPress} accessibilityLabel={label} style={{ flex: 1 }}>
      {primary ? (
        <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></LinearGradient>
      ) : (
        <View style={{ height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? 'rgba(255,107,129,.16)' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: danger ? 'rgba(255,107,129,.6)' : 'rgba(255,255,255,.22)' }}><Text style={{ color: danger ? '#ff9aa9' : W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>
      )}
    </Pressable>
  );
  const panel = (rows: any[], btns: any[]) => (
    <View style={{ marginTop: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)' }}>
      {rows}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 2 }}>{btns}</View>
    </View>
  );
  const tkRow = (x: Tk, k: number, swipe: boolean) => {
    const dn = x.status === 'done'; const od = !dn && !!x.due && (x.due < today || passedT(x.due, x.time));
    const st = x.steps || []; const sdn = st.filter((z) => z.done).length;
    const rp = x.repeat && x.repeat !== 'none' ? rptText(x.repeat) : '';
    const dl = x.due ? (x.due === today ? 'Today' : x.due === addDays(today, 1) ? 'Tomorrow' : dueText(x.due)) : '';
    const when = [od ? (x.due < today ? 'Due ' + dueText(x.due) : 'Overdue') : dl, x.time ? time12(x.time) : ''].filter(Boolean).join(' at ');
    const isOpen = openId === 't' + x.id;
    const near = !od && !dn && !!x.due && soonY(x.due, x.time); const wc = od ? '#ffb3c0' : near ? '#ffd24a' : '#d4c8ff';
    const chipW = when ? <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 0, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: od ? 'rgba(255,107,129,.24)' : near ? 'rgba(255,210,74,.2)' : 'rgba(167,139,250,.26)' }}><Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={wc} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></Svg><Text style={{ color: wc, fontSize: 11.5, fontWeight: '800' }}>{when}</Text></View> : null;
    const rows: any[] = [];
    if (when) rows.push(infoRow('w', 'When', when, od ? '#ffb3c0' : near ? '#ffd24a' : undefined));
    if (x.remind && remText(x.remind) !== 'None') rows.push(infoRow('rm', 'Reminder', remText(x.remind), '#8fe9e2'));
    if (rp) rows.push(infoRow('r', 'Repeat', rp, '#8fe9e2'));
    if (isP(x.prio)) rows.push(infoRow('p', 'Priority', 'Yes', PC));
    if (d.cats.length > 1) rows.push(infoRow('c', 'In', x.cat || 'Tasks'));
    if (x.auto && !dn) rows.push(infoRow('a', 'Auto tick', autoProg(x.auto).t));
    if (x.note) rows.push(infoRow('n', 'Note', x.note));
    rows.push(
      <View key="s" style={{ paddingVertical: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>Checklist</Text>{st.length ? <Text style={{ color: W, fontSize: 13, fontWeight: '700', lineHeight: 18 }}>{sdn + ' of ' + st.length}</Text> : null}</View>
        {st.length ? <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 6 }}><View style={{ width: Math.round((sdn / st.length) * 100) + '%', height: 5, borderRadius: 3, backgroundColor: '#b794ff' }} /></View> : null}
        <View style={{ gap: 4, marginTop: 6 }}>
          {st.map((z, i) => (
            <Pressable key={i} onPress={() => setD({ ...d, tasks: d.tasks.map((y) => (y.id === x.id ? { ...y, steps: (y.steps || []).map((q, j) => (j === i ? { ...q, done: !q.done } : q)) } : y)) })} accessibilityLabel={(z.done ? 'Untick ' : 'Tick ') + z.t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#8fe9e2', backgroundColor: z.done ? '#2dd4bf' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{z.done ? <Text style={{ color: '#06241d', fontSize: 12, fontWeight: '900' }}>✓</Text> : null}</View>
              <Text style={{ flex: 1, color: W, fontSize: 14, opacity: z.done ? 0.55 : 1, textDecorationLine: z.done ? 'line-through' : 'none' }}>{z.t}</Text>
            </Pressable>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 2 }}>
            <View style={{ flex: 1 }}><GInp value={cardIn[x.id] || ''} onChangeText={(v: string) => setCardIn({ ...cardIn, [x.id]: v })} placeholder="Add a checklist item" returnKeyType="done" blurOnSubmit={false} onSubmitEditing={() => addCardStep(x.id)} /></View>
            <Ic t="+" label="Add checklist item" onPress={() => addCardStep(x.id)} />
          </View>
        </View>
      </View>);
    if (!rows.length) rows.push(<Text key="e" style={{ color: 'rgba(255,255,255,.6)', fontSize: 12.5, paddingVertical: 6 }}>Nothing else set for this task.</Text>);
    const body = (
      <View style={{ paddingVertical: 12, paddingHorizontal: 13, borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(40,52,112,.55)', borderWidth: 1, borderColor: od ? 'rgba(255,107,129,.5)' : near ? 'rgba(255,210,74,.55)' : 'rgba(255,255,255,.22)' }}>
        <LinearGradient colors={['rgba(255,255,255,.16)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Check on={dn || snap === 't' + x.id} warn={od} gold={near} onPress={() => doneTk(x)} />
          <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setOpenId(isOpen ? '' : 't' + x.id)} accessibilityLabel={(isOpen ? 'Hide details of ' : 'Show details of ') + x.name}>
            <Text numberOfLines={isOpen ? 4 : 2} style={{ color: W, fontSize: 15, fontWeight: '800', opacity: dn ? 0.55 : 1, textDecorationLine: dn ? 'line-through' : 'none' }}>{x.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 9 }}>{chipW}{isP(x.prio) && !dn ? <PrioFlag mt={0} /> : null}</View>
          </Pressable>
          <Pressable onPress={() => setOpenId(isOpen ? '' : 't' + x.id)} hitSlop={14} accessibilityLabel={(isOpen ? 'Hide' : 'Show') + ' details of ' + x.name}><Chevron open={isOpen} size={22} /></Pressable>
        </View>
        <Expand open={isOpen}>{panel(rows, [actBtn('Edit', () => setEdit(editOf(x)), true), actBtn('Move', () => setMoveFor(x))])}</Expand>
      </View>
    );
    return swipe ? <SwipeRow key={x.id} onDone={() => doneTk(x)} onMove={() => setMoveFor(x)}><Snap on={snap === 't' + x.id}>{body}</Snap></SwipeRow> : <View key={x.id}><Snap on={snap === 't' + x.id}>{body}</Snap></View>;
  };
  const moveTo = (x: Tk, due: string) => { setD({ ...d, tasks: d.tasks.map((y) => (y.id === x.id ? { ...y, due, time: moveTime || undefined } : y)) }); setMoveFor(null); say('Moved to ' + (due === today ? 'today' : due === addDays(today, 1) ? 'tomorrow' : dueText(due))); };
  const quickBar = () => (
    <View style={{ marginTop: 14 }}>
      <GlowField focused={qf} radius={999} soft>
        <TextInput ref={qref} value={qa} onChangeText={setQa} onFocus={() => setQf(true)} onBlur={() => setQf(false)} onSubmitEditing={quickAdd} returnKeyType="done" blurOnSubmit={false} placeholder="Quick add: Call mum tomorrow 3pm" placeholderTextColor="rgba(255,255,255,.45)" accessibilityLabel="Quick add" style={{ flex: 1, color: '#fff', fontSize: 14, paddingVertical: 12, paddingHorizontal: 4, outlineStyle: 'none' } as any} />
        {qa.trim() ? (
          <Pressable buzz onPress={quickAdd} accessibilityLabel="Add" hitSlop={6}>
            <LinearGradient colors={['#5eead4', '#7c9cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 32, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#06241d" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
              <Text style={{ color: '#06241d', fontSize: 13, fontWeight: '800' }}>Add</Text>
            </LinearGradient>
          </Pressable>
        ) : null}
      </GlowField>
      {qf ? (() => {
        const r = qa.trim() ? parseQuick(qa.trim(), today, tab === 'today' ? sel : '') : null;
        const when = r ? [r.due ? (r.due === today ? 'Today' : r.due === addDays(today, 1) ? 'Tomorrow' : dueText(r.due)) : '', r.time ? time12(r.time) : '', r.prio === 'High' ? 'Priority' : '', r.remind ? 'Reminder ' + remText(r.remind).toLowerCase() : ''].filter(Boolean).join('  ·  ') : '';
        return (
          <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, lineHeight: 16, marginTop: 8, marginHorizontal: 12 }}>
            {r && r.name ? <Text style={{ color: '#8fe9e2', fontWeight: '800' }}>{'Will add: ' + r.name + (when ? '  ·  ' + when : '')}</Text> : 'Type what to do, then a day, a time, and ! at the end for priority. Add "remind 1 hour before" for a reminder. Other languages work too.'}
            {r && r.name && r.remNote ? '\n' + r.remNote : ''}
          </Text>
        );
      })() : null}
    </View>
  );

  const tabIdx = tab === 'today' ? 0 : tab === 'tasks' ? 1 : 2;
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <LinearGradient colors={['#0a0f2c', '#1a1048', '#0c2b4d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={300} color="rgba(124,156,255,.38)" style={{ right: -100, top: -40 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: 0.78 }}><PlannerArt /></View>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView ref={pageRef} keyboardShouldPersistTaps="handled" onScrollBeginDrag={qoff} onTouchStart={(e: any) => { if (qf && e.target !== findNodeHandle(qref.current)) setTimeout(qoff, 250); }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 130 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></Glass></Pressable>
            <Text style={{ flex: 1, color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Daily Planner</Text>
          </View>
          <View style={{ marginTop: 14 }}><EqPills tabs={['Today', 'Tasks', 'Calendar']} index={tabIdx} onChange={(i) => { setTab(i === 0 ? 'today' : i === 1 ? 'tasks' : 'cal'); setEdit(null); setAddingCat(false); }} colors={GP} fontSize={13.5} /></View>
          <Animated.View style={slide.style} {...slide.layer}>
          {tab === 'today' ? (
            <View><Cascade>
              <Text style={{ marginTop: 16, color: 'rgba(255,255,255,.7)', fontSize: 12, fontWeight: '800', letterSpacing: 1.2 }}>{DAYN[sd.getDay()].toUpperCase() + ' · ' + sd.getDate() + ' ' + MONN[sd.getMonth()].toUpperCase()}</Text>
              {isToday ? (
                <RightNow mood={mood}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: mood.a, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>{'RIGHT NOW · ' + clock12}</Text>
                      <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: 5 }} numberOfLines={2}>{soon && nextP ? nextP.name + ' in ' + durTxt(toNext) : sug ? sug.title : 'You are all clear'}</Text>
                      <Text numberOfLines={why ? undefined : 3} style={{ color: 'rgba(255,255,255,.75)', fontSize: 12.5, lineHeight: 17, marginTop: 4 }}>{soon ? 'Time to get ready.' : sug ? sug.body : nextP ? nextP.name + ' in ' + durTxt(toNext) + '. Nothing else is waiting.' : 'Nothing is waiting. Enjoy the rest of your day.'}</Text>
                      {!soon && sug ? (
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 11 }}>
                          {sug.go || sug.task || sug.ev ? <Pressable onPress={() => { if (sug.go) router.push(sug.go as any); else if (sug.task) setStatus(sug.task.id, 'done'); else if (sug.ev) toggleEv(sug.ev); }} accessibilityLabel={sug.go ? 'Open' : 'Mark done'}><View style={{ paddingVertical: 8, paddingHorizontal: 18, borderRadius: 99, overflow: 'hidden', backgroundColor: mood.a }}><LinearGradient colors={['rgba(255,255,255,.55)', 'rgba(255,255,255,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /><Text style={{ color: '#17123a', fontSize: 12.5, fontWeight: '800' }}>{sug.med ? 'Taken' : sug.go ? 'Open' : 'Mark done'}</Text></View></Pressable> : null}
                          {cands.length > 1 ? <Pressable onPress={() => setSkip([...skip, sug.key])} accessibilityLabel="Not now"><View style={{ paddingVertical: 7, paddingHorizontal: 17, borderRadius: 99, borderWidth: 1.2, borderColor: mood.a + 'b3', backgroundColor: 'rgba(255,255,255,.07)' }}><Text style={{ color: 'rgba(255,255,255,.94)', fontSize: 12.5, fontWeight: '700', letterSpacing: 0.2 }}>Not now</Text></View></Pressable> : null}
                        </View>
                      ) : null}
                    </View>
                    <DayRing body={bodyPct} work={workPct} score={score} onPress={() => setWhy(!why)} more={why} />
                  </View>
                  <Expand open={why}>
                    <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)', gap: 5 }}>
                      <Text style={{ color: '#2dd4bf', fontSize: 12.5, fontWeight: '800' }}>● Body</Text>
                      {bodyPct == null ? <Text style={{ color: W, fontSize: 12.5, marginLeft: 14 }}>Nothing logged yet today</Text> : (
                        <View style={{ marginLeft: 14, gap: 3 }}>
                          {[['Water', hx.cups + ' of ' + cg + ' glasses'], ['Steps', hx.steps.toLocaleString() + ' of ' + sg.toLocaleString()], ['Sleep', hx.sleep ? Math.floor(hx.sleep) + (Math.floor(hx.sleep) === 1 ? ' hour ' : ' hours ') + Math.round((hx.sleep % 1) * 60) + ' minutes' : 'Not logged yet']].map((r) => (
                            <View key={r[0]} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5 }}>{r[0]}</Text><Text style={{ color: W, fontSize: 12.5, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>{r[1]}</Text></View>
                          ))}
                        </View>
                      )}
                      <Text style={{ color: '#8ea8ff', fontSize: 12.5, fontWeight: '800', marginTop: 6 }}>● Tasks</Text>
                      <Text style={{ color: W, fontSize: 12.5, marginLeft: 14 }}>{planned ? dayDone + ' of ' + planned + ' done' : 'No tasks planned today'}</Text>
                      <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12.5, lineHeight: 17, marginTop: 4 }}>{whyTxt}</Text>
                    </View>
                  </Expand>
                </RightNow>
              ) : null}
              <View style={{ marginTop: 22, flexDirection: 'row', gap: 6 }}>
                {wk.map((ds) => {
                  const pd = parseD(ds); const on = ds === sel; const has = d.events.some((e) => e.date === ds) || d.tasks.some((t) => t.due === ds && t.status !== 'done');
                  return (
                    <Pressable key={ds} style={{ flex: 1 }} onPress={() => setSel(ds)} accessibilityLabel={DAYN[pd.getDay()] + ' ' + pd.getDate()}>
                      {on ? <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: '100%', paddingVertical: 9, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 10.5 }}>{DAYN[pd.getDay()].slice(0, 3)}</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 2 }}>{pd.getDate()}</Text><View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 4, backgroundColor: has ? '#ffd27d' : 'transparent' }} /></LinearGradient>
                        : <View style={{ width: '100%', paddingVertical: 9, borderRadius: 16, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.07)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 10.5 }}>{DAYN[pd.getDay()].slice(0, 3)}</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 2 }}>{pd.getDate()}</Text><View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 4, backgroundColor: has ? '#ffd27d' : 'transparent' }} /></View>}
                    </Pressable>
                  );
                })}
              </View>
              {quickBar()}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <Pressable onPress={() => router.push('/notes' as any)} accessibilityLabel="Notes and Reminders" style={{ flex: 1 }}><Glass radius={20} style={{ padding: 9, flexDirection: 'row', alignItems: 'center', gap: 10 }}><LinearGradient colors={['rgba(255,149,0,.45)', 'rgba(255,31,90,.35)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }}><Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 3h10l4 4v14H5z" /><Path d="M14 3v5h5M8 13h8M8 17h5" /></Svg></LinearGradient><Text numberOfLines={2} style={{ flex: 1, color: W, fontSize: 12.5, fontWeight: '800' }}>Notes &amp; Reminders</Text></Glass></Pressable>
                <Pressable onPress={() => router.push('/family' as any)} accessibilityLabel="Family Planner" style={{ flex: 1 }}><Glass radius={20} style={{ padding: 9, flexDirection: 'row', alignItems: 'center', gap: 10 }}><LinearGradient colors={['#34d399', '#22b8c9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }}><Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Circle cx={9} cy={8} r={3} /><Circle cx={17} cy={9} r={2.4} /><Path d="M3.5 19c.4-3 2.6-5 5.5-5s5.1 2 5.5 5M15 14.5c2.3 0 4.2 1.5 4.7 4" /></Svg></LinearGradient><Text numberOfLines={2} style={{ flex: 1, color: W, fontSize: 12.5, fontWeight: '800' }}>Family Planner</Text></Glass></Pressable>
              </View>
              {late.length > 0 ? (
                <View style={{ marginTop: 14, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,107,129,.2)', borderWidth: 1, borderColor: 'rgba(255,140,150,.45)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 18 }}>⚠</Text>
                    <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700' }}>{late.length + (late.length === 1 ? ' task is' : ' tasks are') + ' late'}</Text>
                    <Pressable onPress={pullLate}><View style={{ paddingVertical: 7, paddingHorizontal: 13, borderRadius: 99, backgroundColor: 'rgba(255,255,255,.22)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>Move to today</Text></View></Pressable>
                  </View>
                  <View style={{ marginTop: 6 }}>
                    {late.slice(0, 3).map((x, k) => (
                      <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.12)' }}>
                        <Check on={snap === 't' + x.id} warn onPress={() => doneTk(x)} />
                        <Pressable onPress={() => setEdit(editOf(x))} accessibilityLabel={'Open ' + x.name} style={{ flex: 1 }}>
                          <Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{x.name}</Text>
                          <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{'Late since ' + dueText(x.due)}</Text>
                        </Pressable>
                      </View>
                    ))}
                    {late.length > 3 ? <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{'+ ' + (late.length - 3) + ' more'}</Text> : null}
                  </View>
                </View>
              ) : null}
              <Glass radius={24} style={{ marginTop: 14, padding: 14, paddingBottom: fold ? 14 : 8 }}>
                <Pressable fx={false} onPress={() => setFold(!fold)} accessibilityLabel={fold ? 'Show the list' : 'Hide the list'} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#8ea8ff', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>{isToday ? 'TODAY' : 'THIS DAY'}</Text>
                    <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11.5, marginTop: 2 }}>{dayAll ? daySettled + ' of ' + dayAll + ' done or passed' : 'Nothing planned'}</Text>
                  </View>
                  {dayAll ? <DayBar r={Math.min(1, daySettled / dayAll)} /> : null}
                  <Chevron open={!fold} />
                </Pressable>
                {fold ? null : line.length === 0 ? <View style={{ marginTop: 10, marginBottom: 6 }}><Empty t="Nothing planned. Use the quick add bar above, or tap +." /></View> : (
                  <View style={{ marginTop: 10 }}>
                    {view.map((x, i) => {
                      const st = x.done ? 'done' : i === nowIdx ? 'now' : x.late ? 'late' : x.passed ? 'far' : 'next';
                      const fillTop = nowIdx >= 0 && i <= nowIdx, fillBot = nowIdx >= 0 && i < nowIdx;
                      const dim = x.done || x.passed;
                      return (
                        <Snap key={x.key} on={snap === x.key}><View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
                          <View style={{ width: 30, alignItems: 'center' }}>
                            <View style={{ flex: 1, width: 3, backgroundColor: i === 0 ? 'transparent' : fillTop ? '#4fd9e0' : 'rgba(255,255,255,.16)' }} />
                            <TNode s={st} ic={x.ic} />
                            <View style={{ flex: 1, width: 3, backgroundColor: i === view.length - 1 ? 'transparent' : fillBot ? '#4fd9e0' : 'rgba(255,255,255,.16)' }} />
                          </View>
                          <Pressable disabled={!x.go && !x.tap} onPress={() => (x.tap ? x.tap() : x.go && router.push(x.go as any))} style={{ flex: 1, paddingVertical: 4, paddingLeft: 8 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 16, backgroundColor: x.sug ? 'rgba(94,234,212,.07)' : st === 'now' ? 'rgba(142,168,255,.18)' : 'rgba(255,255,255,.06)', borderWidth: x.sug || st === 'now' ? 1 : 0, borderStyle: x.sug ? 'dashed' : 'solid', borderColor: x.sug ? 'rgba(94,234,212,.4)' : 'rgba(142,168,255,.5)' }}>
                              {x.check ? <Check on={x.done || snap === x.key} onPress={x.check} /> : null}
                              <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>{i === nowIdx && !x.done && !x.missed ? (x.late ? 'LATE' : x.min != null && x.min - nowM > 20 ? 'NEXT' : 'NOW') + (x.min != null && x.cap && x.cap !== 'EVENT' && x.cap !== 'TASK' ? ' · ' + x.cap : '') : x.cap}</Text>
                                <Text style={{ color: W, fontSize: 15, fontWeight: '700', marginTop: 2, opacity: dim ? 0.55 : 1, textDecorationLine: x.done && !x.tap ? 'line-through' : 'none' }}>{x.name}</Text>
                                {x.sub ? <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 17, marginTop: x.missed ? 5 : 3 }}>{x.sub}</Text> : null}
                                {x.prog ? <View style={{ marginTop: 6 }}><View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.14)' }}><View style={{ width: Math.round(x.prog.v * 100) + '%', height: 4, borderRadius: 2, backgroundColor: '#2dd4bf' }} /></View><Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 3 }}>{x.prog.t}</Text></View> : null}
                              </View>
                              {x.tag ? <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: (x.tagc || '#8ea8ff') + '30' }}><Text numberOfLines={1} style={{ color: x.tagc || '#8ea8ff', fontSize: 10.5, fontWeight: '800' }}>{x.tag}</Text></View> : null}
                              {x.edit ? <Ic t="✎" label="Edit" onPress={x.edit} /> : null}
                              {x.dismiss ? <Ic t="✕" label="Hide this tip" onPress={x.dismiss} /> : null}
                            </View>
                          </Pressable>
                        </View></Snap>
                      );
                    })}
                    {hiddenN > 0 || (moreOpen && body.length > 5) ? (
                      <Pressable onPress={() => setMoreOpen(!moreOpen)} accessibilityLabel={moreOpen ? 'Show less' : 'See more'} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10 }}>
                        <Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{moreOpen ? 'Show less' : 'See more · ' + hiddenN + ' more'}</Text>
                        <Chevron open={moreOpen} />
                      </Pressable>
                    ) : null}
                  </View>
                )}
                {!fold && isToday && hid.on('habit') ? (
                  <Pressable onPress={() => setTipSt({ ...tipSt, off: !tipSt.off })} accessibilityLabel={tipSt.off ? 'Show daily tips' : 'Turn off daily tips'} style={{ marginTop: 6, paddingVertical: 6 }}>
                    <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 15 }}>{tipSt.off ? 'Daily tips are off. ' : 'Tips are general guidance, not medical advice. '}<Text style={{ color: '#8fe9e2', fontWeight: '800' }}>{tipSt.off ? 'Turn on' : 'Turn off'}</Text></Text>
                  </Pressable>
                ) : null}
              </Glass>
              {isToday && planned > 0 && planned > usual && moveList.length > 0 ? <LoadCard planned={planned} usual={usual} moveN={moveList.length} onMove={moveTomorrow} /> : null}
              {story ? <StoryCard score={sScore} onPress={() => setStoryOpen(true)} chips={[{ l: 'Tasks', v: sPlanned ? sDone + ' of ' + sPlanned : '0' }, { l: 'Steps', v: sx.steps ? sx.steps.toLocaleString() : '0' }, { l: 'Sleep', v: sx.sleep ? Math.floor(sx.sleep) + 'h ' + String(Math.round((sx.sleep % 1) * 60)).padStart(2, '0') + 'm' : '-' }, { l: 'Water', v: sx.cups + ' of ' + cg }]} /> : null}
              {story ? <StoryPop open={storyOpen} onClose={() => setStoryOpen(false)} score={sScore} plan={storyPlan} body={storyBody} tomorrow={storyTomorrow} tips={storyTips} onOpenTask={(x) => { setStoryOpen(false); setEdit(editOf(x)); }} onMove={(ids) => setD({ ...d, tasks: d.tasks.map((x) => (ids.includes(x.id) ? { ...x, due: tmr } : x)) })} /> : null}
              {isToday && photoSyncOn() ? (() => { const wl = (wst && wst.items) || []; const w1 = wl.filter((x) => x.status === 'watching').sort((x, y) => (x.updated < y.updated ? 1 : -1))[0]; const ws = statsOf(wl, (wst && wst.history) || [], ymd()); return (
                <WatchCard it={w1} onPress={() => router.push('/watchlist' as any)} chips={[{ l: 'Watching', v: String(wl.filter((x) => x.status === 'watching').length) }, { l: 'Want', v: String(wl.filter((x) => x.status === 'want').length) }, { l: 'Done', v: String(ws.done) }, { l: 'This month', v: String(ws.thisMonth) }]} />
              ); })() : null}
            </Cascade></View>
          ) : tab === 'tasks' ? (
            <View><Cascade>
              {quickBar()}
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 8, marginLeft: 6 }}>Things to do. Events on a date are in Calendar.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
                <Pill t={'All · ' + d.tasks.filter((x) => x.status !== 'done').length} on={cat < 0} onPress={() => { setCat(-1); setEdit(null); setAddingCat(false); }} />
                {d.cats.map((n, i) => <Pill glass key={n} t={n + ' · ' + catCount(n)} on={i === cat} onPress={() => { setCat(i); setEdit(null); setAddingCat(false); }} />)}
                {!addingCat && <Pill glass t="+ New category" onPress={() => { setAddingCat(true); setCatIn(''); }} />}
              </ScrollView>
              {addingCat && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' }}>
                  <Inp style={{ flex: 1 }} autoFocus value={catIn} onChangeText={setCatIn} placeholder="Category name, e.g. Work, Shopping" onSubmitEditing={saveCat} />
                  <Pill t="Add" on onPress={saveCat} /><Ic t="✕" label="Cancel" onPress={() => { setAddingCat(false); setCatIn(''); }} />
                </View>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginHorizontal: 4 }}>
                <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12 }}>{total ? doneAll.length + ' of ' + total + ' done' : 'No tasks yet'}</Text>
                <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)' }}><LinearGradient colors={['#8fe9e2', '#7c9cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 5, borderRadius: 3, width: pct + '%' }} /></View>
              </View>
              {groups.map((g) => {
                // Late and Today stay open. The rest fold into one line, so the page stays short. A short list is left open. The choice is remembered.
                const open = g.k in gs ? gs[g.k] : (g.k === 'late' || g.k === 'today' || pendAll.length <= 5);
                const peek = g.l.map((x) => x.name).join(' · ');
                return (
                  <View key={g.k} style={{ marginTop: 14 }}>
                    <Pressable onPress={() => setGs({ ...gs, [g.k]: !open })} accessibilityLabel={(open ? 'Fold ' : 'Open ') + g.t.toLowerCase()} style={{ marginBottom: open ? 8 : 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: open ? 4 : 11, paddingHorizontal: open ? 4 : 14, borderRadius: 18, backgroundColor: open ? 'transparent' : 'rgba(255,255,255,.07)', borderWidth: open ? 0 : 1, borderColor: 'rgba(255,255,255,.12)' }}>
                        <Text style={{ color: g.c, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }}>{g.t}</Text>
                        <View style={{ minWidth: 20, height: 18, borderRadius: 9, paddingHorizontal: 6, backgroundColor: 'rgba(255,255,255,.14)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 10.5, fontWeight: '800' }}>{g.l.length}</Text></View>
                        <Text numberOfLines={1} style={{ flex: 1, color: 'rgba(255,255,255,.5)', fontSize: 12, marginLeft: 2 }}>{open ? '' : peek}</Text>
                        <Chevron open={open} size={20} />
                      </View>
                    </Pressable>
                    <Expand open={open}><View style={{ gap: 8, paddingBottom: 1 }}>{g.l.map((x, k) => tkRow(x, k, true))}</View></Expand>
                  </View>
                );
              })}
              {ok && pendAll.length === 0 && <View style={{ marginTop: 16 }}><Empty t="All caught up. Nothing waiting." c="#b794ff" /></View>}
              <View style={{ marginTop: 14 }}>
                <Pressable onPress={() => setShowDone(!showDone)} accessibilityLabel="Show or hide done tasks" style={{ marginBottom: showDone && doneAll.length ? 8 : 0 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                    <Text style={{ color: '#7ee8b0', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }}>DONE</Text>
                    <View style={{ minWidth: 20, height: 18, borderRadius: 9, paddingHorizontal: 6, backgroundColor: 'rgba(255,255,255,.14)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 10.5, fontWeight: '800' }}>{doneAll.length}</Text></View>
                    <Text numberOfLines={1} style={{ flex: 1, color: 'rgba(255,255,255,.5)', fontSize: 12, marginLeft: 2 }}>{showDone ? '' : doneAll.length ? doneAll.map((x) => x.name).join(' · ') : 'Nothing finished yet'}</Text>
                    {showDone && doneAll.length ? <Pressable onPress={() => confirmDelete('done tasks', () => setD({ ...d, tasks: d.tasks.filter((x) => !(x.status === 'done' && (cat < 0 || (x.cat || 'Tasks') === curCat))) }), { title: 'Clear done tasks?', message: 'All done tasks in this view are removed.', yes: 'Clear' })} hitSlop={8}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '700', marginRight: 6 }}>Clear</Text></Pressable> : null}
                    <Chevron open={showDone} size={20} />
                  </View>
                </Pressable>
                <Expand open={showDone && doneAll.length > 0}><View style={{ gap: 8, paddingBottom: 1 }}>{doneAll.map((x, k) => <Enter key={x.id} on={justDone === 't' + x.id}>{tkRow(x, k, false)}</Enter>)}</View></Expand>
              </View>
              {cat > 0 && <Pressable onPress={() => confirmDelete('this list', () => { const n = curCat; setD({ ...d, cats: d.cats.filter((c) => c !== n), tasks: d.tasks.filter((x) => (x.cat || 'Tasks') !== n) }); setCat(-1); say('Category deleted'); }, { title: 'Delete this list?', message: 'All tasks in it are deleted too. This cannot be undone.' })} style={{ alignSelf: 'center', marginTop: 12 }}><Text style={{ color: '#ffb3bf', fontSize: 12.5, fontWeight: '700' }}>Delete this category</Text></Pressable>}
            </Cascade></View>
          ) : (
            <View style={{ gap: 8 }}><Cascade>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 8, marginLeft: 6 }}>Things on a date. To-do items are in Tasks.</Text>
              <Glass radius={26} style={{ padding: 12, paddingBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Pressable onPress={() => goMonth(-1)} accessibilityLabel="Previous month" hitSlop={8}><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' }}><Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M15 5l-7 7 7 7" /></Svg></View></Pressable>
                  <Pressable onPress={goToday} accessibilityLabel="Go to today" style={{ alignItems: 'center' }}>
                    <Text style={{ color: '#c4b8ff', fontSize: 19 }}><Text style={{ color: W, fontWeight: '900' }}>{MONN[cmn - 1]}</Text>{' ' + cy}</Text>
                    {calM !== today.slice(0, 7) ? <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', marginTop: 1 }}>Back to today</Text> : null}
                  </Pressable>
                  <Pressable onPress={() => goMonth(1)} accessibilityLabel="Next month" hitSlop={8}><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' }}><Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M9 5l7 7-7 7" /></Svg></View></Pressable>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {[0, 1, 2, 3, 4, 5, 6].map((k) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(weekStart() + k) % 7]).map((h) => <View key={h} style={{ width: '14.2857%', alignItems: 'center', paddingVertical: 5 }}><Text style={{ color: 'rgba(255,255,255,.45)', fontSize: 10.5, fontWeight: '800' }}>{h}</Text></View>)}
                  {Array.from({ length: lead }, (_, i) => <View key={'l' + i} style={{ width: '14.2857%' }} />)}
                  {Array.from({ length: dim }, (_, i) => {
                    const day = i + 1; const dt = calM + '-' + String(day).padStart(2, '0');
                    const ne = evOn(dt).length; const nh = holOn(dt).length; const isSel = dt === calSel; const isTd = dt === today;
                    return (
                      <Pressable key={dt} onPress={() => setCalSel(dt)} accessibilityLabel={'Day ' + day} style={{ width: '14.2857%', padding: 2 }}>
                        {isSel ? <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 3 }}><CalCell day={day} c={W} ne={ne} nh={nh} on /></LinearGradient>
                          : <View style={{ height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: isTd ? 1.5 : 0, borderColor: 'rgba(143,233,226,.7)' }}><CalCell day={day} c={isTd ? '#8fe9e2' : W} ne={ne} nh={nh} /></View>}
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#8ea8ff' }} /><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Event</Text></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#ffd24a' }} /><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Public holiday</Text></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: '#8fe9e2' }} /><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Today</Text></View>
                </View>
                <View style={{ marginTop: 10, padding: 10, borderRadius: 16, backgroundColor: 'rgba(0,0,0,.22)', gap: 5 }}>
                  <Text style={{ color: '#c4b8ff', fontSize: 12, fontWeight: '800' }}>{(calSel === today ? 'Today' : DAYN[parseD(calSel).getDay()]) + ', ' + parseD(calSel).getDate() + ' ' + MONN[parseD(calSel).getMonth()]}</Text>
                  {holOn(calSel).map((h) => <View key={h.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffd24a' }} /><Text style={{ color: W, fontSize: 13, fontWeight: '700', flexShrink: 1 }}>{h.name}</Text></View>)}
                  {evOn(calSel).map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#8ea8ff' }} /><Text style={{ color: W, fontSize: 13, fontWeight: '700', flexShrink: 1 }}>{x.name}</Text></View>)}
                  {holOn(calSel).length + evOn(calSel).length === 0 ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12.5 }}>Nothing planned on this day</Text> : null}
                </View>
              </Glass>

              <Sec t="Custom days" hint="added by you" c="#ffb86b" n={mh.list.length} />
              <Glass radius={22} style={{ padding: 12 }}>
                <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 18 }}>Mark a day on your calendar that is not there yet, like a holiday missing from your country's list, a day off at work or school, or an important date. It shows as a yellow dot, like a public holiday.</Text>
                {[...mh.list].sort((a, b) => (a.date < b.date ? -1 : 1)).map((h) => {
                  const pp = h.date.split('-');
                  return (
                    <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                      <View style={{ width: 44, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: '#ffb86b' }}>
                        <Text style={{ color: '#ffb86b', fontSize: 9.5, fontWeight: '700' }}>{MON[+pp[1] - 1]}</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{pp[2]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: W, fontSize: 14.5, fontWeight: '700' }}>{h.name}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{h.yearly ? 'Every year' : 'Only ' + pp[0]}</Text>
                      </View>
                      <Ic t="✕" label="Remove custom day" onPress={() => confirmDelete('this custom day', () => setMh({ ...mh, list: mh.list.filter((x) => x.id !== h.id) }))} />
                    </View>
                  );
                })}
                <Pressable buzz onPress={() => setHAdd({ name: '', date: calSel, yearly: false })} accessibilityLabel="Add a custom day" style={{ marginTop: 14 }}>
                  <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg>
                    <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Add a custom day</Text>
                  </LinearGradient>
                </Pressable>
              </Glass>

              <View ref={holRef} collapsable={false}>
              <Sec t={regionCountry().flag + ' ' + regionCountry().name + ' events'} hint="auto · official calendar" c="#ffd27d" n={my.length} />
              <Glass radius={22} style={{ padding: 12, paddingBottom: 4 }}>
                {shown.length === 0 ? <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12.5, paddingBottom: 10, lineHeight: 18 }}>No public holidays found for {regionCountry().name} yet. Connect to the internet once and they will appear here.</Text> : null}
                {shown.map((sx) => {
                  const e = sx.e;
                  const added = d.events.some((y) => y.date === e.date && y.name === e.name);
                  const c = e.kind === 'islam' ? '#7df0a0' : e.kind === 'national' ? '#8ea8ff' : '#ffd27d';
                  const pp = e.date.split('-');
                  return (
                    <MyRow key={e.date + e.name} leaving={sx.leaving} fresh={sx.fresh}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ width: 44, height: 46, flexShrink: 0, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: c }}>
                        <Text style={{ color: c, fontSize: 9.5, fontWeight: '700' }}>{MON[+pp[1] - 1]}</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{pp[2]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '700' }}>{e.name}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{e.days === 0 ? 'Today' : e.days === 1 ? 'Tomorrow' : 'In ' + e.days + ' days'}{e.fixed ? ' · your date' : e.moon ? ' · may shift 1 day' : ''}</Text>
                      </View>
                      <Ic t="✎" label="Adjust date" onPress={() => setFixFor({ e, date: e.date })} />
                      <Pressable disabled={added} onPress={() => addHol(e)}>
                        <View style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, backgroundColor: added ? 'rgba(125,240,160,.18)' : 'rgba(255,255,255,.14)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>{added ? 'Added' : '+ Add'}</Text></View>
                      </Pressable>
                    </View></MyRow>
                  );
                })}
                {holMore ? myMore.map((e) => {
                  const added = d.events.some((y) => y.date === e.date && y.name === e.name);
                  const c = e.kind === 'islam' ? '#7df0a0' : e.kind === 'national' ? '#8ea8ff' : '#ffd27d';
                  const pp = e.date.split('-');
                  return (
                    <View key={'m' + e.date + e.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                      <View style={{ width: 44, height: 46, flexShrink: 0, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: c }}>
                        <Text style={{ color: c, fontSize: 9.5, fontWeight: '700' }}>{MON[+pp[1] - 1]}</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{pp[2]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '700' }}>{e.name}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{'In ' + e.days + ' days'}{e.fixed ? ' · your date' : e.moon ? ' · may shift 1 day' : ''}</Text>
                      </View>
                      <Ic t="✎" label="Adjust date" onPress={() => setFixFor({ e, date: e.date })} />
                      <Pressable disabled={added} onPress={() => addHol(e)}>
                        <View style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, backgroundColor: added ? 'rgba(125,240,160,.18)' : 'rgba(255,255,255,.14)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>{added ? 'Added' : '+ Add'}</Text></View>
                      </Pressable>
                    </View>
                  );
                }) : null}
                {myMore.length ? <Pressable onPress={() => { if (holMore) { try { holRef.current && pageRef.current && holRef.current.measureLayout(findNodeHandle(pageRef.current) as any, (_x: number, y: number) => { pageRef.current && pageRef.current.scrollTo({ y: Math.max(0, y - 14), animated: true }); }, () => {}); } catch (e) { } } try { LayoutAnimation.configureNext({ duration: 420, update: { type: 'easeInEaseOut' }, delete: { type: 'easeInEaseOut', property: 'opacity' }, create: { type: 'easeInEaseOut', property: 'opacity' } }); } catch (e) { } setHolMore(!holMore); }} accessibilityLabel={holMore ? 'Show fewer holidays' : 'Show more holidays'} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, marginBottom: 6 }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{holMore ? 'Show less' : 'See more'}</Text><Chevron open={holMore} size={24} /></Pressable> : null}
              </Glass>
              </View>

              <LinearGradient colors={['rgba(124,156,255,.34)', 'rgba(183,148,255,.2)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 14, padding: 16, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,.18)' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <LinearGradient colors={['#a78bfa', '#6d7dff', '#38d6e8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 58, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)' }}>
                    <LinearGradient colors={['rgba(255,255,255,.32)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 26, borderRadius: 17 }} />
                    <Text style={{ color: 'rgba(255,255,255,.9)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 }}>{MON[+calSel.slice(5, 7) - 1]}</Text>
                    <Text style={{ color: W, fontSize: 25, fontWeight: '900', marginTop: -2 }}>{+calSel.slice(8)}</Text>
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#c4b8ff', fontSize: 21, fontWeight: '900' }}>{DAYN[parseD(calSel).getDay()]}</Text>
                    <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, marginTop: 2 }}>{+calSel.slice(8) + ' ' + MONN[+calSel.slice(5, 7) - 1] + ' ' + calSel.slice(0, 4)}</Text>
                  </View>
                  <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 99, backgroundColor: 'rgba(143,233,226,.18)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)' }}><Text style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '800' }}>{dayDiff(calSel) === 0 ? 'Today' : dayDiff(calSel) === 1 ? 'Tomorrow' : dayDiff(calSel) === -1 ? 'Yesterday' : dayDiff(calSel) > 0 ? 'In ' + dayDiff(calSel) + ' days' : -dayDiff(calSel) + ' days ago'}</Text></View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 99, backgroundColor: 'rgba(142,168,255,.22)' }}><Text style={{ color: '#b8c6ff', fontSize: 12, fontWeight: '800' }}>{evOn(calSel).length + (evOn(calSel).length === 1 ? ' event' : ' events')}</Text></View>
                  {holOn(calSel).length ? <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 99, backgroundColor: 'rgba(255,210,125,.2)' }}><Text style={{ color: '#ffd27d', fontSize: 12, fontWeight: '800' }}>{holOn(calSel).length + (holOn(calSel).length === 1 ? ' public holiday' : ' public holidays')}</Text></View> : null}
                </View>
                {holOn(calSel).map((e) => {
                  const added = d.events.some((y) => y.date === e.date && y.name === e.name);
                  return (
                    <View key={e.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: 'rgba(0,0,0,.2)', marginTop: 10 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#ffd24a' }} />
                      <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{e.name}</Text><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, marginTop: 2 }}>{e.mine ? 'Added by you' : regionCountry().name + ' public holiday' + (e.fixed ? ' · your date' : e.moon ? ' · may shift 1 day' : '')}</Text></View>
                      {e.mine ? null : <Ic t="✎" label="Adjust date" onPress={() => setFixFor({ e, date: e.date })} />}
                      <Pressable disabled={added} onPress={() => addHol(e)}><View style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 99, backgroundColor: added ? 'rgba(125,240,160,.18)' : 'rgba(255,255,255,.14)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{added ? 'Added' : '+ Add'}</Text></View></Pressable>
                    </View>
                  );
                })}
                {evOn(calSel).some((x) => x.done) ? (
                  <Pressable buzz onPress={() => confirmDelete('done events', () => setD({ ...d, events: d.events.filter((x) => !(x.date === calSel && x.done)) }), { title: 'Clear done events?', message: 'All done events on this day are removed.', yes: 'Clear' })} accessibilityLabel="Clear done events" hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 8 }}>
                    <View style={{ paddingVertical: 6, paddingHorizontal: 13, borderRadius: 99, backgroundColor: 'rgba(143,233,226,.16)', borderWidth: 1, borderColor: 'rgba(143,233,226,.45)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>Clear done</Text></View>
                  </Pressable>
                ) : null}
                <View style={{ gap: 0 }}>
                  {evOn(calSel).slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0)).map((x) => <View key={x.id} style={{ marginTop: 10 }}>{EventRow({ x })}</View>)}
                </View>
                {evOn(calSel).length === 0 ? <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, textAlign: 'center', marginTop: 14 }}>{holOn(calSel).length ? 'Nothing else planned on this day.' : 'A free day. Nothing planned yet.'}</Text> : null}
                <Pressable buzz onPress={openAdd} accessibilityLabel="Add event on this day" style={{ marginTop: 12 }}>
                  <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 50, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg>
                    <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Add event on this day</Text>
                  </LinearGradient>
                </Pressable>
                <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.16)', marginTop: 16, marginBottom: 14 }} />
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 2 }}>
                  <Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Coming up</Text>
                  <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '600' }}>Next 30 days</Text>
                </View>
                {calSoon.length === 0 ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12.5, paddingTop: 8 }}>Nothing coming up in the next 30 days.</Text> : null}
                <View>
                {calSoon.length > 1 ? <View pointerEvents="none" style={{ position: 'absolute', width: 2, left: 53, top: 30, bottom: 30, backgroundColor: 'rgba(255,255,255,.14)' }} /> : null}
                {calSoon.slice(0, 5).map((x, k, arr) => {
                  const on = x.date === calSel; const nd = dayDiff(x.date); const pd = parseD(x.date); const first = k === 0; const last = k === arr.length - 1;
                  return (
                    <Pressable key={x.date + x.name} onPress={() => { setCalM(x.date.slice(0, 7)); setCalSel(x.date); }} accessibilityLabel={'Open ' + x.name}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
                        <View style={{ width: 40, alignItems: 'center' }}>
                          <Text style={{ color: on ? W : 'rgba(255,255,255,.92)', fontSize: 20, fontWeight: '900' }}>{pd.getDate()}</Text>
                          <Text style={{ color: x.c, fontSize: 9, fontWeight: '800', letterSpacing: 1 }}>{MON[pd.getMonth()]}</Text>
                        </View>
                        <View style={{ width: 28, alignSelf: 'stretch', alignItems: 'center' }}>
                          <View style={{ position: 'absolute', top: '50%', marginTop: on ? -8 : -6, width: on ? 16 : 12, height: on ? 16 : 12, borderRadius: 8, backgroundColor: on ? x.c : 'rgba(20,24,70,1)', borderWidth: 2.5, borderColor: x.c, shadowColor: x.c, shadowOpacity: on ? 0.9 : 0, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0, paddingVertical: 10, paddingRight: 10 }}>
                          <Text style={{ color: on ? '#d8ceff' : W, fontSize: 15, fontWeight: '800' }}>{x.name}</Text>
                          <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 1 }}>{DAYN[pd.getDay()]}</Text>
                        </View>
                        {nd === 0 ? (
                          <LinearGradient colors={['#5ee7df', '#7c9cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 4, paddingHorizontal: 11, borderRadius: 99, flexShrink: 0 }}><Text style={{ color: '#06222a', fontSize: 11.5, fontWeight: '900' }}>Today</Text></LinearGradient>
                        ) : (
                          <View style={{ paddingVertical: 4, paddingHorizontal: 11, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', flexShrink: 0 }}><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.8)', fontSize: 11.5, fontWeight: '800' }}>{diffTxt(nd)}</Text></View>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
                </View>
                {calSoon.length > 5 ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 6 }}>{'+ ' + (calSoon.length - 5) + ' more in the next 30 days'}</Text> : null}
              </LinearGradient>

            </Cascade></View>
          )}
          </Animated.View>
        </ScrollView>

        <Pressable onPress={openAdd} accessibilityLabel="Add" style={{ position: 'absolute', right: 22, bottom: 26 }}>
          <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 58, height: 58, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#7c9cff', shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 10 }}><Text style={{ color: W, fontSize: 32, marginTop: -2 }}>+</Text></LinearGradient>
        </Pressable>
        {moveFor && (
          <Sheet onClose={() => setMoveFor(null)}>
            <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
              <SheetHead kind="move" title="Move this task" onClose={() => setMoveFor(null)} />
              <View style={{ marginTop: 14, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 15, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
                <Text style={{ color: W, fontSize: 15, fontWeight: '800' }} numberOfLines={2}>{moveFor.name}</Text>
                <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, marginTop: 2 }}>{moveFor.due ? 'Now ' + (moveFor.due === today ? 'today' : moveFor.due === addDays(today, 1) ? 'tomorrow' : dueText(moveFor.due)) + (moveFor.time ? ' at ' + time12(moveFor.time) : '') : 'No date yet'}</Text>
              </View>
              <Lbl t="at (optional)" />
              <TimeField value={moveTime} onChange={setMoveTime} />
              <Lbl t="move to" />
              <QuickDays today={today} value={moveFor.due || ''} skip={moveTime === (moveFor.time || '') ? moveFor.due || '' : ''} onPick={(v) => moveTo(moveFor, v)} />
              <Lbl t="or pick a date" />
              <DateField value={moveFor.due || today} onChange={(v) => moveTo(moveFor, v)} style={{ alignSelf: 'stretch' }} />
            </PopCard>
          </Sheet>
        )}
        {edit && <Sheet onClose={() => setEdit(null)}>{editBox(edit.kind)}</Sheet>}
        {add && (
          <Sheet onClose={() => setAdd(null)}>
            <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
              <SheetHead kind={add.kind === 'task' ? 'task' : 'event'} title={add.kind === 'task' ? 'New task' : 'New event'} onClose={() => setAdd(null)} />
              <FormScroll>
              <View style={{ marginTop: 14 }}><EqPills tabs={['Task', 'Event']} index={add.kind === 'task' ? 0 : 1} onChange={(i) => setAdd({ ...add, kind: i === 0 ? 'task' : 'event' })} colors={GP} fontSize={13.5} /></View>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 8, marginLeft: 4 }}>{add.kind === 'task' ? 'Something to do. You tick it off when it is done.' : 'Something on a date, like an appointment. It stays on your calendar.'}</Text>
              <Lbl t={add.kind === 'task' ? 'Remind me to' : 'Event name'} />
              <GInp autoFocus value={add.name} onChangeText={(v: string) => setAdd({ ...add, name: v })} placeholder={add.kind === 'task' ? 'What needs doing?' : 'Event name'} />
              {add.kind === 'task' && autoOf(add.name) ? <Text style={{ color: '#8fe9e2', fontSize: 12, lineHeight: 17, marginTop: 8, marginLeft: 4 }}>{AUTO_HINT[autoOf(add.name)]}</Text> : null}
              <Lbl t="on" />
              <DateField value={add.kind === 'task' ? add.due : add.date} onChange={(v) => setAdd(add.kind === 'task' ? { ...add, due: v } : { ...add, date: v })} style={{ alignSelf: 'stretch' }} />
              <QuickDays today={today} value={add.kind === 'task' ? add.due : add.date} onPick={(v) => setAdd(add.kind === 'task' ? { ...add, due: v } : { ...add, date: v })} />
              <Lbl t="at (optional)" />
              <TimeField value={add.time || ''} onChange={(v) => setAdd({ ...add, time: v })} />
              {add.kind === 'task' ? (<>
                <Lbl t="reminder" />
                <ReminderPicker value={add.trem} onChange={(v) => setAdd({ ...add, trem: v })} hasTime={!!add.time} />
                <Lbl t="repeat" />
                <RepeatPicker value={add.repeat} onChange={(v) => setAdd({ ...add, repeat: v })} />
                <Lbl t="in" />
                <CategoryPicker cats={d.cats} value={add.cat || 'Tasks'} onChange={(c) => setAdd({ ...add, cat: c })} onAdd={(n) => newCat(n, (c) => setAdd({ ...add, cat: c }))} onRename={renameCat} />
                <Lbl t="priority" />
                <PrioToggle on={isP(add.prio)} onPress={() => setAdd({ ...add, prio: isP(add.prio) ? 'Normal' : 'High' })} />
                <Lbl t="note (optional)" />
                <GInp value={add.note} onChangeText={(v: string) => setAdd({ ...add, note: v })} placeholder="Anything to remember" />
                <Lbl t="checklist (optional)" />
                <View style={{ gap: 10 }}>
                  {(add.steps || []).map((z: any, i: number) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#8fe9e2' }} />
                      <Text style={{ flex: 1, color: W, fontSize: 14.5 }}>{z.t}</Text>
                      <Ic t="✕" label="Delete item" onPress={() => confirmDelete('this checklist item', () => setAdd({ ...add, steps: add.steps.filter((_: any, j: number) => j !== i) }))} />
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <View style={{ flex: 1 }}><GInp value={stepIn} onChangeText={setStepIn} placeholder="Add a checklist item" returnKeyType="done" blurOnSubmit={false} onSubmitEditing={addStepNew} /></View>
                    <Ic t="+" label="Add checklist item" onPress={addStepNew} />
                  </View>
                </View>
                {add.due ? <LoadHint planned={d.tasks.filter((x) => x.due === add.due && x.status !== 'done').length + 1} usual={usual} dayName={add.due === today ? 'Today' : add.due === addDays(today, 1) ? 'Tomorrow' : dueText(add.due)} btn={add.due === today ? 'Use tomorrow instead' : 'Use the next day instead'} onTomorrow={() => setAdd({ ...add, due: addDays(add.due, 1) })} /> : null}
              </>) : (<>
                <Lbl t="reminder" />
                <ReminderPicker event value={add.remind} onChange={(v) => setAdd({ ...add, remind: v })} hasTime={!!add.time} />
                <Lbl t="priority" />
                <PrioToggle on={isP(add.prio)} onPress={() => setAdd({ ...add, prio: isP(add.prio) ? 'Normal' : 'High' })} />
              </>)}
              </FormScroll>
              <BigBtn t={add.kind === 'task' ? 'Add task' : 'Add event'} dim={!add.name.trim()} onPress={saveAdd} />
            </PopCard>
          </Sheet>
        )}
        {fixFor && (
          <Sheet onClose={() => setFixFor(null)}>
            <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
              <SheetHead kind="event" title="Adjust date" onClose={() => setFixFor(null)} />
              <FormScroll>
              <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 14 }}>{fixFor.e.name}</Text>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 6 }}>{'Official date: ' + (fixFor.e.orig || fixFor.e.date) + '. If the date in your country is different, pick the right one.'}</Text>
              <Lbl t="Right date" />
              <DateField value={fixFor.date} onChange={(v) => setFixFor({ ...fixFor, date: v })} style={{ alignSelf: 'stretch' }} />
              {fixFor.e.fixed ? <Pressable buzz onPress={() => { const k = holFixKey(fixFor.e); const n = { ...hfix }; delete n[k]; setHfix(n); setFixFor(null); say('Back to the official date'); }} accessibilityLabel="Use the official date" style={{ marginTop: 14 }}><Text style={{ color: '#8fe9e2', fontSize: 13.5, fontWeight: '800' }}>Use the official date again</Text></Pressable> : null}
              <Pressable buzz onPress={() => confirmDelete('this day from the calendar', () => { setHfix({ ...hfix, [holFixKey(fixFor.e)]: { hide: true } }); setFixFor(null); say('Removed from the calendar'); }, { title: 'Remove this day?', message: 'It is not a day off in your country. It is hidden from your calendar only.', yes: 'Remove' })} accessibilityLabel="Not a holiday here" style={{ marginTop: 14 }}><Text style={{ color: '#ff9aa8', fontSize: 13.5, fontWeight: '800' }}>Not a holiday here</Text></Pressable>
              </FormScroll>
              <BigBtn t="Save date" dim={!fixFor.date || fixFor.date === fixFor.e.date} onPress={() => { const o = fixFor.e.orig || fixFor.e.date; const k = holFixKey(fixFor.e); const n = { ...hfix }; if (fixFor.date === o) delete n[k]; else n[k] = { date: fixFor.date }; setHfix(n); setCalM(fixFor.date.slice(0, 7)); setCalSel(fixFor.date); setFixFor(null); say('Date saved'); }} />
            </PopCard>
          </Sheet>
        )}
        {hAdd && (
          <Sheet onClose={() => setHAdd(null)}>
            <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
              <SheetHead kind="event" title="New custom day" onClose={() => setHAdd(null)} />
              <FormScroll>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 14, marginLeft: 4 }}>What is a custom day? A day you mark on your calendar yourself, for example a holiday that is missing from your country's list, a day off at work or school, or a date that matters to you. It shows as a yellow dot with the public holidays. Unlike an event, it has no time and no reminder.</Text>
              <Lbl t="Name of the day" />
              <GInp autoFocus value={hAdd.name} onChangeText={(v: string) => setHAdd({ ...hAdd, name: v })} placeholder="Name of the day" />
              <Lbl t="on" />
              <DateField value={hAdd.date} onChange={(v) => setHAdd({ ...hAdd, date: v })} style={{ alignSelf: 'stretch' }} />
              <Lbl t="Repeat" />
              <EqPills tabs={['This year only', 'Every year']} index={hAdd.yearly ? 1 : 0} onChange={(i) => setHAdd({ ...hAdd, yearly: i === 1 })} colors={GP} fontSize={13.5} />
              </FormScroll>
              <BigBtn t="Add custom day" dim={!hAdd.name.trim() || !hAdd.date} onPress={() => { const nm = hAdd.name.trim(); if (!nm || !hAdd.date) return; setMh({ list: [...mh.list, { id: mh.next, name: nm, date: hAdd.date, yearly: hAdd.yearly }], next: mh.next + 1 }); setCalM(hAdd.date.slice(0, 7)); setCalSel(hAdd.date); setHAdd(null); say('Custom day added'); }} />
            </PopCard>
          </Sheet>
        )}
        <Toast t={toast} />
      </SafeAreaView>
    </View>
  );
}
