import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Text } from '../Txt';
import { compare, pctLabel } from '../../lib/rewind';
import { GOOD, WORSE, hexA } from './Art';
import { Fit } from './Fit';

export type Fmt = (v: number, room?: number, plain?: boolean) => string;
const DIM = 'rgba(255,255,255,.5)';

/** Items for two months with the change. On a narrow phone the name gets its own line so nothing is squeezed. */
export function CompareRows({ labA, labB, rows, good, fmt, open }: { labA: string; labB: string; rows: { name: string; now: number; prev: number }[]; good: 'up' | 'down'; fmt: Fmt; open?: boolean }) {
  const { width } = useWindowDimensions(); const compact = width < 360;
  const Head = () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 9, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,.2)' }}>
      {compact ? null : <View style={{ flex: 1 }} />}
      <Fit t={labA.toUpperCase()} size={10.5} min={7.5} color={DIM} align="right" box={{ flex: compact ? 1 : undefined, width: compact ? undefined : 62 }} />
      <Fit t={labB.toUpperCase()} size={10.5} min={7.5} color={DIM} align="right" box={{ flex: compact ? 1 : undefined, width: compact ? undefined : 62 }} />
      <Fit t="CHANGE" size={10.5} min={7.5} color={DIM} align="right" box={{ flex: compact ? 1 : undefined, width: compact ? undefined : 80 }} />
    </View>
  );
  return (
    <View>
      <Head />
      {rows.map((r, i) => {
        const c0 = compare(r.now, r.prev, good), c = open ? { ...c0, better: null } : c0, col = c.better === null ? 'rgba(255,255,255,.6)' : c.better ? GOOD : WORSE;
        const chip = (
          <View style={{ alignSelf: 'stretch', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: c.better === null ? 'rgba(255,255,255,.08)' : hexA(col, 0.14) }}>
            <Fit t={c.diff === 0 ? 'Same' : (c.diff > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(c.diff), 6, true)} size={11.5} min={7.5} weight="700" color={col} align="center" />
          </View>
        );
        const line = { paddingVertical: 12, borderBottomWidth: i === rows.length - 1 ? 0 : 0.5, borderBottomColor: 'rgba(255,255,255,.09)' } as const;
        if (compact) return (
          <View key={r.name + i} style={line}>
            <Text style={{ color: '#fff', fontSize: 13.5, lineHeight: 18 }}>{r.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
              <Fit t={fmt(r.now, 8, true)} size={13} min={8} weight="700" align="right" box={{ flex: 1, minWidth: 0 }} />
              <Fit t={fmt(r.prev, 8, true)} size={13} min={8} color="rgba(255,255,255,.55)" align="right" box={{ flex: 1, minWidth: 0 }} />
              <View style={{ flex: 1, minWidth: 0 }}>{chip}</View>
            </View>
          </View>
        );
        return (
          <View key={r.name + i} style={{ ...line, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ flex: 1, minWidth: 0, color: '#fff', fontSize: 13.5, lineHeight: 17 }}>{r.name}</Text>
            <Fit t={fmt(r.now, 8, true)} size={13} min={8} weight="700" align="right" box={{ width: 62 }} />
            <Fit t={fmt(r.prev, 8, true)} size={13} min={8} color="rgba(255,255,255,.55)" align="right" box={{ width: 62 }} />
            <View style={{ width: 80 }}>{chip}</View>
          </View>
        );
      })}
    </View>
  );
}
