import React from 'react';
import { Animated, Easing, AccessibilityInfo } from 'react-native';

// Slow, calm motion for the page art. Everything runs on transforms and opacity, so it is cheap and the lines stay sharp.
/** Goes round and round. Returns a rotation string for a transform. */
export function useSpin(sec: number, dir: 1 | -1 = 1) {
  const v = React.useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  React.useEffect(() => { if (calm) return; const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: sec * 1000, easing: Easing.linear, useNativeDriver: true })); a.start(); return () => a.stop(); }, [calm]);
  return v.interpolate({ inputRange: [0, 1], outputRange: dir > 0 ? ['0deg', '360deg'] : ['0deg', '-360deg'] });
}
/** Goes 0 to 1 and back to 0, easing in and out, forever. `delay` offsets one layer from another. */
export function useSway(sec: number, delay = 0) {
  const v = React.useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  React.useEffect(() => {
    if (calm) return;
    const e = Easing.inOut(Easing.sin);
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: (sec * 1000) / 2, easing: e, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: (sec * 1000) / 2, easing: e, useNativeDriver: true })]));
    const t = setTimeout(() => a.start(), delay * 1000); return () => { clearTimeout(t); a.stop(); };
  }, [calm]);
  return v;
}

/** True when the phone asks for less motion (Settings, Accessibility). Page art then stays still. */
export function useReduceMotion() {
  const [calm, setCalm] = React.useState(false);
  React.useEffect(() => {
    let alive = true; const f = (v: boolean) => { if (alive) setCalm(!!v); };
    try { AccessibilityInfo.isReduceMotionEnabled().then(f); const sub: any = AccessibilityInfo.addEventListener('reduceMotionChanged', f); return () => { alive = false; try { sub && sub.remove(); } catch { /* nothing to remove */ } }; } catch { return () => { alive = false; }; }
  }, []);
  return calm;
}
