import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** Shows a light page at once, then the heavy screen fades in a moment later. The screen slides in without waiting for it to be built. */
export function Late({ shell, children, delay = 420 }: { shell: React.ReactNode; children: React.ReactNode; delay?: number }) {
  const [ready, setReady] = useState(false); const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { const t = setTimeout(() => setReady(true), delay); return () => clearTimeout(t); }, []);
  useEffect(() => { if (ready) Animated.timing(fade, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [ready]);
  if (!ready) return <>{shell}</>;
  return <Animated.View style={{ flex: 1, opacity: fade }}>{children}</Animated.View>;
}
