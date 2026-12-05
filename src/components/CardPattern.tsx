import React, { useMemo, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Line, Rect, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

// Fine patterns for the cards in the wallet, like the printed patterns on real cards. Every look has its own one.
// They are drawn in a 340 x 214 box and scale to any card size. Lines only, so the text on the card stays easy to read.
const W = 340, H = 214;
export const PATTERNS = ['guilloche', 'waves', 'lines', 'rings', 'rays', 'dots', 'mesh', 'arcs', 'weave', 'lattice', 'brushed', 'chevron', 'hex', 'stripes', 'topo', 'grid', 'sunburst', 'scales', 'circuit', 'cross', 'bubbles'] as const;
export type PatternId = (typeof PATTERNS)[number];

// Real cards are clean: one rich colour, a soft light on it, and at most one quiet finish. So every look now uses one of four calm finishes:
// sheen (a soft diagonal band of light, like satin), glow (a soft round light), orbit (two big faint circles) and brushed (very fine metal lines).
type Finish = 'sheen' | 'glow' | 'orbit' | 'brushed';
const FINISH: Record<string, Finish> = {
  brushed: 'brushed',
  weave: 'sheen', hex: 'sheen', grid: 'sheen', cross: 'sheen', lines: 'sheen', stripes: 'sheen', chevron: 'sheen',
  waves: 'orbit', arcs: 'orbit', rings: 'orbit', topo: 'orbit', guilloche: 'orbit',
  dots: 'glow', bubbles: 'glow', scales: 'glow', mesh: 'glow', circuit: 'glow', lattice: 'glow', sunburst: 'glow', rays: 'glow',
};

/** A card finish that fills its parent. ink is the light colour (white on dark cards, dark on light cards). */
export function CardPattern({ id, ink }: { id: string; ink: string }) {
  const f: Finish = FINISH[id] || 'glow'; const dark = ink !== '#ffffff';
  const hi = dark ? '#ffffff' : '#ffffff'; const a = dark ? 0.5 : 0.16; const uid = 'f' + f;
  const lines = useMemo(() => { const o: React.ReactNode[] = []; if (f === 'brushed') for (let y = 2; y < H; y += 3) o.push(<Line key={y} x1={0} y1={y} x2={W} y2={y} stroke={ink} strokeOpacity={y % 9 === 2 ? 0.07 : 0.035} strokeWidth={1} />); return o; }, [f, ink]);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.timing(fade, { toValue: 1, duration: 2200, delay: 350, easing: Easing.inOut(Easing.sin), useNativeDriver: true }); a.start(); return () => a.stop(); }, []);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: fade }}>
    <Svg pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <Defs>
        <LinearGradient id={uid + 's'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={hi} stopOpacity={0} />
          <Stop offset="0.42" stopColor={hi} stopOpacity={0} />
          <Stop offset="0.55" stopColor={hi} stopOpacity={a * 0.38} />
          <Stop offset="0.68" stopColor={hi} stopOpacity={0} />
          <Stop offset="1" stopColor={hi} stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id={uid + 'g'} cx="0.85" cy="0.1" rx="0.75" ry="0.9" fx="0.85" fy="0.1">
          <Stop offset="0" stopColor={hi} stopOpacity={a * 0.5} />
          <Stop offset="1" stopColor={hi} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {f === 'sheen' ? <Rect x={0} y={0} width={W} height={H} fill={'url(#' + uid + 's)'} /> : null}
      {f === 'glow' ? <Rect x={0} y={0} width={W} height={H} fill={'url(#' + uid + 'g)'} /> : null}
      {f === 'orbit' ? (<><Rect x={0} y={0} width={W} height={H} fill={'url(#' + uid + 'g)'} /><Circle cx={300} cy={20} r={120} fill="none" stroke={ink} strokeOpacity={0.1} strokeWidth={1} /><Circle cx={300} cy={20} r={80} fill="none" stroke={ink} strokeOpacity={0.1} strokeWidth={1} /></>) : null}
      {f === 'brushed' ? (<><Rect x={0} y={0} width={W} height={H} fill={'url(#' + uid + 's)'} />{lines}</>) : null}
    </Svg>
    </Animated.View>
  );
}
