import React from 'react';
import Svg, { Circle, Defs, G, Path, Pattern, Rect, Line } from 'react-native-svg';

// My Record background: stacked papers. A very faint tile of little pages (folded corner, two lines of text) in the same quiet style as the Finance and Planner pages,
// and, along the bottom, faint outlines of the things this page keeps: a card, a passport, a vehicle, a phone, a home and a key. Nothing moves and nothing is bright, so text stays easy to read.
const PAGE = 'M0 4a4 4 0 0 1 4-4h14l8 8v22a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4z';
export const RecordBg = () => (
  <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
    <Defs>
      <Pattern id="rpap" width="92" height="92" patternUnits="userSpaceOnUse">
        <G opacity=".085" stroke="#fff" strokeWidth=".9" fill="none">
          <Path d={PAGE} transform="translate(10 12) rotate(-8 13 17)" />
          <Path d="M18 0v8h8" transform="translate(10 12) rotate(-8 13 17)" />
          <Line x1="6" y1="16" x2="20" y2="16" transform="translate(10 12) rotate(-8 13 17)" />
          <Line x1="6" y1="22" x2="16" y2="22" transform="translate(10 12) rotate(-8 13 17)" />
        </G>
        <G opacity=".065" stroke="#fff" strokeWidth=".9" fill="none">
          <Path d={PAGE} transform="translate(54 54) rotate(7 13 17)" />
          <Path d="M18 0v8h8" transform="translate(54 54) rotate(7 13 17)" />
          <Line x1="6" y1="16" x2="20" y2="16" transform="translate(54 54) rotate(7 13 17)" />
          <Line x1="6" y1="22" x2="16" y2="22" transform="translate(54 54) rotate(7 13 17)" />
        </G>
      </Pattern>
    </Defs>
    <Rect width="390" height="844" fill="url(#rpap)" />
    <G fill="#8ea8ff" fillOpacity={0.07} stroke="#8ea8ff" strokeOpacity={0.22} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <G transform="translate(14 756) rotate(-8)"><Rect width="58" height="38" rx="7" /><Path d="M0 12h58" /><Rect x="8" y="20" width="12" height="9" rx="2" /></G>
      <G transform="translate(92 742) rotate(6)"><Rect width="38" height="52" rx="5" /><Circle cx="19" cy="22" r="9" /><Path d="M10 40h18" /></G>
      <G transform="translate(150 770) rotate(-3)"><Path d="M2 24l5-12q2-4 6-4h20q4 0 6 4l5 12v9h-6v-4H8v4H2z" /><Circle cx="13" cy="32" r="4" /><Circle cx="37" cy="32" r="4" /></G>
      <G transform="translate(222 744) rotate(8)"><Rect width="28" height="50" rx="6" /><Path d="M11 6h6" /><Circle cx="14" cy="42" r="2.5" /></G>
      <G transform="translate(274 760) rotate(-6)"><Path d="M2 22L28 2l26 20v26H2z" /><Path d="M22 48V32h12v16" /></G>
      <G transform="translate(336 752) rotate(10)"><Circle cx="12" cy="12" r="10" /><Path d="M19 19l22 22M32 32l6-6M38 38l5-5" /></G>
    </G>
    <G stroke="#fff" opacity=".35" strokeWidth="1.5" strokeLinecap="round"><Path d="M352 96v10M347 101h10M34 650v8M30 654h8M300 560v6M297 563h6" /></G>
  </Svg>
);
