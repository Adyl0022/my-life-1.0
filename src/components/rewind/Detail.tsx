import React from 'react';
import { View } from 'react-native';
import { Text } from '../Txt';
import { Glass } from '../Glass';
import { compare, historyStats, pctLabel, RwItem, RwKey } from '../../lib/rewind';
import { CompareRows } from './Table';
import { Fit } from './Fit';
import { COL, GOOD, WORSE, hexA, LineChart, Gauge, ItemIcon } from './Art';

export type { Fmt } from './Table';
import type { Fmt } from './Table';
const SUB: Record<RwKey, string> = { income: 'Money that came in', spent: 'Money that went out', savings: 'Money kept aside', categories: 'Your biggest spending category', commitments: 'Paid every month', accounts: 'Balance at the end of the month' };
const NOTE: Record<RwKey, string> = { income: '', spent: 'of income', savings: 'of income', categories: 'of spending', commitments: 'of income', accounts: '' };
const VERB = (it: RwItem, f?: boolean) => (f ? { income: 'You will likely earn', spent: 'You will likely spend', savings: 'You will likely save', categories: 'You will likely spend on ' + it.title, commitments: 'You will likely pay', accounts: 'Your balance will likely be' } : { income: 'You earned', spent: 'You spent', savings: 'You saved', categories: 'You spent on ' + it.title, commitments: 'You paid', accounts: 'Your balance is' } as Record<RwKey, string>)[it.key];
const W = '#fff', DIM = 'rgba(255,255,255,.6)';

const Sec = ({ t, extra }: { t: string; extra?: string }) => (
  <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, letterSpacing: 1.1, fontWeight: '700', textTransform: 'uppercase', marginTop: 26, marginBottom: 12 }}>{t}{extra ? <Text style={{ textTransform: 'none', letterSpacing: 0, fontWeight: '400' }}>{' ' + extra}</Text> : null}</Text>
);
/** The big card under the hologram for the item in front. Everything is worked out step by step at the bottom. */
export type FutureWork = { steps: { t: string; v: string }[]; result: string; note?: string; level: string };
export function RewindDetail({ it, fmt, labA, labB, months, future, nowMonth }: { it: RwItem; fmt: Fmt; labA: string; labB: string; months: string[]; future?: FutureWork; nowMonth?: boolean }) {
  const c = COL[it.key], cmp0 = compare(it.now, it.prev, it.good), cmp = it.open ? { ...cmp0, better: null } : cmp0, st = historyStats(it.history, it.use);
  const thisWord = nowMonth || future ? 'This month' : 'Chosen month'; const none = it.key === 'categories' && it.title === 'No spending'; const verb = it.open && it.key === 'commitments' ? (future ? VERB(it, true) : 'You are due to pay') : it.open ? 'So far ' + (it.key === 'savings' ? 'you saved' : VERB(it, false).replace(/^You/, 'you')) : VERB(it, !!future);
  const col = cmp.better === null ? 'rgba(255,255,255,.75)' : cmp.better ? GOOD : WORSE;
  const tint = cmp.better === null ? 'rgba(255,255,255,.06)' : hexA(cmp.better ? GOOD : WORSE, 0.12);
  const status = it.open && it.key === 'commitments' ? 'Includes subscriptions still to come' : it.open ? 'Month not over yet' : cmp.better === null ? 'No change' : cmp.better ? 'Looking good' : 'Worth a look';
  const sign = cmp.diff > 0 ? '+' : cmp.diff < 0 ? '−' : '';
  // Step, Tile and Stat are called as plain functions (not <Step />), so the numbers are not rebuilt on every redraw and do not shake.
  const Step = ({ n, t, v, first }: { n: number; t: string; v: string; first?: boolean }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: first ? 0 : 0.5, borderTopColor: 'rgba(255,255,255,.12)' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 11.5, fontWeight: '700' }}>{n}</Text></View>
      <Text style={{ flex: 1, color: W, fontSize: 13.5 }}>{t}</Text>
      <Fit t={v} size={13.5} min={9} weight="700" align="right" box={{ width: '42%' }} />
    </View>
  );
  const Tile = ({ label, v, sub, hi }: { label: string; v: number; sub: string; hi?: boolean }) => (
    <View style={{ flex: 1, minWidth: 0, borderRadius: 16, paddingHorizontal: 14, paddingTop: 13, paddingBottom: 12, backgroundColor: hi ? hexA(c, 0.1) : 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: hi ? hexA(c, 0.55) : 'rgba(255,255,255,.12)' }}>
      <Fit t={label} size={10.5} min={7.5} weight="700" color="rgba(255,255,255,.6)" />
      <Fit t={fmt(v, 12)} size={19} min={10} weight="700" box={{ marginTop: 6 }} />
      <Fit t={sub} size={11} min={7.5} color="rgba(255,255,255,.5)" box={{ marginTop: 3 }} />
    </View>
  );
  const Stat = ({ a, v, b }: { a: string; v: number; b: string }) => (
    <View style={{ flex: 1, minWidth: 0, borderRadius: 14, paddingVertical: 11, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,.06)', alignItems: 'center' }}>
      <Fit t={a} size={10.5} min={7.5} color="rgba(255,255,255,.55)" align="center" box={{ alignSelf: 'stretch' }} />
      <Fit t={fmt(v, 10)} size={14} min={7.5} weight="700" align="center" box={{ marginTop: 4, alignSelf: 'stretch' }} />
      <Fit t={b} size={10.5} min={7.5} color="rgba(255,255,255,.5)" align="center" box={{ marginTop: 2, alignSelf: 'stretch' }} />
    </View>
  );
  const gaugeNote = NOTE[it.key];
  return (
    <Glass radius={24} style={{ marginTop: 8, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: hexA(c, 0.22), borderWidth: 1, borderColor: hexA(c, 0.6) }}><ItemIcon k={it.key} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: W, fontSize: 19, fontWeight: '700' }}>{it.key === 'categories' ? 'Categories' : it.label}</Text>
          <Text style={{ color: DIM, fontSize: 12.5, marginTop: 3 }}>{it.key === 'categories' ? SUB.categories + ': ' + it.title : SUB[it.key]}</Text>
        </View>
        {it.share != null ? (
          <View style={{ width: 76, alignItems: 'center' }}>
            <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
              <Gauge share={it.share} c={c} />
              <View style={{ position: 'absolute', flexDirection: 'row', alignItems: 'flex-end' }}><Text style={{ color: W, fontSize: 19, fontWeight: '700' }}>{it.share}</Text><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 10, marginBottom: 3 }}>%</Text></View>
            </View>
            <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, marginTop: -4 }}>{gaugeNote}</Text>
          </View>
        ) : null}
      </View>

      <View style={{ marginTop: 20, borderRadius: 18, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16, backgroundColor: tint }}>
        <Text style={{ color: col, fontSize: 12, fontWeight: '700', letterSpacing: 0.4 }}>{status}</Text>
        <Text style={{ color: W, fontSize: 15, lineHeight: 22, marginTop: 6 }}>{none ? 'No spending is saved for ' + labA + ' yet.' : cmp.diff === 0 ? verb + ' the same as in ' + labB + '.' : verb + ' '}{cmp.diff === 0 ? '' : <Text style={{ color: col, fontWeight: '700' }}>{fmt(Math.abs(cmp.diff), 12) + ' ' + (cmp.diff > 0 ? 'more' : 'less')}</Text>}{cmp.diff === 0 ? '' : ' than in ' + labB + '.'}</Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
        {Tile({ label: labB.toUpperCase(), v: it.prev, sub: "Compared" })}
        <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,16,48,.9)', borderWidth: 1, borderColor: 'rgba(255,255,255,.3)' }}><Text style={{ color: col, fontSize: 12 }}>→</Text></View>
        {Tile({ label: labA.toUpperCase(), v: it.now, sub: future ? "Expected" : thisWord, hi: true })}
      </View>

      <Sec t="Last 6 months" />
      <LineChart id={'dg' + it.key} h={it.history} prev={it.prev} c={c} w={300} ht={96} pad={8} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>{months.map((m, i) => <Text key={i} style={{ color: 'rgba(255,255,255,.45)', fontSize: 11 }}>{m}</Text>)}</View>
      <Text style={{ color: 'rgba(255,255,255,.45)', fontSize: 11, marginTop: 8 }}>The dashed line marks {labB}, so you can see where {labA} sits against it.{it.use && it.use.some((x) => x) && it.use.some((x) => !x) ? ' Average, highest and lowest use finished months with records.' : ''}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        {Stat({ a: 'AVERAGE', v: st.avg, b: 'per month' })}{Stat({ a: 'HIGHEST', v: it.history[st.hi] || 0, b: months[st.hi] || '' })}{Stat({ a: 'LOWEST', v: it.history[st.lo] || 0, b: months[st.lo] || '' })}
      </View>

      {it.rows.length ? <>
        <Sec t="Compared by item" />
        <CompareRows labA={labA} labB={labB} rows={it.rows} good={it.good} fmt={fmt} open={it.open} />
      </> : null}
      {it.note ? <Text style={{ color: DIM, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{it.note}</Text> : null}

      <Sec t="How it is worked out" extra={future ? '· ' + future.level : undefined} />
      {future ? <>
        {future.steps.map((s, i) => <React.Fragment key={i}>{Step({ first: i === 0, n: i + 1, t: s.t, v: s.v })}</React.Fragment>)}
        <View style={{ marginTop: 8, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: hexA(c, 0.16), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 13 }}>Expected</Text>
          <Fit t={future.result} size={16} min={10} weight="700" color={c} align="right" box={{ flex: 1 }} />
        </View>
        {future.note ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>{future.note}</Text> : null}
      </> : <>
      {Step({ first: true, n: 1, t: thisWord + ', ' + labA, v: fmt(it.now, 12) })}
      {Step({ n: 2, t: 'Compared month, ' + labB, v: fmt(it.prev, 12) })}
      {Step({ n: 3, t: "Step 1 minus Step 2", v: sign + fmt(Math.abs(cmp.diff), 12) })}
      <View style={{ marginTop: 8, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: tint, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 13 }}>Result</Text>
        <Fit t={cmp.diff === 0 ? 'No change' : sign + fmt(Math.abs(cmp.diff), 12) + ' (' + pctLabel(cmp.pct) + ')'} size={16} min={10} weight="700" color={col} align="right" box={{ flex: 1 }} />
      </View>
      </>}
    </Glass>
  );
}
