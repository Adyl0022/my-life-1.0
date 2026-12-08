import React, { useCallback, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useFocusEffect, useNavigation } from 'expo-router';

// Plays 0 -> 1 when the screen first shows, when you switch to its tab, and whenever `dep` changes; not when you come back from a page opened on top of it.
export function useReplay(dep: any = 0, delay = 0, dur = 700, native = true, onMove?: (moving: boolean) => void) {
  const t = useRef(new Animated.Value(0)).current;
  const nav = useNavigation(); const me = useRef(''); const covered = useRef(false); const lastDep = useRef<any>(undefined);
  // Remembers why the screen lost focus: another page opened on top of it (it will come back exactly as it was), or you went to another tab.
  const noteBlur = () => { try { const s: any = nav.getState(); covered.current = s.type !== 'tab' || s.routes[s.index].key === me.current; } catch (e) { covered.current = false; } };
  useFocusEffect(useCallback(() => {
    const same = lastDep.current === dep; lastDep.current = dep;
    try { const s: any = nav.getState(); me.current = s.routes[s.index].key; } catch (e) {}
    // Back from a page that was on top: the content stays as it was, with no replay, so nothing blinks while that page slides away.
    if (same && covered.current) { covered.current = false; t.setValue(1); onMove?.(false); return noteBlur; }
    t.setValue(0);
    const a = Animated.timing(t, { toValue: 1, duration: dur, delay: delay + 140, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    onMove?.(true); a.start(({ finished }) => { if (finished) onMove?.(false); });
    return () => { a.stop(); onMove?.(false); noteBlur(); };
  }, [dep])); // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}
export function Rise({ i = 0, children, style }: { i?: number; children: React.ReactNode; style?: any }) {
  const [moving, setMoving] = useState(false);
  const t = useReplay(0, i * 70, 560, true, setMoving);
  // Drawn as one picture while it fades, so a card's shadow never shows through it as a dark box on Android.
  return <Animated.View needsOffscreenAlphaCompositing={moving} renderToHardwareTextureAndroid={moving} style={[{ opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }, style]}>{children}</Animated.View>;
}
export function FillBar({ p, color, h = 6, delay = 0, dep = 0 }: { p: number; color: string; h?: number; delay?: number; dep?: any }) {
  const t = useReplay(dep, delay, 800);
  const pc = Math.max(0, Math.min(100, p)) / 100;
  return (
    <View style={{ height: h, borderRadius: h / 2, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden' }}>
      <Animated.View style={{ width: '100%', height: h, borderRadius: h / 2, backgroundColor: color, transformOrigin: 'left', transform: [{ scaleX: t.interpolate({ inputRange: [0, 1], outputRange: [0.0001, Math.max(pc, 0.0001)] }) }] }} />
    </View>
  );
}
export function GrowBar({ h, children, style, delay = 0, dep = 0 }: { h: number; children?: React.ReactNode; style?: any; delay?: number; dep?: any }) {
  const t = useReplay(dep, delay, 700);
  return <Animated.View style={[{ height: h, transformOrigin: 'bottom', transform: [{ scaleY: t.interpolate({ inputRange: [0, 1], outputRange: [0.0001, 1] }) }] }, style]}>{children}</Animated.View>;
}
