import React from 'react';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle, Path, Text as SvgText, ClipPath, G, Ellipse } from 'react-native-svg';
import { logoById, libId } from '../lib/cardLogos';

/** A built-in logo badge, drawn from the id stored on the card ("lib:<id>"). Flat: no shadow, so it sits on a card, not above it. */
export function CardLogo({ value, size = 40 }: { value: string; size?: number }) {
  const lg = logoById(libId(value));
  if (!lg) return null;
  const k = 'cl' + lg.id.replace(/[^a-z0-9]/g, '');
  const n = lg.m.length; const fs = n <= 3 ? 15 : n === 4 ? 12 : n === 5 ? 10 : n === 6 ? 8.8 : 7.4;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel={lg.n}>
      <Defs>
        <LinearGradient id={k + 'g'} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={lg.a} /><Stop offset="1" stopColor={lg.b} /></LinearGradient>
        <LinearGradient id={k + 's'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.5} /><Stop offset="0.55" stopColor="#fff" stopOpacity={0} /></LinearGradient>
        <ClipPath id={k + 'c'}><Rect x={1} y={1} width={46} height={46} rx={14} /></ClipPath>
      </Defs>
      <Rect x={1} y={1} width={46} height={46} rx={14} fill={`url(#${k}g)`} />
      <G clipPath={`url(#${k}c)`}>
        {[8, 14, 20, 26, 32].map((r) => <Circle key={r} cx={38} cy={10} r={r} fill="none" stroke="#fff" strokeOpacity={0.1} strokeWidth={0.8} />)}
        <Ellipse cx={18} cy={2} rx={30} ry={16} fill={`url(#${k}s)`} />
      </G>
      <Rect x={1.6} y={1.6} width={44.8} height={44.8} rx={13.4} fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.1} />
      <Path d="M12 38.5h24" stroke={lg.l} strokeOpacity={0.9} strokeWidth={2} strokeLinecap="round" />
      <SvgText x={24} y={28} textAnchor="middle" fontWeight="800" fontSize={fs} letterSpacing={0.3} fill={lg.t}>{lg.m}</SvgText>
    </Svg>
  );
}
