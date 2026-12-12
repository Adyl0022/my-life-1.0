// The small bar on the Today list. It grows when things are done or have passed, and glides to its new length when the list changes.
import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import { useReduceMotion } from './artMotion';

export function DayBar({ r }: { r: number }) {
  const v = useRef(new Animated.Value(r)).current; const calm = useReduceMotion();
  useEffect(() => { if (calm) { v.setValue(r); return; } Animated.timing(v, { toValue: r, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [r, calm]);
  return (
    <View style={{ width: 80, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.14)', marginRight: 12, overflow: 'hidden' }}>
      <Animated.View style={{ height: 6, borderRadius: 3, backgroundColor: '#2dd4bf', width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) }} />
    </View>
  );
}
