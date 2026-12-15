import React, { useState } from 'react';
import { rideBase, taskDue, partsDue, renewals, VehLike } from '../lib/forecastRecord';
import { lateAfter, stillAhead, DueItem } from '../lib/slipRecord';
import { dayLabel } from '../lib/forecastHealth';
import { FCard, Result, Note, Empty, GREEN, PINK, GOLD, DIM } from './forecast/Parts';
import { R, Slide } from './forecast/SlipUi';

// Forecast > If I slip > Record. What is due or has ended if you put your vehicle's upkeep off for a while.
// Uses the days-until-due the Record cards already work out (service tasks, parts, road tax, insurance, licence). No costs are guessed. Nothing is saved or sent.

const dy = (n: number) => n + (n === 1 ? ' day' : ' days');
export const dueItems = (v: VehLike): DueItem[] => {
  const r = rideBase(v);
  const t = taskDue(v, r.perDay).map((x) => ({ name: x.name, due: x.due as number }));
  const p = partsDue(v, r.perDay).filter((x: any) => x.days != null || x.left < 0).map((x: any) => ({ name: x.name + ' (part)', due: x.left < 0 ? -1 : (x.days as number) }));
  const n = renewals(v).map((x) => ({ name: x.name, due: x.left }));
  return t.concat(p, n);
};

export function RecordSlip({ v }: { v: VehLike }) {
  const [skip, setSkip] = useState(30);
  const items = dueItems(v);
  const how = ['Add maintenance tasks, parts and renewal dates in My Vehicle, and two odometer readings.', 'Drag the dot, or tap a quick choice, for the days you put the upkeep off.', 'The next cards show what is late by then and what comes next.'];
  if (!items.length) return <FCard icon="tool" color={PINK} title="If you put off upkeep" how={how} why={['No service task, part or renewal date has a due time yet.']}><Empty t="Add a maintenance task or a renewal date in My Vehicle to see this." /></FCard>;
  const a = lateAfter(items, skip); const nx = stillAhead(items, skip);
  const none = a.list.length === 0;
  return (<>
    <FCard icon="tool" color={PINK} title="If you put off upkeep" head={none ? 'Nothing falls due' : a.list.length + (a.list.length === 1 ? ' thing late' : ' things late')} headC={none ? GREEN : PINK}
      how={how}
      why={[a.already ? a.already + (a.already === 1 ? ' is' : ' are') + ' already late.' : 'Nothing is late yet.', 'In ' + dy(skip) + ' of doing nothing, ' + a.newly + ' more would reach their due time.', 'Task and part days use how far you ride a day lately.']}>
      <Slide q="How many days do you put it off?" value={skip} onChange={setSkip} min={0} max={180} unit={dy} label="Days off" chips={[7, 30, 90, 180]} />
      {none ? <Empty t={'Nothing is due within ' + dy(skip) + '.'} /> : a.list.slice(0, 6).map((x, i) => <R key={i} a={x.name} b={'Late ' + dy(x.over) + ' by then'} c={x.due < 0 ? PINK : GOLD} />)}
    </FCard>

    <FCard icon="flag" color={GREEN} title="Your way back" head="What to do first" headC={DIM}
      how={['Do the late items first, starting with the one that is most overdue.', 'Then the items on the next line, soonest first.']}
      why={['Items are ordered by how overdue they are. Renewals such as road tax, insurance and licence have fixed dates, so they come first when late.']}>
      {a.list.length ? <R a="Do first" b={a.list[0].name} c={PINK} /> : null}
      {a.list.slice(1, 4).map((x, i) => <R key={i} a="Then" b={x.name} />)}
      {nx.slice(0, 3).map((x, i) => <R key={'n' + i} a={x.name + ' comes next'} b={'About ' + dayLabel(skip + x.in)} />)}
      <Note t="An estimate from your own records. Follow your maker's service book." />
    </FCard>
  </>);
}
