// The picture at the top of Ask Documents: a small stack of papers that float, with a light bar that reads them line by line.
// It is made for papers (not a copy of the Assistant's orb). While Ask Documents is working the light bar runs faster and the glow grows.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { LinearGradient } from 'expo-linear-gradient';
import { useSway, useReduceMotion } from './artMotion';

const LINES = [0.86, 0.7, 0.8, 0.55, 0.74, 0.62];
function Sheet({ x, y, rot, size, tint, lines, children }: { x: number; y: number; rot: number; size: [number, number]; tint: string; lines?: boolean; children?: React.ReactNode }) {
  return (
    <View style={{ position: 'absolute', left: x, top: y, width: size[0], height: size[1], borderRadius: 14, backgroundColor: tint, transform: [{ rotate: rot + 'deg' }], overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.55)' }}>
      {lines ? <View style={{ padding: 12, gap: 8 }}>{LINES.map((w, i) => <View key={i} style={{ height: 5, borderRadius: 3, width: (w * 100) + '%', backgroundColor: i === 0 ? 'rgba(43,32,96,.55)' : 'rgba(43,32,96,.2)' }} />)}</View> : null}
      {children}
    </View>
  );
}
export function AskDocsHero({ busy }: { busy: boolean }) {
  const calm = useReduceMotion(); const float = useSway(3.4); const float2 = useSway(4.1, 0.6); const float3 = useSway(3.8, 1.1); const glow = useSway(busy ? 0.9 : 2.6);
  const beam = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (calm) return; beam.setValue(0);
    const a = Animated.loop(Animated.sequence([Animated.timing(beam, { toValue: 1, duration: busy ? 700 : 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(busy ? 0 : 700)]));
    a.start(); return () => a.stop();
  }, [busy, calm]);
  const up = (v: Animated.Value, d: number) => ({ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, d] }) }] });
  return (
    <View style={{ height: 190, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Ask Documents" accessible>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(45,212,191,.18)', opacity: glow.interpolate({ inputRange: [0, 1], outputRange: busy ? [0.5, 1] : [0.35, 0.7] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] }) }] }} />
      <Animated.View style={[{ width: 200, height: 170 }, up(float, -7)]}>
        <Sheet x={14} y={22} rot={-11} size={[104, 132]} tint="rgba(183,148,255,.9)" />
        <Sheet x={78} y={26} rot={10} size={[104, 132]} tint="rgba(124,156,255,.9)" />
        <Sheet x={46} y={10} rot={0} size={[108, 140]} tint="rgba(255,255,255,.96)" lines>
          {calm ? null : <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 38, opacity: 0.95, transform: [{ translateY: beam.interpolate({ inputRange: [0, 1], outputRange: [-38, 140] }) }] }}>
            <LinearGradient colors={['rgba(45,212,191,0)', 'rgba(45,212,191,.75)', 'rgba(45,212,191,0)']} style={{ flex: 1 }} />
          </Animated.View>}
        </Sheet>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 14, top: 20, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(224,102,43,.9)' }, up(float2, -9)]}><View><Animated.Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>PDF</Animated.Text></View></Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: 10, top: 34, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(59,91,219,.92)' }, up(float3, -8)]}><Animated.Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>DOC</Animated.Text></Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: 30, bottom: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(26,163,111,.92)' }, up(float2, 8)]}><Animated.Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>IMG</Animated.Text></Animated.View>
    </View>
  );
}

/** The small picture on the card: three papers that float, a light that reads the front one, and a "PDF" label that bobs. */
function MiniPapers() {
  const calm = useReduceMotion(); const fl = useSway(3.2); const tg = useSway(2.4, 0.5); const beam = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (calm) return; const a = Animated.loop(Animated.sequence([Animated.timing(beam, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(500)])); a.start(); return () => a.stop(); }, [calm]);
  const sheet = (x: number, y: number, rot: number, bg: string) => ({ position: 'absolute' as const, left: x, top: y, width: 52, height: 66, borderRadius: 10, backgroundColor: bg, transform: [{ rotate: rot + 'deg' }], borderWidth: 1, borderColor: 'rgba(255,255,255,.6)' });
  return (
    <Animated.View style={{ width: 92, height: 98, transform: [{ translateY: fl.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] }}>
      <View style={sheet(4, 20, -12, 'rgba(183,148,255,.95)')} />
      <View style={sheet(36, 22, 11, 'rgba(124,156,255,.95)')} />
      <View style={{ ...sheet(18, 10, 0, '#ffffff'), overflow: 'hidden' }}>
        <View style={{ padding: 8, gap: 6 }}>{[0.9, 0.7, 0.82, 0.55, 0.7].map((w, i) => <View key={i} style={{ height: 4, borderRadius: 2, width: (w * 100) + '%', backgroundColor: i === 0 ? 'rgba(43,32,96,.6)' : 'rgba(43,32,96,.2)' }} />)}</View>
        {calm ? null : <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 22, transform: [{ translateY: beam.interpolate({ inputRange: [0, 1], outputRange: [-22, 66] }) }] }}><LinearGradient colors={['rgba(45,212,191,0)', 'rgba(45,212,191,.8)', 'rgba(45,212,191,0)']} style={{ flex: 1 }} /></Animated.View>}
      </View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', right: -2, top: 2, borderRadius: 99, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: '#e0662b', transform: [{ translateY: tg.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}><Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '800' }}>PDF</Text></Animated.View>
    </Animated.View>
  );
}

/** The big card at the top of AI Studio. It is the one tool that is bigger than the rest, the way the Assistant stands out on Home. */
export function AskDocsCard({ onPress }: { onPress: () => void }) {
  const glow = useSway(2.8);
  return (
    <Pressable onPress={onPress} accessibilityLabel="Open Ask Documents" style={{ marginTop: 14 }}>
      <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(143,233,226,.55)' }}>
        <LinearGradient colors={['#1d6f7d', '#3a4fb0', '#6a45b8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -30, top: -30, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(143,233,226,.22)', opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] }) }] }} />
        <View style={{ paddingVertical: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <MiniPapers />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>Ask Documents</Text>
              <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(201,179,255,.8)', backgroundColor: 'rgba(183,148,255,.3)' }}><Text style={{ color: '#e6dbff', fontSize: 10, fontWeight: '800' }}>AI</Text></View>
            </View>
            <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>Ask anything. Let your document assistant help you.</Text>
            <LinearGradient colors={['#2dd4bf', '#7fe3ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignSelf: 'flex-start', marginTop: 12, height: 36, paddingHorizontal: 18, borderRadius: 18, justifyContent: 'center' }}><Text style={{ color: '#0b2b33', fontSize: 14, fontWeight: '800' }}>Start chat</Text></LinearGradient>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
