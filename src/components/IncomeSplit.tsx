import React, { useState } from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Glass } from './Glass';
import { cs } from '../lib/region';

// Stats: where this month's income goes. One total, one Commitments box (Fixed monthly and Debts together) and one Spending box.
export type SplitRow = { n: string; v: number; sub?: string };
type Props = { income: number; fixed: SplitRow[]; debts: SplitRow[]; spends: SplitRow[]; spent: number; savings: number };

const W = '#fff', DIM = 'rgba(255,255,255,.62)', LINE = 'rgba(255,255,255,.1)';
const C_FIX = '#b794ff', C_DEBT = '#7c9cff', C_SPEND = '#e8d5ff', C_SAVE = '#a3e635';
const sum = (r: SplitRow[]) => r.reduce((a, b) => a + b.v, 0);
const money = (n: number) => cs() + Math.round(n).toLocaleString();

function Row({ r, first }: { r: SplitRow; first?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderTopWidth: first ? 0 : 1, borderTopColor: LINE }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: W, fontSize: 12.5 }} numberOfLines={1}>{r.n}</Text>
        {r.sub ? <Text style={{ color: DIM, fontSize: 12 }} numberOfLines={1}>{r.sub}</Text> : null}
      </View>
      <Text style={{ color: W, fontSize: 12.5, fontWeight: '700', flexShrink: 0 }}>{money(r.v)}</Text>
    </View>
  );
}

function Group({ title, color, rows, open }: { title: string; color: string; rows: SplitRow[]; open: boolean }) {
  if (!rows.length) return null;
  const shown = open ? rows : rows.slice(0, 2);
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
          <Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{title}</Text>
        </View>
        <Text style={{ color: DIM, fontSize: 12 }}>{rows.length + (rows.length === 1 ? ' item' : ' items')}</Text>
      </View>
      {shown.map((r, i) => <Row key={r.n + i} r={r} first={i === 0} />)}
    </View>
  );
}

const SeeAll = ({ open, label, onPress }: { open: boolean; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ paddingTop: 10, alignSelf: 'flex-start' }}>
    <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{open ? 'Show less' : label}</Text>
  </Pressable>
);

const cm = { marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 } as const;
const tot = (fixed: SplitRow[], debts: SplitRow[], spent: number, savings: number) => sum(fixed) + sum(debts) + spent + savings;

/** The first box: everything that went out this month against the income. `children` is drawn under a thin line (the last six months). */
export function ThisMonthCard({ income, fixed, debts, spent, savings, children }: { income: number; fixed: SplitRow[]; debts: SplitRow[]; spent: number; savings: number; children?: React.ReactNode }) {
  const fx = sum(fixed), db = sum(debts); const total = tot(fixed, debts, spent, savings); const base = Math.max(income, total, 1);
  const parts = [{ n: 'Fixed monthly', v: fx, c: C_FIX }, { n: 'Debts', v: db, c: C_DEBT }, { n: 'Spending', v: spent, c: C_SPEND }, { n: 'Savings goals', v: savings, c: C_SAVE }].filter((p) => p.v > 0);
  const diff = income - total;
  return (
    <Glass style={cm}>
      <Text style={{ color: DIM, fontSize: 12 }}>This month</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
        <Text style={{ color: W, fontSize: 24, fontWeight: '800' }}>{money(total)}</Text>
        <Text style={{ color: DIM, fontSize: 12 }}>{income > 0 ? 'of ' + money(income) + ' income' : 'spent'}</Text>
      </View>
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginTop: 12, backgroundColor: 'rgba(255,255,255,.1)' }}>
        {parts.map((p) => <View key={p.n} style={{ width: (p.v / base) * 100 + '%', backgroundColor: p.c }} />)}
        {diff > 0 ? <View style={{ width: (diff / base) * 100 + '%', backgroundColor: '#34d399' }} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 10 }}>
        {parts.map((p) => (
          <View key={p.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.c }} />
            <Text style={{ color: W, fontSize: 12 }}>{p.n + ' ' + money(p.v)}</Text>
          </View>
        ))}
      </View>
      {income > 0 ? (
        <Text style={{ color: diff >= 0 ? '#34d399' : '#ff8fab', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>{diff >= 0 ? 'Left ' + money(diff) : 'Over your income by ' + money(-diff)}</Text>
      ) : <Text style={{ color: DIM, fontSize: 12, marginTop: 10 }}>{'Add this month\'s income in My Finance to see how much is left.'}</Text>}
      {children ? <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: LINE }}>{children}</View> : null}
    </Glass>
  );
}

/** One Commitments box: Fixed monthly and Debts together, with one See all. */
export function CommitCard({ fixed, debts, flush }: { fixed: SplitRow[]; debts: SplitRow[]; flush?: boolean }) {
  const [open, setOpen] = useState(false);
  const fx = sum(fixed), db = sum(debts), commit = fx + db;
  if (commit <= 0) return null;
  return (
    <Glass style={flush ? { ...cm, marginTop: 0 } : cm}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Commitments</Text>
        <Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{money(commit)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {[{ n: 'Fixed monthly', v: fx, c: C_FIX }, { n: 'Debts', v: db, c: C_DEBT }].map((t) => (
          <View key={t.n} style={{ flex: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: t.c }} />
              <Text style={{ color: DIM, fontSize: 12 }}>{t.n}</Text>
            </View>
            <Text style={{ color: W, fontSize: 14, fontWeight: '700', marginTop: 2 }}>{money(t.v)}</Text>
          </View>
        ))}
      </View>
      <Group title="Fixed monthly" color={C_FIX} rows={fixed} open={open} />
      <Group title="Debts" color={C_DEBT} rows={debts} open={open} />
      {fixed.length > 2 || debts.length > 2 ? <SeeAll open={open} label={'See all (' + (fixed.length + debts.length) + ')'} onPress={() => setOpen(!open)} /> : null}
    </Glass>
  );
}

/** The spending rows inside the Spending box: the newest few, and See all for the rest. */
export function SpendList({ rows, empty }: { rows: SplitRow[]; empty: string }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <Text style={{ color: DIM, fontSize: 12, marginTop: 10 }}>{empty}</Text>;
  return (
    <View style={{ marginTop: 10 }}>
      {(open ? rows : rows.slice(0, 3)).map((r, i) => <Row key={r.n + i} r={r} first={i === 0} />)}
      {rows.length > 3 ? <SeeAll open={open} label={'See all (' + rows.length + ')'} onPress={() => setOpen(!open)} /> : null}
    </View>
  );
}
