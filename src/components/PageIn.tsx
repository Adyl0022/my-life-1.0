import React, { useCallback, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useFocusEffect } from 'expo-router';

let last = 0;
export function PageIn({ i, children }: { i: number; children: React.ReactNode }) {
  const op = useRef(new Animated.Value(1)).current;
  const dx = useRef(new Animated.Value(0)).current;
  const dy = useRef(new Animated.Value(0)).current;
  const sc = useRef(new Animated.Value(1)).current;
  const seen = useRef(false);
  useFocusEffect(useCallback(() => {
    const dir = i > last ? 1 : i < last ? -1 : 0;
    last = i;
    // Coming back to the same tab (for example Back from My Finance to Home) must not replay the entrance: the page is already there
    // under the one closing, so it stays exactly as it was. The entrance plays only the first time and when you switch tabs.
    if (seen.current && dir === 0) return;
    seen.current = true;
    op.setValue(0); dx.setValue(dir * 38); dy.setValue(dir === 0 ? 18 : 10); sc.setValue(0.965);
    const a = Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(dx, { toValue: 0, friction: 12, tension: 70, useNativeDriver: true }),
      Animated.spring(dy, { toValue: 0, friction: 12, tension: 70, useNativeDriver: true }),
      Animated.spring(sc, { toValue: 1, friction: 12, tension: 70, useNativeDriver: true }),
    ]);
    a.start();
    // If you leave before it finishes, it is finished at once, so the page is never left half faded when you come back.
    return () => { a.stop(); op.setValue(1); dx.setValue(0); dy.setValue(0); sc.setValue(1); };
  }, [i]));
  return <Animated.View style={{ flex: 1, opacity: op, transform: [{ translateX: dx }, { translateY: dy }, { scale: sc }] }}>{children}</Animated.View>;
}
