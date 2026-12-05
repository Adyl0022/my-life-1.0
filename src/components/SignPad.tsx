import React, { useRef, useState } from 'react';
import { View, Modal, PanResponder, Platform, ScrollView } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import * as Haptics from '../lib/haptics';

const INKS = [['#111111', 'Black'], ['#1d3fbf', 'Blue']] as const;

/** A box to sign in with a finger. The ink is saved as a picture with a see-through background, ready to put on a PDF. */
export function SignPad({ onClose, onDone }: { onClose: () => void; onDone: (uri: string) => void }) {
  const [paths, setPaths] = useState<string[]>([]); const [cur, setCur] = useState(''); const [ink, setInk] = useState(0); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  const [sz, setSz] = useState({ w: 300, h: 220 });
  const ref = useRef<any>(null); const live = useRef(''); const store = useRef<string[]>([]); store.current = paths;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const { locationX: x, locationY: y } = e.nativeEvent; live.current = 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' L' + (x + 0.1).toFixed(1) + ' ' + y.toFixed(1); setCur(live.current); setMsg(''); },
    onPanResponderMove: (e) => { const { locationX: x, locationY: y } = e.nativeEvent; live.current += ' L' + x.toFixed(1) + ' ' + y.toFixed(1); setCur(live.current); },
    onPanResponderRelease: () => { if (live.current) setPaths([...store.current, live.current]); live.current = ''; setCur(''); },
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
      <View style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.72)', justifyContent: 'center', padding: 18 }}>
        <View style={{ borderRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: '#1a2150', padding: 18 }}>
          <Text style={{ color: W, fontSize: 19, fontWeight: '800' }}>Sign here</Text>
          <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>Draw your signature with your finger. Only the ink is put on the PDF, with no box around it.</Text>
          <View style={{ marginTop: 14, borderRadius: 16, backgroundColor: '#f4f5fb', overflow: 'hidden' }} onLayout={(e) => setSz({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
            <View style={{ height: 220 }}>
              <View ref={ref} collapsable={false} style={{ flex: 1, backgroundColor: 'transparent' }}>
                <Svg width="100%" height="100%">
                  {paths.map((d, i) => <Path key={i} d={d} stroke={INKS[ink][0]} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
                  {cur ? <Path d={cur} stroke={INKS[ink][0]} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
                </Svg>
              </View>
              <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 46, height: 1, backgroundColor: 'rgba(30,40,90,.22)' }} />
              <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} {...pan.panHandlers} />
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
            <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, fontWeight: '700' }}>INK</Text>
            {INKS.map(([c, n], i) => (
              <Pressable key={n} onPress={() => setInk(i)} accessibilityLabel={n + ' ink'}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, borderColor: ink === i ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: ink === i ? 'rgba(142,168,255,.22)' : 'transparent' }}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c, borderWidth: 1, borderColor: '#fff' }} /><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n}</Text></View></Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => { setPaths(paths.slice(0, -1)); setMsg(''); }} accessibilityLabel="Undo the last stroke"><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>Undo</Text></Pressable>
            <Pressable onPress={() => { setPaths([]); setMsg(''); }} accessibilityLabel="Clear"><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800', marginLeft: 8 }}>Clear</Text></Pressable>
          </View>
          {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10 }}>{msg}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Pressable onPress={onClose} accessibilityLabel="Cancel" style={{ flex: 1 }}><View style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Cancel</Text></View></Pressable>
            <Pressable onPress={save} disabled={busy} accessibilityLabel="Use this signature" style={{ flex: 1.4, opacity: busy ? 0.6 : 1 }}><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{busy ? 'Saving…' : 'Use this signature'}</Text></LinearGradient></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
