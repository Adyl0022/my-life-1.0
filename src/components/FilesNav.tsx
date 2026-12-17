// Files: the floating glass bar at the bottom (Recent | Browse) and the round add button. Frosted glass with a soft shine on the edge.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { Blur as BlurView } from './Blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { FileGlyph } from './FilesUi';
import * as Haptics from '../lib/haptics';

const EDGE = 'rgba(255,255,255,.26)';
const ACCENT = '#8fe9e2';
/** iOS and Honor style: one floating glass capsule, a lighter capsule slides under the chosen tab (it springs a little), the chosen icon and word take the accent colour. */
export function FilesNav({ tab, onTab, onAdd }: { tab: 0 | 1; onTab: (t: 0 | 1) => void; onAdd: () => void }) {
  const ins = useSafeAreaInsets(); const [w, setW] = useState(0); const x = useRef(new Animated.Value(tab)).current;
  useEffect(() => { Animated.spring(x, { toValue: tab, damping: 18, stiffness: 220, mass: 0.9, useNativeDriver: true }).start(); }, [tab]);
  const PAD = 4; const inner = Math.max(0, w - 2); const half = Math.max(0, (inner - PAD * 2) / 2);
  const go = (t: 0 | 1) => { if (t !== tab) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onTab(t); } };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: ins.bottom + 12, paddingHorizontal: 20 }}>
      <LinearGradient pointerEvents="none" colors={['rgba(10,15,44,0)', 'rgba(10,15,44,.8)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 130 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 64, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: EDGE }}>
          <BlurView intensity={60} tint="dark" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(24,30,72,.62)' }} />
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,.14)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 30 }} />
          {half ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: PAD, left: PAD, width: half, height: 64 - 2 - PAD * 2, borderRadius: 28, backgroundColor: 'rgba(255,255,255,.17)', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, half] }) }] }} /> : null}
          <View style={{ flex: 1, flexDirection: 'row', padding: PAD }}>
            {([['Recent', 'clock'], ['Browse', 'folder']] as const).map(([t, g], i) => (
              <Pressable key={t} onPress={() => go(i as 0 | 1)} accessibilityLabel={t} style={{ flex: 1 }}>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}><FileGlyph kind={g} s={23} color={tab === i ? ACCENT : 'rgba(255,255,255,.72)'} /><Text style={{ color: tab === i ? ACCENT : 'rgba(255,255,255,.72)', fontSize: 11, fontWeight: '700' }}>{t}</Text></View>
              </Pressable>
            ))}
          </View>
        </View>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onAdd(); }} accessibilityLabel="Add to Files">
          <View style={{ width: 64, height: 64, borderRadius: 32, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)' }}>
            <BlurView intensity={40} tint="dark" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <LinearGradient pointerEvents="none" colors={['rgba(150,170,255,.85)', 'rgba(183,148,255,.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <View pointerEvents="none"><FileGlyph kind="plus" s={26} /></View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
