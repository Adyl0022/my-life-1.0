import React from 'react';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, G } from 'react-native-svg';
import type { RwKey } from '../../lib/rewind';

// Small drawings for Finance Rewind: the line chart, the share gauge and the icon of each item. All plain SVG.
export const COL: Record<RwKey, string> = { income: '#52d1c4', spent: '#7f98e8', savings: '#6fcf9f', categories: '#e58fa6', commitments: '#d9a85b', accounts: '#a58fe0' };
export const GOOD = '#6fcf9f', WORSE = '#d9a85b';

export function hexA(h: string, a: number): string {
  const n = parseInt(h.slice(1), 16);
  return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

type P = [number, number];
export function smooth(p: P[]): string {
  let d = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ',' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ',' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ',' + c[1].toFixed(1);
  }
  return d;
}

/** The 6-month line. The dashed line marks the compared month. id must be unique on the screen (it names the gradient). */
export function LineChart({ id, h, prev, c, w, ht, pad = 6 }: { id: string; h: number[]; prev: number; c: string; w: number; ht: number; pad?: number }) {
  const all = h.concat([prev]); const mn = Math.min(...all), mx = Math.max(...all), rg = mx - mn || 1;
  const Y = (v: number) => (mx === mn ? ht / 2 : pad + (1 - (v - mn) / rg) * (ht - pad * 2));
  const pts: P[] = h.map((v, i) => [(i * (w - 8)) / Math.max(1, h.length - 1) + 4, Y(v)]);
  const ln = smooth(pts), last = pts[pts.length - 1], py = Y(prev);
  return (
    <Svg width="100%" height={ht} viewBox={'0 0 ' + w + ' ' + ht}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c} stopOpacity=".35" /><Stop offset="1" stopColor={c} stopOpacity="0" /></LinearGradient></Defs>
      {[0.25, 0.5, 0.75].map((g) => <Line key={g} x1="0" y1={ht * g} x2={w} y2={ht * g} stroke="#fff" strokeOpacity=".07" />)}
      <Line x1="0" y1={py} x2={w} y2={py} stroke={c} strokeOpacity=".5" strokeDasharray="3 3" />
      <Path d={ln + ' L' + last[0] + ',' + ht + ' L' + pts[0][0] + ',' + ht + ' Z'} fill={'url(#' + id + ')'} />
      <Path d={ln} fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
      <Circle cx={last[0]} cy={last[1]} r="4.2" fill={c} fillOpacity=".25" />
      <Circle cx={last[0]} cy={last[1]} r="2" fill="#fff" />
    </Svg>
  );
}

/** 270 degree gauge with fine ticks, a gradient arc and a glowing end. The number goes in the middle as normal text. */
export function Gauge({ share, c, size = 76 }: { share: number; c: string; size?: number }) {
  const cx = 38, cy = 38, r = 26, a0 = 135, sw = 270, sh = Math.max(0, Math.min(100, share)) / 100, a1 = a0 + sw * sh;
  const pt = (a: number, rr: number): P => { const t = (a * Math.PI) / 180; return [cx + rr * Math.cos(t), cy + rr * Math.sin(t)]; };
  const arc = (from: number, to: number) => { const p = pt(from, r), q = pt(to, r); return 'M' + p[0].toFixed(2) + ',' + p[1].toFixed(2) + ' A' + r + ',' + r + ' 0 ' + (to - from > 180 ? 1 : 0) + ' 1 ' + q[0].toFixed(2) + ',' + q[1].toFixed(2); };
  const k = pt(a1, r);
  return (
    <Svg width={size} height={size} viewBox="0 0 76 76">
      <Defs><LinearGradient id="rwg" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor={c} stopOpacity=".55" /><Stop offset="1" stopColor="#ffffff" /></LinearGradient></Defs>
      {Array.from({ length: 31 }, (_, i) => { const a = a0 + (sw * i) / 30, p = pt(a, r + 6), q = pt(a, r + (i % 5 === 0 ? 10 : 8.5)), lit = i / 30 <= sh; return <Line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={lit ? c : 'rgba(255,255,255,.2)'} strokeWidth="1" strokeLinecap="round" />; })}
      <Path d={arc(a0, a0 + sw)} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="5" strokeLinecap="round" />
      <Path d={arc(a0, Math.max(a1, a0 + 0.5))} fill="none" stroke="url(#rwg)" strokeWidth="5" strokeLinecap="round" />
      <Circle cx={k[0]} cy={k[1]} r="6" fill={c} fillOpacity=".3" /><Circle cx={k[0]} cy={k[1]} r="4" fill={c} fillOpacity=".5" /><Circle cx={k[0]} cy={k[1]} r="2.4" fill="#fff" />
    </Svg>
  );
}

const ICONS: Record<RwKey | 'left', string[]> = {
  left: ['M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3', 'M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20v-12H6.5A2.5 2.5 0 0 1 4 7.5z', 'M16.5 14h.01'],
  income: ['M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14'],
  spent: ['M7 17L17 7M9 7h8v8'],
  savings: ['M5 6v4.5c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 10.5V15c0 1.7 3.1 3 7 3s7-1.3 7-3v-4.5', 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z'],
  categories: ['M12 3.5v8.5h8.5', 'M20.5 12A8.5 8.5 0 1 1 12 3.5', 'M15.5 3.9A8.5 8.5 0 0 1 20.1 8.5H15.5z'],
  commitments: ['M6 5h12a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 18 21H6a2.5 2.5 0 0 1-2.5-2.5v-11A2.5 2.5 0 0 1 6 5z', 'M8 3v4M16 3v4M3.5 10h17M9 15.2l2.1 2.1 4-4.2'],
  accounts: ['M3.5 10L12 4.5l8.5 5.5M5.5 10v7.5M9.8 10v7.5M14.2 10v7.5M18.5 10v7.5M3.5 20h17'],
};
export function ItemIcon({ k, size = 24 }: { k: RwKey | 'left'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ICONS[k].map((d, i) => <Path key={i} d={d} />)}</G>
    </Svg>
  );
}
