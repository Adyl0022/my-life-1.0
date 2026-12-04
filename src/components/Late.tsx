import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

/** A soft pulsing block that stands in for a card while the screen is being built. */
export function Skel({ h, w, r = 20, style }: { h: number; w?: number | string; r?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true })])); a.start(); return () => a.stop(); }, []);
  return <Animated.View style={[{ height: h, width: (w as any) || '100%', borderRadius: r, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.07)', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }, style]} />;
}
export const SkelPage = () => (
  <View style={{ paddingTop: 6 }}>
    <Skel h={74} r={22} />
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}><Skel h={120} w="48.5%" /><Skel h={120} w="48.5%" /></View>
    <Skel h={96} style={{ marginTop: 12 }} />
    <Skel h={150} style={{ marginTop: 12 }} />
  </View>
);

/**
 * Shows a light page with soft placeholders at once. The real screen is built behind it, then the placeholders fade away.
 * The screen slides in without waiting, and nothing blank flashes in between.
 */
export function Late({ shell, children, delay = 380 }: { shell: React.ReactNode; children: React.ReactNode; delay?: number }) {
  const [ready, setReady] = useState(false); const [gone, setGone] = useState(false); const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => { const t = setTimeout(() => setReady(true), delay); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!ready) return;
    // Wait until the heavy screen has been drawn, then fade the placeholders out slowly.
    const t = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start(() => setGone(true)), 220);
    return () => clearTimeout(t);
  }, [ready]);
  return (
    <View style={{ flex: 1 }}>
      {ready ? children : null}
      {gone ? null : <Animated.View pointerEvents={ready ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, { opacity: fade }]}>{shell}</Animated.View>}
    </View>
  );
}
