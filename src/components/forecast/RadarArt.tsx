import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

// Forecast background pattern: rings that sweep out from the bottom-left corner, like looking ahead.
const RINGS = Array.from({ length: 22 }, (_, i) => i + 1);
const RAYS = Array.from({ length: 10 }, (_, i) => i * 10);
export const RadarArt = () => (
  <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
    {RINGS.map((i) => (
      <Circle key={'r' + i} cx={0} cy={844} r={i * 40} fill="none" stroke={i % 3 === 0 ? '#ffc46b' : '#fff'} strokeOpacity={i % 3 === 0 ? 0.17 : 0.07} strokeWidth={1} strokeDasharray={i % 2 ? '3 5' : undefined} />
    ))}
    {RAYS.map((a) => (
      <Path key={'a' + a} d={'M0 844L' + (1100 * Math.cos((a * Math.PI) / 180)).toFixed(0) + ' ' + (844 - 1100 * Math.sin((a * Math.PI) / 180)).toFixed(0)} stroke="#fff" strokeOpacity={0.04} strokeWidth={1} />
    ))}
  </Svg>
);
