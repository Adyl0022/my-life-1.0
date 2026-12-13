import React, { useState } from 'react';
import { View } from 'react-native';
import { EqPills } from '../TabSlide';
import { slideOpen } from '../EditBox';
import { rideBase, taskDue, partsDue, renewals, fuelBase, fuelCost, runCost, dateText, VehLike } from '../../lib/forecastRecord';
import { dayLabel } from '../../lib/forecastHealth';
import { FCard, Row, Step, Result, Note, Empty, GREEN, GOLD, PINK, money, money2 } from './Parts';
import { numLoc } from '../../lib/numLoc';

const ROSE = '#ff9fbf', BLUE = '#7c9cff', TEAL = '#8fe9e2';
const change = (f: () => void) => { slideOpen(); f(); };
const n0 = (n: number) => Math.round(n).toLocaleString(numLoc());
const km = (n: number) => n0(n) + ' km';
const days = (n: number) => n + (n === 1 ? ' day' : ' days');
const inDays = (n: number) => (n < 0 ? days(-n) + ' late' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + days(n));
const RIDE = [1, 1.2, 0.8]; const RIDE_T = ['As now', '20% more', '20% less'];
const Tabs = ({ t, i, set }: { t: string[]; i: number; set: (k: number) => void }) => <View style={{ marginTop: 10 }}><EqPills tabs={t} index={i} onChange={(k) => change(() => set(k))} colors={['#ff8fab', '#b794ff']} fontSize={12} /></View>;
const NEED_KM = 'Add two odometer readings at least 7 days apart in My Vehicle, so the app knows how far you ride a day.';

// ---------- Service and checks ----------
export function ServiceCard({ v }: { v: VehLike }) {
  const [i, setI] = useState(0);
  const r = rideBase(v); const pd = r.perDay * RIDE[i];
  const l = taskDue(v, pd);
  const how = ['Add maintenance tasks in My Vehicle, with how many days or km apart they should be done.', 'Your odometer readings tell the app how far you ride a day.', 'Pick if you will ride more or less. Tasks set by km move with it.'];
  if (!((v && v.tasks) || []).length) return <FCard icon="tool" color={ROSE} title="Next service and checks" how={how} why={['No maintenance tasks are added yet.']}><Empty t="Add a task such as an oil change in My Vehicle to see this." /></FCard>;
  if (!l.length) return <FCard icon="tool" color={ROSE} title="Next service and checks" how={how} why={['Your tasks have no days, and their km cannot be counted yet.']}><Empty t={NEED_KM} /></FCard>;
  const n = l[0];
  return (
    <FCard icon="tool" color={ROSE} title="Next service and checks" head={n.name + ' ' + inDays(n.due as number).toLowerCase()} headC={(n.due as number) < 0 ? PINK : ROSE} how={how}
      why={[
        r.perDay > 0 ? 'You ride about ' + km(r.perDay) + ' a day lately' + (i ? ', and the what-if makes it ' + km(pd) + '.' : '.') : 'Your riding per day is not known yet, so only tasks set by days are counted.',
        'Each task is due by its days or by its km, whichever comes first. Km left ÷ km a day gives the days.',
        n.why === 'km' ? '"' + n.name + '" has ' + km(n.kmLeft || 0) + ' left: ' + n0(n.kmLeft || 0) + ' ÷ ' + n0(pd) + ' is about ' + days(n.due as number) + '.' : '"' + n.name + '" is due by date in ' + days(n.due as number) + '.',
      ]}>
      {r.perDay > 0 ? <Tabs t={RIDE_T} i={i} set={setI} /> : null}
      <Step t="Step 1 · How far you ride"><Row a="A day, lately" b={r.perDay > 0 ? km(pd) : 'Not known yet'} /></Step>
      <Step t="Step 2 · Each task, soonest first">{l.slice(0, 5).map((x, k) => <Row key={k} a={x.name + (x.why === 'km' ? ' (by km)' : ' (by date)')} b={inDays(x.due as number)} c={(x.due as number) < 0 ? PINK : k === 0 ? ROSE : undefined} />)}</Step>
      <Result t={'Next: ' + n.name} s={(n.due as number) < 0 ? 'It is ' + days(-(n.due as number)) + ' late.' : 'On about ' + dayLabel(n.due as number) + '.'} c={(n.due as number) < 0 ? PINK : ROSE} />
    </FCard>
  );
}

// ---------- Parts ----------
export function PartsCard({ v }: { v: VehLike }) {
  const r = rideBase(v); const l = partsDue(v, r.perDay);
  const how = ['Add parts in My Vehicle with the odometer when fitted and how many km they last.', 'The card takes your odometer today and works out the km and days left for each part.'];
  if (!l.length) return <FCard icon="swap" color={ROSE} title="Parts to replace" how={how} why={['No parts with a life in km are added yet.']}><Empty t="Add a part such as a tyre in My Vehicle to see this." /></FCard>;
  const n = l[0];
  return (
    <FCard icon="swap" color={ROSE} title="Parts to replace" head={n.name + ': ' + (n.left < 0 ? km(-n.left) + ' over' : km(n.left) + ' left')} headC={n.left < 0 ? PINK : ROSE} how={how}
      why={['Your odometer is about ' + km(r.odo) + (r.est ? ' (worked out from your recent riding).' : '.'), 'Km left = the part\'s life − (odometer now − odometer when fitted).', r.perDay > 0 ? 'At ' + km(r.perDay) + ' a day, km left ÷ ' + n0(r.perDay) + ' gives the days.' : NEED_KM]}>
      <Step t="Step 1 · Odometer now"><Row a={r.est ? 'Worked out' : 'Latest reading'} b={km(r.odo)} /></Step>
      <Step t="Step 2 · Each part">{l.slice(0, 5).map((x: any, k: number) => <Row key={k} a={x.name + ', ' + Math.round(x.used * 100) + '% used'} b={x.left < 0 ? km(-x.left) + ' over' : km(x.left) + ' left'} c={x.left < 0 ? PINK : x.used >= 0.8 ? GOLD : undefined} />)}</Step>
      <Result t={n.left < 0 ? 'Replace ' + n.name + ' now' : n.days != null ? n.name + ' by about ' + dayLabel(n.days) : n.name + ': ' + km(n.left) + ' left'} s={n.days != null && n.left >= 0 ? 'About ' + days(n.days) + ' at your usual riding.' : undefined} c={n.left < 0 ? PINK : ROSE} />
    </FCard>
  );
}

// ---------- Road tax, insurance, licence ----------
export function RenewCard({ v }: { v: VehLike }) {
  const l = renewals(v);
  const how = ['Add your road tax, insurance and licence dates in My Vehicle.', 'The card shows the days left and a date to start, about 30 days before each one ends.'];
  if (!l.length) return <FCard icon="cal" color={ROSE} title="Road tax, insurance and licence" how={how} why={['No renewal dates are added yet.']}><Empty t="Add the end dates in My Vehicle, Renewals." /></FCard>;
  const n = l[0];
  return (
    <FCard icon="cal" color={ROSE} title="Road tax, insurance and licence" head={n.name + ' ' + (n.left < 0 ? 'ended ' + days(-n.left) + ' ago' : 'ends in ' + days(n.left))} headC={n.left < 30 ? (n.left < 0 ? PINK : GOLD) : GREEN} how={how}
      why={['Each date comes from My Vehicle. Days left = end date − today.', 'Starting about 30 days early leaves time for an inspection, a quote or a payment to clear. Rules differ by country.', l.length > 1 && l[1].left === n.left ? n.name + ' and ' + l[1].name + ' end on the same day, so you can renew them together.' : 'Riding without valid road tax or insurance can bring a fine.']}>
      <Step t="Step 1 · End dates">{l.map((x, k) => <Row key={k} a={x.name} b={dateText(x.date)} />)}</Step>
      <Step t="Step 2 · Days left and start date">{l.map((x, k) => <Row key={k} a={x.name + ', start by ' + (x.left - 30 <= 0 ? 'now' : dayLabel(x.left - 30))} b={x.left < 0 ? days(-x.left) + ' late' : days(x.left)} c={x.left < 0 ? PINK : x.left <= 30 ? GOLD : undefined} />)}</Step>
      <Result t={n.left < 0 ? 'Renew ' + n.name + ' now' : n.left <= 30 ? 'Start ' + n.name + ' now' : 'Start ' + n.name + ' on ' + dayLabel(n.left - 30)} s={'It ends on ' + dateText(n.date) + '.'} c={n.left < 0 ? PINK : n.left <= 30 ? GOLD : GREEN} />
    </FCard>
  );
}

// ---------- Fuel next month ----------
export function FuelCard({ v }: { v: VehLike }) {
  const [i, setI] = useState(0);
  const f = fuelBase(v); const r = rideBase(v);
  const how = ['Log your fuel top-ups in My Vehicle with the litres, the amount and the odometer, filling the tank each time.', 'The card works out km per litre from your fills and how far you ride a day.', 'Pick if you will ride more or less next month.'];
  if (!f.ok) return <FCard icon="bolt" color={GOLD} title="Fuel next month" how={how} why={['At least 2 fills with odometer readings are needed. You have ' + f.fills + '.']}><Empty t="Log two full top-ups with the odometer to see this." /></FCard>;
  if (!(r.perDay > 0)) return <FCard icon="bolt" color={GOLD} title="Fuel next month" how={how} why={['How far you ride a day is not known yet.']}><Empty t={NEED_KM} /></FCard>;
  const kmM = r.perDay * 30 * RIDE[i]; const cost = fuelCost(kmM, f.kmPerL, f.price); const litres = kmM / f.kmPerL;
  return (
    <FCard icon="bolt" color={GOLD} title="Fuel next month" head={'About ' + money(cost) + ' in 30 days'} headC={GOLD} how={how}
      why={['From your first fill to your last you rode ' + km(f.km) + ' and filled ' + (Math.round(f.liters * 10) / 10) + ' litres after the first fill. That is about ' + (Math.round(f.kmPerL * 10) / 10) + ' km a litre.', 'Your last fill cost ' + money2(f.price) + ' a litre.', 'At ' + km(r.perDay * RIDE[i]) + ' a day, 30 days is ' + km(kmM) + '. ' + n0(kmM) + ' ÷ ' + (Math.round(f.kmPerL * 10) / 10) + ' = ' + (Math.round(litres * 10) / 10) + ' litres, × ' + money2(f.price) + ' = ' + money(cost) + '.']}>
      <Tabs t={RIDE_T} i={i} set={setI} />
      <Step t="Step 1 · Your fuel use"><Row a="Distance per litre" b={(Math.round(f.kmPerL * 10) / 10) + ' km'} /><Row a="Price a litre, last fill" b={money2(f.price)} /></Step>
      <Step t="Step 2 · Next 30 days"><Row a={km(r.perDay * RIDE[i]) + ' a day × 30'} b={km(kmM)} /><Row a={n0(kmM) + ' ÷ ' + (Math.round(f.kmPerL * 10) / 10)} b={(Math.round(litres * 10) / 10) + ' litres'} /></Step>
      <Step t="Step 3 · Cost"><Row a={(Math.round(litres * 10) / 10) + ' × ' + money2(f.price)} b={money(cost)} c={GOLD} /></Step>
      <Result t={'About ' + money(cost) + ' of fuel'} s={'Until ' + dayLabel(30) + '. A change in fuel price changes this too.'} c={GOLD} />
    </FCard>
  );
}

// ---------- Running cost ----------
export function CostCard({ v }: { v: VehLike }) {
  const c = runCost(v);
  const how = ['Log fuel and costs such as services and parts in My Vehicle.', 'The card adds up the last 12 months and works out a monthly and yearly figure.'];
  if (c.n < 2) return <FCard icon="money" color={TEAL} title="Cost to run it" how={how} why={['At least 2 fuel or cost records in the last 12 months are needed.']}><Empty t="Log fuel or a service cost in My Vehicle to see this." /></FCard>;
  const mo = Math.round(c.months * 10) / 10;
  return (
    <FCard icon="money" color={TEAL} title="Cost to run it" head={'About ' + money(c.perYear) + ' a year'} headC={TEAL} how={how}
      why={['In the last 12 months you logged ' + money(c.fuelT) + ' of fuel and ' + money(c.otherT) + ' of other costs.', 'Your records cover about ' + mo + (mo === 1 ? ' month' : ' months') + ', so the monthly figure is ' + money(c.total) + ' ÷ ' + mo + ' = ' + money(c.perMonth) + '.', c.months < 3 ? 'With less than 3 months of records, one big cost can make the yearly figure look high.' : 'A year is the monthly figure × 12.']}>
      <Step t="Step 1 · Last 12 months"><Row a="Fuel" b={money(c.fuelT)} /><Row a="Services, parts and other" b={money(c.otherT)} /><Row a="Total" b={money(c.total)} /></Step>
      <Step t="Step 2 · A month"><Row a={money(c.total) + ' ÷ ' + mo} b={money(c.perMonth)} /></Step>
      <Step t="Step 3 · A year"><Row a={money(c.perMonth) + ' × 12'} b={money(c.perYear)} c={TEAL} /></Step>
      <Result t={'About ' + money(c.perMonth) + ' a month'} s={'Or ' + money(c.perYear) + ' a year at this rate.'} c={TEAL} />
      {c.months < 3 ? <Note t="Based on less than 3 months of records." /> : null}
    </FCard>
  );
}

// ---------- Distance ahead ----------
export function DistanceCard({ v }: { v: VehLike }) {
  const r = rideBase(v);
  const how = ['Add odometer readings now and then in My Vehicle, or log fuel with the odometer.', 'The card uses your recent km a day to show where your odometer will be.'];
  if (!(r.perDay > 0)) return <FCard icon="trend" color={BLUE} title="Distance ahead" how={how} why={['How far you ride a day is not known yet.']}><Empty t={NEED_KM} /></FCard>;
  const t = new Date(); const ye = new Date(t.getFullYear(), 11, 31, 12); const toYe = Math.max(0, Math.round((ye.getTime() - new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12).getTime()) / 864e5));
  const step = 10000; const next = Math.ceil((r.odo + 1) / step) * step; const dNext = Math.ceil((next - r.odo) / r.perDay);
  return (
    <FCard icon="trend" color={BLUE} title="Distance ahead" head={km(r.perDay * 30) + ' a month'} headC={BLUE} how={how}
      why={['Lately you ride about ' + km(r.perDay) + ' a day, from your readings over ' + days(r.span) + '.', 'Your odometer is about ' + km(r.odo) + ' now.', 'Many services fall at round numbers such as every 10,000 km. ' + km(next) + ' is ' + km(next - r.odo) + ' away, about ' + days(dNext) + '.']}>
      <Step t="Step 1 · How far you ride"><Row a="A day" b={km(r.perDay)} /><Row a="A month" b={km(r.perDay * 30)} /><Row a="A year" b={km(r.perDay * 365)} /></Step>
      <Step t="Step 2 · Odometer ahead"><Row a="Now" b={km(r.odo)} /><Row a={'End of ' + t.getFullYear()} b={km(r.odo + r.perDay * toYe)} /><Row a={'In 1 year (' + dayLabel(365) + ')'} b={km(r.odo + r.perDay * 365)} /></Step>
      <Result t={km(next) + ' on about ' + dayLabel(dNext)} s={'In about ' + days(dNext) + ' at your usual riding.'} c={BLUE} />
    </FCard>
  );
}
