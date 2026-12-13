import React, { useState } from 'react';
import { View, Text as RNText, StyleProp, ViewStyle, TextStyle } from 'react-native';

/** One line of text that shrinks to fit the width it is given (never below min), the same on every phone and on the web preview. */
export function Fit({ t, size, min = 10, weight, color, align, box, panel }: { t: string; size: number; min?: number; weight?: TextStyle['fontWeight']; color?: string; align?: 'left' | 'right' | 'center'; box?: StyleProp<ViewStyle>; panel?: boolean }) {
  const [w, setW] = useState(0);
  const fs = w > 0 ? Math.max(min, Math.min(size, (w - 1) / ((/[a-z]/.test(t) ? 0.68 : 0.8) * Math.max(1, t.length)))) : size;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={box}>
      <RNText allowFontScaling={false} numberOfLines={1} style={{ color: color || '#fff', fontSize: Math.round(fs * 10) / 10, fontWeight: weight, textAlign: align }}>{t}</RNText>
    </View>
  );
}
