import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Pressable } from './Press';

/** Small rounded button with a chevron, to move a row up or down. Dimmed when it cannot move. */
export function MoveBtn({ dir, on = true, onPress, label }: { dir: 'up' | 'down'; on?: boolean; onPress: () => void; label: string }) {
  const c = on ? '#ffffff' : 'rgba(255,255,255,.28)';
  return (
    <Pressable onPress={on ? onPress : () => {}} accessibilityLabel={label} hitSlop={4}>
      <View style={{ width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? 'rgba(142,168,255,.55)' : 'rgba(255,255,255,.12)', backgroundColor: on ? 'rgba(142,168,255,.18)' : 'rgba(255,255,255,.04)' }}>
        <Svg width={16} height={16} viewBox="0 0 16 16"><Path d={dir === 'up' ? 'M3.5 10 L8 5.5 L12.5 10' : 'M3.5 6 L8 10.5 L12.5 6'} stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
      </View>
    </Pressable>
  );
}
