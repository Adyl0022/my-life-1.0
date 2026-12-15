import React, { useState } from 'react';
import { PuasaData } from '../lib/fasting';
import { ramadan, owedQadha } from '../lib/forecastFaith';
import { qadhaSlip } from '../lib/slipFaith';
import { dayLabel } from '../lib/forecastHealth';
import { FCard, Result, Note, Empty, Chips, GREEN, PINK, GOLD, DIM } from './forecast/Parts';
import { R, Slide } from './forecast/SlipUi';

// Forecast > If I slip > Faith. How putting qadha fasts off changes what you need each week before the next Ramadan.
// Only counts: what you owe and the days to Ramadan, the same numbers as the Qadha card. It gives no religious rulings. Nothing is saved or sent.

const dy = (n: number) => n + (n === 1 ? ' day' : ' days');
const fs = (n: number) => n + (n === 1 ? ' fast' : ' fasts');
const wk = (n: number) => n + (n === 1 ? ' week' : ' weeks');

export function FaithSlip({ p }: { p: PuasaData }) {
  const [skip, setSkip] = useState(2); const [pi, setPi] = useState(1);
  const owed = owedQadha(p); const r = ramadan(p);
  const how = ['Add any old qadha in Islamic Hub, Fasting.', 'Pick how many qadha fasts a week you usually do.', 'Drag the dot, or tap a quick choice, for the weeks you put it off. It shows what you would need each week after that.'];
  if (r.phase === 'during') return <FCard icon="checks" color={PINK} title="If you put qadha off" how={how} why={['Qadha is not fasted during Ramadan, so there is nothing to compare now.']}><Empty t="Ramadan is on now. Come back after Eid to see this." /></FCard>;
  if (owed <= 0) return <FCard icon="checks" color={GREEN} title="If you put qadha off" head="Nothing owed" headC={GREEN} how={how} why={['Your qadha count is 0.']}><Empty t="No qadha to replace, so there is nothing to put off." /></FCard>;
  const daysTo = r.daysTo; const maxW = Math.max(1, Math.min(20, Math.floor(daysTo / 7)));
  const w = Math.min(skip, maxW); const pw = [1, 2, 3][pi];
  const now = qadhaSlip(owed, pw, daysTo, 0); const q = qadhaSlip(owed, pw, daysTo, w);
  const worse = q.need > now.need;
  return (<>
    <FCard icon="checks" color={PINK} title="If you put qadha off" head={worse ? 'Then ' + fs(q.need) + ' a week' : 'Still ' + fs(q.need) + ' a week'} headC={worse ? PINK : GREEN}
      how={how}
      why={['You owe ' + fs(owed) + '. The next Ramadan starts in about ' + dy(daysTo) + '.', 'Starting now you need about ' + fs(now.need) + ' a week to finish before Ramadan.', 'After ' + wk(w) + ' off, ' + dy(q.daysLeft) + ' are left, which is ' + wk(q.weeksFree) + ', so you would need about ' + fs(q.need) + ' a week.']}>
      <Chips items={['1 a week', '2 a week', '3 a week']} sel={pi} onSel={setPi} />
      <Slide q="How many weeks do you put it off?" value={w} onChange={setSkip} min={0} max={maxW} unit={wk} label="Weeks off" chips={[1, 2, 4, 8]} />
      <R a="You owe" b={fs(owed)} />
      <R a="Needed a week if you start now" b={fs(now.need)} c={GREEN} />
      <R a={'Needed a week after ' + wk(w)} b={q.weeksFree > 0 ? fs(q.need) : 'No full week left'} c={worse ? PINK : undefined} />
      <R a={'At ' + fs(pw) + ' a week, finished before Ramadan?'} b={q.before ? 'Yes' : 'No'} c={q.before ? GREEN : PINK} />
    </FCard>
    <FCard icon="flag" color={GREEN} title="Your way back" head="Catch up" headC={DIM}
      how={['Start with a number you can keep every week.', 'Monday and Thursday are days many people choose.']}
      why={['The needed number is your qadha ÷ the full weeks left before Ramadan.', 'Ramadan is about ' + dayLabel(daysTo) + '.']}>
      <R a="Start now at" b={fs(now.need) + ' a week'} c={GREEN} />
      {w > 0 ? <R a={'Start after ' + wk(w) + ' at'} b={q.weeksFree > 0 ? fs(q.need) + ' a week' : 'Not enough weeks'} c={worse ? PINK : undefined} /> : null}
      <Note t="Counts only. For a ruling on delayed qadha, ask a scholar you trust." />
    </FCard>
  </>);
}
