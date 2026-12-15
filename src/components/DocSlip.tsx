import React, { useState } from 'react';
import { View } from 'react-native';
import { Doc } from '../lib/documents';
import { Item } from '../lib/collection';
import { endings, leadOf } from '../lib/forecastDocs';
import { endedBy, endedByMonth, passportShort, startPlan, Paper } from '../lib/slipDocs';
import { dayLabel } from '../lib/forecastHealth';
import { FCard, Step, Result, Note, Empty, GREEN, PINK, GOLD, DIM } from './forecast/Parts';
import { SlipChart } from './forecast/SlipChart';
import { R, Slide } from './forecast/SlipUi';

// Forecast > If I slip > Documents. What happens if you leave your papers and renewals for a while.
// Only the end dates already in My Documents and Personal Collection are used. No fees or penalties are guessed. Nothing is saved or sent.

const dy = (n: number) => n + (n === 1 ? ' day' : ' days');
const pp = (n: number) => n + (n === 1 ? ' paper' : ' papers');
export const papersOf = (docs: Doc[], items: Item[]): Paper[] => endings(docs, items).map((x) => ({ title: x.title, kind: x.kind, date: x.date, left: x.left, lead: leadOf(x.kind) }));

export function DocSlip({ docs, items }: { docs: Doc[]; items: Item[] }) {
  const [skip, setSkip] = useState(60);
  const l = papersOf(docs, items);
  const how = ['Add end dates to your papers in My Documents, and warranty dates in Personal Collection.', 'Drag the white dot along the chart, or tap a quick choice, for the days you leave your papers.', 'The next cards show which papers would have ended and when you should start.'];
  if (!l.length) return <FCard icon="calclock" color={PINK} title="If you leave your papers" how={how} why={['No paper or warranty has an end date yet.']}><Empty t="Add an end date to a paper in My Documents to see this." /></FCard>;
  const e = endedBy(l, skip); const ps = passportShort(l, skip); const sp = startPlan(l, skip);
  const none = e.total === 0 && !ps.some((x) => x.gets);
  const byMonth = endedByMonth(l, 12); const plan = byMonth.map(() => e.now.length);
  const more = e.soon.length;
  return (<>
    <FCard icon="calclock" color={PINK} title="If you leave your papers" head={none ? 'Nothing more ends' : pp(more) + ' more would end'} headC={none ? GREEN : PINK}
      how={how}
      why={[e.now.length ? pp(e.now.length) + (e.now.length === 1 ? ' has' : ' have') + ' already ended.' : 'No paper has ended yet.', 'In ' + dy(skip) + ' without renewing, ' + pp(more) + ' more would reach the end date.']}>
      <Slide q="How many days do you leave your papers?" value={skip} onChange={setSkip} min={0} max={180} unit={dy} label="Days left" chips={[30, 60, 90, 180]}
        chart={<SlipChart plan={plan} slip={byMonth} skip={skip / 30.4} unit="Months from now" a="Renew on time" b="Renew none" label="Chart of papers ended each month" fmt={(v) => String(Math.round(v))} onSkip={setSkip} min={0} max={180} scale={30.4} tag={dy} />} />
      <R a="Already ended" b={String(e.now.length)} c={e.now.length ? PINK : undefined} />
      <R a={'Would end within ' + dy(skip)} b={String(more)} c={more ? PINK : undefined} />
      {e.soon.slice(0, 5).map((x, i) => <R key={i} a={x.title} b={'Ended ' + dy(x.over) + ' before then'} c={GOLD} />)}
      {ps.filter((x) => x.gets || x.already).map((x, i) => <R key={'p' + i} a={x.title + ' for travel'} b={x.already ? 'Under 6 months left already' : 'Under 6 months left in ' + dy(x.shortIn)} c={GOLD} />)}
    </FCard>

    <FCard icon="chart" color={PINK} title="Where it leads" head="Papers ended, month by month" headC={DIM}
      how={['The blue line is papers ended if you renew each one on time.', 'The pink line is papers ended if you renew none. The pink band is the days you leave them.', 'It counts the next 12 months from your end dates.']}
      why={['Each step up is a paper reaching its end date.', 'Many countries ask for a passport valid for 6 months after you arrive, so a passport can stop you travelling before its end date.']}>
      <Result t={e.now.length + more === 0 ? 'Nothing ends in that time' : pp(e.now.length + more) + ' ended after ' + dy(skip)} c={PINK}
        s={'Counts only papers with an end date. Ended papers stay ended until you renew them.'} />
    </FCard>

    <FCard icon="flag" color={GREEN} title="Your way back" head="Start these first" headC={DIM}
      how={['Papers are listed by the day you should start, soonest first.', 'Start day = end date minus the usual time to renew. It is a guide: it differs by country and office.', 'A pink day means doing nothing for your chosen days passes it.']}
      why={['The usual time to renew is the same guide as the Documents forecast: for example about ' + Math.round(leadOf('passport') / 30) + ' months for a passport and about ' + Math.round(leadOf('mykad') / 30) + ' month for MyKad.']}>
      {sp.length === 0 ? <Empty t="Nothing ends in the next 12 months." /> : sp.slice(0, 6).map((x, i) => <R key={i} a={x.title + ' · ends ' + dayLabel(x.left)} b={x.start <= 0 ? 'Start now' : 'Start by ' + dayLabel(x.start)} c={x.late ? PINK : x.start <= 0 ? GOLD : undefined} />)}
      <Note t="A guide, not advice. Check how long your office takes." />
    </FCard>
  </>);
}

