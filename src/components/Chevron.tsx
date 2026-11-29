import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// A modern arrow. It sits in a small round button and turns smoothly when it opens or folds. dir "right" is a plain forward arrow.
export const Chevron = ({ open, dir = 'down', size = 28, color = 'rgba(255,255,255,.85)' }: { open?: boolean; dir?: 'down' | 'right'; size?: number; color?: string }) => {
  const a = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { Animated.timing(a, { toValue: open ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [open]);
  const rot = dir === 'right' ? '-90deg' : a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ rotate: rot as any }] }}>
        <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><Path d="M6 9l6 6 6-6" /></Svg>
      </Animated.View>
    </View>
  );
};
