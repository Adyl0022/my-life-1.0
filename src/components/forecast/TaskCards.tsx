import React, { useState } from 'react';
import { View } from 'react-native';
import { EqPills } from '../TabSlide';
import { slideOpen } from '../EditBox';
import { FTask, lateBase, daysToClear, weekLoad, doneRate, repeatsAhead, prioSoon, bestDay, doneRun } from '../../lib/forecastTasks';
import { dayLabel } from '../../lib/forecastHealth';
import { dateOf } from '../../lib/habit';
import { useStored } from '../../lib/store';
import { FCard, Row, Step, Result, Note, Empty, GREEN, GOLD, PINK } from './Parts';

const BLUE = '#7c9cff', ORANGE = '#ffa06b';
const change = (f: () => void) => { slideOpen(); f(); };
const days = (n: number) => n + (n === 1 ? ' day' : ' days');
const tasks = (n: number) => n + (n === 1 ? ' task' : ' tasks');
const WDN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const offName = (o: number) => (o === 0 ? 'Today' : o === 1 ? 'Tomorrow' : WDN[dateOf(o).getDay()] + ' ' + dayLabel(o));
const Tabs = ({ t, i, set }: { t: string[]; i: number; set: (k: number) => void }) => <View style={{ marginTop: 10 }}><EqPills tabs={t} index={i} onChange={(k) => change(() => set(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>;

// ---------- Late tasks ----------
export function LateCard({ ts }: { ts: FTask[] }) {
  const [i, setI] = useState(1);
  const [gs] = useStored<{ rest?: string[] }>('ml_gentle', {});
  const l = lateBase(ts, undefined, gs.rest || []); const w = weekLoad(ts);
  const how = ['Nothing to type. It uses the tasks in Daily Planner that are past their date and not done.', 'Pick how many late tasks a day you could finish, on top of the day\'s own tasks.', 'It shows the day your late list would be empty.'];
  if (l.late === 0) return <FCard icon="checks" color={GREEN} title="Late tasks" head="Nothing late" headC={GREEN} how={how} why={['No task with a past date is still open.']}><Result t="All caught up" s={'You have ' + tasks(w.total) + ' in the next 7 days.'} /></FCard>;
  const per = [1, 2, 3][i]; const d = daysToClear(l.late, per);
  return (
    <FCard icon="checks" color={ORANGE} title="Late tasks" head={tasks(l.late) + ' past their date'} headC={ORANGE} how={how}
      why={[
        tasks(l.late) + ' have a date before today and are not done. The oldest is ' + days(l.oldest) + ' late.' + (l.prio ? ' ' + l.prio + ' of them ' + (l.prio === 1 ? 'is a' : 'are') + ' Priority.' : ''),
        'Finishing ' + per + ' a day, ' + l.late + ' ÷ ' + per + ' rounds up to ' + days(d) + ', with today as day 1.',
        'You also have ' + tasks(w.total) + ' due in the next 7 days, so pick a pace you can keep.',
      ]}>
      <Tabs t={['1 a day', '2 a day', '3 a day']} i={i} set={setI} />
      <Step t="Step 1 · Late now"><Row a="Late tasks" b={tasks(l.late)} c={ORANGE} /><Row a="Oldest" b={days(l.oldest) + ' late'} />{l.prio ? <Row a="Priority" b={tasks(l.prio)} c={PINK} /> : null}</Step>
      <Step t={'Step 2 · At ' + per + ' a day'}><Row a={l.late + ' ÷ ' + per} b={days(d)} /></Step>
      <Step t="Step 3 · Also coming up"><Row a="Due in the next 7 days" b={tasks(w.total)} /></Step>
      <Result t={'Late list empty by ' + dayLabel(d - 1)} s={l.prio ? 'Start with the Priority ones.' : 'Start with the oldest.'} c={ORANGE} />
    </FCard>
  );
}

// ---------- Next 7 days ----------
export function WeekLoadCard({ ts }: { ts: FTask[] }) {
  const w = weekLoad(ts);
  const how = ['Nothing to type. It counts tasks due on each of the next 7 days, repeats included.', 'It finds your busiest and lightest day, so you can move a task from one to the other.'];
  if (w.total === 0) return <FCard icon="cal" color={BLUE} title="Next 7 days" head="Nothing planned" headC={GREEN} how={how} why={['No open task has a date in the next 7 days.']}><Empty t="Give your tasks a date in Daily Planner to see your week." /></FCard>;
  const even = w.max - w.min <= 1;
  return (
    <FCard icon="cal" color={BLUE} title="Next 7 days" head={tasks(w.total) + ' coming up'} headC={BLUE} how={how}
      why={['Each open task with a date is counted on its day. A repeating task is counted on every day it comes back.', 'Your busiest day is ' + offName(w.busy) + ' with ' + tasks(w.max) + '. Your lightest is ' + offName(w.light) + ' with ' + tasks(w.min) + '.', even ? 'Your week is already spread out evenly.' : 'Moving ' + Math.floor((w.max - w.min) / 2) + ' from the busiest to the lightest day would even it out.']}>
      <Step t="Step 1 · Each day">{w.per.map((n, o) => <Row key={o} a={o === 0 ? 'Today' : o === 1 ? 'Tomorrow' : WD3[dateOf(o).getDay()] + ' ' + dayLabel(o)} b={tasks(n)} c={o === w.busy && !even ? ORANGE : undefined} />)}</Step>
      <Step t="Step 2 · Average"><Row a={w.total + ' ÷ 7'} b={(Math.round((w.total / 7) * 10) / 10) + ' a day'} /></Step>
      <Result t={even ? 'Your week looks even' : 'Busiest: ' + offName(w.busy)} s={even ? 'No day stands out.' : 'Move ' + tasks(Math.floor((w.max - w.min) / 2)) + ' to ' + offName(w.light) + ' to spread the load.'} c={even ? GREEN : BLUE} />
    </FCard>
  );
}

// ---------- Done rate ----------
export function RateCard({ ts }: { ts: FTask[] }) {
  const r = doneRate(ts); const w = weekLoad(ts);
  const how = ['Nothing to type. It looks at tasks that were due in the last 30 days.', 'It works out how many of them you finished, then uses that rate on the next 7 days.'];
  if (r.due < 3) return <FCard icon="bars" color={BLUE} title="Finish rate" how={how} why={['At least 3 tasks with a date in the last 30 days are needed. You have ' + r.due + '.']}><Empty t="Keep adding dated tasks for a few weeks to see this." /></FCard>;
  const exp = Math.round((w.total * r.pct) / 100);
  const c = r.pct >= 80 ? GREEN : r.pct >= 50 ? GOLD : PINK;
  return (
    <FCard icon="bars" color={BLUE} title="Finish rate" head={r.pct + '% of tasks finished'} headC={c} how={how}
      why={['In the last 30 days, ' + tasks(r.due) + ' were due and ' + r.done + ' are done: ' + r.done + ' ÷ ' + r.due + ' = ' + r.pct + '%.', 'If the next 7 days go the same way, about ' + exp + ' of the ' + tasks(w.total) + ' coming up would get done.', r.pct < 80 ? 'Fewer tasks a day, or splitting big ones into steps, usually lifts the rate.' : 'That is a strong rate.']}>
      <Step t="Step 1 · Last 30 days"><Row a="Due" b={tasks(r.due)} /><Row a="Done" b={tasks(r.done)} /></Step>
      <Step t="Step 2 · Your rate"><Row a={r.done + ' ÷ ' + r.due} b={r.pct + '%'} c={c} /></Step>
      <Step t="Step 3 · Next 7 days"><Row a={w.total + ' × ' + r.pct + '%'} b={'About ' + exp} /></Step>
      <Result t={'About ' + exp + ' of ' + w.total + ' done next week'} s="At your usual rate." c={c} />
    </FCard>
  );
}

// ---------- Repeating tasks ----------
export function RepeatCard({ ts }: { ts: FTask[] }) {
  const r = repeatsAhead(ts, 30);
  const how = ['Nothing to type. It uses tasks set to repeat in Daily Planner.', 'It counts how many times each one comes back in the next 30 days.'];
  if (r.tasks === 0) return <FCard icon="repeat" color={BLUE} title="Repeating tasks" how={how} why={['No open task is set to repeat.']}><Empty t="Set a task to repeat in Daily Planner to see this." /></FCard>;
  return (
    <FCard icon="repeat" color={BLUE} title="Repeating tasks" head={r.total + ' times in the next 30 days'} headC={BLUE} how={how}
      why={['You have ' + tasks(r.tasks) + ' that repeat. Each one is stepped forward from its next date: every day, week, month or your own number of days.', 'Added up, they come back ' + r.total + ' times in the next 30 days, about ' + (Math.round((r.total / 30) * 10) / 10) + ' a day.']}>
      <Step t="Step 1 · Each repeating task">{r.rows.slice(0, 5).map((x, k) => <Row key={k} a={x.name} b={x.n + (x.n === 1 ? ' time' : ' times')} />)}{r.rows.length > 5 ? <Row a={'And ' + (r.rows.length - 5) + ' more'} b="" /> : null}</Step>
      <Step t="Step 2 · Added up"><Row a="Next 30 days" b={r.total + ' times'} /><Row a="A day on average" b={(Math.round((r.total / 30) * 10) / 10) + ' times'} /></Step>
      <Result t={r.total + ' repeats in 30 days'} s={r.total / 30 > 5 ? 'That is a lot each day. Some may fit better weekly.' : 'A steady routine.'} c={BLUE} />
    </FCard>
  );
}

// ---------- Priority ----------
export function PrioCard({ ts }: { ts: FTask[] }) {
  const l = prioSoon(ts);
  const how = ['Mark a task as Priority in Daily Planner.', 'The card lists Priority tasks that are late or due in the next 7 days, soonest first.'];
  if (!l.length) return <FCard icon="target" color={ORANGE} title="Priority tasks" head="None due this week" headC={GREEN} how={how} why={['No open Priority task is late or due in the next 7 days.']}><Result t="Clear" s="No Priority task needs you this week." /></FCard>;
  const late = l.filter((x) => x.off < 0).length;
  const w = (o: number) => (o < 0 ? days(-o) + ' late' : o === 0 ? 'Today' : o === 1 ? 'Tomorrow' : 'In ' + days(o));
  return (
    <FCard icon="target" color={ORANGE} title="Priority tasks" head={tasks(l.length) + ' need you soon'} headC={ORANGE} how={how}
      why={[tasks(l.length) + ' marked Priority are late or due in the next 7 days.' + (late ? ' ' + late + ' of them ' + (late === 1 ? 'is' : 'are') + ' already late.' : ''), 'The soonest is "' + l[0].name + '", ' + w(l[0].off).toLowerCase() + '.']}>
      <Step t="Step 1 · Soonest first">{l.slice(0, 5).map((x, k) => <Row key={k} a={x.name} b={w(x.off)} c={x.off < 0 ? PINK : x.off === 0 ? ORANGE : undefined} />)}</Step>
      <Result t={'Next: ' + l[0].name} s={w(l[0].off) + '.'} c={l[0].off < 0 ? PINK : ORANGE} />
    </FCard>
  );
}

// ---------- Best day ----------
export function BestDayCard({ ts }: { ts: FTask[] }) {
  const b = bestDay(ts);
  const how = ['Nothing to type. It counts the tasks you finished in the last 8 weeks by day of the week.', 'Plan your bigger tasks on the day you finish the most.'];
  if (b.total < 5) return <FCard icon="spark" color={BLUE} title="Your best day" how={how} why={['At least 5 finished tasks in the last 8 weeks are needed. You have ' + b.total + '.']}><Empty t="Finish a few more tasks to see your best day." /></FCard>;
  const order = [1, 2, 3, 4, 5, 6, 0];
  const tops = order.filter((d) => b.by[d] === b.max); const topName = tops.map((d) => WDN[d] + 's').join(' and ');
  return (
    <FCard icon="spark" color={BLUE} title="Your best day" head={topName} headC={GREEN} how={how}
      why={['In the last 8 weeks you finished ' + tasks(b.total) + '. ' + (tops.length > 1 ? topName + ' tie with ' + b.max + ' each, more than any other day.' : b.max + ' of them were on a ' + WDN[b.best] + ', more than any other day.'), 'That is ' + Math.round((b.max / b.total) * 100) + '% of your finished tasks.']}>
      <Step t="Step 1 · Finished, last 8 weeks">{order.map((d) => <Row key={d} a={WDN[d]} b={tasks(b.by[d])} c={b.by[d] === b.max ? GREEN : undefined} />)}</Step>
      <Result t={'Plan big tasks on ' + topName} s={'Your next ' + WDN[b.best] + ' is ' + dayLabel(((b.best - new Date().getDay() + 7) % 7)) + '.'} />
    </FCard>
  );
}

// ---------- Run ----------
export function DoneRunCard({ ts }: { ts: FTask[] }) {
  const s = doneRun(ts);
  const how = ['A day counts when you finish at least one task in Daily Planner.', 'It shows your current run of days in a row, your best, and the day you would beat it.'];
  return (
    <FCard icon="flag" color={GOLD} title="Finishing run" head={'Now ' + days(s.cur) + ' · best ' + days(s.best)} headC={GOLD} how={how}
      why={['Your current run is ' + days(s.cur) + ' and your best in the last year is ' + days(s.best) + '.', s.todayIn ? 'You finished a task today, so today counts.' : 'Finish a task today to keep the run going.', s.best === 0 ? 'One finished task starts your first run.' : 'To beat your best you need ' + days(s.need) + ' more in a row.']}>
      <Step t="Step 1 · Today"><Row a="Finished a task" b={s.todayIn ? 'Yes' : 'Not yet'} c={s.todayIn ? GREEN : GOLD} /></Step>
      <Step t="Step 2 · Your runs"><Row a="Current run" b={days(s.cur)} /><Row a="Best run" b={days(s.best)} /></Step>
      {s.best === 0 ? <Result t="Start today" s="Finish one task today to begin." c={GOLD} />
        : <Result t={'Beat your best ' + (s.endOff === 0 ? 'today' : 'on ' + dayLabel(s.endOff))} s={s.cur === s.best ? 'You are on your best run now. One more day sets a new best.' : 'Finish at least one task every day until then.'} c={GOLD} />}
      <Note t="Done tasks you deleted are not counted." />
    </FCard>
  );
}
