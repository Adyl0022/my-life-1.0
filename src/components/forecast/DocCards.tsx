import React, { useState } from 'react';
import { View } from 'react-native';
import { EqPills } from '../TabSlide';
import { slideOpen } from '../EditBox';
import { Doc, typeOf } from '../../lib/documents';
import { Item } from '../../lib/collection';
import { endings, yearAhead, travelCheck, startBy, missingDates, PASSPORT_MONTHS, Ends } from '../../lib/forecastDocs';
import { dateText } from '../../lib/forecastRecord';
import { dayLabel } from '../../lib/forecastHealth';
import { FCard, Row, Step, Result, Note, Empty, GREEN, GOLD, PINK } from './Parts';

const SKY = '#6fc3ff';
const change = (f: () => void) => { slideOpen(); f(); };
const days = (n: number) => n + (n === 1 ? ' day' : ' days');
const left = (n: number) => (n < 0 ? 'Ended ' + days(-n) + ' ago' : n === 0 ? 'Ends today' : n < 60 ? days(n) + ' left' : Math.round(n / 30.4) + ' months left');
const MONN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const leadTxt = (d: number) => (d >= 56 ? Math.round(d / 30) + ' months' : d >= 28 ? '1 month' : Math.round(d / 7) + ' weeks');
const monthName = (ym: string) => MONN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const Tabs = ({ t, i, set }: { t: string[]; i: number; set: (k: number) => void }) => <View style={{ marginTop: 10 }}><EqPills tabs={t} index={i} onChange={(k) => change(() => set(k))} colors={['#56b0ff', '#7c9cff']} fontSize={12} /></View>;

// ---------- The next 12 months ----------
export function EndingCard({ docs, items }: { docs: Doc[]; items: Item[] }) {
  const l = endings(docs, items); const y = yearAhead(l);
  const how = ['Add end dates to your papers in My Documents, and warranty dates in Personal Collection.', 'The card lists what ends in the next 12 months, soonest first, and anything already ended.'];
  if (!l.length) return <FCard icon="calclock" color={SKY} title="Ending in the next 12 months" how={how} why={['No paper or warranty has an end date yet.']}><Empty t="Add an end date to a paper in My Documents to see this." /></FCard>;
  const busy = y.busyN >= 2;
  const noRem = y.soon.filter((x) => x.src === 'doc' && !x.remind && x.left <= 90).length;
  return (
    <FCard icon="calclock" color={SKY} title="Ending in the next 12 months" head={y.soon.length + (y.soon.length === 1 ? ' paper ends' : ' papers end') + (y.late.length ? ' · ' + y.late.length + ' ended' : '')} headC={y.late.length ? PINK : SKY} how={how}
      why={['Each end date comes from My Documents or Personal Collection. Days left = end date − today.', busy ? 'Your busiest month is ' + monthName(y.busy) + ', with ' + y.busyN + ' ending.' : y.soon.length ? 'They are spread out, with no more than one in a month.' : 'Nothing ends in the next 12 months.', noRem ? noRem + ' of the ones ending within 3 months ' + (noRem === 1 ? 'has' : 'have') + ' no reminder. You can turn one on in My Documents.' : 'Papers with a reminder will let you know before they end.']}>
      {y.late.length ? <Step t="Step 1 · Already ended">{y.late.slice(0, 3).map((x, k) => <Row key={k} a={x.title} b={left(x.left)} c={PINK} />)}</Step> : null}
      <Step t={(y.late.length ? 'Step 2' : 'Step 1') + ' · Next 12 months'}>{y.soon.length ? y.soon.slice(0, 6).map((x, k) => <Row key={k} a={x.title + (x.src === 'doc' && !x.remind ? ', no reminder' : '')} b={left(x.left)} c={x.left <= 30 ? GOLD : undefined} />) : <Row a="Nothing ends" b="" />}</Step>
      {busy ? <Step t={(y.late.length ? 'Step 3' : 'Step 2') + ' · Busiest month'}><Row a={monthName(y.busy)} b={y.busyN + ' ending'} /></Step> : null}
      <Result t={y.late.length ? 'Renew ' + y.late[0].title + ' first' : y.soon.length ? 'Next: ' + y.soon[0].title : 'All clear for a year'} s={y.late.length ? 'It ended on ' + dateText(y.late[0].date) + '.' : y.soon.length ? 'On ' + dateText(y.soon[0].date) + '.' : undefined} c={y.late.length ? PINK : y.soon.length && y.soon[0].left <= 30 ? GOLD : GREEN} />
    </FCard>
  );
}

// ---------- Travel ready ----------
export function TravelCard({ docs }: { docs: Doc[] }) {
  const [i, setI] = useState(1);
  const offs = [30, 91, 182, 365]; const c = travelCheck(docs, offs[i]);
  const how = ['Add your passport in My Documents with its end date.', 'Pick when you might travel.', 'Many countries ask for a passport that is still valid ' + PASSPORT_MONTHS + ' months after you arrive. The card checks that.'];
  if (!c.has) return <FCard icon="passport" color={SKY} title="Travel ready" how={how} why={['No passport is saved in My Documents.']}><Empty t="Add your passport in My Documents to check it before a trip." /></FCard>;
  if (!c.exp) return <FCard icon="passport" color={SKY} title="Travel ready" how={how} why={['Your passport has no end date saved.']}><Empty t="Add the end date to your passport in My Documents." /></FCard>;
  return (
    <FCard icon="passport" color={SKY} title="Travel ready" head={c.ok ? 'Passport is fine for this trip' : 'Passport needs renewing first'} headC={c.ok ? GREEN : PINK} how={how}
      why={['Your passport ends on ' + dateText(c.exp) + '.', 'For a trip on ' + dateText(c.trip) + ', it should still be valid ' + PASSPORT_MONTHS + ' months later, on ' + dateText(c.need) + '.', c.ok ? 'It ends after that date, so it passes.' : 'It ends ' + days(c.short) + ' too early. Renewing can take weeks, so start soon.', 'Rules differ by country. Check the embassy of the place you visit.']}>
      <Tabs t={['1 month', '3 months', '6 months', '1 year']} i={i} set={setI} />
      <Step t="Step 1 · Your trip"><Row a="Trip on" b={dateText(c.trip)} /></Step>
      <Step t={'Step 2 · Valid ' + PASSPORT_MONTHS + ' months after'}><Row a="Needs to last until" b={dateText(c.need)} /><Row a="Your passport ends" b={dateText(c.exp)} c={c.ok ? GREEN : PINK} /></Step>
      <Result t={c.ok ? 'Ready to travel' : days(c.short) + ' short'} s={c.ok ? 'Your passport passes the ' + PASSPORT_MONTHS + '-month rule for this date.' : 'Renew before you book, or pick a closer date.'} c={c.ok ? GREEN : PINK} />
    </FCard>
  );
}

// ---------- When to start ----------
export function StartCard({ docs, items }: { docs: Doc[]; items: Item[] }) {
  const l = startBy(endings(docs, items));
  const how = ['Nothing to type. It uses the end dates in My Documents and Personal Collection.', 'Each kind of paper has a usual time to allow, for example about 2 months for a passport and 1 month for insurance.', 'Start date = end date − that time.'];
  if (!l.length) return <FCard icon="bell" color={SKY} title="When to start renewing" how={how} why={['Nothing ends in the next 12 months.']}><Result t="Nothing to renew this year" /></FCard>;
  const now = l.filter((x) => x.start <= 0);
  const label = (x: Ends & { lead: number; start: number }) => x.start <= 0 ? 'Start now' : dayLabel(x.start);
  return (
    <FCard icon="bell" color={SKY} title="When to start renewing" head={now.length ? now.length + ' to start now' : 'Next start: ' + dayLabel(l[0].start)} headC={now.length ? GOLD : SKY} how={how}
      why={['The time allowed is a guide: about 2 months for a passport, agreement or property paper, 1 month for IDs, permits and insurance, and 2 weeks for cards and warranties. Offices differ by country.', now.length ? now.length + ' already ' + (now.length === 1 ? 'is' : 'are') + ' inside that time, so ' + (now.length === 1 ? 'it' : 'they') + ' should be started now.' : 'Nothing is inside its start time yet.', 'For a warranty, the start date is a reminder to check for faults while you can still claim.']}>
      <Step t="Step 1 · Each paper, start date first">{l.slice(0, 6).map((x, k) => <Row key={k} a={x.title + ' (' + leadTxt(x.lead) + ' before)'} b={label(x)} c={x.start <= 0 ? GOLD : undefined} />)}</Step>
      <Result t={now.length ? 'Start ' + now[0].title + ' now' : 'Start ' + l[0].title + ' on ' + dayLabel(l[0].start)} s={'It ends on ' + dateText((now[0] || l[0]).date) + '.'} c={now.length ? GOLD : SKY} />
      <Note t="A guide only. Check with the office that issues each paper." />
    </FCard>
  );
}

// ---------- Warranties ----------
export function WarrantyCard({ docs, items }: { docs: Doc[]; items: Item[] }) {
  const l = endings(docs.filter((d) => d.type === 'warranty'), items).filter((x) => x.left >= 0);
  const how = ['Add warranty end dates in My Documents (Warranty) or to your gadgets in Personal Collection.', 'The card lists the warranties still running, soonest to end first.'];
  if (!l.length) return <FCard icon="warranty" color={GREEN} title="Warranties ending" how={how} why={['No running warranty with an end date is saved.']}><Empty t="Add a warranty date to a gadget in Personal Collection to see this." /></FCard>;
  const soon = l.filter((x) => x.left <= 90).length;
  return (
    <FCard icon="warranty" color={GREEN} title="Warranties ending" head={l.length + (l.length === 1 ? ' warranty running' : ' warranties running')} headC={GREEN} how={how}
      why={['Each warranty end date comes from My Documents or Personal Collection.', soon ? soon + ' of them end within 3 months. Check those things for faults now, while a repair is still free.' : 'None end within the next 3 months.']}>
      <Step t="Step 1 · Soonest to end">{l.slice(0, 6).map((x, k) => <Row key={k} a={x.title} b={left(x.left)} c={x.left <= 90 ? GOLD : undefined} />)}</Step>
      <Result t={'Next: ' + l[0].title} s={'Ends on ' + dateText(l[0].date) + '.' + (l[0].left <= 90 ? ' Check it for faults now.' : '')} c={l[0].left <= 90 ? GOLD : GREEN} />
    </FCard>
  );
}

// ---------- Missing end dates ----------
export function MissingCard({ docs }: { docs: Doc[] }) {
  const m = missingDates(docs);
  const how = ['Nothing to type. It looks for papers that usually end, such as passports, permits, insurance and cards, but have no end date saved.', 'Add the date in My Documents so you get a reminder.'];
  return (
    <FCard icon="info" color={SKY} title="Papers with no end date" head={m.length ? m.length + (m.length === 1 ? ' paper' : ' papers') + ' to check' : 'All dated'} headC={m.length ? GOLD : GREEN} how={how}
      why={[m.length ? 'These papers usually have an end date, but none is saved, so the app cannot warn you before they end.' : 'Every paper that usually ends has a date saved.', 'Papers like birth certificates or degrees do not end, so they are left out.']}>
      {m.length ? <Step t="Step 1 · Papers to check">{m.slice(0, 6).map((d, k) => <Row key={k} a={d.title || typeOf(d.type).label} b={typeOf(d.type).label} />)}</Step> : null}
      <Result t={m.length ? 'Add ' + (m.length === 1 ? 'its end date' : 'their end dates') : 'Nothing missing'} s={m.length ? 'Then they show in the other cards here, with reminders.' : 'Your reminders can cover every paper.'} c={m.length ? GOLD : GREEN} />
    </FCard>
  );
}
