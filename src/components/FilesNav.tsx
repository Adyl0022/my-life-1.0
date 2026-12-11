// Files: the floating glass bar at the bottom (Recent | Browse) and the round add button. Frosted glass with a soft shine on the edge.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { FileGlyph } from './FilesUi';
import * as Haptics from '../lib/haptics';

const EDGE = 'rgba(255,255,255,.38)';
export function FilesNav({ tab, onTab, onAdd }: { tab: 0 | 1; onTab: (t: 0 | 1) => void; onAdd: () => void }) {
  const ins = useSafeAreaInsets(); const [w, setW] = useState(0); const x = useRef(new Animated.Value(tab)).current;
  useEffect(() => { Animated.timing(x, { toValue: tab, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [tab]);
  const half = Math.max(0, (w - 10) / 2);
  const go = (t: 0 | 1) => { if (t !== tab) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onTab(t); } };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: ins.bottom + 14, paddingHorizontal: 18 }}>
      <LinearGradient pointerEvents="none" colors={['rgba(10,15,44,0)', 'rgba(10,15,44,.85)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 58, borderRadius: 29, overflow: 'hidden', borderWidth: 1, borderColor: EDGE }}>
          <BlurView intensity={40} tint="dark" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,28,74,.8)' }} />
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,.2)', 'rgba(255,255,255,.06)']} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, top: 0, height: 1.5, backgroundColor: 'rgba(255,255,255,.5)' }} />
          {half ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 5, left: 5, width: half, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', backgroundColor: 'rgba(255,255,255,.2)', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, half] }) }] }} /> : null}
          <View style={{ flex: 1, flexDirection: 'row', padding: 5 }}>
            {([['Recent', 'clock'], ['Browse', 'folder']] as const).map(([t, g], i) => (
              <Pressable key={t} onPress={() => go(i as 0 | 1)} accessibilityLabel={t} style={{ flex: 1 }}>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}><FileGlyph kind={g} s={22} color={tab === i ? '#fff' : 'rgba(255,255,255,.75)'} /><Text style={{ color: tab === i ? '#fff' : 'rgba(255,255,255,.75)', fontSize: 11, fontWeight: '800' }}>{t}</Text></View>
              </Pressable>
            ))}
          </View>
        </View>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onAdd(); }} accessibilityLabel="Add to Files">
          <View style={{ width: 58, height: 58, borderRadius: 29, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.5)' }}>
            <BlurView intensity={40} tint="dark" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <LinearGradient pointerEvents="none" colors={['rgba(150,170,255,.85)', 'rgba(183,148,255,.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <View pointerEvents="none"><FileGlyph kind="plus" s={26} /></View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
