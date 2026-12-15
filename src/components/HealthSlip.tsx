import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { HData } from '../lib/habit';
import { sleepDebt, stepsBase, dayLabel, r1, SLEEP_TARGET } from '../lib/forecastHealth';
import { sleepRun, sleepAfter, nightsBack, stepsRun, stepsDaysBack, HEALTH_DAYS } from '../lib/slipHealth';
import { FCard, Step, Result, Note, Empty, Chips, GREEN, PINK, DIM } from './forecast/Parts';
import { Slide } from './forecast/SlipUi';
import { SlipChart } from './forecast/SlipChart';
import { numLoc } from '../lib/numLoc';

// Forecast > If I slip > Health. What a few short nights or low-step days do to the numbers you logged yourself.
// Only your own sleep and step logs are used (the same 7 days as the Health cards). Numbers only, not medical advice. Nothing is saved or sent.

const PURP = '#b794ff';
const n0 = (n: number) => Math.round(n).toLocaleString(numLoc());
const hrs = (n: number) => { const v = r1(n); return v + (v === 1 ? ' hour' : ' hours'); };
const dy = (n: number) => n + (n === 1 ? ' day' : ' days');
const ng = (n: number) => n + (n === 1 ? ' night' : ' nights');
function R({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 12 }}>
      <Text style={{ flex: 1, minWidth: 0, color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18 }}>{a}</Text>
      <Text style={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{b}</Text>
    </View>
  );
}
const Q = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 16 }}>{t}</Text>;

export function HealthSlip({ h }: { h: HData }) {
  const [skip, setSkip] = useState(3); const [hi, setHi] = useState(1); const [li, setLi] = useState(1);
  const s = sleepDebt(h), st = stepsBase(h);
  const okSleep = s.nights >= 3, okSteps = st.days >= 3;
  if (!okSleep && !okSteps) return <FCard icon="moon" color={PURP} title="If you slip" how={['Log your sleep and steps in Habit & Health.', 'Then drag the line to see what a few short nights or low-step days do.', 'Only what you log is used.']} why={['At least 3 logged nights or 3 days with steps are needed for a fair average.']}><Empty t="Log your sleep or steps for at least 3 days in Habit & Health to see this." /></FCard>;
  const hours = [4, 5, 6][hi], low = [0, 2000, 4000][li];
  const sl = okSleep ? sleepAfter(s.debt, skip, hours, SLEEP_TARGET) : 0;
  const slN = okSleep ? nightsBack(s.debt, s.avg, skip, hours, 0) : 0;
  const slE = okSleep ? [0.5, 1, 1.5].map((x) => nightsBack(s.debt, s.avg, skip, hours, x)) : [];
  const spRun = okSleep ? sleepRun(s.debt, s.avg, skip, hours, 0) : null;
  const spPlan = okSleep ? sleepRun(s.debt, s.avg, 0, hours, 0) : null;
  const stDays = okSteps ? stepsDaysBack(st.avg, skip, low, st.avg) : 0;
  const stRun = okSteps ? stepsRun(st.avg, skip, low, st.avg) : null;
  const stPlan = okSteps ? stepsRun(st.avg, 0, low, st.avg) : null;
  const stMore = okSteps ? [1000, 2000, 3000].map((x) => stepsDaysBack(st.avg, skip, low, st.avg + x)) : [];
  const nxt = (n: number) => (n < 0 || n > HEALTH_DAYS ? 'More than 2 months' : n === 0 ? 'Right away' : dayLabel(skip + n - 1) + ' · ' + dy(n));
  const lowW = low === 0 ? 'almost no steps' : n0(low) + ' steps';
  return (<>
    <FCard icon="calclock" color={PINK} title="If you slip" head={dy(skip) + ' off track'} headC={PINK}
      how={['Drag the white dot along the chart, or tap a quick choice, for the days you fall short.', 'Pick how little you sleep and how few steps you walk on those days.', 'The next cards show what that does and how long it takes to get back.']}
      why={['Your last logged days are the starting point: ' + (okSleep ? hrs(s.avg) + ' of sleep a night' : 'no sleep average yet') + ' and ' + (okSteps ? n0(st.avg) + ' steps a day' : 'no steps average yet') + '.', 'This only shows numbers from what you log. It is not medical advice.']}>
      <Slide q="How many days do you fall short?" value={skip} onChange={setSkip} min={1} max={14} unit={dy} label="Days short" chips={[1, 3, 7, 14]}
        chart={(okSleep && spRun && spPlan) ? <SlipChart plan={spPlan!.path.slice(0, spRun!.path.length)} slip={spRun!.path} skip={skip} unit="Nights from now" a="Sleep as usual" b="Short nights" label="Chart of sleep debt each night" fmt={(v) => String(r1(v))} onSkip={setSkip} min={1} max={14} tag={dy} /> : (okSteps && stRun && stPlan) ? <SlipChart plan={Array.from({ length: stRun!.path.length }, () => st.avg)} slip={stRun!.path} skip={skip} unit="Days from now" a="Walk as usual" b="Low days" label="Chart of your 7-day step average" fmt={(v) => (v >= 1000 ? r1(v / 1000) + 'k' : String(Math.round(v)))} onSkip={setSkip} min={1} max={14} tag={dy} /> : undefined} />
      {okSleep ? <><Q t="Sleep on those nights" /><Chips items={['4 hours', '5 hours', '6 hours']} sel={hi} onSel={setHi} /></> : null}
      {okSteps ? <><Q t="Steps on those days" /><Chips items={['Almost none', '2,000', '4,000']} sel={li} onSel={setLi} /></> : null}
    </FCard>

    {okSleep && spRun && spPlan ? <FCard icon="moon" color={PURP} title="Sleep" head={sl <= s.debt + 0.05 ? 'No extra sleep debt' : hrs(sl) + ' of sleep debt'} headC={sl <= s.debt + 0.05 ? GREEN : PURP}
      how={['The blue line is your sleep debt if you keep sleeping as usual.', 'The purple-pink line is the debt if you sleep ' + hrs(hours) + ' for ' + ng(skip) + '.', 'It comes back down only on nights above ' + SLEEP_TARGET + ' hours.']}
      why={['Now your sleep debt is ' + hrs(s.debt) + ' (the hours below ' + SLEEP_TARGET + ' over your last ' + ng(s.nights) + ').', ng(skip) + ' of ' + hrs(hours) + ' add ' + hrs(Math.max(0, SLEEP_TARGET - hours)) + ' each, so it becomes ' + hrs(sl) + '.', 'Afterwards you sleep your usual ' + hrs(s.avg) + ', so each night pays back ' + hrs(Math.max(0, s.avg - SLEEP_TARGET)) + '.']}>
      <Result t={slN < 0 ? 'Not paid back at your usual sleep' : slN === 0 ? 'Nothing to pay back' : 'Back to ' + hrs(s.debt) + ' ' + nxt(slN)} c={PURP}
        s={slN < 0 ? 'Your usual sleep is ' + hrs(s.avg) + ', not above ' + SLEEP_TARGET + ' hours, so the debt does not go down. See the way back below.' : 'At your usual ' + hrs(s.avg) + ' a night.'} />
      <View style={{ marginTop: 6 }}>
        {[0.5, 1, 1.5].map((x, i) => <R key={i} a={'Bed ' + (x === 1 ? '1 hour' : x === 0.5 ? '30 minutes' : '1.5 hours') + ' earlier'} b={nxt(slE[i])} c={slE[i] >= 0 && slN !== 0 ? GREEN : undefined} />)}
      </View>
    </FCard> : null}

    {okSteps && stRun && stPlan ? <FCard icon="shoes" color={GREEN} title="Steps" head={'Average falls to ' + n0(stRun.path[Math.min(skip, stRun.end)] || 0)} headC={PINK}
      how={['The blue line is your 7-day step average if you keep walking as usual.', 'The pink line is the average if you walk ' + lowW + ' for ' + dy(skip) + '.', 'Where it meets the blue line again is when you are back.']}
      why={['Your 7-day average is ' + n0(st.avg) + ' steps now.', 'The average counts the last 7 days, so a few low days pull it down and it returns once they leave the 7 days or you walk more.']}>
      {okSleep && spRun && spPlan ? (
      <View style={{ marginTop: 14 }}><Step t="7-day average steps"><View style={{ marginTop: 10 }}>
        <SlipChart plan={Array.from({ length: stRun.path.length }, () => st.avg)} slip={stRun.path} skip={skip} unit="Days from now" a="Walk as usual" b="Low days" label="Chart of your 7-day step average" fmt={(v) => (v >= 1000 ? r1(v / 1000) + 'k' : String(Math.round(v)))} />
      </View></Step></View>
      ) : null}
      <Result t={stDays < 0 ? 'Not back within 2 months' : stDays === 0 ? 'No drop to recover' : 'Back to ' + n0(st.avg) + ' ' + nxt(stDays)} c={PINK}
        s={'If you walk your usual ' + n0(st.avg) + ' after the low days.'} />
      <View style={{ marginTop: 6 }}>
        {[1000, 2000, 3000].map((x, i) => <R key={i} a={'Walk ' + n0(st.avg + x) + ' a day (' + n0(x) + ' more)'} b={nxt(stMore[i])} c={stMore[i] >= 0 && stDays !== 0 ? GREEN : undefined} />)}
      </View>
      <Note t="Only days you logged are counted. A general guide, not medical advice." />
    </FCard> : null}
  </>);
}
