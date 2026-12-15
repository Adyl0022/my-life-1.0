import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Line, Rect, Circle, Text as SvgText } from 'react-native-svg';
import { Text } from '../Txt';

// The line chart of "If I slip": what you owe each month if you keep paying (blue) and if you skip (pink).
// The pink band is the skipped months. Drawn with react-native-svg, which the app already uses.

export const BLUE = '#7c9cff', PINK = '#ff8fab';
const H = 170, L = 38, R = 10, T = 10, B = 26;
const short = (v: number) => (v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : String(Math.round(v)));

export function SlipChart({ plan, slip, skip }: { plan: number[]; slip: number[]; skip: number }) {
  const [w, setW] = useState(280);
  const N = Math.max(plan.length - 1, slip.length - 1, 6);
  const top = Math.max(...plan, ...slip, 1) * 1.08;
  const cw = w - L - R, ch = H - T - B;
  const X = (i: number) => L + (i / N) * cw;
  const Y = (v: number) => T + ch - (v / top) * ch;
  const line = (a: number[]) => a.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
  const step = N > 24 ? 6 : N > 12 ? 3 : 2;
  const ticks: number[] = []; for (let m = 0; m <= N; m += step) ticks.push(m);
  const endA = plan.length - 1, endB = slip.length - 1;
  return (
    <View onLayout={(e) => setW(Math.max(200, Math.round(e.nativeEvent.layout.width)))}>
      <Svg width={w} height={H} accessibilityLabel="Chart of what you owe each month, if you keep paying and if you skip">
        {[0, 1, 2, 3].map((k) => { const v = (top * k) / 3; return (
          <React.Fragment key={k}>
            <Line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,.12)" strokeWidth={0.7} />
            <SvgText x={L - 6} y={Y(v) + 4} fontSize={10.5} fill="rgba(255,255,255,.6)" textAnchor="end">{short(v)}</SvgText>
          </React.Fragment>
        ); })}
        {ticks.map((m) => <SvgText key={m} x={X(m)} y={H - 8} fontSize={10.5} fill="rgba(255,255,255,.6)" textAnchor="middle">{m}</SvgText>)}
        <Rect x={X(0)} y={T} width={Math.max(0, X(Math.min(skip, N)) - X(0))} height={ch} fill={PINK} opacity={0.1} />
        <Path d={line(slip) + 'L' + X(endB) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z'} fill={PINK} opacity={0.14} />
        <Path d={line(plan)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={line(slip)} fill="none" stroke={PINK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={X(endB)} cy={Y(slip[endB] || 0)} r={4} fill={PINK} />
        <Circle cx={X(endA)} cy={Y(plan[endA] || 0)} r={4} fill={BLUE} />
      </Svg>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 3, borderRadius: 2, backgroundColor: BLUE }} /><Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12 }}>Keep paying</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 3, borderRadius: 2, backgroundColor: PINK }} /><Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12 }}>If you skip</Text></View>
      </View>
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 6 }}>Months from now</Text>
    </View>
  );
}
