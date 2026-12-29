import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, Platform, Keyboard, TextInput } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Glass } from './Glass';
import { OrbSvg } from './Orb';
import { OrbThink, useTyper } from './ChatFx';
import { MOODS, habPlanned, habDone, keyOfDate, hoursBetween, type Hab, type HDay } from '../lib/habit';
import { getItem } from '../lib/store';
import { time12 } from './Ui';
import { TimeField } from './TimeField';
import { isActive, paidThisMonth, dueDay, amountDue, ymOf } from '../lib/debts';
import { rm } from '../lib/subs';
import { modOn } from '../lib/hidden';
import * as Haptics from '../lib/haptics';
import type { Real } from '../lib/assistantData';

// "My day today" in the Assistant: one box after another fades in, then the orb writes in it. Water, mood, sleep and habits can be filled in right here
// and are saved in the same place as Habit & Health. Every number is read again each time, so opening it later shows the day as it is now.

const W = '#fff', DIM = 'rgba(255,255,255,.66)', T = '#8fe9e2', OK = '#7df0c6';
const MOOD_MS = ['Teruk', 'Rendah', 'Biasa', 'Baik', 'Hebat'];
const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
// Saves run one after the other, so two quick taps never write over each other.
let line: Promise<any> = Promise.resolve();

/** Text that is still being written. The rest keeps its place, so nothing jumps. */
const Part = ({ t, n, style, lines }: { t: string; n: number; style?: any; lines?: number }) => (
  <Text numberOfLines={lines} style={style}>{n >= t.length ? t : <>{t.slice(0, Math.max(0, n))}<Text style={{ color: 'rgba(255,255,255,0.01)' }}>{t.slice(Math.max(0, n))}</Text></>}</Text>
);

const HEAD = {
  tasks: ['M5 12l4 4 10-10', '#7c9cff', '#b794ff'], money: ['M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM16 13h5', '#ffc46b', '#ff8f5a'],
  pray: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', '#34d399', '#5ee7df'], health: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', '#ff8fab', '#b794ff'],
} as const;
/** The name of a part of the day: Tasks, Money, Prayer, Habit & Health. */
const Head = ({ k, t, n }: { k: keyof typeof HEAD; t: string; n: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8, marginBottom: 8 }}>
    <LinearGradient colors={[HEAD[k][1], HEAD[k][2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}><Svg width={15} height={15} viewBox="0 0 24 24"><Path d={HEAD[k][0]} stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></LinearGradient>
    <Part t={t} n={n} style={{ color: W, fontSize: 16, fontWeight: '800' }} />
  </View>
);
type Row = { l: string; v: string; c?: string };
/** The number of a row comes in softly once its name is written. */
const Soft = ({ on, children }: { on: boolean; children: React.ReactNode }) => {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { if (on) Animated.timing(a, { toValue: 1, duration: 260, useNativeDriver: true }).start(); }, [on]);
  return <Animated.View style={{ opacity: a, flexShrink: 1 }}>{children}</Animated.View>;
};
/** One box: it opens gently, then its words are written, name by name. */
export function Box({ head, title, rows, note, all, onDone, onShow, children }: { head?: { k: keyof typeof HEAD; t: string }; title?: string; rows?: Row[]; note?: string; all: boolean; onDone: () => void; onShow?: () => void; children?: React.ReactNode }) {
  const a = useRef(new Animated.Value(0)).current; const [inn, setInn] = useState(false);
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.bezier(0.2, 0.7, 0.2, 1), useNativeDriver: true }).start(); const t = setTimeout(() => setInn(true), 300); const s = setTimeout(() => onShow && onShow(), 60); return () => { clearTimeout(t); clearTimeout(s); }; }, []);
  const words = [head ? head.t : '', title || '', note || '', ...(rows || []).map((r) => r.l)];
  // A sentence flows like talk; names are written at a steady, readable speed, the heading a little slower.
  const hl = head ? head.t.length : 0;
  const n = useTyper(words.reduce((x, w) => x + w.length, 0), inn, all, onDone, note ? undefined : (at) => (at < hl ? 34 : 58));
  let at = 0; const from = (w: string) => { const k = n - at; at += w.length; return k; };
  const hn = from(head ? head.t : '');
  return (
    <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
      {head ? <Head k={head.k} t={head.t} n={hn} /> : null}
      <Glass flat radius={20} style={{ paddingVertical: 13, paddingHorizontal: 15, backgroundColor: 'rgba(78,60,164,.42)' }}>
        {title ? <Part t={title} n={from(title)} style={{ color: T, fontSize: 13, fontWeight: '800' }} /> : null}
        {note ? <Part t={note} n={from(note)} style={{ color: W, fontSize: 14.5, lineHeight: 22, marginTop: title ? 6 : 0 }} /> : null}
        {(rows || []).map((r, i) => { const x = from(r.l); return (
          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingTop: i || title ? 9 : 0 }}>
            <Part t={r.l} n={x} style={{ color: DIM, fontSize: 13.5, flexShrink: 1 }} /><Soft on={x >= r.l.length}><Text style={{ color: r.c || W, fontSize: 14, fontWeight: '700', textAlign: 'right' }}>{r.v}</Text></Soft>
          </View>); })}
        {children}
      </Glass>
    </Animated.View>
  );
}
const Round = ({ t, label, onPress, off }: { t: string; label: string; onPress: () => void; off?: boolean }) => (
  <Pressable onPress={onPress} disabled={off} accessibilityLabel={label}><View style={{ width: 46, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.09)', opacity: off ? 0.4 : 1 }}><Text style={{ color: W, fontSize: 20, fontWeight: '700' }}>{t}</Text></View></Pressable>
);
const Main = ({ t, label, onPress }: { t: string; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityLabel={label} style={{ flex: 1 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#04201f', fontSize: 14, fontWeight: '800' }}>{t}</Text></LinearGradient></Pressable>
);
/** Already filled in: one short line. Tap it to change it. */
const Done = ({ t, v, label, onPress }: { t: string; v: string; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityLabel={label}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 28 }}><Text style={{ color: OK, fontSize: 15, fontWeight: '800' }}>✓</Text><Text style={{ color: DIM, fontSize: 13.5, flex: 1 }}>{t}</Text><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{v}</Text></View></Pressable>
);

// The orb takes in what was filled: little lights fly into it, it swells, a ring opens and a tick appears.
const FLY = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.3, d = 74 + (i % 4) * 16; return { x: Math.cos(a) * d * 1.35, y: Math.sin(a) * d * 0.62, s: 5 + (i % 3) * 2, w: (i % 7) * 0.05, c: ['#5ee7df', '#b794ff', '#ff8fab', '#ffd27a'][i % 4] }; });
export function Receive({ onEnd }: { onEnd: () => void }) {
  const f = useRef(new Animated.Value(0)).current, o = useRef(new Animated.Value(0)).current, k = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const go = (v: Animated.Value, ms: number, e: any) => Animated.timing(v, { toValue: 1, duration: ms, easing: e, useNativeDriver: true });
    const a = Animated.sequence([go(f, 1250, Easing.linear), Animated.parallel([go(o, 720, Easing.out(Easing.cubic)), Animated.sequence([Animated.delay(160), go(k, 420, Easing.out(Easing.back(2)))])])]);
    a.start(({ finished }) => { if (finished) onEnd(); }); return () => a.stop();
  }, []);
  return (
    <View style={{ height: 150, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 86, height: 86, borderRadius: 43, borderWidth: 2, borderColor: '#5ee7df', opacity: o.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }), transform: [{ scale: o.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.75] }) }] }} />
      {FLY.map((q, i) => { const at = q.w, to = Math.min(0.98, q.w + 0.62); return <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', width: q.s, height: q.s, borderRadius: q.s / 2, backgroundColor: q.c, opacity: f.interpolate({ inputRange: [0, at + 0.01, at + 0.12, to - 0.05, to, 1], outputRange: [0, 0, 1, 1, 0, 0] }), transform: [{ translateX: f.interpolate({ inputRange: [0, at + 0.01, to, 1], outputRange: [q.x, q.x, 0, 0] }) }, { translateY: f.interpolate({ inputRange: [0, at + 0.01, (at + to) / 2, to, 1], outputRange: [q.y, q.y, q.y * 0.62 - 12, 0, 0] }) }] }} />; })}
      <Animated.View style={{ transform: [{ scale: Animated.multiply(f.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.03, 1.14] }), o.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 1.08, 0.88] })) }] }}><OrbSvg size={76} uid="dayin" spin={5} /></Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', marginLeft: 54, marginTop: 54, width: 26, height: 26, borderRadius: 13, backgroundColor: OK, alignItems: 'center', justifyContent: 'center', opacity: k.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: k }] }}><Svg width={15} height={15} viewBox="0 0 24 24"><Path d="M5 12.500l4.500 4.500L19 7" stroke="#04201f" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View>
    </View>
  );
}

/** Bills and subscriptions in the next 3 days. */
export function dueSoon(real: Real, now: Date): { n: string; amt: number; d: number }[] {
  const out: { n: string; amt: number; d: number }[] = [];
  (real.subs || []).forEach((s) => { if (s.n >= 0 && s.n <= 3 && s.price > 0 && !s.trial) out.push({ n: s.name, amt: s.price, d: s.n }); });
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  ((real.debts && real.debts.debts) || []).forEach((b) => {
    for (const k of [0, 1]) {
      const m = new Date(now.getFullYear(), now.getMonth() + k, 1, 12); const ym = ymOf(m);
      if (!isActive(b, ym) || (k === 0 ? paidThisMonth(b) : ((b.paid || {})[ym] || 0) > 0) || b.skip === ym) continue;
      const d = Math.round((new Date(m.getFullYear(), m.getMonth(), dueDay(b, m.getFullYear(), m.getMonth()), 12).getTime() - t0.getTime()) / 864e5);
      const amt = amountDue(b, ym); if (d >= 0 && d <= 3 && amt > 0) { out.push({ n: b.name, amt, d }); break; }
    }
  });
  return out.sort((a, b) => a.d - b.d);
}

export function DayCard({ real, ms, name, again, next, persist, onGrow, onReveal }: { onReveal: (bottom: number) => void; real: Real; ms: boolean; name: string; again: boolean; next: { name: string; time: string } | null; persist: (a: any) => any; onGrow: () => void }) {
  const L = (en: string, bm: string) => (ms ? bm : en);
  const [step, setStep] = useState(0); const [all, setAll] = useState(false);
  const [cups, setCups] = useState(real.cups); const [mood, setMood] = useState(real.mood); const [sleep, setSleep] = useState(real.sleep); const [habs, setHabs] = useState<Hab[]>((real.hd && real.hd.habits) || []);
  const [open, setOpen] = useState(''); const day0 = ((real.days || {}) as any)[keyOfDate(new Date())] as HDay | undefined; const [bed, setBed] = useState((day0 && day0.bed) || ''); const [wake, setWake] = useState((day0 && day0.wake) || ''); const [err, setErr] = useState(''); const [bad, setBad] = useState(0);
  const [fin, setFin] = useState<{ n: number; text: string; ready: boolean } | null>(null); const [dirty, setDirty] = useState(false); const wait = useRef(0); const touched = useRef(false);
  const sync = () => { setCups(real.cups); setMood(real.mood); setSleep(real.sleep); setHabs((real.hd && real.hd.habits) || []); };
  const last = useRef(sync); last.current = sync;
  useEffect(() => { if (!wait.current) sync(); }, [real]);
  const save = (a: any) => { touched.current = true; setDirty(true); buzz(); wait.current++; line = line.then(() => persist(a)).catch(() => {}).then(() => { setTimeout(() => { wait.current--; if (!wait.current) last.current(); }, 400); }); };
  const now = new Date(); const goal = real.cupGoal || 8; const hb = modOn('habit');
  const plan = habs.filter((x) => habPlanned(x, now)); const kDay = keyOfDate(now);
  // Which boxes are there is decided once, when the card opens, so a box never vanishes under the finger.
  const [has] = useState(() => ({ sleep: hb, habs: hb && plan.length > 0, eve: now.getHours() >= 20 }));
  const left = (hb ? (cups < goal ? 1 : 0) + (mood ? 0 : 1) + (sleep ? 0 : 1) : 0) + (has.habs && plan.some((x) => !habDone(x, now)) ? 1 : 0);
  // The same rule as Habit & Health: two times make the hours, also when the sleep was in the day.
  const putSleep = (): boolean => { const hr = hoursBetween(bed, wake); if (!(hr > 0 && hr <= 24)) { setErr(L('Not a valid time. Type both times, for example 8:30, then pick AM or PM.', 'Masa tak betul. Taip kedua-dua masa, contohnya 8:30, kemudian pilih AM atau PM.')); setBad((x) => x + 1); return false; } setErr(''); setSleep(hr); setOpen(''); save({ type: 'sleep', h: hr, bed, wake }); return true; };
  const finish = async () => {
    const typed = hb && (!sleep || open === 'sleep') && !!(bed || wake); let sl = sleep;
    if (typed) { if (!putSleep()) return; sl = hoursBetween(bed, wake); }
    const news = dirty || typed; setDirty(false); buzz(); setFin({ n: Date.now(), text: '', ready: false }); setTimeout(onGrow, 60);
    // Read it back, so "saved" is only said when it really is.
    await line; const h: any = await getItem('ml_habit', { days: {} }); const d = (h && h.days && h.days[kDay]) || {};
    const ok = !hb || ((d.cups || 0) === cups && (mood ? d.mood === mood - 1 : true) && (sl ? d.sleep === sl : true)); const who = name ? ', ' + name : '';
    const care = !news ? '' : mood && mood <= 2 ? L(' Sorry today feels heavy. Go easy on yourself.', ' Maaf hari ini terasa berat. Jangan paksa diri ya.') : cups >= goal ? L(' You reached your water goal too, well done!', ' Sasaran air pun dah capai, syabas!') : sl && sl < 6 ? L(' You slept a bit less, so take it easy today.', ' Awak kurang tidur sikit, jadi rehatlah bila boleh.') : mood >= 4 ? L(' Glad to see you are feeling good!', ' Seronok tengok awak ceria!') : '';
    const text = !ok ? L('Hmm, I could not save everything' + who + '. Please check Habit & Health once, then try again.', 'Hmm, saya tak dapat simpan semuanya' + who + '. Semak Habit & Health sekejap, kemudian cuba lagi.')
      : (news ? L('Got it, everything is saved. Thanks for filling it in' + who + '!', 'Dah terima, semuanya dah disimpan. Terima kasih sebab isi' + who + '!') : L('Your day is already up to date' + who + '.', 'Hari awak memang dah terkini' + who + '.')) + care + L(' If there is anything you want to know, just ask me. I am right here.', ' Kalau ada apa-apa nak tanya, bagitahu saya je ya. Saya ada kat sini.');
    setFin((x) => (x ? { ...x, text } : x));
  };
  const [hello] = useState(() => (again
    ? L((name ? 'Welcome back, ' + name : 'Welcome back') + '. I have updated your day. ', (name ? 'Selamat kembali, ' + name : 'Selamat kembali') + '. Saya dah kemas kini hari awak. ')
    : L((name ? 'Hi ' + name : 'Hi') + '. Here is your day so far. ', (name ? 'Hai ' + name : 'Hai') + '. Ini hari awak setakat ini. '))
    + (!hb && !has.habs ? '' : left ? L(left + (left === 1 ? ' thing' : ' things') + ' left to fill in.', left + ' perkara belum diisi.') : L('Everything is filled in.', 'Semuanya dah diisi.')));

  const open0 = (real.plTasks || []).filter((x) => x.status !== 'done'); const dueN = open0.filter((x) => x.due && x.due <= kDay).length;
  const tRows: Row[] = [{ l: L('Not done yet', 'Belum siap'), v: open0.length ? String(open0.length) : L('All clear', 'Tiada') }];
  if (dueN) tRows.push({ l: L('Due today or late', 'Perlu hari ini atau lewat'), v: String(dueN), c: '#ffd24a' });
  const steps = String(Math.round(real.steps || 0)).replace(/\B(?=(\d{3})+$)/g, ',');
  const due = modOn('finance') ? dueSoon(real, now) : [];
  const when = (d: number) => (d === 0 ? L('today', 'hari ini') : d === 1 ? L('tomorrow', 'esok') : L('in ' + d + ' days', d + ' hari lagi'));
  const dueRows: Row[] = due.slice(0, 4).map((x) => ({ l: x.n, v: rm(x.amt) + ', ' + when(x.d), c: x.d <= 1 ? '#ffd24a' : W }));
  if (due.length > 4) dueRows.push({ l: '', v: L('and ' + (due.length - 4) + ' more', 'dan ' + (due.length - 4) + ' lagi') });
  const tm = keyOfDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12)); const tmT = open0.filter((x) => x.due === tm).sort((a, b) => (a.prio === 'Priority' ? 0 : 1) - (b.prio === 'Priority' ? 0 : 1)); const sb = (real.P || [])[0];
  // After 8 pm the first task of tomorrow, before that the next one coming.
  const nx = open0.filter((x) => x.due && x.due > kDay).sort((a, b) => (a.due < b.due ? -1 : 1))[0];
  if (has.eve) tRows.push({ l: L('Tomorrow', 'Esok'), v: tmT.length ? tmT[0].name + (tmT.length > 1 ? L(' and ' + (tmT.length - 1) + ' more', ' dan ' + (tmT.length - 1) + ' lagi') : '') : L('Nothing planned', 'Tiada') });
  else if (nx) tRows.push({ l: L('Next', 'Seterusnya'), v: nx.name });
  const pRows: Row[] = next ? [{ l: L('Next prayer', 'Solat seterusnya'), v: next.name + ' ' + next.time }] : [];
  if (has.eve && sb && next && next.name !== sb[0]) pRows.push({ l: L('Subuh tomorrow', 'Subuh esok'), v: L('about ', 'lebih kurang ') + ((sb[1] % 12) || 12) + ':' + String(sb[2]).padStart(2, '0') + (sb[1] < 12 ? ' AM' : ' PM') });

  // Always in this order: Tasks, Money, Prayer, then Habit & Health with everything to fill in.
  const list: string[] = ['hello', modOn('planner') ? 'tasks' : '', modOn('finance') ? 'money' : '', dueRows.length ? 'due' : '', modOn('islamic') && pRows.length ? 'pray' : '', hb ? 'water' : '', hb ? 'mood' : '', has.sleep ? 'sleep' : '', has.habs ? 'habs' : ''].filter(Boolean);
  // Typing a sleep time: bring the box above the keyboard once the page has settled.
  const inside = useRef(false);
  const reveal = () => setTimeout(() => { if (!inside.current) return; const f: any = (TextInput as any).State?.currentlyFocusedInput?.(); if (f && f.measureInWindow) f.measureInWindow((_x: number, y: number, _w: number, h: number) => onReveal(y + h + 30)); }, 260);
  useEffect(() => { const s = Keyboard.addListener('keyboardDidShow', reveal); return () => s.remove(); }, []);
  const nextStep = (k: string) => () => { setStep((x) => Math.max(x, list.indexOf(k) + 1)); if (!touched.current) onGrow(); }; // once something is tapped, the page stays where the finger is
  const busy = step < list.length; const pr = { all, onShow: () => { if (!touched.current) onGrow(); } };
  const box = (k: string) => {
    const o = { ...pr, onDone: nextStep(k) };
    if (k === 'hello') return <Box key={k} {...o} note={hello} />;
    if (k === 'tasks') return <Box key={k} {...o} head={{ k: 'tasks', t: L('Tasks', 'Tugasan') }} rows={tRows} />;
    if (k === 'money') return <Box key={k} {...o} head={{ k: 'money', t: L('Money', 'Duit') }} rows={[{ l: L('Spent today', 'Belanja hari ini'), v: rm(real.spendToday || 0) }]} />;
    if (k === 'pray') return <Box key={k} {...o} head={{ k: 'pray', t: L('Prayer', 'Solat') }} rows={pRows} />;
    if (k === 'due') return <Box key={k} {...o} title={L('To pay soon', 'Perlu dibayar')} rows={dueRows} />;
    if (k === 'water') return (
      <Box key={k} {...o} head={{ k: 'health', t: 'Habit & Health' }} rows={[...(real.steps > 0 ? [{ l: L('Steps today', 'Langkah hari ini'), v: steps }] : []), { l: cups >= goal ? L('Water goal reached', 'Sasaran air dicapai') : L('Water so far', 'Air setakat ini'), v: L(cups + ' of ' + goal + ' glasses', cups + ' daripada ' + goal + ' gelas'), c: cups >= goal ? OK : W }]}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden', marginTop: 10 }}><View style={{ height: 6, borderRadius: 3, width: (Math.min(100, Math.round((cups / goal) * 100)) + '%') as any, backgroundColor: '#5ee7df' }} /></View>
        <View style={{ flexDirection: 'row', gap: 9, marginTop: 12 }}>
          <Round t="−" label={L('Remove one glass', 'Tolak segelas')} off={cups <= 0} onPress={() => { const c = Math.max(0, cups - 1); setCups(c); save({ type: 'cups', c }); }} />
          {cups < goal ? <Main t={L('Add a glass', 'Tambah segelas')} label={L('Add a glass', 'Tambah segelas')} onPress={() => { const c = cups + 1; setCups(c); save({ type: 'cups', c }); }} /> : null}
        </View>
      </Box>);
    if (k === 'mood') return mood && open !== 'mood' ? <Box key="mood" {...o}><Done t="Mood" v={ms ? MOOD_MS[mood - 1] : MOODS[mood - 1][0]} label={L('Change mood', 'Tukar mood')} onPress={() => setOpen('mood')} /></Box> : (
      <Box key="mood" {...o} title={L('How do you feel?', 'Macam mana perasaan awak?')}>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 11 }}>{MOODS.map((m, i) => { const on = mood === i + 1; return (
          <Pressable key={m[0]} accessibilityLabel={m[0]} onPress={() => { setMood(i + 1); setOpen(''); save({ type: 'mood', v: i + 1 }); }} style={{ flex: 1 }}>
            <View style={{ height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? m[1] : m[1] + '88', backgroundColor: m[1] + (on ? '55' : '22') }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{ms ? MOOD_MS[i] : m[0]}</Text></View>
          </Pressable>); })}</View>
      </Box>);
    if (k === 'sleep') { const hm = (x: number) => { const m = Math.round(x * 60); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; }; const est = hoursBetween(bed, wake);
      return sleep && open !== 'sleep' ? <Box key="sleep" {...o}><Done t={L('Sleep', 'Tidur')} v={(bed && wake ? time12(bed) + ' - ' + time12(wake) + ', ' : '') + hm(sleep)} label={L('Change sleep', 'Tukar tidur')} onPress={() => setOpen('sleep')} /></Box> : (
      <Box key="sleep" {...o} title={L('How long did you sleep?', 'Berapa lama awak tidur?')}>
        <Text style={{ color: DIM, fontSize: 12, marginTop: 11, marginBottom: 5 }}>{L('Went to bed', 'Masuk tidur')}</Text>
        <TimeField value={bed} onChange={(x: string) => { setBed(x); setErr(''); }} placeholder="e.g. 8:30" bad={err ? bad : 0} />
        <Text style={{ color: DIM, fontSize: 12, marginTop: 10, marginBottom: 5 }}>{L('Woke up', 'Bangun')}</Text>
        <TimeField value={wake} onChange={(x: string) => { setWake(x); setErr(''); }} placeholder="e.g. 3:30" bad={err ? bad : 0} />
        <Pressable onPress={putSleep} accessibilityLabel={L('Set sleep', 'Simpan tidur')} style={{ marginTop: 12 }}><LinearGradient colors={['#b794ff', '#8f9bff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0d1030', fontSize: 14, fontWeight: '800' }}>{L('Set sleep', 'Simpan tidur') + (est > 0 ? '   ' + hm(est) : '')}</Text></LinearGradient></Pressable>
        {err ? <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 7, lineHeight: 17 }}>{err}</Text> : null}
      </Box>); }
    return (
      <Box key={k} {...o} title={L('My Habits', 'Tabiat saya')}>
        <View style={{ gap: 8, marginTop: 10 }}>{plan.map((x) => { const on = habDone(x, now); return (
          <Pressable key={x.id} accessibilityLabel={(on ? L('Untick ', 'Buang tanda ') : L('Tick ', 'Tanda ')) + x.n} onPress={() => { setHabs((l) => l.map((y) => (y.id === x.id ? { ...y, dn: on ? y.dn.filter((q) => q !== kDay) : [...y.dn, kDay] } : y))); save({ type: 'hab', id: x.id, on: !on }); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 44, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: on ? 'rgba(125,240,198,.5)' : 'rgba(255,255,255,.16)', backgroundColor: on ? 'rgba(52,211,153,.16)' : 'rgba(255,255,255,.06)' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.8, borderColor: on ? OK : x.c || T, backgroundColor: on ? OK : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Text style={{ color: '#04201f', fontSize: 13, fontWeight: '900' }}>✓</Text> : null}</View>
              <Text numberOfLines={2} style={{ color: W, fontSize: 14, fontWeight: '700', flex: 1, opacity: on ? 0.75 : 1 }}>{x.n}</Text>
            </View>
          </Pressable>); })}</View>
      </Box>);
  };
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 8 }}>{busy ? <OrbThink /> : <OrbSvg size={32} uid="day" spin={10} />}</View>
      <View style={{ flex: 1, gap: 10 }} onFocus={() => { inside.current = true; touched.current = true; reveal(); }} onBlur={() => { inside.current = false; }}>
        {list.slice(0, step + 1).map(box)}
        {!busy && (!fin || (fin.ready && dirty)) ? <Pressable onPress={finish} buzz accessibilityLabel={L('I am done filling in', 'Dah siap isi')} style={{ marginTop: 6 }}><LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{L("I'm done", 'Dah siap isi')}</Text></LinearGradient></Pressable> : null}
        {fin ? <Receive key={'r' + fin.n} onEnd={() => { setFin((x) => (x ? { ...x, ready: true } : x)); setTimeout(onGrow, 60); }} /> : null}
        {fin && fin.ready && fin.text ? <Box key={'t' + fin.n} all={false} note={fin.text} onDone={onGrow} /> : null}
        {busy && !all ? <Pressable onPress={() => setAll(true)} hitSlop={8} accessibilityLabel={L('Show all now', 'Tunjuk semua')} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}><Text style={{ color: DIM, fontSize: 12.5, fontWeight: '700' }}>{L('Show all now', 'Tunjuk semua')}</Text></Pressable> : null}
      </View>
    </View>
  );
}
