import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { AmountField } from './AmountField';
import { MoneyBase } from '../lib/forecastData';
import { INFL, todayMoney } from '../lib/forecast';
import { fv, savePath, waitCompare, catchUpMonthly, lastsMonths } from '../lib/slipSave';
import { FCard, Step, Result, Note, Empty, Chips, GREEN, PINK, DIM, money, yrsMths } from './forecast/Parts';
import { Slide } from './forecast/SlipUi';
import { SlipChart } from './forecast/SlipChart';
import { BirthYear } from './forecast/MoneyCards';

// Forecast > If I slip > Money > saving. What waiting to start saving costs by the age you stop work.
// Uses the money you have now, the monthly amount you type (or your average), one growth rate of 4% a year, and 3% prices. Nothing is saved or sent.

const RATE = 0.04;
const ages = [55, 60, 65, 70];
const yrs = (n: number) => n + (n === 1 ? ' year' : ' years');
const short = (v: number) => (v >= 1e6 ? Math.round(v / 1e5) / 10 + 'M' : v >= 1000 ? Math.round(v / 100) / 10 + 'k' : String(Math.round(v)));
function R({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 12 }}>
      <Text style={{ flex: 1, minWidth: 0, color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18 }}>{a}</Text>
      <Text style={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{b}</Text>
    </View>
  );
}

export function SaveSlip({ b, by, setBy }: { b: MoneyBase; by: number; setBy: (n: number) => void }) {
  const Y = new Date().getFullYear(); const age = by ? Y - by : 0;
  const [ra, setRa] = useState(1); const [amt, setAmt] = useState(''); const [wait, setWait] = useState(10);
  const how = ['Type the year you were born.', 'Pick the age you stop work, and the amount you would put aside each month.', 'Drag the white dot along the chart, or tap a quick choice, for the years you wait before you start.'];
  if (!by) return (<FCard icon="hourglass" color={PINK} title="If you wait to save" how={how} why={['Your age is needed to count the years until you stop work.']}><BirthYear by={by} setBy={setBy} /></FCard>);
  const at = ages[ra]; const years = at - age;
  const typed = parseFloat(amt) || 0; const monthly = typed > 0 ? typed : b.avgSaved;
  const form = (<>
    <BirthYear by={by} setBy={setBy} />
    <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, marginTop: 16 }}>Age you stop work</Text>
    <Chips items={ages.map((x) => 'At ' + x)} sel={ra} onSel={(i) => { setRa(i); setWait(Math.min(wait, Math.max(0, ages[i] - age - 1))); }} />
    <View style={{ marginTop: 14 }}><AmountField value={amt} onChangeText={setAmt} zeroOk label={'Put aside each month (empty = your average ' + money(b.avgSaved) + ')'} /></View>
  </>);
  if (years <= 0) return (<FCard icon="hourglass" color={PINK} title="If you wait to save" how={how} why={['You are already ' + age + ', so there are no years left to count to ' + at + '.']}>{form}<Empty t={'Pick a later age. You are already ' + age + '.'} /></FCard>);
  if (monthly <= 0) return (<FCard icon="hourglass" color={PINK} title="If you wait to save" how={how} why={['Without a monthly amount there is nothing to compare, so the app waits for you to type one.']}>{form}<Empty t="Type the amount you would put aside each month to see what waiting costs." /></FCard>);

  const maxW = Math.min(30, years - 1); const w = Math.min(wait, Math.max(0, maxW));
  const c = waitCompare(b.have, monthly, years, w, RATE);
  const cu = catchUpMonthly(b.have, monthly, years, w, RATE);
  const toDay = (v: number) => todayMoney(v, years, INFL);
  const path = savePath(b.have, monthly, years, w, RATE), plan = savePath(b.have, monthly, years, 0, RATE);
  const lasts = (v: number) => (b.need > 0 ? yrsMths(Math.floor(lastsMonths(toDay(v), b.need))) : '');
  const none = c.gap < 1;
  return (<>
    <FCard icon="hourglass" color={PINK} title="If you wait to save" head={none ? 'No difference' : money(c.gap) + ' less at ' + at} headC={none ? GREEN : PINK}
      how={how}
      why={['You are about ' + age + ' and stop work at ' + at + ', which is ' + yrs(years) + ' from now.', 'You start with ' + money(b.have) + ' and put aside ' + money(monthly) + ' a month' + (typed > 0 ? ' (what you typed).' : ' (your average into savings).'), 'Growth is 4% a year, added every month. Money you already have keeps growing while you wait. Real returns go up and down.']}>
      {form}
      <Slide q="How many years do you wait before you start?" value={w} onChange={setWait} min={1} max={Math.max(1, maxW)} unit={yrs} label="Years you wait" chips={[1, 5, 10, 15]}
        chart={<SlipChart plan={plan} slip={path} skip={w} unit="Years from now" a="Start now" b="If you wait" label="Chart of your money each year, if you start now and if you wait" fmt={short} onSkip={setWait} min={1} max={Math.max(1, maxW)} tag={yrs} />} />
      <R a={'Start now, money at ' + at} b={money(c.now)} c={GREEN} />
      <R a={'Start in ' + yrs(w) + ', money at ' + at} b={money(c.late)} c={PINK} />
      <R a="Never add anything" b={money(c.never)} />
    </FCard>

    <FCard icon="chart" color={PINK} title="Where it leads" head="Your money, year by year" headC={DIM}
      how={['The blue line is your money if you start now.', 'The pink line is your money if you wait. The pink band is the years you wait.', 'The gap at the right edge is what waiting costs by age ' + at + '.']}
      why={['Early years grow most because the growth also grows. The years you skip are the ones that would have grown longest.', 'In today\'s money (prices up 3% a year) the gap is about ' + money(toDay(c.gap)) + '.']}>
      <Result t={none ? 'Waiting makes no difference' : 'About ' + money(c.gap) + ' less at ' + at} c={PINK}
        s={none ? undefined : 'Worth about ' + money(toDay(c.gap)) + ' in today\'s money. ' + (b.need > 0 ? 'Your money at ' + at + ' would cover about ' + lasts(c.now) + ' of your usual costs if you start now, and about ' + lasts(c.late) + ' if you wait (in today\'s money, middle growth).' : '')} />
    </FCard>

    <FCard icon="flag" color={GREEN} title="Your way back" head="If you start later" headC={DIM}
      how={['Each line is a way to start later and still arrive.', 'The right side is the monthly amount or the result.']}
      why={cu != null ? ['To reach the same money as starting now, you would put aside about ' + money(cu) + ' a month from year ' + w + ', instead of ' + money(monthly) + '.'] : ['There is no time left to start after the wait, so only what you have now grows.']}>
      <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
        {cu != null && w > 0 ? <R a={'Catch up: start in ' + yrs(w) + ' with'} b={money(cu) + ' a month'} c={GREEN} /> : null}
        <R a={'Keep ' + money(monthly) + ' a month, start in ' + yrs(w)} b={money(c.late)} />
        <R a={'Start now with ' + money(monthly) + ' a month'} b={money(c.now)} c={GREEN} />
        <R a={'Start now with ' + money(Math.round(monthly / 2)) + ' a month'} b={money(fv(b.have, Math.round(monthly / 2), years, RATE))} />
      </View>
      <Note t="An estimate, not advice. Real returns change from year to year." />
    </FCard>
  </>);
}
