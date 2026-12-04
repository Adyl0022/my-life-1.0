import React, { useMemo } from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect, G, Ellipse } from 'react-native-svg';

// Fine patterns for the cards in the wallet, like the printed patterns on real cards. Every look has its own one.
// They are drawn in a 340 x 214 box and scale to any card size. Lines only, so the text on the card stays easy to read.
const W = 340, H = 214;
export const PATTERNS = ['guilloche', 'waves', 'lines', 'rings', 'rays', 'dots', 'mesh', 'arcs', 'weave', 'lattice', 'brushed'] as const;
export type PatternId = (typeof PATTERNS)[number];

function build(id: string, c: string): React.ReactNode[] {
  const o: React.ReactNode[] = []; let k = 0; const key = () => 'p' + k++;
  switch (id) {
    case 'guilloche': {
      for (const [cx, cy, rx, ry, n, op] of [[270, 60, 110, 38, 30, 0.16], [270, 60, 74, 26, 22, 0.14]] as number[][]) for (let i = 0; i < n; i++) o.push(<Ellipse key={key()} cx={cx} cy={cy} rx={rx} ry={ry} rotation={(i * 180) / n} origin={cx + ',' + cy} fill="none" stroke={c} strokeOpacity={op} strokeWidth={0.7} />);
      for (let r = 8; r < 34; r += 4) o.push(<Circle key={key()} cx={270} cy={60} r={r} fill="none" stroke={c} strokeOpacity={0.2} strokeWidth={0.6} />);
      break;
    }
    case 'waves': {
      for (let i = 0; i < 22; i++) { const y = 70 + i * 8, ph = i * 0.3; const pts: string[] = []; for (let x = -10; x <= 350; x += 10) pts.push(x + ',' + (y + 9 * Math.sin((x / 90) * Math.PI + ph)).toFixed(1)); o.push(<Polyline key={key()} points={pts.join(' ')} fill="none" stroke={c} strokeOpacity={0.12 + (i % 3) * 0.03} strokeWidth={0.8} />); }
      break;
    }
    case 'lines': {
      for (let x = -H; x < W; x += 8) o.push(<Line key={key()} x1={x} y1={H} x2={x + H} y2={0} stroke={c} strokeOpacity={0.12} strokeWidth={0.8} />);
      break;
    }
    case 'rings': {
      for (let r = 14; r < 330; r += 12) o.push(<Circle key={key()} cx={0} cy={H} r={r} fill="none" stroke={c} strokeOpacity={r % 36 === 14 ? 0.22 : 0.12} strokeWidth={0.8} />);
      break;
    }
    case 'rays': {
      for (let a = 100; a <= 260; a += 5) { const r = (a * Math.PI) / 180; o.push(<Line key={key()} x1={W} y1={H} x2={W + 420 * Math.cos(r)} y2={H + 420 * Math.sin(r)} stroke={c} strokeOpacity={0.13} strokeWidth={0.8} />); }
      for (let r = 40; r < 160; r += 40) o.push(<Circle key={key()} cx={W} cy={H} r={r} fill="none" stroke={c} strokeOpacity={0.14} strokeWidth={0.8} />);
      break;
    }
    case 'dots': {
      for (let y = 8; y < H; y += 13) for (let x = 8; x < W; x += 13) { const f = Math.min(1, Math.max(0.1, (x / W + (1 - y / H)) / 1.6)); o.push(<Circle key={key()} cx={x} cy={y} r={0.6 + f * 1.7} fill={c} fillOpacity={0.09 + f * 0.14} />); }
      break;
    }
    case 'mesh': {
      let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const pts: { x: number; y: number }[][] = []; const S = 34;
      for (let r = 0; r < 8; r++) { pts.push([]); for (let q = 0; q < 12; q++) pts[r].push({ x: q * S + (r % 2 ? S / 2 : 0) + (rnd() - 0.5) * 12 - 10, y: r * S * 0.87 + (rnd() - 0.5) * 12 - 4 }); }
      for (let r = 0; r < 8; r++) for (let q = 0; q < 12; q++) { const a = pts[r][q]; [[0, 1], [1, 0], [1, r % 2 ? 1 : -1]].forEach(([dr, dq]) => { const b = pts[r + dr] && pts[r + dr][q + dq]; if (b) o.push(<Line key={key()} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} strokeOpacity={0.15} strokeWidth={0.7} />); }); o.push(<Circle key={key()} cx={a.x} cy={a.y} r={1.2} fill={c} fillOpacity={0.25} />); }
      break;
    }
    case 'arcs': {
      for (let i = 0; i < 16; i++) o.push(<Circle key={key()} cx={90 + i * 15} cy={H + 30 - i * 3} r={120 + i * 5} fill="none" stroke={c} strokeOpacity={0.1 + (i % 4) * 0.03} strokeWidth={0.8} />);
      break;
    }
    case 'weave': {
      for (let y = 0; y < H; y += 7) for (let x = (y / 7) % 2 ? 0 : 7; x < W; x += 14) o.push(<Path key={key()} d={`M${x} ${y + 3.5}l3.5 -3.5l3.5 3.5l-3.5 3.5z`} fill="none" stroke={c} strokeOpacity={0.14} strokeWidth={0.6} />);
      break;
    }
    case 'lattice': {
      o.push(<Rect key={key()} x={9} y={9} width={W - 18} height={H - 18} rx={14} fill="none" stroke={c} strokeOpacity={0.25} strokeWidth={0.9} />);
      for (let x = -H; x < W; x += 12) { o.push(<Line key={key()} x1={x} y1={H} x2={x + H} y2={0} stroke={c} strokeOpacity={0.1} strokeWidth={0.7} />); o.push(<Line key={key()} x1={x} y1={0} x2={x + H} y2={H} stroke={c} strokeOpacity={0.1} strokeWidth={0.7} />); }
      break;
    }
    case 'brushed': {
      for (let y = 2; y < H; y += 3) o.push(<Line key={key()} x1={0} y1={y} x2={W} y2={y} stroke={c} strokeOpacity={0.05 + ((y * 7) % 11) / 110} strokeWidth={0.7} />);
      break;
    }
  }
  return o;
}

/** A card pattern that fills its parent. ink is the line colour (white on dark cards, dark on light cards). */
export function CardPattern({ id, ink }: { id: string; ink: string }) {
  const nodes = useMemo(() => build(id, ink), [id, ink]);
  return (
    <Svg pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <G>{nodes}</G>
    </Svg>
  );
}
