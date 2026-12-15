import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Line, Rect, Circle, Text as SvgText } from 'react-native-svg';
import { Text } from '../Txt';
import { useScrub } from './useScrub';

// The line chart of "If I slip": the plan (blue) and what happens if you slip (pink). The pink band is the days, months or years you slip.
// Drawn with react-native-svg, which the app already uses. With onSkip it can be dragged: move the white dot along the chart to change how long you slip.

export const BLUE = '#7c9cff', PINK = '#ff8fab';
const H = 176, L = 38, R = 12, B = 26;
const short = (v: number) => (v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : String(Math.round(v)));

type Props = {
  plan: number[]; slip: number[]; skip: number;
  unit?: string; a?: string; b?: string; label?: string; fmt?: (v: number) => string;
  // Drag support. skip is in chart steps; scale = how many of your own units one step is (for example 30.4 days a month).
  onSkip?: (v: number) => void; min?: number; max?: number; scale?: number; tag?: (v: number) => string;
};

// unit = what the x axis counts; a and b = the two legend names; fmt = how a y value is written. All default to the money chart.
export function SlipChart({ plan, slip, skip, unit = 'Months from now', a = 'Keep paying', b = 'If you skip', label = 'Chart of what you owe each month, if you keep paying and if you skip', fmt = short, onSkip, min = 1, max = 12, scale = 1, tag }: Props) {
  const [w, setW] = useState(280);
  const can = !!onSkip; const T = can ? 34 : 12;
  const N0 = Math.max(plan.length - 1, slip.length - 1, 6, Math.ceil(max / scale));
  const top0 = Math.max(...plan, ...slip, 1) * 1.08;
  // While the dot is dragged the axes only grow, never shrink, so the chart does not jump about under the finger.
  const hold = useRef<{ N: number; top: number } | null>(null);
  const N = hold.current ? Math.max(hold.current.N, N0) : N0;
  const top = hold.current ? Math.max(hold.current.top, top0) : top0;
  const cw = w - L - R, ch = H - T - B;
  const X = (i: number) => L + (i / N) * cw;
  const Y = (v: number) => T + ch - (v / top) * ch;
  const line = (arr: number[]) => arr.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('');
  const step = N > 24 ? 6 : N > 12 ? 3 : 2;
  const ticks: number[] = []; for (let m = 0; m <= N; m += step) ticks.push(m);
  const endA = plan.length - 1, endB = slip.length - 1;

  const scrub = useScrub({ value: skip * scale, min, max, onChange: onSkip, px: (v) => L + (v / scale / N) * (w - L - R), val: (x) => ((x - L) / (w - L - R)) * N * scale });
  const pan = scrub.pan; const shownVal = scrub.shown;
  hold.current = scrub.dragging ? { N, top } : null;
  const sx = Math.min(N, Math.max(0, shownVal / scale));
  const text = tag ? tag(shownVal) : String(shownVal);
  const tw = Math.max(54, text.length * 7 + 18);
  const tx = Math.min(w - R - tw, Math.max(L, X(sx) - tw / 2));
  return (
    <View onLayout={(e) => setW(Math.max(200, Math.round(e.nativeEvent.layout.width)))}>
      <View {...(can ? pan.panHandlers : {})} accessibilityRole={can ? 'adjustable' : undefined} accessibilityLabel={label} accessibilityValue={can ? { min, max, now: shownVal } : undefined} style={{ height: H, cursor: can ? ('ew-resize' as any) : undefined }}>
        <Svg width={w} height={H} pointerEvents="none">
          {[0, 1, 2, 3].map((k) => { const v = (top * k) / 3; return (
            <React.Fragment key={k}>
              <Line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,.12)" strokeWidth={0.7} />
              <SvgText x={L - 6} y={Y(v) + 4} fontSize={11} fill="rgba(255,255,255,.6)" textAnchor="end">{fmt(v)}</SvgText>
            </React.Fragment>
          ); })}
          {ticks.map((m) => <SvgText key={m} x={X(m)} y={H - 8} fontSize={11} fill="rgba(255,255,255,.6)" textAnchor="middle">{m}</SvgText>)}
          <Rect x={X(0)} y={T} width={Math.max(0, X(Math.min(sx, N)) - X(0))} height={ch} fill={PINK} opacity={0.12} />
          <Path d={line(slip) + 'L' + X(endB) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z'} fill={PINK} opacity={0.12} />
          <Path d={line(plan)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          <Path d={line(slip)} fill="none" stroke={PINK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={X(endB)} cy={Y(slip[endB] || 0)} r={3.5} fill={PINK} />
          <Circle cx={X(endA)} cy={Y(plan[endA] || 0)} r={3.5} fill={BLUE} />
          {can ? (<>
            <Line x1={X(sx)} x2={X(sx)} y1={T} y2={T + ch} stroke="#fff" strokeWidth={1.5} />
            <Rect x={tx} y={4} width={tw} height={22} rx={11} fill="#fff" />
            <SvgText x={tx + tw / 2} y={19} fontSize={12} fontWeight="700" fill="#2a1747" textAnchor="middle">{text}</SvgText>
            <Circle cx={X(sx)} cy={T + ch} r={10} fill="#fff" stroke={PINK} strokeWidth={3} />
          </>) : null}
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 3, borderRadius: 2, backgroundColor: BLUE }} /><Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12 }}>{a}</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 3, borderRadius: 2, backgroundColor: PINK }} /><Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12 }}>{b}</Text></View>
      </View>
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 6 }}>{unit}</Text>
      {can ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 4 }}>Drag the white dot along the chart.</Text> : null}
    </View>
  );
}
