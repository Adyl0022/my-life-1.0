import { OrbMini } from './OrbLive';
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { showWork, hideWork, updateWork, watchWork, currentWork } from '../lib/liveGate';

const W = '#fff'; const dim = 'rgba(255,255,255,.66)';

/** The steps shown while a tool works, chosen from the words of the busy label. They move on one by one, so the person sees the work happen. */
export function stepsFor(label: string, online = false): string[] {
  const l = label.toLowerCase();
  const pick = (a: string[]) => (online ? ['Sending the file safely', ...a.slice(0, 2), 'Getting the answer back', 'Checking it'] : a);
  if (/export|making the pdf|preparing/.test(l)) return ['Gathering your records', 'Laying out the pages', 'Writing the PDF', 'Getting it ready to share'];
  if (/lock/.test(l) && !/unlock/.test(l)) return ['Opening the file', 'Scrambling it with AES-256', 'Adding your password', 'Saving the locked file'];
  if (/unlock|opening/.test(l)) return ['Opening the locked file', 'Checking the password', 'Unscrambling the file', 'Saving the new copy'];
  if (/merg|join/.test(l)) return ['Opening your files', 'Reading every page', 'Joining them in your order', 'Writing the new PDF'];
  if (/split|cutting/.test(l)) return ['Opening your PDF', 'Finding the parts', 'Cutting the pages apart', 'Saving the new files'];
  if (/compress|smaller/.test(l)) return ['Opening your PDF', 'Looking at every picture', 'Making the pictures lighter', 'Writing the smaller PDF'];
  if (/sign|stamp|placing/.test(l)) return ['Opening your PDF', 'Preparing your signature', 'Placing it on the page', 'Saving the signed PDF'];
  if (/hid|taking|paint/.test(l)) return ['Reading the words', 'Finding private words', 'Covering them', 'Saving the new copy'];
  if (/scan|read|recogni|search|ocr/.test(l)) return ['Opening the pages', 'Looking at the letters', 'Putting the words together', 'Checking the result'];
  if (/translat/.test(l)) return ['Reading the paper', 'Finding the sentences', 'Turning them into the new language', 'Putting it back together'];
  if (/summar|think|answer|generat|ask/.test(l)) return ['Reading your paper', 'Finding the main points', 'Writing the answer', 'Checking it against the paper'];
  if (/convert|word|excel|powerpoint|slide/.test(l)) return pick(['Opening your PDF', 'Sending it to the converter', 'Building the new file', 'Getting it back', 'Checking it']);
  if (/zip|pack/.test(l)) return ['Opening your files', 'Packing them together', 'Making the ZIP', 'Saving it'];
  if (/crop|trim|number|water|head|foot|rotat|organi|arrang|extract|remov|add|mak|sav/.test(l)) return ['Opening your PDF', 'Reading the pages', 'Making the change', 'Writing the new PDF'];
  return ['Opening your file', 'Working on it', 'Building the result', 'Almost ready'];
}

export { holdAnim } from '../lib/liveGate';

/** Asks for the working card to be shown in the middle of the screen. It shows nothing itself: the host below does, softly. Use inline to put it in the page instead. */
export function LiveWork(props: { label: string; steps?: string[]; online?: boolean; inline?: boolean }) {
  const { inline, ...wp } = props;
  const id = useRef(0);
  useEffect(() => { if (inline) return; id.current = showWork(wp); return () => hideWork(id.current); }, [inline]);
  useEffect(() => { if (!inline && id.current) updateWork(id.current, wp); }, [wp.label, (wp.steps || []).join('|'), wp.online]);
  if (inline) return <LiveCard {...wp} />;
  return null;
}

/** Shows the working card over a soft dark cover. It fades in slowly, and only if the work lasts a moment (a quick task never flashes). Once shown it stays long enough to read, then fades out. */
export function LiveHost() {
  const [w, setW] = useState<ReturnType<typeof currentWork>>(null);
  const [show, setShow] = useState(false);
  const op = useRef(new Animated.Value(0)).current; const sc = useRef(new Animated.Value(0.96)).current;
  const since = useRef(0); const tIn = useRef<any>(null); const tOut = useRef<any>(null);
  useEffect(() => watchWork(() => {
    const c = currentWork();
    if (c) {
      if (tOut.current) { clearTimeout(tOut.current); tOut.current = null; Animated.timing(op, { toValue: 1, duration: 300, useNativeDriver: true }).start(); }
      setW(c);
      if (!show && !tIn.current) tIn.current = setTimeout(() => { tIn.current = null; since.current = Date.now(); setShow(true); op.setValue(0); sc.setValue(0.96); Animated.parallel([Animated.timing(op, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }), Animated.timing(sc, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true })]).start(); }, 600);
    } else {
      if (tIn.current) { clearTimeout(tIn.current); tIn.current = null; return; }
      const left = Math.max(0, 1800 - (Date.now() - since.current));
      tOut.current = setTimeout(() => { tOut.current = null; Animated.timing(op, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => { if (!currentWork()) { setShow(false); setW(null); } }); }, left);
    }
  }), [show]);
  if (!show || !w) return null;
  return (
    <Modal transparent animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(8,6,30,.8)', alignItems: 'center', justifyContent: 'center', padding: 22, opacity: op }}>
        <Animated.View style={{ width: '100%', maxWidth: 440, transform: [{ scale: sc }] }}><LiveCard label={w.label} steps={w.steps} online={w.online} /></Animated.View>
      </Animated.View>
    </Modal>
  );
}

/** A modern live work card: a pulsing orb, a pipeline that fills step by step, lines that appear one at a time, and a moving light. */
function LiveCard({ label, steps, online }: { label: string; steps?: string[]; online?: boolean }) {
  const list = (steps && steps.length ? steps : stepsFor(label, online)).slice(0, 6); const sig = list.join('|');
  const [idx, setIdx] = useState(0); const [sec, setSec] = useState(0); const [typed, setTyped] = useState(0);
  const m = /(\d+)\s+of\s+(\d+)/.exec(label); const prog = m && +m[2] > 0 ? Math.min(1, Math.max(0.04, (+m[1] - 1) / +m[2])) : null;
  const head = label.replace(/[….]+$/, '');

    useEffect(() => { setIdx(0); let k = 0; let t: any; const next = () => { k++; if (k < list.length) { setIdx(k); t = setTimeout(next, 1700); } }; t = setTimeout(next, 1600); return () => clearTimeout(t); }, [sig]);
  useEffect(() => { const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { setTyped(0); const t = setInterval(() => setTyped((c) => c + 1), 28); return () => clearInterval(t); }, [idx, sig]);

  const rings = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const spin = useRef(new Animated.Value(0)).current; const glow = useRef(new Animated.Value(0)).current; const beat = useRef(new Animated.Value(0)).current; const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loops = rings.map((v, i) => Animated.loop(Animated.sequence([Animated.delay(i * 700), Animated.timing(v, { toValue: 1, duration: 2100, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })])));
    const s = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: true }));
    const g = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    const b = Animated.loop(Animated.sequence([Animated.timing(beat, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(beat, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    const sh = Animated.loop(Animated.timing(bar, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    [...loops, s, g, b, sh].forEach((a) => a.start());
    return () => { [...loops, s, g, b, sh].forEach((a) => a.stop()); };
  }, []);
  const [bw, setBw] = useState(0);

  const cur = list[Math.min(idx, list.length - 1)] || '';
  const shown = cur.slice(0, Math.min(cur.length, typed));
  const mm = Math.floor(sec / 60); const ss = String(sec % 60).padStart(2, '0');

  return (
    <View style={{ marginTop: 12, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(142,168,255,.5)', backgroundColor: 'rgba(36,31,86,.96)', overflow: 'hidden' }} accessibilityLabel={head + '. ' + cur}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }}>
        <LinearGradient colors={['rgba(124,156,255,.2)', 'rgba(183,148,255,.14)', 'rgba(94,231,223,.1)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </Animated.View>
      <View style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <OrbMini size={40} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={2} style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{head}</Text>
            <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>{shown}<Text style={{ color: '#8fe9e2' }}>{typed < cur.length ? '▍' : ''}</Text></Text>
          </View>
          <Text style={{ color: dim, fontSize: 12, fontWeight: '700' }}>{mm}:{ss}</Text>
        </View>

        <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center' }}>
          {list.map((_, i) => (
            <React.Fragment key={i}>
              <Dot state={i < idx ? 'done' : i === idx ? 'now' : 'next'} beat={beat} />
              {i < list.length - 1 ? <View style={{ flex: 1, height: 3, borderRadius: 2, marginHorizontal: 4, backgroundColor: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>{i < idx ? <LinearGradient colors={['#7c9cff', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /> : null}</View> : null}
            </React.Fragment>
          ))}
        </View>

        <View style={{ marginTop: 14 }}>
          {list.slice(0, idx + 1).slice(-3).map((s, i, arr) => <Line key={s} text={s} done={!(i === arr.length - 1)} beat={beat} />)}
        </View>

        <View onLayout={(e) => setBw(e.nativeEvent.layout.width)} style={{ marginTop: 14, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
          {prog != null ? (
            <LinearGradient colors={['#7c9cff', '#b794ff', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 6, width: Math.round((bw || 200) * prog), borderRadius: 3 }} />
          ) : (
            <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '38%', transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-(bw || 200) * 0.4, (bw || 200) * 1.05] }) }] }}>
              <LinearGradient colors={['rgba(124,156,255,0)', '#b794ff', '#5ee7df', 'rgba(94,231,223,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 3 }} />
            </Animated.View>
          )}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{sec >= 12 ? 'This is taking a little longer than usual. Please keep this screen open.' : online ? 'The file is sent online only for this step.' : 'Done on this phone. Nothing is sent online.'}</Text>
      </View>
    </View>
  );
}

function Dot({ state, beat }: { state: 'done' | 'now' | 'next'; beat: Animated.Value }) {
  const pop = useRef(new Animated.Value(state === 'done' ? 1 : 0)).current;
  useEffect(() => { if (state === 'done') Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start(); }, [state]);
  if (state === 'done') return <Animated.View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#5ee7b5', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}><Text style={{ color: '#0b3a2a', fontSize: 11, fontWeight: '900' }}>✓</Text></Animated.View>;
  if (state === 'now') return <Animated.View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#b794ff', backgroundColor: 'rgba(183,148,255,.3)', transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.22] }) }] }} />;
  return <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.28)' }} />;
}

function Line({ text, done, beat }: { text: string; done: boolean; beat: Animated.Value }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
      {done ? <Text style={{ color: '#5ee7b5', fontSize: 13, fontWeight: '900', width: 16 }}>✓</Text> : <View style={{ width: 16, flexDirection: 'row', gap: 2, alignItems: 'center' }}>{[0, 1, 2].map((i) => <Animated.View key={i} style={{ width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#b794ff', opacity: beat.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 0.3] : [0.3, 1] }) }} />)}</View>}
      <Text style={{ flex: 1, color: done ? dim : W, fontSize: 13.5, fontWeight: done ? '600' : '800' }}>{text}</Text>
    </Animated.View>
  );
}

/** Shows its content softly after a pause, so a result builds up part by part. */
export function Rise({ delay, children }: { delay: number; children: React.ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.sequence([Animated.delay(delay), Animated.timing(a, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true })]).start(); }, []);
  return <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}
