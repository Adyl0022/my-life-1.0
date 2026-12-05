import React from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

/** Drawn icons for the PDF tools. Each one shows what the tool does to a page. */
const S = '#fff';
const page = (x: number, y: number, w: number, h: number, o = 1) => <Rect x={x} y={y} width={w} height={h} rx={2.5} fill="rgba(255,255,255,.22)" stroke={S} strokeWidth={1.8} opacity={o} />;
const lines = (x: number, y: number, w: number, n = 3) => Array.from({ length: n }, (_, i) => <Line key={i} x1={x} y1={y + i * 4} x2={x + (i === n - 1 ? w * 0.6 : w)} y2={y + i * 4} stroke={S} strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />);
const arrow = (x1: number, y1: number, x2: number, y2: number, h: [number, number, number, number]) => (<G stroke={S} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none"><Line x1={x1} y1={y1} x2={x2} y2={y2} /><Path d={`M${h[0]} ${h[1]} L${x2} ${y2} L${h[2]} ${h[3]}`} /></G>);

export function PdfIcon({ k, size = 30 }: { k: string; size?: number }) {
  let g: React.ReactNode = null;
  if (k === 'merge') g = (<>{page(3, 4, 12, 15)}{page(3, 13, 12, 15)}{arrow(17, 16, 22, 16, [19.5, 13.5, 19.5, 18.5])}{page(22, 6, 8, 20)}{lines(24, 11, 4, 3)}</>);
  else if (k === 'extract') g = (<>{page(4, 4, 16, 22)}{lines(7, 10, 10, 4)}{arrow(18, 20, 28, 9, [28, 14, 23, 9])}</>);
  else if (k === 'remove') g = (<>{page(5, 4, 17, 23)}{lines(8, 10, 11, 3)}<Circle cx={23} cy={22} r={7} fill="#ff4d6d" stroke={S} strokeWidth={1.8} /><Line x1={19.5} y1={22} x2={26.5} y2={22} stroke={S} strokeWidth={2.2} strokeLinecap="round" /></>);
  else if (k === 'rotate') g = (<>{page(9, 9, 14, 14)}{lines(12, 14, 8, 2)}<Path d="M26.5 11 A11.5 11.5 0 1 0 27.5 19" fill="none" stroke={S} strokeWidth={2} strokeLinecap="round" /><Path d="M27 5.5 L26.5 11 L21 10" fill="none" stroke={S} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></>);
  else if (k === 'compress') g = (<>{page(7, 12, 18, 8)}{arrow(16, 2, 16, 10, [12.5, 6.5, 19.5, 6.5])}{arrow(16, 30, 16, 22, [12.5, 25.5, 19.5, 25.5])}</>);
  else if (k === 'pics') g = (<><Rect x={3} y={6} width={26} height={20} rx={3.5} fill="rgba(255,255,255,.22)" stroke={S} strokeWidth={1.8} /><Circle cx={11} cy={13} r={2.6} fill="#ffe27a" /><Path d="M4 23 L12 16 L18 21 L22 17 L28 23" fill="none" stroke={S} strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round" /></>);
  else if (k === 'toword') g = (<>{page(3, 4, 14, 18)}{lines(6, 10, 8, 3)}{arrow(14, 26, 20, 26, [17.5, 23.5, 17.5, 28.5])}<Rect x={18} y={6} width={12} height={20} rx={2.5} fill="#2b6fe0" stroke={S} strokeWidth={1.8} /><Path d="M20.5 12 L22 20 L24 14 L26 20 L27.5 12" fill="none" stroke={S} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></>);
  else if (k === 'toexcel') g = (<>{page(3, 4, 14, 18)}{lines(6, 10, 8, 3)}{arrow(14, 26, 20, 26, [17.5, 23.5, 17.5, 28.5])}<Rect x={18} y={6} width={12} height={20} rx={2.5} fill="#1f9d55" stroke={S} strokeWidth={1.8} /><Path d="M21 12 L27 20 M27 12 L21 20" fill="none" stroke={S} strokeWidth={1.8} strokeLinecap="round" /></>);
  else if (k === 'toppt') g = (<>{page(3, 4, 14, 18)}{lines(6, 10, 8, 3)}{arrow(14, 26, 20, 26, [17.5, 23.5, 17.5, 28.5])}<Rect x={18} y={6} width={12} height={20} rx={2.5} fill="#e8541a" stroke={S} strokeWidth={1.8} /><Path d="M22 21 V11 H25.5 A2.8 2.8 0 0 1 25.5 16.6 H22" fill="none" stroke={S} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></>);
  else if (k === 'topics') g = (<>{page(3, 4, 14, 18)}{lines(6, 10, 8, 3)}{arrow(14, 26, 20, 26, [17.5, 23.5, 17.5, 28.5])}<Rect x={18} y={6} width={12} height={20} rx={2.5} fill="#7a4dd8" stroke={S} strokeWidth={1.8} /><Circle cx={22} cy={12} r={1.8} fill="#ffe27a" /><Path d="M19 23 L23 17 L26 21 L28 19 L30 23" fill="none" stroke={S} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></>);
  else if (k === 'ocr') g = (<>{page(4, 3, 18, 24)}{lines(8, 8, 10, 3)}<Circle cx={21} cy={20} r={5.2} fill="rgba(255,255,255,.18)" stroke={S} strokeWidth={2} /><Line x1={25} y1={24} x2={29} y2={28} stroke={S} strokeWidth={2.4} strokeLinecap="round" /><Path d="M18.8 20.2 H23.2" stroke="#ffe27a" strokeWidth={1.6} strokeLinecap="round" /></>);
  else if (k === 'words') g = (<>{page(5, 3, 17, 24)}<Path d="M9 9 H18 M13.5 9 V19" stroke={S} strokeWidth={2.2} strokeLinecap="round" fill="none" />{lines(9, 22, 9, 1)}<Path d="M25 14 L26.2 17.3 L29.5 18.5 L26.2 19.7 L25 23 L23.8 19.7 L20.5 18.5 L23.8 17.3 Z" fill="#ffe27a" stroke="#ffe27a" strokeWidth={0.8} strokeLinejoin="round" /></>);
  else if (k === 'numbers') g = (<>{page(5, 3, 18, 25)}{lines(9, 8, 10, 3)}<Circle cx={23} cy={23} r={7} fill="#2f6bff" stroke={S} strokeWidth={1.8} /><Path d="M21.2 21.2 L23.4 19.8 V26" fill="none" stroke={S} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></>);
  else if (k === 'mark') g = (<>{page(5, 3, 20, 26)}<Path d="M15 8 C15 8 9 15 9 19 A6 6 0 0 0 21 19 C21 15 15 8 15 8 Z" fill="rgba(255,255,255,.85)" stroke={S} strokeWidth={1.4} strokeLinejoin="round" /></>);
  else if (k === 'crop') g = (<><Path d="M9 3 V23 H29" fill="none" stroke={S} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /><Path d="M3 9 H23 V29" fill="none" stroke={S} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /><Rect x={12} y={12} width={8} height={8} rx={1.5} fill="rgba(255,255,255,.3)" /></>);
  else if (k === 'sign') g = (<>{page(4, 4, 20, 24)}{lines(8, 9, 12, 2)}<Path d="M8 22 C10 15 12 15 13 20 S16 24 20 17" fill="none" stroke="#ffe27a" strokeWidth={2} strokeLinecap="round" /><Path d="M21 25 L28 13 L31 15 L24 27 L20.5 28 Z" fill={S} stroke={S} strokeWidth={0.8} strokeLinejoin="round" /></>);
  else if (k === 'info') g = (<><Circle cx={16} cy={16} r={12} fill="rgba(255,255,255,.22)" stroke={S} strokeWidth={1.9} /><Circle cx={16} cy={10.5} r={1.7} fill={S} /><Line x1={16} y1={14.5} x2={16} y2={23} stroke={S} strokeWidth={2.4} strokeLinecap="round" /></>);
  else if (k === 'split') g = (<>{page(5, 3, 22, 11)}{page(5, 18, 22, 11)}<Line x1={2} y1={16} x2={30} y2={16} stroke="#ffe27a" strokeWidth={2} strokeLinecap="round" strokeDasharray="3 3" /></>);
  else if (k === 'organize') g = (<>{page(3, 3, 17, 7)}{page(3, 12.5, 17, 7)}{page(3, 22, 17, 7)}{arrow(26, 8, 26, 26, [23, 11, 29, 11])}{arrow(26, 26, 26, 8, [23, 23, 29, 23])}</>);
  else if (k === 'form') g = (<>{page(5, 3, 22, 26)}<Rect x={9} y={8} width={6} height={6} rx={1.4} fill="none" stroke={S} strokeWidth={1.6} /><Path d="M10.2 11 L11.8 12.6 L14 9.6" fill="none" stroke="#ffe27a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /><Line x1={18} y1={11} x2={23} y2={11} stroke={S} strokeWidth={1.6} strokeLinecap="round" /><Rect x={9} y={18} width={14} height={6} rx={1.6} fill="rgba(255,255,255,.25)" stroke={S} strokeWidth={1.5} /></>);
  else if (k === 'size') g = (<><Rect x={2.5} y={2.5} width={27} height={27} rx={3} fill="none" stroke={S} strokeWidth={1.6} strokeDasharray="3 3" />{page(9, 7, 14, 18)}{lines(12, 12, 8, 3)}</>);
  else if (k === 'headfoot') g = (<>{page(5, 3, 22, 26)}<Rect x={8.5} y={6.5} width={15} height={3.2} rx={1.2} fill="#ffe27a" />{lines(9, 13, 14, 3)}<Rect x={8.5} y={23} width={15} height={3.2} rx={1.2} fill="#ffe27a" /></>);
  else if (k === 'lock') g = (<><Path d="M10 14 V10 A6 6 0 0 1 22 10 V14" fill="none" stroke={S} strokeWidth={2.2} strokeLinecap="round" /><Rect x={6} y={14} width={20} height={14} rx={3} fill="rgba(255,255,255,.28)" stroke={S} strokeWidth={1.9} /><Circle cx={16} cy={20} r={2} fill={S} /><Line x1={16} y1={21} x2={16} y2={24.5} stroke={S} strokeWidth={1.8} strokeLinecap="round" /></>);
  else if (k === 'unlock') g = (<><Path d="M10 14 V10 A6 6 0 0 1 21.5 8" fill="none" stroke={S} strokeWidth={2.2} strokeLinecap="round" /><Rect x={6} y={14} width={20} height={14} rx={3} fill="rgba(255,255,255,.28)" stroke={S} strokeWidth={1.9} /><Circle cx={16} cy={20} r={2} fill="#ffe27a" /><Line x1={16} y1={21} x2={16} y2={24.5} stroke="#ffe27a" strokeWidth={1.8} strokeLinecap="round" /></>);
  else if (k === 'zip') g = (<>{page(6, 3, 20, 26)}<Path d="M16 3 V8 M14.5 8 H17.5 M14.5 11 H17.5 M16 8 V13 M14.5 13 H17.5 M14.5 16 H17.5" fill="none" stroke="#ffe27a" strokeWidth={1.6} strokeLinecap="round" /><Rect x={13.5} y={18} width={5} height={7} rx={1.5} fill="#ffe27a" /></>);
  else if (k === 'hide') g = (<>{page(5, 3, 22, 26)}{lines(9, 8, 14, 2)}<Rect x={9} y={15} width={14} height={4} rx={1} fill="#0b0f1f" stroke={S} strokeWidth={1.2} /><Rect x={9} y={21} width={9} height={4} rx={1} fill="#0b0f1f" stroke={S} strokeWidth={1.2} /></>);
  else if (k === 'card') g = (<><Rect x={2.5} y={6.5} width={27} height={19} rx={3.5} fill="rgba(255,255,255,.22)" stroke={S} strokeWidth={1.8} /><Circle cx={10.5} cy={13.5} r={2.8} fill="#ffe27a" /><Path d="M6 22 C6.6 18.6 14.4 18.6 15 22" fill="none" stroke={S} strokeWidth={1.8} strokeLinecap="round" /><Line x1={19} y1={12.5} x2={26} y2={12.5} stroke={S} strokeWidth={1.8} strokeLinecap="round" /><Line x1={19} y1={17} x2={24} y2={17} stroke={S} strokeWidth={1.8} strokeLinecap="round" /></>);
  else if (k === 'speak') g = (<><Path d="M5 12 H10 L17 6.5 V25.5 L10 20 H5 Z" fill="rgba(255,255,255,.28)" stroke={S} strokeWidth={1.8} strokeLinejoin="round" /><Path d="M21 11.5 Q24 16 21 20.5" fill="none" stroke={S} strokeWidth={2} strokeLinecap="round" /><Path d="M24.5 8 Q30 16 24.5 24" fill="none" stroke={S} strokeWidth={2} strokeLinecap="round" /></>);
  else if (k === 'export') g = (<>{page(4, 3, 18, 24)}{lines(8, 9, 10, 3)}{arrow(16, 22, 28, 22, [24.5, 18.5, 24.5, 25.5])}</>);
  return <Svg width={size} height={size} viewBox="0 0 32 32">{g}</Svg>;
}

/** The usual warning sign: a rounded amber triangle with an exclamation mark. */
export function WarnIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.2 L22 20.2 Q22.6 21.4 21.2 21.4 H2.8 Q1.4 21.4 2 20.2 Z" fill="#ffb84d" stroke="#ffb84d" strokeWidth={1.6} strokeLinejoin="round" />
      <Line x1={12} y1={9.2} x2={12} y2={14.6} stroke="#3a2200" strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx={12} cy={17.6} r={1.25} fill="#3a2200" />
    </Svg>
  );
}

export function ErrIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10.5} fill="#ff5c7a" />
      <Line x1={12} y1={6.6} x2={12} y2={13} stroke="#fff" strokeWidth={2.3} strokeLinecap="round" />
      <Circle cx={12} cy={16.8} r={1.3} fill="#fff" />
    </Svg>
  );
}

/** A notice in the usual style: severity icon on the first line, a short bold title, one line of detail, a colour bar on the left. */
export function Notice({ kind = 'warn', title, text }: { kind?: 'warn' | 'error'; title: string; text?: string }) {
  const c = kind === 'error' ? '#ff5c7a' : '#ffb84d'; const tx = kind === 'error' ? '#ffc2cd' : '#ffe0ad';
  return (
    <View style={{ marginTop: 12, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: c + '55', backgroundColor: c + '1f', flexDirection: 'row' }}>
      <View style={{ width: 4, backgroundColor: c }} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 13, paddingHorizontal: 14 }}>
        {kind === 'error' ? <ErrIcon size={20} /> : <WarnIcon size={20} />}
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', lineHeight: 20 }}>{title}</Text>
          {text ? <Text style={{ color: tx, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>{text}</Text> : null}
        </View>
      </View>
    </View>
  );
}
