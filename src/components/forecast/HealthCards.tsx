import React, { useState } from 'react';
import { View } from 'react-native';
import { EqPills } from '../TabSlide';
import { slideOpen } from '../EditBox';
import { HData } from '../../lib/habit';
import { sleepDebt, nightsToClear, stepsBase, daysToAvg, waterBase, metWith, moveBase, weightTrend, weeksToGoal, heartBase, bpCat, streakPlan, dayLabel, r1, SLEEP_TARGET, MOVE_WEEK } from '../../lib/forecastHealth';
import { FCard, Row, Step, Result, Note, Empty, GREEN, GOLD, PINK } from './Parts';
import { numLoc } from '../../lib/numLoc';

const PURP = '#b794ff', BLUE = '#7cc8ff', TEAL = '#8fe9e2';
const change = (f: () => void) => { slideOpen(); f(); };
const n0 = (n: number) => Math.round(n).toLocaleString(numLoc());
const hrs = (n: number) => { const v = r1(n); return v + (v === 1 ? ' hour' : ' hours'); };
const mins = (n: number) => n0(n) + (Math.round(n) === 1 ? ' minute' : ' minutes');
const days = (n: number) => n + (n === 1 ? ' day' : ' days');
const kg = (n: number) => r1(n) + ' kg';
const Tabs = ({ t, i, set }: { t: string[]; i: number; set: (k: number) => void }) => <View style={{ marginTop: 10 }}><EqPills tabs={t} index={i} onChange={(k) => change(() => set(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>;

// ---------- Sleep debt ----------
export function SleepCard({ h }: { h: HData }) {
  const [i, setI] = useState(1);
  const s = sleepDebt(h);
  const how = ['Log your sleep in Habit & Health each morning. Shift sleep in two parts counts if you log the total.', 'The card adds up how far below ' + SLEEP_TARGET + ' hours you slept over the last 7 nights.', 'Pick how much earlier you could go to bed. It shows how many nights it takes to pay the debt back.'];
  if (s.nights < 3) return <FCard icon="moon" color={PURP} title="Sleep debt" how={how} why={['At least 3 logged nights are needed for a fair average. You have ' + s.nights + '.']}><Empty t="Log your sleep for at least 3 nights in Habit & Health to see this." /></FCard>;
  const extra = [0.5, 1, 1.5][i]; const lbl = ['30 minutes', '1 hour', '1.5 hours'][i];
  const n = nightsToClear(s.debt, s.avg, extra); const spare = s.avg + extra - SLEEP_TARGET;
  const none = s.debt <= 0.05;
  return (
    <FCard icon="moon" color={PURP} title="Sleep debt" head={none ? 'No sleep debt this week' : hrs(s.debt) + ' of sleep debt'} headC={none ? GREEN : PURP} how={how}
      why={[
        'Over your last ' + s.nights + ' logged nights you slept ' + hrs(s.avg) + ' a night on average.',
        'Each night below ' + SLEEP_TARGET + ' hours adds the missing time to the debt. Added up, that is ' + hrs(s.debt) + '.',
        'Going to bed ' + lbl + ' earlier makes your usual night ' + hrs(s.avg + extra) + '. Only the part above ' + SLEEP_TARGET + ' hours pays the debt back' + (spare > 0.05 ? ', which is ' + hrs(spare) + ' a night.' : '. At this step there is no part above, so the debt does not go down.'),
        SLEEP_TARGET + ' hours is the least most adults need, as health groups such as the CDC advise. Research also shows the body can take longer to recover than the hours alone suggest.',
      ]}>
      {none ? null : <Tabs t={['+30 minutes', '+1 hour', '+1.5 hours']} i={i} set={setI} />}
      <Step t="Step 1 · Your last 7 nights"><Row a="Nights logged" b={s.nights + (s.nights === 1 ? ' night' : ' nights')} /><Row a="Average a night" b={hrs(s.avg)} /></Step>
      <Step t={'Step 2 · Below ' + SLEEP_TARGET + ' hours, added up'}><Row a="Sleep debt" b={hrs(s.debt)} c={none ? GREEN : PURP} /></Step>
      {none ? null : <Step t={'Step 3 · Bed ' + lbl + ' earlier'}><Row a={hrs(s.avg) + ' + ' + lbl} b={hrs(s.avg + extra)} /><Row a={'Above ' + SLEEP_TARGET + ' hours each night'} b={spare > 0.05 ? hrs(spare) : 'None'} c={spare > 0.05 ? GREEN : PINK} /></Step>}
      {none ? <Result t="Well rested" s={'You slept ' + SLEEP_TARGET + ' hours or more on every logged night.'} />
        : n > 0 ? <Result t={'Paid back in about ' + n + (n === 1 ? ' night' : ' nights')} s={'By the morning of ' + dayLabel(n) + ', if you sleep ' + hrs(s.avg + extra) + ' each night from tonight.'} c={PURP} />
          : <Result t="Not paid back at this step" s={-spare < 0.05 ? 'You would sleep exactly ' + SLEEP_TARGET + ' hours, so the debt stops growing but does not go down. Try a bigger step.' : 'You would still sleep ' + hrs(-spare) + ' a night less than ' + SLEEP_TARGET + ' hours, so the debt keeps growing. Try a bigger step.'} c={PINK} />}
      <Note t="A general guide, not medical advice." />
    </FCard>
  );
}

// ---------- Steps ----------
export function StepsCard({ h }: { h: HData }) {
  const [i, setI] = useState(1);
  const s = stepsBase(h);
  const how = ['Log your steps in Habit & Health, or let them fill in from your phone or watch.', 'The card takes your average over the last 7 days and compares it with your daily goal.', 'Pick how many more steps a day you could walk. It shows the day your 7-day average reaches the goal.'];
  if (s.days < 3) return <FCard icon="shoes" color={GREEN} title="Steps goal" how={how} why={['At least 3 days with steps are needed. You have ' + s.days + '.']}><Empty t="Log your steps for at least 3 days in Habit & Health to see this." /></FCard>;
  const extra = [500, 1000, 2000][i]; const daily = s.avg + extra; const d = daysToAvg(s.avg, daily, s.goal);
  const there = s.avg >= s.goal;
  return (
    <FCard icon="shoes" color={GREEN} title="Steps goal" head={there ? 'Your average is above your goal' : 'Average ' + n0(s.avg) + ' of ' + n0(s.goal) + ' steps'} headC={there ? GREEN : GOLD} how={how}
      why={[
        'Your average over ' + days(s.days) + ' with steps is ' + n0(s.avg) + ' a day. Your goal is ' + n0(s.goal) + '.',
        'Walking ' + n0(extra) + ' more each day makes it ' + n0(daily) + ' a day.',
        'Your 7-day average changes a little each day, as a new day comes in and the oldest day drops out. ' + (d > 0 ? 'At ' + n0(daily) + ' a day, it passes your goal after ' + days(d) + '.' : d < 0 ? n0(daily) + ' a day is still below your goal, so the average never reaches it.' : ''),
      ]}>
      {there ? null : <Tabs t={['+500', '+1,000', '+2,000']} i={i} set={setI} />}
      <Step t="Step 1 · Your last 7 days"><Row a="Days with steps" b={days(s.days)} /><Row a="Average a day" b={n0(s.avg)} /></Step>
      <Step t="Step 2 · Your goal"><Row a="Daily goal" b={n0(s.goal)} /><Row a="Gap" b={there ? 'None' : n0(s.goal - s.avg)} c={there ? GREEN : GOLD} /></Step>
      {there ? null : <Step t={'Step 3 · Walk ' + n0(extra) + ' more a day'}><Row a={n0(s.avg) + ' + ' + n0(extra)} b={n0(daily) + ' a day'} /></Step>}
      {there ? <Result t="Already there" s={'Your best day this week was ' + n0(s.best) + ' steps.'} />
        : d > 0 ? <Result t={'Goal average in ' + days(d)} s={'By ' + dayLabel(d - 1) + ', if you walk ' + n0(daily) + ' steps every day from today.'} />
          : <Result t="Not there at this step" s={'You need about ' + n0(s.goal - s.avg) + ' more steps a day. Try a bigger step.'} c={PINK} />}
    </FCard>
  );
}

// ---------- Water ----------
export function WaterCard({ h }: { h: HData }) {
  const [i, setI] = useState(0);
  const w = waterBase(h);
  const how = ['Log your glasses of water in Habit & Health.', 'Your goal comes from your weight (about 33 ml for each kg) if you added it, or 8 glasses if not.', 'Pick how many more glasses a day you could drink. It shows how many of your days would reach the goal.'];
  if (w.days < 3) return <FCard icon="drop" color={BLUE} title="Water" how={how} why={['At least 3 days with water are needed. You have ' + w.days + '.']}><Empty t="Log your water for at least 3 days in Habit & Health to see this." /></FCard>;
  const plus = i + 1; const met2 = metWith(w.list, plus, w.goal); const all = w.met === w.days;
  const gl = (n: number) => r1(n) + (r1(n) === 1 ? ' glass' : ' glasses');
  return (
    <FCard icon="drop" color={BLUE} title="Water" head={w.met + ' of ' + w.days + ' days on goal'} headC={all ? GREEN : BLUE} how={how}
      why={[
        'Your goal is ' + gl(w.goal) + ' a day (250 ml each).',
        'Over ' + days(w.days) + ' with water you drank ' + gl(w.avg) + ' a day on average, and reached the goal on ' + days(w.met) + '.',
        'The what-if adds the extra glasses to each of those days and counts again. With ' + gl(plus) + ' more, ' + met2 + ' of ' + w.days + ' days reach the goal.',
      ]}>
      {all ? null : <Tabs t={['+1 glass', '+2 glasses', '+3 glasses']} i={i} set={setI} />}
      <Step t="Step 1 · Your goal"><Row a="Glasses a day" b={gl(w.goal)} /></Step>
      <Step t="Step 2 · Your last 7 days"><Row a="Average a day" b={gl(w.avg)} /><Row a="Days on goal" b={w.met + ' of ' + w.days} /></Step>
      {all ? null : <Step t={'Step 3 · ' + gl(plus) + ' more each day'}><Row a="Days on goal" b={met2 + ' of ' + w.days} c={met2 === w.days ? GREEN : BLUE} /></Step>}
      {all ? <Result t="On goal every day" s="You reached your water goal on every logged day." />
        : <Result t={met2 === w.days ? 'Every day on goal' : met2 + ' of ' + w.days + ' days on goal'} s={'With ' + gl(plus) + ' more a day, about ' + gl(w.avg + plus) + ' on average.'} c={met2 === w.days ? GREEN : BLUE} />}
    </FCard>
  );
}

// ---------- Activity ----------
export function MoveCard({ h }: { h: HData }) {
  const [i, setI] = useState(1);
  const m = moveBase(h);
  const how = ['Log your workouts and their minutes in Habit & Health.', 'The card adds up your minutes for this week and compares them with ' + MOVE_WEEK + ' minutes, the weekly guide for adults.', 'Pick how long your sessions usually are. It shows how many more you need this week.'];
  if (!m.any) return <FCard icon="dumbbell" color={GOLD} title="Weekly activity" how={how} why={['No workouts are logged yet.']}><Empty t="Log a workout in Habit & Health to see this." /></FCard>;
  const len = [20, 30, 45][i]; const sessions = Math.ceil(m.need / len); const met = m.need === 0;
  return (
    <FCard icon="dumbbell" color={GOLD} title="Weekly activity" head={met ? 'Weekly guide met' : m.done + ' of ' + MOVE_WEEK + ' minutes this week'} headC={met ? GREEN : GOLD} how={how}
      why={[
        'The World Health Organization advises adults to get ' + MOVE_WEEK + ' to 300 minutes of moderate activity a week, such as brisk walking.',
        'This week you logged ' + mins(m.done) + '. ' + (met ? 'That meets the guide.' : 'That leaves ' + mins(m.need) + ' over ' + days(m.left) + ', today included, which is about ' + mins(m.perDay) + ' a day.'),
        met ? 'Your average over the last 4 weeks is ' + mins(m.weekAvg) + ' a week.' : 'In ' + len + '-minute sessions, ' + mins(m.need) + ' ÷ ' + len + ' rounds up to ' + sessions + (sessions === 1 ? ' session.' : ' sessions.'),
      ]}>
      {met ? null : <Tabs t={['20 minutes', '30 minutes', '45 minutes']} i={i} set={setI} />}
      <Step t="Step 1 · This week so far"><Row a="Minutes done" b={mins(m.done)} /><Row a="Days left, today included" b={days(m.left)} /></Step>
      <Step t={'Step 2 · To reach ' + MOVE_WEEK + ' minutes'}><Row a="Still to do" b={met ? 'None' : mins(m.need)} c={met ? GREEN : GOLD} />{met ? null : <Row a="Shared over the days left" b={mins(m.perDay) + ' a day'} />}</Step>
      {met ? null : <Step t={'Step 3 · In ' + len + '-minute sessions'}><Row a={mins(m.need) + ' ÷ ' + len} b={sessions + (sessions === 1 ? ' session' : ' sessions')} /></Step>}
      {met ? <Result t="You met the weekly guide" s={'Your 4-week average is ' + mins(m.weekAvg) + ' a week.'} />
        : <Result t={sessions + ' more ' + (sessions === 1 ? 'session' : 'sessions') + ' this week'} s={sessions > m.left ? 'That is more than the days left. Longer sessions would make it fit.' : 'Your 4-week average is ' + mins(m.weekAvg) + ' a week.'} c={GOLD} />}
    </FCard>
  );
}

// ---------- Weight ----------
export function WeightCard({ h }: { h: HData }) {
  const [i, setI] = useState(0);
  const t = weightTrend(h); const goal = h.goalKg || 0;
  const how = ['Weigh in now and then in Habit & Health, at about the same time of day.', 'The card draws a straight line through your weigh-ins of the last 90 days to find your pace a week.', 'If you set a goal weight, pick a pace to see the date you would reach it.'];
  if (!t.ok) return <FCard icon="scale" color={TEAL} title="Weight trend" how={how} why={['A trend needs at least 2 weigh-ins that are 14 days or more apart. Day-to-day weight goes up and down with water and food.']}><Empty t="Weigh in at least twice, 14 days apart, to see a trend." /></FCard>;
  const dir = goal ? Math.sign(goal - t.now) : 0;
  const paces = [t.perWeek, dir * 0.25, dir * 0.5]; const pace = paces[i];
  const w = goal ? weeksToGoal(t.now, goal, pace) : -2;
  const fast = t.perWeek < -1;
  const pw = (p: number) => (p > 0 ? '+' : p < 0 ? '−' : '') + kg(Math.abs(p)) + ' a week';
  const in4 = t.now + t.perWeek * 4;
  return (
    <FCard icon="scale" color={TEAL} title="Weight trend" head={Math.abs(t.perWeek) < 0.05 ? 'Steady' : (t.perWeek < 0 ? 'Going down ' : 'Going up ') + kg(Math.abs(t.perWeek)) + ' a week'} headC={TEAL} how={how}
      why={[
        'You have ' + t.n + ' weigh-ins over ' + days(Math.round(t.span)) + ', from ' + kg(t.first) + ' to ' + kg(t.now) + '.',
        'A straight line through them shows a pace of ' + pw(t.perWeek) + '. A line is used so one high or low day does not change the result much.',
        goal ? 'Your goal is ' + kg(goal) + ', which is ' + kg(Math.abs(goal - t.now)) + ' away. ' + (w > 0 ? 'At ' + pw(pace) + ' that takes about ' + w + (w === 1 ? ' week.' : ' weeks.') : w === 0 ? 'You are at your goal.' : 'At this pace you are not moving toward it.') : 'Set a goal weight in Habit & Health to see a date.',
        'Health services such as the NHS say losing about 0.5 to 1 kg a week is a safe pace for most adults.',
      ]}>
      {goal && w !== 0 ? <Tabs t={['Your pace', '0.25 kg a week', '0.5 kg a week']} i={i} set={setI} /> : null}
      <Step t="Step 1 · Your weigh-ins"><Row a="First in the last 90 days" b={kg(t.first)} /><Row a="Latest" b={kg(t.now)} /></Step>
      <Step t="Step 2 · Your pace"><Row a="Line through your weigh-ins" b={pw(t.perWeek)} /><Row a="In 4 weeks at this pace" b={kg(in4)} /></Step>
      {goal ? <Step t={'Step 3 · To ' + kg(goal)}><Row a="Still to go" b={kg(Math.abs(goal - t.now))} /><Row a="Pace used" b={pw(pace)} /></Step> : null}
      {!goal ? <Result t={'About ' + kg(in4) + ' in 4 weeks'} s="Set a goal weight in Habit & Health to see when you would reach it." c={TEAL} />
        : w === 0 ? <Result t="At your goal" s={'Your latest weigh-in is ' + kg(t.now) + '.'} />
          : w > 0 ? <Result t={'Goal by about ' + dayLabel(w * 7)} s={'About ' + w + (w === 1 ? ' week' : ' weeks') + ' at ' + pw(pace) + '.'} c={TEAL} />
            : <Result t="Not moving toward your goal" s="At this pace the date cannot be worked out. Pick a set pace above to see one." c={GOLD} />}
      {fast ? <Note t="Your pace is faster than 1 kg a week. A slower pace is usually easier to keep. Talk to a doctor if you are not sure." /> : <Note t="A general guide, not medical advice." />}
    </FCard>
  );
}

// ---------- Heart ----------
export function HeartCard({ h }: { h: HData }) {
  const { now, before } = heartBase(h);
  const how = ['Add heart rate or blood pressure readings in Habit & Health, or let them fill in from your watch.', 'The card takes the average of the last 30 days and the 30 days before, so you can see the direction.', 'Blood pressure is grouped the way the American Heart Association does.'];
  if (now.n === 0) return <FCard icon="heart" color={PINK} title="Heart trend" how={how} why={['No readings in the last 30 days.']}><Empty t="Add a heart rate or blood pressure reading to see this." /></FCard>;
  const cat = now.bpN ? bpCat(now.sys, now.dia) : null;
  const cc = cat ? (cat.c === 'ok' ? GREEN : cat.c === 'mid' ? GOLD : PINK) : TEAL;
  const dS = before.bpN && now.bpN ? now.sys - before.sys : null; const dB = before.hrN && now.hrN ? now.bpm - before.bpm : null;
  const dir = (n: number, u: string) => (n === 0 ? 'no change' : (n > 0 ? 'up ' : 'down ') + Math.abs(n) + ' ' + u);
  return (
    <FCard icon="heart" color={PINK} title="Heart trend" head={cat ? now.sys + '/' + now.dia + ' · ' + cat.t : 'Heart rate ' + now.bpm + ' bpm'} headC={cc} how={how}
      why={[
        'In the last 30 days you added ' + now.n + (now.n === 1 ? ' reading.' : ' readings.') + (now.bpN ? ' Your average blood pressure is ' + now.sys + '/' + now.dia + '.' : '') + (now.hrN ? ' Your average heart rate is ' + now.bpm + ' beats a minute.' : ''),
        'Blood pressure groups: Normal is below 120/80. Elevated is 120 to 129 on top. High stage 1 is 130 to 139 on top or 80 to 89 below. High stage 2 is 140/90 or more.',
        dS != null || dB != null ? 'Compared with the 30 days before: ' + [dS != null ? 'top number ' + dir(dS, '') : '', dB != null ? 'heart rate ' + dir(dB, 'bpm') : ''].filter(Boolean).join(', ') + '.' : 'There are no readings in the 30 days before, so there is nothing to compare with yet.',
      ]}>
      <Step t="Step 1 · Last 30 days">{now.bpN ? <Row a={'Blood pressure, ' + now.bpN + (now.bpN === 1 ? ' reading' : ' readings')} b={now.sys + '/' + now.dia} c={cc} /> : null}{now.hrN ? <Row a={'Heart rate, ' + now.hrN + (now.hrN === 1 ? ' reading' : ' readings')} b={now.bpm + ' bpm'} /> : null}</Step>
      <Step t="Step 2 · The 30 days before">{before.n === 0 ? <Row a="Readings" b="None" /> : <>{before.bpN ? <Row a="Blood pressure" b={before.sys + '/' + before.dia} /> : null}{before.hrN ? <Row a="Heart rate" b={before.bpm + ' bpm'} /> : null}</>}</Step>
      {dS != null || dB != null ? <Step t="Step 3 · Change">{dS != null ? <Row a="Top number" b={dir(dS, '')} c={dS > 0 ? GOLD : GREEN} /> : null}{dB != null ? <Row a="Heart rate" b={dir(dB, 'bpm')} /> : null}</Step> : null}
      <Result t={cat ? cat.t : 'Heart rate ' + now.bpm + ' bpm'} s={dS != null ? (dS > 2 ? 'Your blood pressure is going up compared with the month before.' : dS < -2 ? 'Your blood pressure is going down compared with the month before.' : 'About the same as the month before.') : 'Keep adding readings to see the direction.'} c={cc} />
      <Note t="Not medical advice. If your readings are often 140/90 or higher, or you feel unwell, see a doctor." />
    </FCard>
  );
}

// ---------- Streak ----------
export function StreakCard({ h }: { h: HData }) {
  const s = streakPlan(h);
  const how = ['A day counts when water, sleep and steps together reach 70% or more of your goals in Habit & Health.', 'The card counts your current run of days in a row and your best run.', 'It shows the day you would beat your best if you keep going every day.'];
  const onBest = s.cur > 0 && s.cur === s.best;
  return (
    <FCard icon="flag" color={GOLD} title="Beat your best run" head={'Now ' + days(s.cur) + ' · best ' + days(s.best)} headC={GOLD} how={how}
      why={[
        'Each day, water, sleep and steps are each counted up to 100% of their goal, and the three are averaged. ' + (s.todayIn ? 'Today is at ' + s.todayPct + '%, so it already counts.' : 'Today is at ' + s.todayPct + '% so far, so it does not count yet.'),
        'Your current run is ' + days(s.cur) + '. Your best ever is ' + days(s.best) + '.',
        s.best === 0 ? 'You have no run yet, so one good day starts it.' : 'To beat your best you need ' + days(s.need) + ' more in a row' + (s.todayIn ? ', starting tomorrow.' : ', starting today.'),
      ]}>
      <Step t="Step 1 · Today"><Row a="Water, sleep and steps together" b={s.todayPct + '%'} c={s.todayIn ? GREEN : GOLD} /></Step>
      <Step t="Step 2 · Your runs"><Row a="Current run" b={days(s.cur)} /><Row a="Best run" b={days(s.best)} /></Step>
      {s.best > 0 ? <Step t="Step 3 · To beat your best"><Row a={days(s.best) + ' + 1 − ' + days(s.cur)} b={days(s.need) + ' more'} /></Step> : null}
      {s.best === 0 ? <Result t="Start a run today" s="Reach 70% of your goals today and your first run begins." c={GOLD} />
        : <Result t={'Beat your best ' + (s.endOff === 0 ? 'today' : 'on ' + dayLabel(s.endOff))} s={onBest ? 'You are on your best run now. One more good day sets a new best.' : 'Reach 70% of your goals every day until then.'} c={GOLD} />}
    </FCard>
  );
}
