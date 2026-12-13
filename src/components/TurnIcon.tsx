import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** A turn arrow drawn as a line icon (so it looks the same on every phone and sits level with the words, unlike the ↺ ↻ letters).
 *  dir 'left' turns anti-clockwise, 'right' clockwise. */
export function TurnIcon({ dir, size = 18, color = '#fff' }: { dir: 'left' | 'right'; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={dir === 'right' ? 'M4.05 11a8 8 0 1 1 .5 4M4 20v-5h5' : 'M19.95 11a8 8 0 1 0 -.5 4M20 20v-5h-5'} stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
