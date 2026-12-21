import { OrbMini } from './OrbLive';
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Animated, Easing, useWindowDimensions } from 'react-native';
import { Modal } from './AppModal';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { showWork, hideWork, updateWork, watchWork, currentWork, isCalm } from '../lib/liveGate';
export { failWork } from '../lib/liveGate';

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
      tOut.current = setTimeout(() => { tOut.current = null; Animated.timing(op, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(() => { if (!currentWork()) { setShow(false); setW(null); } }); }, left);
    }
  }), [show]);
  if (!show || !w) return null;
  return (
    <Modal transparent animationType="none" statusBarTranslucent onRequestClose={() => {}}>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(8,6,30,.8)', alignItems: 'center', justifyContent: 'center', padding: 22, opacity: op }}>
        <Animated.View style={{ width: '100%', maxWidth: 440, transform: [{ scale: sc }] }}><LiveCard label={w.label} steps={w.steps} online={w.online} fail={w.fail} /></Animated.View>
      </Animated.View>
    </Modal>
  );
}

/** A modern live work card: a pulsing orb, a pipeline that fills step by step, lines that appear one at a time, and a moving light. */
export function LiveCard({ label, steps, online, fail }: { label: string; steps?: string[]; online?: boolean; fail?: { at: number; msg: string } }) {
  const list = (steps && steps.length ? steps : stepsFor(label, online)).slice(0, 6); const sig = list.join('|');
  const [idx, setIdx] = useState(0); const [sec, setSec] = useState(0); const [typed, setTyped] = useState(0);
  const [calm, setCalm] = useState(isCalm()); useEffect(() => { setCalm(isCalm()); return watchWork(() => setCalm(isCalm())); }, []);
  const m = /(\d+)\s+of\s+(\d+)/.exec(label); const prog = m && +m[2] > 0 ? Math.min(1, Math.max(0.04, (+m[1] - 1) / +m[2])) : null;
  const head = label.replace(/[….]+$/, '');

    useEffect(() => { if (fail) { setIdx(Math.min(fail.at, list.length - 1)); return; } setIdx(0); let k = 0; let t: any; const next = () => { k++; if (k < list.length) { setIdx(k); t = setTimeout(next, 1700); } }; t = setTimeout(next, 1600); return () => clearTimeout(t); }, [sig, !!fail]);
  useEffect(() => { if (fail) return; const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, [!!fail]);
  useEffect(() => { setTyped(0); if (isCalm()) { setTyped(999); return; } const t = setInterval(() => setTyped((c) => c + 1), 28); return () => clearInterval(t); }, [idx, sig, calm]);

  const rings = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const spin = useRef(new Animated.Value(0)).current; const glow = useRef(new Animated.Value(0)).current; const beat = useRef(new Animated.Value(0)).current; const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (calm) return;
    const loops = rings.map((v, i) => Animated.loop(Animated.sequence([Animated.delay(i * 700), Animated.timing(v, { toValue: 1, duration: 2100, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })])));
    const s = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: true }));
    const g = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    const b = Animated.loop(Animated.sequence([Animated.timing(beat, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(beat, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    const sh = Animated.loop(Animated.timing(bar, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    [...loops, s, g, b, sh].forEach((a) => a.start());
    return () => { [...loops, s, g, b, sh].forEach((a) => a.stop()); };
  }, [calm]);
  const [bw, setBw] = useState(0);

  const cur = list[Math.min(idx, list.length - 1)] || '';
  const shown = cur.slice(0, Math.min(cur.length, typed));
  const mm = Math.floor(sec / 60); const ss = String(sec % 60).padStart(2, '0');

  const total = list.length; const at = Math.min(idx, total - 1);
  const drift = glow.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] });
  return (
    <View style={{ marginTop: 12, borderRadius: 30, padding: 1.5, overflow: 'hidden', shadowColor: '#7c9cff', shadowOpacity: 0.45, shadowRadius: 26, shadowOffset: { width: 0, height: 10 } }} accessibilityLabel={head + '. ' + cur}>
      <LinearGradient colors={['rgba(143,233,226,.85)', 'rgba(183,148,255,.6)', 'rgba(124,156,255,.85)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ borderRadius: 28.5, backgroundColor: 'rgba(16,14,48,.97)', overflow: 'hidden' }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -70, top: -80, width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(94,231,223,.16)', transform: [{ translateX: drift }, { translateY: drift }] }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', right: -80, bottom: -90, width: 250, height: 250, borderRadius: 125, backgroundColor: 'rgba(183,148,255,.18)', transform: [{ translateX: Animated.multiply(drift, -1) }, { translateY: drift }] }} />
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,.07)', 'rgba(255,255,255,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.5 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
              <Text style={{ color: fail ? '#ff9aa8' : '#8fe9e2', fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6 }}>{fail ? 'STOPPED AT STEP ' + (at + 1) : 'STEP ' + (at + 1) + ' OF ' + total}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
              <Animated.View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: fail ? 'rgba(255,154,168,.35)' : 'rgba(143,233,226,.25)', borderTopColor: fail ? '#ff9aa8' : '#8fe9e2', transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '1440deg'] }) }] }} />
              <Text style={{ color: W, fontSize: 12, fontWeight: '800', letterSpacing: 0.3 }}>{mm}:{ss}</Text>
            </View>
          </View>
          <View style={{ alignItems: 'center', marginTop: 6 }}><OrbMini size={46} /></View>
          <WaveTitle text={head} dots={/[….]\s*$/.test(label)} stopped={!!fail} />
          <Text numberOfLines={2} style={{ color: fail ? '#ff9aa8' : '#8fe9e2', fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 5, minHeight: 18 }}>{fail ? fail.msg : shown + (typed < cur.length ? '▍' : '')}</Text>

          <View style={{ marginTop: 18 }}>
            {list.map((t, i) => <Step2 key={t} text={t} state={i < idx ? 'done' : i === idx ? (fail ? 'fail' : 'now') : 'next'} last={i === total - 1} beat={beat} bar={bar} />)}
          </View>

          <View onLayout={(e) => setBw(e.nativeEvent.layout.width)} style={{ marginTop: 16, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.1)', overflow: 'hidden' }}>
            {fail ? (
              <View style={{ height: 7, width: Math.round((bw || 200) * Math.min(0.95, (at + 0.5) / total)), borderRadius: 4, backgroundColor: '#ff6b81' }} />
            ) : prog != null ? (
              <LinearGradient colors={['#7c9cff', '#b794ff', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 7, width: Math.round((bw || 200) * prog), borderRadius: 4 }} />
            ) : (
              <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '38%', transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-(bw || 200) * 0.4, (bw || 200) * 1.05] }) }] }}>
                <LinearGradient colors={['rgba(124,156,255,0)', '#b794ff', '#5ee7df', 'rgba(94,231,223,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 4 }} />
              </Animated.View>
            )}
          </View>
          <Text style={{ color: 'rgba(255,255,255,.58)', fontSize: 11.5, marginTop: 12, lineHeight: 16, textAlign: 'center' }}>{fail ? 'Nothing was changed. Your file is safe.' : sec >= 12 ? 'This is taking a little longer than usual. Please keep this screen open.' : online ? 'The file is sent online only for this step.' : 'Done on this phone. Nothing is sent online.'}</Text>
        </View>
      </View>
    </View>
  );
}

/** One step of the timeline: a node, a line down to the next one, and the words. The current step sits in a glowing glass pill with a light moving across it. */
function Step2({ text, state, last, beat, bar }: { text: string; state: 'done' | 'now' | 'next' | 'fail'; last: boolean; beat: Animated.Value; bar: Animated.Value }) {
  const pop = useRef(new Animated.Value(state === 'done' ? 1 : 0)).current; const [w, setW] = useState(0);
  useEffect(() => { Animated.timing(pop, { toValue: state === 'done' ? 1 : 0, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [state]);
  const now = state === 'now' || state === 'fail', done = state === 'done', bad = state === 'fail';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
      <View style={{ width: 30, alignItems: 'center' }}>
        {done ? <Animated.View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#5ee7b5', alignItems: 'center', justifyContent: 'center', marginTop: 8, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}><Text style={{ color: '#0b3a2a', fontSize: 13, fontWeight: '900' }}>✓</Text></Animated.View>
          : bad ? <View style={{ width: 24, height: 24, borderRadius: 12, marginTop: 8, backgroundColor: '#ff6b81', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#4a0f1a', fontSize: 13, fontWeight: '900' }}>✕</Text></View>
          : now ? <Animated.View style={{ width: 24, height: 24, borderRadius: 12, marginTop: 8, borderWidth: 2.5, borderColor: '#b794ff', backgroundColor: 'rgba(183,148,255,.3)', transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) }] }} />
          : <View style={{ width: 24, height: 24, borderRadius: 12, marginTop: 8, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.25)' }} />}
        {!last ? <View style={{ flex: 1, width: 2, marginTop: 3, marginBottom: -5, borderRadius: 1, backgroundColor: done ? 'rgba(94,231,181,.7)' : 'rgba(255,255,255,.12)' }} /> : null}
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, marginLeft: 8, marginBottom: 4, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 16, overflow: 'hidden', backgroundColor: bad ? 'rgba(255,107,129,.14)' : now ? 'rgba(255,255,255,.09)' : 'transparent', borderWidth: 1, borderColor: bad ? 'rgba(255,107,129,.8)' : now ? 'rgba(183,148,255,.55)' : 'transparent' }}>
        {now && !bad ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 70, transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-80, (w || 200) + 10] }) }] }}><LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.16)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View> : null}
        <Text style={{ color: bad ? '#ffb3bf' : now ? W : done ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.38)', fontSize: 14.5, fontWeight: now ? '800' : '600' }}>{text}</Text>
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

/** The title and its three dots move as one: a soft wave of light runs along the letters and carries on through the dots, then rests a moment and starts again. */
function WaveTitle({ text, dots, stopped }: { text: string; dots: boolean; stopped: boolean }) {
  const { width } = useWindowDimensions(); const fs = Math.round(21 * (width < 380 ? Math.max(0.86, width / 380) : 1) * 10) / 10;
  const words = text.split(' '); const chars: string[] = []; words.forEach((w, wi) => { for (const c of w) chars.push(c); }); const n = chars.length + (dots ? 3 : 0);
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (stopped) { w.setValue(-20); return; }
    const L = Animated.loop(Animated.sequence([Animated.timing(w, { toValue: n + 4, duration: (n + 4) * 95, easing: Easing.linear, useNativeDriver: true }), Animated.delay(500)]));
    w.setValue(0); L.start(); return () => L.stop();
  }, [n, stopped]);
  const fx = (i: number, dot: boolean) => ({ opacity: w.interpolate({ inputRange: [i - 4, i - 3, i, i + 3, i + 4], outputRange: [1, dot ? 0.5 : 0.8, 1, dot ? 0.5 : 0.8, 1], extrapolate: 'clamp' }), transform: [{ translateY: w.interpolate({ inputRange: [i - 3, i, i + 3], outputRange: [0, dot ? -7 : -3, 0], extrapolate: 'clamp' }) }] });
  let k = 0;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-end', marginTop: 4, paddingHorizontal: 4 }}>
      {words.map((wd, wi) => (
        <View key={wi} style={{ flexDirection: 'row', marginRight: wi < words.length - 1 ? fs * 0.28 : 0 }}>
          {wd.split('').map((c) => { const i = k++; return <Animated.Text key={i} style={[{ color: W, fontSize: fs, fontWeight: '800', letterSpacing: -0.3 }, fx(i, false)]}>{c}</Animated.Text>; })}
          {dots && wi === words.length - 1 ? <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginLeft: 3, marginBottom: fs * 0.3, gap: 4 }}>{[0, 1, 2].map((d) => { const i = k++; return <Animated.View key={'d' + d} style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: d === 1 ? '#b794ff' : d === 2 ? '#7c9cff' : '#8fe9e2' }, fx(i, true)]} />; })}</View> : null}
        </View>
      ))}
    </View>
  );
}

/** A plain, quiet note for work that needs no animation: a small spinner and a line of words. */
export function PlainWork({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
      <ActivityIndicator color="#b794ff" size="small" />
      <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '600', flex: 1 }}>{label}</Text>
    </View>
  );
}
