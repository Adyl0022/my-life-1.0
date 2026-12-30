import React from 'react';
import Svg, { Path } from 'react-native-svg';

// The back arrow, drawn so it sits in the exact middle of its button. A text arrow sits higher or lower depending on the phone's font.
export function BackIcon({ c = '#fff', s = 20 }: { c?: string; s?: number }) {
  return <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round"><Path d="M15.5 5l-7 7 7 7" /></Svg>;
}
