import React, { useRef, useState } from 'react';
import { View, Modal, PanResponder, Platform, StatusBar } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { PopCard } from './PopCard';
import { SheetHead, Lbl, BigBtn } from './TaskSheet';
import * as Haptics from '../lib/haptics';

const INKS = [['#111111', 'Black'], ['#1d3fbf', 'Blue']] as const;

// Finished strokes are drawn once and not again while the next stroke is being drawn. The stroke being drawn lives in its own small part, so the popup itself is not drawn again on every touch point.
const Inked = React.memo(function Inked({ paths, color }: { paths: string[]; color: string }) {
  return <>{paths.map((d, i) => <Path key={i} d={d} stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}</>;
});
type LiveApi = { set: (d: string) => void };
const Live = React.memo(function Live({ api, color }: { api: React.MutableRefObject<LiveApi | null>; color: string }) {
  const [d, setD] = useState(''); api.current = { set: setD };
  return d ? <Path d={d} stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null;
});

/** A box to sign in with a finger. The ink is saved as a picture with a see-through background, ready to put on a PDF. */
export function SignPad({ onClose, onDone }: { onClose: () => void; onDone: (uri: string) => void }) {
  const [paths, setPaths] = useState<string[]>([]); const [ink, setInk] = useState(0); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [sz, setSz] = useState({ w: 300, h: 220 });
  const ref = useRef<any>(null); const live = useRef(''); const store = useRef<string[]>([]); store.current = paths;
  const liveApi = useRef<LiveApi | null>(null); const lastPt = useRef({ x: 0, y: 0 }); const raf = useRef<any>(null); const msgOn = useRef(false); msgOn.current = !!msg;
  // A new point is drawn at most once per screen frame, and points closer than 1.5 px are skipped. A fast phone sends many more touch points than a slow one.
  const flush = () => { raf.current = null; if (liveApi.current) liveApi.current.set(live.current); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const { locationX: x, locationY: y } = e.nativeEvent; live.current = 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' L' + (x + 0.1).toFixed(1) + ' ' + y.toFixed(1); lastPt.current = { x, y }; if (liveApi.current) liveApi.current.set(live.current); if (msgOn.current) setMsg(''); },
    onPanResponderMove: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent; const dx = x - lastPt.current.x; const dy = y - lastPt.current.y;
      if (dx * dx + dy * dy < 2.25) return;
      lastPt.current = { x, y }; live.current += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
      if (!raf.current) raf.current = requestAnimationFrame(flush);
    },
    onPanResponderRelease: () => { if (raf.current) { cancelAnimationFrame(raf.current); raf.current = null; } const d = live.current; live.current = ''; if (d) setPaths([...store.current, d]); if (liveApi.current) liveApi.current.set(''); },
  })).current;
  const save = async () => {
    if (!paths.length) { setMsg('Please sign in the box first.'); return; }
    setBusy(true);
    try {
      const VS = await import('react-native-view-shot'); const f = await VS.captureRef(ref.current, { format: 'png', quality: 1, result: 'tmpfile', width: sz.w * 3, height: sz.h * 3 });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); onDone(f);
    } catch (e) { setMsg('Could not save the signature. Please try again.'); }
    setBusy(false);
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* The same box as the Add task and Edit task popups: same dim background, same glowing card, same title row with the round close button. */}
      <View style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.72)', justifyContent: 'center', padding: 20, paddingTop: 20 + (Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 0) }}>
        <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
          <SheetHead kind="edit" title="Sign here" onClose={onClose} icon={<Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 20h16M5.5 16.5l9.8-9.8a2.1 2.1 0 013 3L8.5 19.5 4.5 20z" /></Svg>} />
          <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>Draw your signature with your finger. Only the ink is put on the PDF, with no box around it.</Text>
          <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: '#f4f5fb', overflow: 'hidden' }} onLayout={(e) => setSz({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
            <View style={{ height: 220 }}>
              <View ref={ref} collapsable={false} style={{ flex: 1, backgroundColor: 'transparent' }}>
                <Svg width="100%" height="100%">
                  <Inked paths={paths} color={INKS[ink][0]} />
                  <Live api={liveApi} color={INKS[ink][0]} />
                </Svg>
              </View>
              <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 46, height: 1, backgroundColor: 'rgba(30,40,90,.22)' }} />
              <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} {...pan.panHandlers} />
            </View>
          </View>
          <Lbl t="ink" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {INKS.map(([c, n], i) => (
              <Pressable key={n} onPress={() => setInk(i)} accessibilityLabel={n + ' ink'}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderColor: ink === i ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: ink === i ? 'rgba(142,168,255,.22)' : 'transparent' }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c, borderWidth: 1, borderColor: '#fff' }} /><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n}</Text></View></Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => { setPaths(paths.slice(0, -1)); setMsg(''); }} accessibilityLabel="Undo the last stroke"><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>Undo</Text></Pressable>
            <Pressable onPress={() => { setPaths([]); setMsg(''); }} accessibilityLabel="Clear"><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800', marginLeft: 8 }}>Clear</Text></Pressable>
          </View>
          {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10 }}>{msg}</Text> : null}
          <BigBtn t="Use this signature" onPress={() => { if (!busy) save(); }} dim={busy} />
        </PopCard>
      </View>
    </Modal>
  );
}
