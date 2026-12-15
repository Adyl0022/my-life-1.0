import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { Pressable } from './Press';
import { Inp } from './Ui';
import { slideOpen } from './EditBox';
import { DebtData, remaining, paidThisMonth, offLabel } from '../lib/debts';
import { SlipTerms, hasTerms, slipCompare, slipRun, backOnTime, termNum, SLIP_MAX } from '../lib/slip';
import { FCard, Step, Result, Note, Chips, GREEN, PINK, DIM, money, mths } from './forecast/Parts';
import { DaySlider } from './forecast/DaySlider';
import { SlipChart, BLUE } from './forecast/SlipChart';

// Forecast > Money > If I slip. What a stretch of missed payments does to one debt.
// The app keeps no interest rate or late charge for a debt, so the person types their own terms, step by step, and every one is optional.
// With nothing typed only the delay is shown. Nothing here is saved or sent anywhere.

type TermsText = { ir: string; up: boolean; ir2: string; lt: 'none' | 'pct' | 'fixed'; lp: string; basis: 'owed' | 'missed'; per: 'year' | 'month'; mn: string; mx: string; fix: string };
const EMPTY: TermsText = { ir: '', up: false, ir2: '', lt: 'none', lp: '', basis: 'owed', per: 'year', mn: '', mx: '', fix: '' };
const toTerms = (t: TermsText): SlipTerms => ({ ir: termNum(t.ir), up: t.up, ir2: termNum(t.ir2), lt: t.lt, lp: termNum(t.lp), basis: t.basis, per: t.per, mn: termNum(t.mn, 1e7), mx: termNum(t.mx, 1e7), fix: termNum(t.fix, 1e7) });
const live = (data: DebtData) => ((data && data.debts) || []).filter((x) => !x.fixed && remaining(x) > 0 && x.monthly > 0);
const TITLES = ['Step 1 of 3 · Interest', 'Step 2 of 3 · Late charge', 'Step 3 of 3 · Limits', 'Your terms'];

const Q = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', lineHeight: 20, marginTop: 10 }}>{t}</Text>;
const Hint = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 18, marginTop: 6 }}>{t}</Text>;
const Lbl = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 16 }}>{t}</Text>;
// A row with room to breathe (the shared Row is tighter, made for the working steps).
function R({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 12 }}>
      <Text style={{ flex: 1, minWidth: 0, color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18 }}>{a}</Text>
      <Text style={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{b}</Text>
    </View>
  );
}
function Field({ label, value, onChange, ph }: { label: string; value: string; onChange: (v: string) => void; ph: string }) {
  return (
    <View>
      <Lbl t={label} />
      <Inp value={value} onChangeText={(v: string) => onChange(v.replace(/[^0-9.,]/g, ''))} placeholder={ph} keyboardType="decimal-pad" maxLength={9} noCheck style={{ marginTop: 8, paddingVertical: 12, paddingHorizontal: 14 }} />
    </View>
  );
}
function Btn({ t, onPress, main }: { t: string; onPress: () => void; main?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 14, borderWidth: 1, borderColor: main ? 'transparent' : 'rgba(255,255,255,.2)', backgroundColor: main ? BLUE : 'rgba(255,255,255,.08)' }}>
      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{t}</Text>
    </Pressable>
  );
}
const pick = (items: string[], sel: number, onSel: (i: number) => void) => <View style={{ marginTop: 2 }}><Chips items={items} sel={sel} onSel={onSel} /></View>;

export function DebtSlip({ data }: { data: DebtData }) {
  const list = live(data);
  const [sel, setSel] = useState(0); const [skip, setSkip] = useState(3); const [step, setStep] = useState(0);
  const [tx, setTx] = useState<Record<number, TermsText>>({});
  if (!list.length) return null;
  const d = list[Math.min(sel, list.length - 1)];
  const T = tx[d.id] || EMPTY;
  const set = (p: Partial<TermsText>) => setTx({ ...tx, [d.id]: { ...T, ...p } });
  const go = (k: number) => { slideOpen(); setStep(k); };

  const terms = toTerms(T); const has = hasTerms(terms);
  const bal = remaining(d), pay = d.monthly, start = paidThisMonth(d) ? 1 : 0;
  const cmp = slipCompare(bal, pay, skip, terms);
  const back = backOnTime(bal, pay, skip, terms);
  const faster = slipRun(bal, pay, skip, terms, pay * 1.5);
  const when = (m: number) => offLabel(start + m - 1);
  const away = (r: { end: number; capped: boolean }) => (r.capped ? 'Not within ' + SLIP_MAX / 12 + ' years' : when(r.end));
  const late = cmp.late;
  const lateWord = cmp.slip.capped || cmp.plan.capped ? 'Not paid off within 5 years' : late > 0 ? 'Debt-free ' + mths(late) + ' later' : 'Debt-free on the same month';

  const sum = (v: string, unit: string) => (v !== '' ? v + unit : 'Not set');
  const lateLine = T.lt === 'pct' && T.lp !== '' ? T.lp + '% of ' + (T.basis === 'owed' ? 'what you owe' : 'missed payments') + ', per ' + T.per : T.lt === 'fixed' && T.fix !== '' ? money(termNum(T.fix, 1e7)) + ' each missed payment' : 'Not set';
  const limits = T.lt === 'pct' && (T.mn !== '' || T.mx !== '') ? [T.mn !== '' ? 'smallest ' + money(termNum(T.mn, 1e7)) : '', T.mx !== '' ? 'largest ' + money(termNum(T.mx, 1e7)) : ''].filter(Boolean).join(', ') : 'Not set';

  let body: React.ReactNode;
  if (step === 0) {
    body = (<>
      <Q t="Does your lender charge interest?" />
      <Hint t="Look for interest rate or profit rate on your agreement or statement. It is shown as a percentage a year." />
      <Field label="Interest, % a year" value={T.ir} onChange={(v) => set({ ir: v })} ph="e.g. 7.5" />
      <Lbl t="Does the rate go up after a missed payment?" />
      {pick(['Yes', 'No or not sure'], T.up ? 0 : 1, (i) => set({ up: i === 0 }))}
      {T.up ? <Field label="New rate, % a year" value={T.ir2} onChange={(v) => set({ ir2: v })} ph="e.g. 12" /> : null}
    </>);
  } else if (step === 1) {
    body = (<>
      <Q t="What happens when you pay late?" />
      <Hint t="Look for late payment charge in the fees table of your agreement." />
      <Lbl t="The charge is" />
      {pick(['A percentage', 'A fixed fee', 'None or not sure'], T.lt === 'pct' ? 0 : T.lt === 'fixed' ? 1 : 2, (i) => set({ lt: i === 0 ? 'pct' : i === 1 ? 'fixed' : 'none' }))}
      {T.lt === 'pct' ? (<>
        <Field label="Late charge, %" value={T.lp} onChange={(v) => set({ lp: v })} ph="e.g. 1" />
        <Lbl t="Charged on" />
        {pick(['What you owe', 'Missed payments'], T.basis === 'owed' ? 0 : 1, (i) => set({ basis: i === 0 ? 'owed' : 'missed' }))}
        <Lbl t="Charged" />
        {pick(['Per year', 'Per month'], T.per === 'year' ? 0 : 1, (i) => set({ per: i === 0 ? 'year' : 'month' }))}
      </>) : null}
      {T.lt === 'fixed' ? <Field label="Fee for each missed payment" value={T.fix} onChange={(v) => set({ fix: v })} ph="e.g. 10" /> : null}
    </>);
  } else if (step === 2) {
    body = T.lt === 'pct' ? (<>
      <Q t="Is there a smallest or largest fee?" />
      <Hint t="Some lenders limit the percentage charge. Leave these empty if you do not see a limit." />
      <Field label="Smallest fee" value={T.mn} onChange={(v) => set({ mn: v })} ph="e.g. 10" />
      <Field label="Largest fee" value={T.mx} onChange={(v) => set({ mx: v })} ph="e.g. 100" />
    </>) : (<><Q t="Nothing to set here" /><Hint t="Limits only apply to a percentage late charge." /></>);
  } else {
    body = (<>
      <R a="Interest" b={sum(T.ir, '% a year')} />
      <R a="After a missed payment" b={T.up && T.ir2 !== '' ? T.ir2 + '% a year' : 'Same rate'} />
      <R a="Late charge" b={lateLine} />
      <R a="Limits" b={limits} />
      <View style={{ flexDirection: 'row', marginTop: 18 }}><Btn t="Edit terms" onPress={() => go(0)} /></View>
    </>);
  }

  const how1 = ['Pick the debt, if you have more than one.', 'Drag the line to the number of months you might skip.', 'The next cards show what that does to what you owe.'];
  return (<>
    <FCard icon="calclock" color={PINK} title="If you miss payments" head={lateWord} headC={late > 0 || cmp.slip.capped ? PINK : GREEN}
      how={how1}
      why={['You owe ' + money(bal) + ' on ' + d.name + ' and pay ' + money(pay) + ' a month, so it ends in ' + when(cmp.plan.end) + '.', 'If you skip ' + mths(skip) + ', nothing is paid down, so the end moves to ' + away(cmp.slip) + '.']}>
      {list.length > 1 ? <View style={{ marginTop: 6 }}><Chips items={list.map((x) => x.name)} sel={Math.min(sel, list.length - 1)} onSel={(i) => { setSel(i); setStep(0); }} /></View> : null}
      <View style={{ marginTop: 14 }}>
        <Step t="How many months do you skip?">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 }}>
            <View style={{ flex: 1, minWidth: 0 }}><DaySlider value={skip} onChange={setSkip} max={12} color={PINK} label="Months skipped" /></View>
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800', minWidth: 74, textAlign: 'right' }}>{mths(skip)}</Text>
          </View>
        </Step>
      </View>
    </FCard>

    <FCard icon="filter" color={BLUE} title="Your terms" head="Optional. Fill in what you know." headC={DIM}
      how={['Answer one question at a time. Tap Next to move on.', 'Look in your loan agreement or card statement for each rate or fee.', 'Leave a step empty if you are not sure. It is simply not counted.']}
      why={['The app does not keep interest or late charges for your debts, so it never guesses them.', 'Rates and fees differ by lender and country, which is why you type your own.']}>
      <View style={{ marginTop: 14 }}>
        <Step t={TITLES[step]}>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i === step ? BLUE : 'rgba(255,255,255,.25)' }} />)}</View>
          <View style={{ paddingBottom: 4 }}>{body}</View>
        </Step>
      </View>
      {step < 3 ? <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>{step > 0 ? <Btn t="Back" onPress={() => go(step - 1)} /> : <View style={{ flex: 1 }} />}<Btn t={step === 2 ? 'Done' : 'Next'} main onPress={() => go(step + 1)} /></View> : null}
    </FCard>

    <FCard icon="chart" color={PINK} title="Where it leads" head="What you owe, month by month" headC={DIM}
      how={['Read the blue line as what you owe if you keep paying.', 'The pink line is what you owe if you skip. The pink band is the months you skip.', 'Where each line reaches zero is the month you are debt-free.']}
      why={[has ? 'Your terms add interest and late charges while you skip, so the pink line rises or stays higher.' : 'No terms are filled in, so the pink line only stays flat during the skip and then falls later.', 'You pay about ' + money(cmp.extra) + (has ? ' more in total than if you keep paying.' : ' more. That is only counted once you enter your terms.')]}>
      <View style={{ marginTop: 14 }}><Step t="Amount you owe"><View style={{ marginTop: 10 }}><SlipChart plan={cmp.plan.bal} slip={cmp.slip.bal} skip={skip} /></View></Step></View>
      <Result t={cmp.slip.capped ? 'Not paid off within 5 years' : 'Debt-free ' + away(cmp.slip) + (cmp.plan.capped ? '' : ' (was ' + away(cmp.plan) + ')')} c={PINK}
        s={has ? 'You pay about ' + money(cmp.extra) + ' more in total than if you keep paying.' : 'Only the delay is counted. Add your terms above to see the money cost.'} />
    </FCard>

    <FCard icon="flag" color={GREEN} title="Your way back" head="Ways to catch up" headC={DIM}
      how={['Each line is a monthly payment once you start paying again.', 'The right side is the month you would be debt-free.', 'Ask your lender before you pay extra. Some do not allow it or charge a fee.']}
      why={back != null ? ['About ' + money(back) + ' a month brings you back to ' + when(cmp.plan.end) + ', the date you had before skipping.'] : ['The months you skip are all the months you had left, so being back on time is not possible. A bigger payment still finishes it sooner.']}>
      <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
        {back != null ? <R a={'Back on time: about ' + money(back) + ' a month'} b={when(cmp.plan.end)} c={GREEN} /> : null}
        <R a={'Pay ' + money(pay * 1.5) + ' a month'} b={away(faster)} />
        <R a={'Keep ' + money(pay) + ' a month'} b={away(cmp.slip)} />
      </View>
      <Note t="An estimate from the terms you typed. Your lender's own figures decide the real amount." />
    </FCard>
  </>);
}
