import React from 'react';
import Svg, { Circle, Defs, G, Path, Pattern, Rect } from 'react-native-svg';

// My Record background, in the same quiet style as the Finance and Planner pages: a very faint tile pattern (little cards and dots),
// a soft silhouette of stacked cards at the bottom, and a few tiny sparkles. Nothing moves and nothing is bright, so text stays easy to read.
export const RecordBg = () => (
  <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
    <Defs>
      <Pattern id="rgrid" width="44" height="44" patternUnits="userSpaceOnUse">
        <Rect x="7" y="11" width="30" height="22" rx="5" fill="none" stroke="#fff" strokeWidth=".8" opacity=".08" />
        <Rect x="12" y="16" width="20" height="12" rx="3" fill="none" stroke="#fff" strokeWidth=".8" opacity=".06" />
        <Circle cx="22" cy="22" r="1.2" fill="#fff" opacity=".16" />
      </Pattern>
    </Defs>
    <Rect width="390" height="844" fill="url(#rgrid)" />
    <G fill="#8ea8ff" opacity=".14">
      <Rect x="14" y="770" width="96" height="64" rx="10" />
      <Rect x="58" y="752" width="96" height="64" rx="10" opacity=".7" />
      <Rect x="104" y="776" width="96" height="64" rx="10" opacity=".85" />
      <Rect x="170" y="758" width="96" height="64" rx="10" opacity=".6" />
      <Rect x="232" y="780" width="96" height="64" rx="10" />
      <Rect x="296" y="762" width="96" height="64" rx="10" opacity=".75" />
    </G>
    <G stroke="#fff" opacity=".35" strokeWidth="1.5" strokeLinecap="round"><Path d="M352 96v10M347 101h10M34 650v8M30 654h8M300 560v6M297 563h6" /></G>
  </Svg>
);
