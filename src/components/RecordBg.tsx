import React from 'react';
import Svg, { Defs, G, Path, Pattern, Rect, Line } from 'react-native-svg';

// My Record background: stacked papers. A very faint tile of little pages (folded corner, two lines of text) in the same quiet style as the Finance and Planner pages,
// and two soft waves along the bottom. Nothing moves and nothing is bright, so text stays easy to read.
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
    <Path d="M0 790C60 764 120 764 190 782S320 804 390 774V844H0z" fill="#8ea8ff" opacity=".1" />
    <Path d="M0 816C80 796 150 800 220 812S330 826 390 806V844H0z" fill="#b794ff" opacity=".1" />
    <G stroke="#fff" opacity=".35" strokeWidth="1.5" strokeLinecap="round"><Path d="M352 96v10M347 101h10M34 650v8M30 654h8M300 560v6M297 563h6" /></G>
  </Svg>
);
