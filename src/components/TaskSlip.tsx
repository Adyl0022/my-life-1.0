import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from './Txt';
import { FTask } from '../lib/forecastTasks';
import { taskBase, taskRun, afterSkip, daysBack, usualPace, TASK_DAYS } from '../lib/slipTasks';
import { FCard, Step, Result, Note, GREEN, PINK, DIM } from './forecast/Parts';
import { Slide } from './forecast/SlipUi';
import { SlipChart, BLUE } from './forecast/SlipChart';
import { dayLabel } from '../lib/forecastHealth';

// Forecast > If I slip > Tasks. What happens to the tasks waiting if you leave them for a few days, and the way back.
// Uses only the Daily Planner list (due dates, repeats, what you finished in the last 28 days). Nothing is saved or sent.

const tk = (n: number) => n + (n === 1 ? ' task' : ' tasks');
const dy = (n: number) => n + (n === 1 ? ' day' : ' days');
const pace = (p: number) => (p <= 0 ? 'No tasks' : (Math.round(p * 10) / 10) + (p === 1 ? ' task' : ' tasks') + ' a day');
function R({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 12 }}>
      <Text style={{ flex: 1, minWidth: 0, color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18 }}>{a}</Text>
      <Text style={{ flexShrink: 0, maxWidth: '45%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{b}</Text>
    </View>
  );
}

export function TaskSlip({ ts, rest }: { ts: FTask[]; rest?: string[] }) {
  const [skip, setSkip] = useState(3);
  const b = taskBase(ts, rest || []);
  if (!b.any) return null;
  const p0 = usualPace(b);
  const plan = taskRun(b, 0, p0), slip = taskRun(b, skip, p0);
  const aft = afterSkip(b, skip);
  // The chart shows the week's trend, not each day: repeating tasks fall due on some days and not others, which makes a daily zigzag.
  const smooth = (a: number[]) => a.map((_, i) => { const lo = Math.max(0, i - 3), hi = Math.min(a.length - 1, i + 3); let t = 0; for (let k = lo; k <= hi; k++) t += a[k]; return t / (hi - lo + 1); });
  const sp = smooth(plan.path), ss = smooth(slip.path);
  const small = Math.max(...sp, ...ss, 1) < 4;
  const base = Math.round(plan.path[Math.min(skip, plan.end)] || 0);
  const more = Math.max(0, aft.waiting - base);
  const back = daysBack(b, skip, p0);
  const none = more === 0;
  const lbl = (n: number) => (n < 0 || n > TASK_DAYS ? 'More than 3 months' : n === 0 ? 'Right away' : dayLabel(skip + n - 1) + ' · ' + dy(n));
  const opts = [p0, p0 + 1, p0 + 2];
  const usedWord = b.done28 >= 3 ? 'you finished ' + tk(b.done28) + ' in the last 28 days' : 'there are too few finished tasks to know your usual pace, so it is the pace tasks arrive';
  const how1 = ['Drag the white dot along the chart, or tap a quick choice, for the days you leave your tasks.', 'The next cards show how many pile up and how long it takes to catch up.', 'Tasks that repeat count on the days they fall due.'];
  return (<>
    <FCard icon="calclock" color={PINK} title="If you leave tasks" head={none ? 'Nothing extra piles up' : tk(more) + ' more waiting'} headC={none ? GREEN : PINK}
      how={how1}
      why={['Right now ' + tk(b.late) + (b.late === 1 ? ' is' : ' are') + ' late' + (b.lateHigh ? ', ' + b.lateHigh + ' of high priority.' : '.'), 'In ' + dy(skip) + ' with nothing done, tasks that fall due join them. That makes ' + tk(aft.waiting) + ' waiting' + (aft.high ? ', ' + aft.high + ' of high priority.' : '.')]}>
      <Slide q="How many days do you leave your tasks?" value={skip} onChange={setSkip} min={1} max={14} unit={dy} label="Days left" chips={[1, 3, 7, 14]}
        chart={<SlipChart plan={sp} slip={ss} skip={skip} unit="Days from now (average of a week)" a="Keep going" b="If you leave them" label="Chart of tasks waiting each day, if you keep going and if you leave them" fmt={(v) => (small ? String(Math.round(v * 10) / 10) : String(Math.round(v)))} onSkip={setSkip} min={1} max={14} tag={dy} />} />
      <R a="Waiting now" b={tk(b.late)} />
      <R a={'Waiting after ' + dy(skip)} b={tk(aft.waiting)} c={none ? undefined : PINK} />
      {aft.high ? <R a="High priority among them" b={String(aft.high)} c={PINK} /> : null}
    </FCard>

    <FCard icon="chart" color={PINK} title="Where it leads" head="Tasks waiting, day by day" headC={DIM}
      how={['The blue line is the tasks waiting if you keep going as usual.', 'The pink line is the tasks waiting if you leave them. The pink band is the days you leave them.', 'Where a line reaches zero is the day you are caught up.']}
      why={['The pile grows during the days you leave, then falls at your usual pace: ' + usedWord + '.', 'Tasks keep falling due while you catch up, so the fall is slower than the pace alone.']}>
      <Result t={back < 0 ? 'Not caught up within 3 months at this pace' : back === 0 ? 'No catching up needed' : 'Caught up ' + lbl(back)} c={PINK}
        s={back < 0 ? 'Tasks arrive about as fast as you finish them. See the way back below.' : 'At your usual pace of ' + pace(p0) + '.'} />
    </FCard>

    <FCard icon="flag" color={GREEN} title="Your way back" head="Ways to catch up" headC={DIM}
      how={['Each line is how many tasks you finish a day once you start again.', 'The right side is when the pile is gone.', 'Start with the high priority ones.']}
      why={['Your usual pace is ' + pace(p0) + ' (' + usedWord + ').', 'Finishing one or two more a day brings the date closer.']}>
      <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
        {opts.map((p, i) => { const n = daysBack(b, skip, p); return <R key={i} a={i === 0 ? 'Your usual: ' + pace(p) : pace(p) + (i === 1 ? ' (one more)' : ' (two more)')} b={lbl(n)} c={n >= 0 && i > 0 ? GREEN : undefined} />; })}
      </View>
      <Note t="An estimate from your Daily Planner. New tasks you add later change it." />
    </FCard>
  </>);
}
