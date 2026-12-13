import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../Txt';
import { Inp } from '../Ui';
import { EqPills } from '../TabSlide';
import { AmountField } from '../AmountField';
import { slideOpen } from '../EditBox';
import { PuasaData, keyD } from '../../lib/fasting';
import { HubLog } from '../../lib/hubInsight';
import { MoneyBase } from '../../lib/forecastData';
import { ramadan, owedQadha, qadhaPlan, sunnahAhead, importantDays, khatam, pagesFor, hubRun, zakatOf, hijriLabel, MUSHAF_PAGES, ZAKAT_RATE } from '../../lib/forecastFaith';
import { dayLabel } from '../../lib/forecastHealth';
import { FCard, Row, Step, Result, Note, Empty, useErrBuzz, GREEN, GOLD, PINK, money } from './Parts';

const FAITH = '#5fe0b5', TEAL = '#8fe9e2';
const change = (f: () => void) => { slideOpen(); f(); };
const days = (n: number) => n + (n === 1 ? ' day' : ' days');
const weeks = (n: number) => n + (n === 1 ? ' week' : ' weeks');
const fasts = (n: number) => n + (n === 1 ? ' fast' : ' fasts');
const pages = (n: number) => n + (n === 1 ? ' page' : ' pages');
const when = (o: number) => (o === 0 ? 'Today' : o === 1 ? 'Tomorrow' : 'In ' + days(o));
const Tabs = ({ t, i, set }: { t: string[]; i: number; set: (k: number) => void }) => <View style={{ marginTop: 10 }}><EqPills tabs={t} index={i} onChange={(k) => change(() => set(k))} colors={['#3fcf9f', '#5fd6e0']} fontSize={12} /></View>;
const SHIFT = 'Hijri dates follow the app calendar and your day shift in Islamic Hub settings. They can move by a day after the moon is sighted.';

// ---------- Qadha ----------
export function QadhaCard({ p }: { p: PuasaData }) {
  const [i, setI] = useState(1);
  const owed = owedQadha(p); const r = ramadan(p);
  const T = 'Qadha before Ramadan';
  const how = ['Add any old qadha in Islamic Hub, Fasting. Ramadan days you did not fast are added by themselves.', 'Pick how many qadha fasts a week you could do.', 'It shows when you would finish, and if that is before the next Ramadan.'];
  const owedWhy = 'Your owed count is your opening balance plus missed days of tracked Ramadans, less the qadha fasts you logged.';
  if (r.phase === 'during') {
    return (
      <FCard icon="checks" color={FAITH} title={T} head={'Ramadan, day ' + r.day + ' of ' + r.r.len} headC={FAITH} how={how}
        why={['Ramadan started on ' + dayLabel(-(r.day - 1)) + ' and has ' + r.r.len + ' days.', 'Days you marked as fasted: ' + r.fasted + '. Excused: ' + r.excused + '. Earlier days with no mark: ' + r.unmarked + '.', 'Qadha is not fasted during Ramadan. Days you miss now are added to your qadha after Eid.', owedWhy, SHIFT]}>
        <Step t="Step 1 · This Ramadan"><Row a="Fasted" b={days(r.fasted)} c={GREEN} /><Row a="Excused" b={days(r.excused)} /><Row a="Not marked yet" b={days(r.unmarked)} c={r.unmarked ? GOLD : undefined} /><Row a="Days left after today" b={days(r.left)} /></Step>
        <Step t="Step 2 · Qadha from before"><Row a="Still owed" b={fasts(owed)} c={owed ? GOLD : GREEN} /></Step>
        <Result t={'Eid al-Fitr in about ' + days(r.left + 1)} s={r.unmarked ? 'Mark the earlier days in Islamic Hub so your qadha count stays right.' : owed ? 'Plan your ' + fasts(owed) + ' for after Eid.' : 'Your log is up to date.'} c={FAITH} />
      </FCard>
    );
  }
  const daysTo = r.daysTo; const rl = dayLabel(daysTo) + ' (' + hijriLabel(daysTo, p) + ')';
  if (owed <= 0) return (
    <FCard icon="checks" color={FAITH} title={T} head={'Nothing owed · Ramadan in ' + days(daysTo)} headC={GREEN} how={how} why={[owedWhy + ' It is 0.', 'The next Ramadan starts on about ' + rl + '.', SHIFT]}>
      <Step t="Step 1 · Still owed"><Row a="Qadha fasts" b="None" c={GREEN} /></Step>
      <Step t="Step 2 · Next Ramadan"><Row a="Starts on about" b={dayLabel(daysTo)} /><Row a="Days left" b={days(daysTo)} /></Step>
      <Result t="All clear" s={'No qadha to replace. Ramadan is about ' + days(daysTo) + ' away.'} />
    </FCard>
  );
  const pw = [1, 2, 3][i]; const q = qadhaPlan(owed, pw, daysTo);
  return (
    <FCard icon="checks" color={FAITH} title={T} head={fasts(owed) + ' to replace · Ramadan in ' + days(daysTo)} headC={GOLD} how={how}
      why={[
        'You owe ' + fasts(owed) + ': your opening balance plus missed days of tracked Ramadans, less the qadha fasts you logged.',
        'The next Ramadan starts on about ' + rl + ', ' + days(daysTo) + ' from today.',
        'At ' + fasts(pw) + ' a week, ' + owed + ' ÷ ' + pw + ' takes ' + weeks(q.weeks) + ', finishing about ' + days(q.days) + ' from today. To finish before Ramadan, you need about ' + fasts(q.need) + ' a week.',
        'Fasting is not allowed on Eid al-Fitr and from 10 to 13 Zulhijjah. Monday and Thursday are good days that also carry the sunnah.',
        SHIFT,
      ]}>
      <Tabs t={['1 a week', '2 a week', '3 a week']} i={i} set={setI} />
      <Step t="Step 1 · Still owed"><Row a="Qadha fasts" b={fasts(owed)} c={GOLD} /></Step>
      <Step t={'Step 2 · At ' + pw + ' a week'}><Row a={owed + ' ÷ ' + pw} b={weeks(q.weeks)} /><Row a="Last fast on about" b={dayLabel(q.days)} /></Step>
      <Step t="Step 3 · Next Ramadan"><Row a="Starts on about" b={dayLabel(daysTo)} /><Row a="Days left" b={days(daysTo)} /><Row a="Needed a week to finish" b={fasts(q.need)} /></Step>
      {q.before ? <Result t="Done before Ramadan" s={'Finished by about ' + dayLabel(q.days) + ', ' + days(daysTo - q.days) + ' before Ramadan starts.'} />
        : <Result t="Not done before Ramadan" s={'Try ' + fasts(q.need) + ' a week to finish in time.'} c={PINK} />}
    </FCard>
  );
}

// ---------- Sunnah fasts ahead ----------
export function SunnahCard({ p }: { p: PuasaData }) {
  const s = sunnahAhead(p, 30);
  const how = ['Nothing to type. It looks at the next 30 days on the Hijri calendar.', 'It counts Monday and Thursday fasts and lists the special days such as the White Days.', 'Log the fasts you do in Islamic Hub, Fasting.'];
  return (
    <FCard icon="cal" color={FAITH} title="Sunnah fasts ahead" head={s.all + ' good days in the next 30 days'} headC={FAITH} how={how}
      why={['Mondays and Thursdays are sunnah fasting days: ' + s.monThu + ' of them fall in the next 30 days.', 'The White Days are the 13th, 14th and 15th of each Hijri month.', 'Ramadan days, Eid al-Fitr and 10 to 13 Zulhijjah are left out.', SHIFT]}>
      <Step t="Step 1 · Next 30 days"><Row a="Mondays and Thursdays" b={days(s.monThu)} /><Row a="All sunnah days" b={days(s.all)} /></Step>
      {s.special.length ? <Step t="Step 2 · Special days">{s.special.slice(0, 4).map((x, k) => <Row key={k} a={x.label.replace(' fast (13th to 15th of the Hijri month)', ' (13 to 15)')} b={when(x.off)} />)}</Step> : null}
      <Result t={s.special.length ? 'Next special day: ' + dayLabel(s.special[0].off) : s.monThu + ' Monday and Thursday fasts'} s={s.special.length ? s.special[0].label.replace(' fast (13th to 15th of the Hijri month)', ', 13th to 15th') : 'No special days in the next 30 days.'} c={FAITH} />
    </FCard>
  );
}

// ---------- Important days ----------
export function DaysCard({ p }: { p: PuasaData }) {
  const l = importantDays(p);
  const how = ['Nothing to type. Each date is worked out from the Hijri calendar.', 'They can move by a day when the moon is sighted, so check your local announcement.'];
  return (
    <FCard icon="calclock" color={FAITH} title="Important days ahead" head={l.length ? l[0].n.replace(/ \(.*\)/, '') + ' ' + when(l[0].off).toLowerCase() : ''} headC={FAITH} how={how}
      why={['Each day is set by its Hijri date, such as 1 Syawal for Eid al-Fitr, and turned into a normal date.', SHIFT]}>
      <Step t="Step 1 · Coming up">{l.slice(0, 6).map((x, k) => <Row key={k} a={x.n} b={dayLabel(x.off)} c={k === 0 ? FAITH : undefined} />)}</Step>
      <Result t={l[0] ? when(l[0].off) + ': ' + l[0].n.replace(/ \(.*\)/, '') : ''} s={l[1] ? 'Then ' + l[1].n.replace(/ \(.*\)/, '') + ', ' + when(l[1].off).toLowerCase() + '.' : undefined} c={FAITH} />
    </FCard>
  );
}

// ---------- Khatam ----------
export function KhatamCard({ p, log, page, setPage }: { p: PuasaData; log: HubLog; page: number; setPage: (n: number) => void }) {
  const [i, setI] = useState(1); const [t, setT] = useState(page ? String(page) : '');
  useEffect(() => { if (page && !t) setT(String(page)); }, [page]);
  const n = parseInt(t, 10); const err = t && !(n >= 0 && n <= MUSHAF_PAGES) ? 'Type a page from 0 to ' + MUSHAF_PAGES + '.' : '';
  useErrBuzz(err);
  const how = ['Type the page you have read up to, in a ' + MUSHAF_PAGES + '-page mushaf. Type 0 to start from the beginning.', 'Pick how many pages a day you can read, or Before Ramadan to see the pages needed.', 'Your reading days come from the days you open the Quran in Islamic Hub.'];
  const box = (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, fontWeight: '700', marginBottom: 5 }}>Page you are on</Text>
      <Inp value={t} onChangeText={(v: string) => { const d = v.replace(/\D/g, '').slice(0, 3); setT(d); const x = parseInt(d, 10); if (d && x >= 0 && x <= MUSHAF_PAGES) setPage(x); }} keyboardType="number-pad" placeholder={'For example 120'} maxLength={3} />
      {err ? <Text style={{ color: '#ff9bb3', fontSize: 11.5, marginTop: 5 }}>{err}</Text> : <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, marginTop: 4 }}>Stays on this phone only.</Text>}
    </View>
  );
  if (!t || err) return <FCard icon="file" color={FAITH} title="Khatam planner" how={how} why={['The page you are on is needed to count the pages left.']}>{box}<Empty t="Type your page to see when you would finish." /></FCard>;
  const r = ramadan(p); const daysTo = r.phase === 'during' ? r.left + 1 : r.daysTo;
  const left = Math.max(0, MUSHAF_PAGES - n); const rd = hubRun(log, 'q').week;
  const before = i === 3; const ppd = before ? pagesFor(left, daysTo) : [2, 5, 20][i];
  const k = khatam(n, ppd, 7); const kr = khatam(n, ppd, rd);
  if (left === 0) return <FCard icon="file" color={FAITH} title="Khatam planner" head="Khatam" headC={GREEN} how={how} why={['You typed the last page, ' + MUSHAF_PAGES + '.']}>{box}<Result t="Khatam, alhamdulillah" s="Type 0 to plan your next one." /></FCard>;
  return (
    <FCard icon="file" color={FAITH} title="Khatam planner" head={pages(left) + ' left'} headC={FAITH} how={how}
      why={[
        'A mushaf has ' + MUSHAF_PAGES + ' pages. From page ' + n + ', ' + pages(left) + ' are left.',
        before ? (r.phase === 'during' ? 'Ramadan ends in about ' + days(daysTo) + '.' : 'Ramadan is about ' + days(daysTo) + ' away.') + ' ' + left + ' ÷ ' + daysTo + ' rounds up to ' + pages(ppd) + ' a day.' : 'At ' + pages(ppd) + ' a day, ' + left + ' ÷ ' + ppd + ' rounds up to ' + days(k.sessions) + ' of reading.',
        'You opened the Quran on ' + rd + ' of the last 7 days. ' + (rd > 0 && rd < 7 ? 'Reading only on those days stretches it to about ' + days(kr.cal) + '.' : rd === 7 ? 'You read every day, well done.' : 'Reading days are counted when you open a surah in Islamic Hub.'),
        'One juz is about 20 pages.',
      ]}>
      {box}
      <Tabs t={['2 a day', '5 a day', '1 juz', 'Ramadan']} i={i} set={setI} />
      <Step t="Step 1 · Pages left"><Row a={MUSHAF_PAGES + ' − ' + n} b={pages(left)} /></Step>
      <Step t={before ? 'Step 2 · Pages a day to finish before ' + (r.phase === 'during' ? 'Eid' : 'Ramadan') : 'Step 2 · At ' + pages(ppd) + ' a day'}>{before ? <Row a={left + ' ÷ ' + daysTo + ' days'} b={pages(ppd) + ' a day'} c={FAITH} /> : <Row a={left + ' ÷ ' + ppd} b={days(k.sessions)} />}</Step>
      <Step t="Step 3 · Your reading days"><Row a="Days you read, last 7" b={rd + ' of 7'} />{rd > 0 && rd < 7 ? <Row a="Finish on your usual days" b={dayLabel(kr.cal - 1)} /> : null}</Step>
      <Result t={'Khatam by ' + dayLabel(k.sessions - 1)} s={'Reading ' + pages(ppd) + ' every day from today.'} c={FAITH} />
    </FCard>
  );
}

// ---------- Reading and zikir runs ----------
export function HubRunCard({ log }: { log: HubLog }) {
  const [i, setI] = useState(0); const kind = i === 0 ? 'q' : 'z'; const w = i === 0 ? 'Quran' : 'zikir';
  const s = hubRun(log, kind);
  const how = ['A day counts when you open the Quran (or a zikir such as Mathurat or Tahlil) in Islamic Hub.', 'It shows your current run of days in a row and your best.', 'It shows the day you would beat your best if you keep going.'];
  return (
    <FCard icon="flag" color={FAITH} title="Daily reading run" head={'Now ' + days(s.cur) + ' · best ' + days(s.best)} headC={FAITH} how={how}
      why={['Days you opened ' + w + ' this week: ' + s.week + ' of 7.', 'Your current run is ' + days(s.cur) + ' and your best is ' + days(s.best) + '. The app keeps the last 45 days of this log.', s.best === 0 ? 'One day starts your first run.' : 'To beat your best you need ' + days(s.need) + ' more in a row' + (s.todayIn ? ', from tomorrow.' : ', from today.')]}>
      <Tabs t={['Quran', 'Zikir']} i={i} set={setI} />
      <Step t="Step 1 · This week"><Row a={'Days with ' + w} b={s.week + ' of 7'} /><Row a="Today" b={s.todayIn ? 'Done' : 'Not yet'} c={s.todayIn ? GREEN : GOLD} /></Step>
      <Step t="Step 2 · Your runs"><Row a="Current run" b={days(s.cur)} /><Row a="Best run" b={days(s.best)} /></Step>
      {s.best === 0 ? <Result t="Start today" s={'Open ' + w + ' in Islamic Hub to begin your run.'} c={FAITH} />
        : <Result t={'Beat your best ' + (s.endOff === 0 ? 'today' : 'on ' + dayLabel(s.endOff))} s={s.cur === s.best ? 'You are on your best run now. One more day sets a new best.' : 'Keep a little ' + w + ' each day until then.'} c={FAITH} />}
    </FCard>
  );
}

// ---------- Zakat on savings ----------
export function ZakatCard({ b, nisab, setNisab }: { b: MoneyBase; nisab: number; setNisab: (n: number) => void }) {
  const [amt, setAmt] = useState(nisab ? String(nisab) : '');
  useEffect(() => { if (nisab && !amt) setAmt(String(nisab)); }, [nisab]);
  const ny = parseFloat(amt) || 0;
  const how = ['Find the nisab for this year from your local zakat office. It is the value of 85 grams of gold and changes with the gold price.', 'Type it in the box. It stays on this phone.', 'The card compares it with the money you have saved and works out 2.5%.'];
  const save = (v: string) => { setAmt(v); const x = parseFloat(v) || 0; if (x > 0) setNisab(x); };
  const box = <View style={{ marginTop: 10 }}><AmountField value={amt} onChangeText={save} zeroOk label="Nisab this year" /></View>;
  if (ny <= 0) return <FCard icon="wallet" color={FAITH} title="Zakat on savings" how={how} why={['The nisab is needed to know if zakat is due. It changes each year with the price of gold.']}>{box}<Empty t="Type the nisab to see an estimate." /></FCard>;
  const z = zakatOf(b.have, ny); const due = z > 0;
  const where = b.haveFrom === 'accounts' ? 'in your accounts' : b.haveFrom === 'goals' ? 'in your savings goals' : 'saved';
  return (
    <FCard icon="wallet" color={FAITH} title="Zakat on savings" head={due ? 'About ' + money(z) + ' this year' : 'Below the nisab'} headC={due ? FAITH : GREEN} how={how}
      why={[
        'You have ' + money(b.have) + ' ' + where + '. The nisab you typed is ' + money(ny) + '.',
        due ? 'Your savings are at or above the nisab, so zakat is ' + (ZAKAT_RATE * 100) + '% of them: ' + money(b.have) + ' × 2.5% = ' + money(z) + '.' : 'Your savings are below the nisab, so zakat on savings is not due.',
        'Zakat is due when savings stay at or above the nisab for a full Hijri year (haul). The app cannot check the whole year, so please confirm.',
      ]}>
      {box}
      <Step t="Step 1 · Your savings"><Row a={'Money ' + where} b={money(b.have)} /></Step>
      <Step t="Step 2 · Compare with the nisab"><Row a="Nisab" b={money(ny)} /><Row a="Above the nisab?" b={due ? 'Yes' : 'No'} c={due ? FAITH : GREEN} /></Step>
      {due ? <Step t="Step 3 · 2.5% of your savings"><Row a={money(b.have) + ' × 2.5%'} b={money(z)} c={FAITH} /></Step> : null}
      <Result t={due ? 'About ' + money(z) + ' zakat' : 'Not due on savings'} s={due ? 'If your savings stayed above the nisab for a full Hijri year.' : (money(ny - b.have)) + ' below the nisab.'} c={due ? FAITH : GREEN} />
      <Note t="An estimate only. Rules on which money counts differ, so ask your local zakat office." />
    </FCard>
  );
}
