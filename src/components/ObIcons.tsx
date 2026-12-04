import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import type { ObPick } from '../lib/onboarding';

// One simple drawn icon for each module, in the same thin line style as the Dashboard.
export function Ico({ k, c, size = 26 }: { k: ObPick | 'assistant' | 'memories' | 'family'; c: string; size?: number }) {
  const p: any = { stroke: c, strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {k === 'planner' && <><Rect x={3.5} y={5} width={17} height={15.5} rx={3} {...p} /><Path d="M8 3v4M16 3v4M3.5 10.5h17M8.5 15l2.2 2.2L15.5 13" {...p} /></>}
      {k === 'finance' && <><Path d="M3.5 7.5a2 2 0 0 1 2-2h12v3" {...p} /><Path d="M3.5 7.5v10.5a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9.5a1 1 0 0 0-1-1h-13a2 2 0 0 1-2-1" {...p} /><Circle cx={16} cy={14} r={1.3} {...p} /></>}
      {k === 'habit' && <><Path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" {...p} /><Path d="M7.5 12.5h2.2l1.3-2.5 2 4.5 1.2-2h2.3" {...p} /></>}
      {k === 'documents' && <><Path d="M7 3h7l4 4v14H7z" {...p} /><Path d="M14 3v4h4M9.8 12h5.4M9.8 15.5h5.4" {...p} /></>}
      {k === 'islamic' && <><Path d="M6.5 20v-5a5.5 5.5 0 0 1 11 0v5M12 9.5V8M13.6 3.6a2.4 2.4 0 1 0 0 3.2 1.9 1.9 0 0 1 0-3.2zM2.5 20h19M3 20V10M5.6 20V10M3 10h2.6M3.5 8.2h1.6M18.4 20V10M21 20V10M18.4 10H21M18.9 8.2h1.6M10.6 20v-2.2a1.4 1.4 0 0 1 2.8 0V20" {...p} strokeWidth={1.8} /></>}
      {k === 'assistant' && <><Rect x={9} y={3} width={6} height={11} rx={3} {...p} /><Path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" {...p} /></>}
      {k === 'memories' && <><Path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.2 3.8v3.6h3.6M12 16.4s-3.6-2.2-3.6-4.7a2 2 0 0 1 3.6-1.2 2 2 0 0 1 3.6 1.2c0 2.5-3.6 4.7-3.6 4.7z" {...p} strokeWidth={1.8} /></>}
      {k === 'family' && <><Circle cx={9} cy={8.5} r={3} {...p} /><Path d="M3.5 19.5a5.5 5.5 0 0 1 11 0M16 6.2a3 3 0 0 1 0 5.6M17.5 14.3a5.5 5.5 0 0 1 3 5.2" {...p} /></>}
      {k === 'all' && <><Path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" {...p} /><Path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" {...p} /></>}
    </Svg>
  );
}
