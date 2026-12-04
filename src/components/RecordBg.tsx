import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import { useReduceMotion } from './artMotion';
import Svg, { Defs, G, Path, Pattern, Rect, Line } from 'react-native-svg';

// My Record background: stacked papers. A very faint tile of little pages (folded corner, two lines of text) in the same quiet style as the Finance and Planner pages,
// and two soft waves along the bottom. A few little stars fade in and out. Nothing moves and nothing is bright, so text stays easy to read.
const PAGE = 'M0 4a4 4 0 0 1 4-4h14l8 8v22a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z';
const Back = () => (
  <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
    <Defs>
      <Pattern id="rpap" width="92" height="92" patternUnits="userSpaceOnUse">
        <G opacity=".085" stroke="#fff" strokeWidth=".9" fill="none">
          <Path d={PAGE} transform="translate(10 12) rotate(-8 13 17)" />
          <Path d="M18 0v8h8" transform="translate(10 12) rotate(-8 13 17)" />
          <Line x1="6" y1="16" x2="20" y2="16" transform="translate(10 12) rotate(-8 13 17)" />
          <Line x1="6" y1="22" x2="16" y2="22" transform="translate(10 12) rotate(-8 13 17)" />
        </G>
        <G opacity=".065" stroke="#fff" strokeWidth=".9" fill="none">
          <Path d={PAGE} transform="translate(54 54) rotate(7 13 17)" />
          <Path d="M18 0v8h8" transform="translate(54 54) rotate(7 13 17)" />
          <Line x1="6" y1="16" x2="20" y2="16" transform="translate(54 54) rotate(7 13 17)" />
          <Line x1="6" y1="22" x2="16" y2="22" transform="translate(54 54) rotate(7 13 17)" />
        </G>
      </Pattern>
    </Defs>
    <Rect width="390" height="844" fill="url(#rpap)" />
    <Path d="M0 790C60 764 120 764 190 782S320 804 390 774V844H0z" fill="#8ea8ff" opacity=".1" />
    <Path d="M0 816C80 796 150 800 220 812S330 826 390 806V844H0z" fill="#b794ff" opacity=".1" />
  </Svg>
);

// Little stars that fade in and out, each at its own pace, so the page feels alive without moving anything that matters.
const STARS: [number, number, number, number, number][] = [[88, 9, 5, 3600, 0], [8, 22, 4, 4300, 900], [92, 46, 5, 3900, 1700], [12, 58, 6, 4700, 400], [78, 70, 4, 3500, 2300], [46, 17, 4, 5000, 1300], [30, 90, 5, 4200, 600], [64, 84, 5, 3800, 2000]];
function Star({ x, y, s, ms, delay }: { x: number; y: number; s: number; ms: number; delay: number }) {
  const a = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => {
    if (calm) return;
    const l = Animated.loop(Animated.sequence([Animated.delay(delay), Animated.timing(a, { toValue: 1, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(a, { toValue: 0, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start(); return () => l.stop();
  }, [a, ms, delay, calm]);
  if (calm) return null;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x + '%', top: y + '%', width: s * 2, height: s * 2, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.7] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.15] }) }] }}>
      <View style={{ position: 'absolute', left: s - 0.75, top: 0, width: 1.5, height: s * 2, borderRadius: 1, backgroundColor: '#fff' }} />
      <View style={{ position: 'absolute', top: s - 0.75, left: 0, height: 1.5, width: s * 2, borderRadius: 1, backgroundColor: '#fff' }} />
    </Animated.View>
  );
}
export const RecordBg = () => (
  <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
    <Back />
    {STARS.map(([x, y, s, ms, d], i) => <Star key={i} x={x} y={y} s={s} ms={ms} delay={d} />)}
  </View>
);
