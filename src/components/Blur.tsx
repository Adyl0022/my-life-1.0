import React from 'react';
import { Platform, View, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

// iPhone only: draws the same see-through layer that Android draws for the frosted glass (Android never blurs, it lays a light veil over the page),
// instead of a live blur. A live blur on the iPhone is costly and made the pages slow. Every other platform still uses the real BlurView.
export function Blur({ intensity = 50, tint = 'default', style, pointerEvents }: { intensity?: number; tint?: 'default' | 'dark'; style?: StyleProp<ViewStyle>; pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only' }) {
  if (Platform.OS !== 'ios') return <BlurView intensity={intensity} tint={tint} pointerEvents={pointerEvents} style={style} />;
  const k = intensity / 100;
  const bg = tint === 'dark' ? 'rgba(25,25,25,' + (0.69 * k).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.44 * k).toFixed(3) + ')';
  return <View pointerEvents={pointerEvents} style={[style, { backgroundColor: bg }]} />;
}
