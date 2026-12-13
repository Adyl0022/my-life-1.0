import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { EqPills } from './TabSlide';
import { AmountField } from './AmountField';
import { slideOpen } from './EditBox';
import { DebtData, remaining, monthsLeft, paidThisMonth, endOff, offLabel } from '../lib/debts';
import { DP, ownEnd, snowball } from '../lib/forecast';
import { FCard, Row, Step, Result, Note, Chips, useErrBuzz, GREEN, GOLD, money, money2, mths } from './forecast/Parts';
import { numLoc } from '../lib/numLoc';

// Forecast > Money: the finish line for all debts, and a what-if for paying more.
// The app keeps only what is left and the monthly payment (no interest rate), so these show months, not interest saved.

const live = (data: DebtData) => ((data && data.debts) || []).filter((x) => !x.fixed && remaining(x) > 0 && x.monthly > 0);
const plan = (data: DebtData): DP[] => live(data).map((d) => ({ name: d.name, r: remaining(d), m: d.monthly, start: paidThisMonth(d) ? 1 : 0, n: monthsLeft(d) }));
export const debtFreeOff = (data: DebtData) => { const l = live(data); return l.length ? Math.max(...l.map(endOff)) : -1; };

export function DebtFinish({ data }: { data: DebtData }) {
  const ps = plan(data); if (!ps.length) return null;
  const debts = live(data); const ALL = ps.length;
  const sumR = ps.reduce((a, p) => a + p.r, 0), sumM = ps.reduce((a, p) => a + p.m, 0);
  const ends = debts.map(endOff); const base = Math.max(...ends); const lastI = ends.indexOf(base); const L = ps[lastI];
  const paidNow = ps.filter((p) => p.start === 1).map((p) => p.name);
  return (
    <FCard icon="flag" color={GREEN} title="Debt finish line" head={'Debt-free in ' + offLabel(base)}
      how={[
        'Nothing to type here. It reads the debts you added in My Finance.',
        'Step 1 lists what is left on each debt, Step 2 adds them up.',
        'Step 3 shows what you pay every month and which debt ends last.',
        'Keep marking your monthly payments as paid, and this date stays right.',
      ]}
      why={[
        'You still owe ' + money(sumR) + ' across ' + ALL + (ALL === 1 ? ' debt.' : ' debts.'),
        L.name + ' takes the longest: ' + money(L.r) + ' left at ' + money(L.m) + ' a month is ' + mths(L.n) + ' of payments, so the last one is in ' + offLabel(base) + '.',
        paidNow.length ? 'Already paid this month: ' + paidNow.join(', ') + '. Those start again next month.' : 'Nothing is marked paid yet this month, so this month counts as the first payment.',
        'After that, ' + money(sumM) + ' a month is free for you again.',
      ]}>
      <Step t="Step 1 · What is left on each debt">{ps.map((p, i) => <Row key={i} a={p.name} b={money(p.r)} />)}</Step>
      <Step t="Step 2 · Add them together"><Row a={ALL <= 3 ? ps.map((p) => Math.round(p.r).toLocaleString(numLoc())).join(' + ') : ALL + ' debts'} b={money(sumR)} /></Step>
      <Step t="Step 3 · Paying every month"><Row a={ALL <= 3 ? ps.map((p) => Math.round(p.m).toLocaleString(numLoc())).join(' + ') + ' a month' : 'All monthly payments'} b={money(sumM)} /><Row a={'Ends last: ' + L.name} b={offLabel(base)} /></Step>
      <Result t={'Debt-free in ' + offLabel(base)} s={money(sumR) + ' paid in full. After that, ' + money(sumM) + ' a month is yours again.'} />
    </FCard>
  );
}

export function DebtWhatIf({ data }: { data: DebtData }) {
  return plan(data).length ? <WhatIfInner data={data} /> : null;
}
function WhatIfInner({ data }: { data: DebtData }) {
  const [sel, setSel] = useState(-1); const [mode, setMode] = useState(0); const [how, setHow] = useState(0); const [amt, setAmt] = useState('');
  const ps = plan(data);
  const debts = live(data);
  const ALL = ps.length; const pick = sel < 0 || sel > ALL || (sel === ALL && ALL < 2) ? (ALL > 1 ? ALL : 0) : sel; const all = pick === ALL;
  const sumR = ps.reduce((a, p) => a + p.r, 0), sumM = ps.reduce((a, p) => a + p.m, 0);
  const base = Math.max(...debts.map(endOff));
  const v = parseFloat(amt) || 0;
  const one = all ? null : ps[pick];
  const max = mode === 1 ? (all ? sumR : one!.r) : all ? Math.max(0, sumR - ps.reduce((a, p) => a + Math.min(p.m, p.r), 0)) : Math.max(0, one!.r - one!.m);
  const whose = all ? 'all your debts' : one!.name;
  const err = v <= 0 ? '' : v > max + 0.005 ? (mode === 1 ? 'More than what is left on ' + whose + ' (' + money2(max) + '). Enter a smaller amount.' : max <= 0 ? whose + ' ends with the next payment, so there is nothing extra to add.' : 'Too much. ' + money2(max) + ' extra a month already clears ' + whose + ' next time. Enter a smaller amount.') : '';
  useErrBuzz(err);
  const sooner = (k: number, was: number) => (was - k > 0 ? ', ' + mths(was - k) + ' sooner' : '');
  const change = (f: () => void) => { slideOpen(); f(); };

  let out: React.ReactNode = null; let why: string[] = [];
  if (v > 0 && !err) {
    if (!all) {
      const p = one!; const was = ownEnd(p, p.r, p.m);
      if (mode === 0) {
        const k = ownEnd(p, p.r, p.m + v); const n2 = Math.max(0, k - p.start + 1);
        out = (<><Step t="Step 1 · New monthly payment"><Row a={money(p.m) + ' + ' + money(v)} b={money(p.m + v)} /></Step>
          <Step t="Step 2 · Payments left"><Row a={money(p.r) + ' ÷ ' + money(p.m + v) + ', rounded up (was ' + p.n + ')'} b={mths(n2)} /></Step>
          <Result t={'Ends ' + offLabel(k) + sooner(k, was)} s={'Was ' + offLabel(was) + '.'} /></>);
        why = ['Paying ' + money(p.m + v) + ' instead of ' + money(p.m) + ' clears ' + money(p.r) + ' in ' + mths(n2) + ' instead of ' + mths(p.n) + '.', 'The last payment can be smaller than the others, because only what is left is paid.'];
      } else {
        const left = Math.max(0, p.r - v);
        if (left <= 0.005) { out = <Result t={p.name + ' fully paid now'} s={money(p.m) + ' a month is yours again from next month.'} />; why = ['Your one-time payment covers everything left on ' + p.name + '.']; }
        else if (how === 0) {
          const k = ownEnd(p, left, p.m); const n2 = k - p.start + 1;
          out = (<><Step t="Step 1 · Left after paying"><Row a={money(p.r) + ' − ' + money(v)} b={money(left)} /></Step>
            <Step t={'Step 2 · Same ' + money(p.m) + ' a month'}><Row a={money(left) + ' ÷ ' + money(p.m) + ', rounded up (was ' + p.n + ')'} b={mths(n2)} /></Step>
            <Result t={'Ends ' + offLabel(k) + sooner(k, was)} s={'Was ' + offLabel(was) + '.'} /></>);
          why = ['After the one-time payment, ' + money(left) + ' is left.', 'At the same ' + money(p.m) + ' a month, that is ' + mths(n2) + ' of payments instead of ' + mths(p.n) + '.'];
        } else {
          out = (<><Step t="Step 1 · Left after paying"><Row a={money(p.r) + ' − ' + money(v)} b={money(left)} /></Step>
            <Step t={'Step 2 · Same end, ' + mths(p.n)}><Row a={money(left) + ' ÷ ' + p.n} b={money2(left / p.n)} /></Step>
            <Result t={money2(left / p.n) + ' a month (was ' + money(p.m) + ')'} s={'Still ends ' + offLabel(was) + '. Only if your bank agrees to lower it.'} c={GOLD} /></>);
          why = ['The end date stays the same, so the ' + money(left) + ' left is spread over the same ' + mths(p.n) + '.', 'Banks call this a recast. Not every bank allows it, so ask them first.'];
        }
      }
      if (out && ALL > 1) {
        const ends = ps.map((q, i) => i !== pick ? ownEnd(q, q.r, q.m) : mode === 0 ? ownEnd(q, q.r, q.m + v) : how === 1 ? ownEnd(q, q.r, q.m) : ownEnd(q, Math.max(0, q.r - v), q.m));
        const last = Math.max(...ends);
        out = <>{out}<Row a="All debts cleared" b={last < 0 ? 'Now' : offLabel(last) + (last !== base ? ' (was ' + offLabel(base) + ')' : '')} c={GREEN} /></>;
        if (last === base) why.push('All your debts still end in ' + offLabel(base) + ', because another debt ends last.');
      }
    } else {
      const order = ps.map((_, i) => i).sort((a, b) => ps[a].r - ps[b].r);
      if (mode === 1) {
        let lft = v; const rem = ps.map((p) => p.r);
        const split = order.map((i) => { const pay = Math.min(lft, rem[i]); lft -= pay; rem[i] -= pay; return { i, pay }; }).filter((x) => x.pay > 0.005);
        const s1 = <Step t="Step 1 · Split, smallest debt first">{split.map((x) => <Row key={x.i} a={ps[x.i].name} b={money(x.pay) + (rem[x.i] <= 0.005 ? ' · paid off' : ' · ' + money(rem[x.i]) + ' left')} c={rem[x.i] <= 0.005 ? GREEN : undefined} />)}</Step>;
        why = ['Your ' + money(v) + ' goes to the debt with the least left first. When that one is cleared, the rest goes to the next one.'];
        if (rem.every((x) => x <= 0.005)) { out = <>{s1}<Result t="All debts paid off now" s={money(sumM) + ' a month is yours again.'} /></>; }
        else if (how === 1) {
          const now = ps.reduce((a, p, i) => a + (rem[i] > 0.005 ? rem[i] / p.n : 0), 0);
          out = (<>{s1}<Step t="Step 2 · Same end dates, lower monthly">{ps.map((p, i) => rem[i] > 0.005 && rem[i] < p.r - 0.005 ? <Row key={i} a={p.name} b={money2(rem[i] / p.n) + ' (was ' + money(p.m) + ')'} /> : null)}</Step>
            <Result t={money2(now) + ' a month in total (was ' + money(sumM) + ')'} s={'Still debt-free ' + offLabel(base) + '. Only if your bank agrees to lower it.'} c={GOLD} /></>);
          why.push('Each debt keeps its end date, so what is left on it is spread over the same months. That makes each monthly smaller.');
        } else {
          const keep = Math.max(...ps.map((p, i) => ownEnd(p, rem[i], p.m))); const roll = Math.max(...snowball(ps, rem, 0));
          out = (<>{s1}<Step t="Step 2 · Keep paying as you do now"><Row a="Each debt on its own" b={offLabel(keep)} /></Step>
            <Result t={'Debt-free ' + offLabel(roll) + sooner(roll, base)} s={'If you move the monthly of a finished debt to the next one. Was ' + offLabel(base) + '.'} /></>);
          why.push('If each debt keeps its own monthly, the last one ends in ' + offLabel(keep) + '.', 'If you also move the monthly of a finished debt to the next one, you still pay ' + money(sumM) + ' a month in total, but it ends in ' + offLabel(roll) + '.');
        }
      } else {
        const end = snowball(ps, ps.map((p) => p.r), v); const last = Math.max(...end);
        out = (<><Step t="Step 1 · New monthly in total"><Row a={money(sumM) + ' + ' + money(v)} b={money(sumM + v)} /></Step>
          <Step t="Step 2 · Extra goes to the smallest debt first">{order.map((i) => <Row key={i} a={ps[i].name} b={'ends ' + offLabel(end[i])} />)}</Step>
          <Result t={'Debt-free ' + offLabel(last) + sooner(last, base)} s={'When a debt ends, its monthly moves to the next one. Was ' + offLabel(base) + '.'} /></>);
        why = ['You pay ' + money(sumM + v) + ' a month in total. Each debt gets its own monthly, and the extra ' + money(v) + ' goes to the debt with the least left.', 'When one debt ends, its monthly is added to the next one. This is often called the snowball way, and it clears debts sooner.'];
      }
    }
  }

  return (
    <FCard icon="trend" color={GOLD} title="Pay off debt faster" head="Try paying more and see the new dates" headC="rgba(255,255,255,.7)"
      how={[
        'Pick one debt, or All debts to share the money across them.',
        'Choose Extra each month (pay a bit more every month) or One-time payment (a bonus or savings you pay once).',
        'For a one-time payment, choose Finish sooner (same monthly, ends earlier) or Pay less each month (same end, smaller monthly).',
        'Type the amount. The new dates show at once. If the amount is more than you owe, a red note tells you.',
        'Before you pay, ask your bank to put it on the amount owed (often called payment to principal).',
      ]}
      why={why.length ? why : ['Type an amount above, and this part explains the new date with your own numbers.']}>
      <Chips items={ps.map((p) => p.name).concat(ALL > 1 ? ['All debts'] : [])} sel={pick} onSel={setSel} />
      <View style={{ marginTop: 10 }}><EqPills tabs={['Extra each month', 'One-time payment']} index={mode} onChange={(k) => change(() => setMode(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>
      {mode === 1 ? (<>
        <View style={{ marginTop: 8 }}><EqPills tabs={['Finish sooner', 'Pay less each month']} index={how} onChange={(k) => change(() => setHow(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>
        {how === 1 ? <Text style={{ color: GOLD, fontSize: 11, fontWeight: '700', marginTop: 6 }}>Needs your bank's OK</Text> : null}
      </>) : null}
      <View style={{ marginTop: 10 }}><AmountField value={amt} onChangeText={setAmt} zeroOk label={mode === 1 ? 'One-time payment' : 'Extra each month'} /></View>
      {err ? <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 6, lineHeight: 16 }}>{err}</Text> : null}
      {out ? <View style={{ marginTop: 4 }}>{out}</View> : !err ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 8 }}>Type an amount to see the new dates.</Text> : null}
      <Note t="Shows months only, not interest saved. Your bank may not allow extra payments, may charge a fee, or may only use it for your next instalments. Ask them before you pay." />
    </FCard>
  );
}
