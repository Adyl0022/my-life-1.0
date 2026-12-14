import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../Txt';
import { Inp } from '../Ui';
import { EqPills } from '../TabSlide';
import { AmountField } from '../AmountField';
import { slideOpen } from '../EditBox';
import { offLabel } from '../../lib/debts';
import { perMonth } from '../../lib/savings';
import { MoneyBase, monthEndFor } from '../../lib/forecastData';
import type { Core } from '../../lib/insights';
import { goalPace, monthsTo, safety, ageMultiple, nextCheck, grow, todayMoney, RATES, INFL } from '../../lib/forecast';
import { FCard, Row, Step, Result, Note, Empty, Chips, useErrBuzz, GREEN, GOLD, PINK, money, money2, mths, yrsMths } from './Parts';

const BLUE = '#7c9cff', TEAL = '#8fe9e2', PURP = '#b794ff';
const change = (f: () => void) => { slideOpen(); f(); };
const haveWord = (b: MoneyBase) => (b.haveFrom === 'accounts' ? 'in your accounts' : 'in your savings goals');

// ---------- Savings goals ----------
export function GoalsCard({ b }: { b: MoneyBase }) {
  const list = b.goals.filter((x) => x.g.target > 0);
  return list.length ? <GoalsInner list={list} /> : null;
}
function GoalsInner({ list }: { list: MoneyBase['goals'] }) {
  const [sel, setSel] = useState(0); const [amt, setAmt] = useState('');
  const pick = Math.min(sel, list.length - 1); const x = list[pick];
  const left = Math.max(0, x.g.target - x.saved); const P = goalPace(x.lines, x.g.made);
  const extra = parseFloat(amt) || 0; const pace = P.pace + extra;
  const m = monthsTo(left, pace); const m0 = monthsTo(left, P.pace);
  const need = x.g.due ? perMonth(x.g, x.saved) : null;
  const err = extra > 0 && extra > left + 0.005 ? 'More than what is still to save (' + money2(left) + '). Enter a smaller amount.' : '';
  useErrBuzz(err);
  const done = left <= 0.005;
  const head = done ? 'Reached' : m0 == null ? 'Nothing added lately' : 'About ' + offLabel(m0);
  const why = done ? ['You have saved ' + money(x.saved) + ' of ' + money(x.g.target) + '. This goal is reached.'] : [
    'You still need ' + money(left) + ' (' + money(x.g.target) + ' target − ' + money(x.saved) + ' saved).',
    P.put > 0 ? 'In the last ' + mths(P.months) + ' you put in ' + money(P.put) + ', about ' + money(P.pace) + ' a month. The amount you started with is not counted, because it was not saved in these months.' : 'Nothing was put into this goal in the last ' + mths(P.months) + ', so there is no pace to guess from yet. Type an amount to try one.',
    m != null ? money(left) + ' ÷ ' + money(pace) + ' a month, rounded up, is ' + mths(m) + ', so about ' + offLabel(m) + '.' : '',
    need != null ? 'To reach it by your date, you need about ' + money(need) + ' a month.' : '',
  ].filter(Boolean);
  return (
    <FCard icon="target" color={BLUE} title="When you reach your goal" head={x.g.name + ': ' + head} headC={done ? GREEN : m0 == null ? GOLD : GREEN}
      how={['Pick a goal. Its pace comes from what you put in over the last 6 months.', 'Type an amount to see what happens if you add more each month.', 'Money goes into a goal when you pick Savings in the Spending Tracker, or from a monthly commitment.']} why={why}>
      {list.length > 1 ? <Chips items={list.map((y) => y.g.name)} sel={pick} onSel={(i) => { setSel(i); setAmt(''); }} /> : null}
      {done ? <Result t="Goal reached" s={money(x.saved) + ' saved of ' + money(x.g.target) + '.'} /> : (<>
        <Step t="Step 1 · Still to save"><Row a={money(x.g.target) + ' − ' + money(x.saved)} b={money(left)} /></Step>
        <Step t="Step 2 · Saving each month"><Row a={'Your usual, last ' + mths(P.months)} b={money(P.pace)} />{extra > 0 && !err ? <Row a="Plus your extra" b={money(extra)} /> : null}</Step>
        {err ? <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 6 }}>{err}</Text> : m == null
          ? <Result t="No pace yet" s="Nothing went into this goal lately. Type an amount below to try one." c={GOLD} />
          : <Result t={'Reach it about ' + offLabel(m)} s={'In ' + yrsMths(m) + (extra > 0 && m0 != null && m0 > m ? ', ' + mths(m0 - m) + ' sooner than now' : '') + '.' + (need != null ? (pace >= need ? ' On track for your date.' : ' Needs ' + money(need) + ' a month for your date.') : '')} c={need != null && pace < need ? GOLD : GREEN} />}
        <View style={{ marginTop: 10 }}><AmountField value={amt} onChangeText={setAmt} zeroOk label="Extra each month (optional)" /></View>
      </>)}
    </FCard>
  );
}

// ---------- This month's end ----------
export function MonthEndCard({ core }: { core: Core }) {
  const [cut, setCut] = useState(0);
  const pct = [0, 0.1, 0.2][cut];
  const E = monthEndFor(core, pct);
  const rest = E.rest; const end = E.end; const nw = new Date();
  const dim = new Date(nw.getFullYear(), nw.getMonth() + 1, 0).getDate(); const ok = end >= 0; const lastDay = dim + ' ' + offLabel(0).split(' ')[0];
  if (E.income <= 0) return (<FCard icon="calclock" color={TEAL} title="End of this month" how={['Add this month\'s income in My Finance.', 'Log your spending as you go. From the 5th, this card guesses what is left on the last day.']} why={['There is no income for this month yet, so there is nothing to count down from.']}><Empty t="Add this month's income in My Finance to see what will be left at the end of the month." /></FCard>);
  if (!E.enough) return (<FCard icon="calclock" color={TEAL} title="End of this month" how={['Keep logging your spending.', 'From the 5th of the month, this card guesses what is left on the last day.']} why={['In the first few days one big day would swing the guess too much, so it waits until the 5th.']}><Empty t="Come back on the 5th. It is too early in the month to guess well." /></FCard>);
  return (
    <FCard icon="calclock" color={TEAL} title="End of this month" head={(ok ? 'About ' + money(end) + ' left' : 'About ' + money(-end) + ' short') + ' on ' + lastDay} headC={ok ? GREEN : PINK}
      how={['Nothing to type. It reads your income, commitments, savings and spending for this month.', 'It is the same guess Finance Rewind shows in Future mode. It leans on your last months as well as this one, and adds bills that usually come later.', 'Tap 10% less or 20% less to see what spending a bit less each day would leave.']}
      why={[
        'So far you have spent ' + money(E.spent) + ' in ' + E.dayNo + ' days.',
        'Your daily pace, from this month and your last months, is about ' + money2(E.pace) + ' a day.',
        E.daysLeft > 0 ? 'There are ' + E.daysLeft + ' more days after today, so about ' + money(rest) + ' more is likely' + (pct ? ' if you spend ' + Math.round(pct * 100) + '% less each day.' : '.') : 'Today is the last day of the month.',
        E.bills > 0 ? 'Bills that came in most months but not yet this month add about ' + money(E.bills) + '.' : 'No bills are expected to come later this month.',
        'A likely range for the end of the month is ' + money(E.low) + ' to ' + money(E.high) + '.',
        ok ? 'What stays is money you can move to savings or a goal.' : 'To stay out of the red, spend a little less each day from tomorrow.',
      ]}>
      <Step t={'Step 1 · Income this month' + (E.guessed ? ' (guessed from last months)' : '')}><Row a="Income" b={money(E.income)} /></Step>
      <Step t="Step 2 · Already set aside"><Row a="Commitments and subscriptions" b={'− ' + money(E.commit)} />{E.savings > 0 ? <Row a="Put into savings" b={'− ' + money(E.savings)} /> : null}</Step>
      <Step t={'Step 3 · Spent so far (' + E.dayNo + ' days)'}><Row a="Everyday spending and bills" b={'− ' + money(E.spent)} /></Step>
      <Step t="Step 4 · Rest of the month"><Row a={money2(E.pace * (1 - pct)) + ' a day × ' + Math.max(0, E.daysLeft) + ' days'} b={'− ' + money(rest)} />{E.bills > 0 ? <Row a="Bills still to come" b={'− ' + money(E.bills)} /> : null}</Step>
      <Result t={ok ? 'About ' + money(end) + ' left on ' + lastDay : 'About ' + money(-end) + ' short by ' + lastDay} s={(pct ? 'If you spend ' + Math.round(pct * 100) + '% less each day from tomorrow.' : 'If you keep spending as you do now.') + ' Likely range ' + money(E.low) + ' to ' + money(E.high) + '.'} c={ok ? GREEN : PINK} />
      <View style={{ marginTop: 10 }}><EqPills tabs={['As now', '10% less', '20% less']} index={cut} onChange={(k) => change(() => setCut(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>
    </FCard>
  );
}

// ---------- Safety fund ----------
export function SafetyCard({ b }: { b: MoneyBase }) {
  const [tg, setTg] = useState(0); const [amt, setAmt] = useState('');
  const target = [3, 6][tg];
  const how = ['It adds up the money in your accounts (bank, cash, e-wallet and savings). Cards and loans are left out.', 'It takes your usual monthly costs: commitments plus everyday spending, from your last full months.', 'Choose a target of 3 or 6 months. Type how much you can put aside each month to see when you get there.'];
  if (b.haveFrom === 'none') return (<FCard icon="insurance" color={GREEN} title="Safety fund" how={how} why={['There are no accounts or savings goals yet, so the app cannot see the money you have.']}><Empty t="Add your accounts in My Accounts (bank, cash, e-wallet) so this can see the money you have." /></FCard>);
  if (b.need <= 0) return (<FCard icon="insurance" color={GREEN} title="Safety fund" how={how} why={['This needs at least one full month of spending to know your usual costs.']}><Empty t="Log your spending for a full month, then this shows how many months your money would last." /></FCard>);
  const typed = parseFloat(amt) || 0; const pace = typed > 0 ? typed : b.usualLeft;
  const S = safety(b.have, b.need, target, pace);
  const ok = S.short <= 0.005; const mo = Math.floor(S.months * 10) / 10;
  return (
    <FCard icon="insurance" color={GREEN} title="Safety fund" head={'Covers about ' + mo + (mo === 1 ? ' month' : ' months') + ' of costs'} headC={S.months >= 3 ? GREEN : GOLD}
      how={how}
      why={[
        'You have ' + money(b.have) + ' ' + haveWord(b) + '.',
        'Your usual costs are about ' + money(b.need) + ' a month (average of your last ' + mths(b.needMonths) + ').',
        money(b.have) + ' ÷ ' + money(b.need) + ' = about ' + mo + ' months. Many money guides suggest 3 to 6 months for job loss or a sudden bill.',
        ok ? 'You already have enough for ' + target + ' months.' : S.monthsToGoal != null ? 'You need ' + money(S.short) + ' more. At ' + money(pace) + ' a month (' + (typed > 0 ? 'what you typed' : 'what you usually have left') + '), that is about ' + mths(S.monthsToGoal) + '.' : 'You need ' + money(S.short) + ' more. Type an amount to see how long it takes.',
      ]}>
      <View style={{ marginTop: 10 }}><EqPills tabs={['3 months', '6 months']} index={tg} onChange={(k) => change(() => setTg(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View>
      <Step t="Step 1 · Money you have"><Row a={b.haveFrom === 'accounts' ? 'Your accounts' : 'Your savings goals'} b={money(b.have)} /></Step>
      <Step t="Step 2 · Usual costs a month"><Row a={'Average, last ' + mths(b.needMonths)} b={money(b.need)} /></Step>
      <Step t={'Step 3 · Target, ' + target + ' months'}><Row a={money(b.need) + ' × ' + target} b={money(S.goal)} /><Row a="Still to go" b={ok ? 'Nothing' : money(S.short)} c={ok ? GREEN : GOLD} /></Step>
      {ok ? <Result t={'Target reached'} s={'Your money would cover about ' + mo + ' months of costs.'} />
        : S.monthsToGoal != null ? <Result t={'Reach it about ' + offLabel(S.monthsToGoal)} s={'Putting aside ' + money(pace) + ' a month' + (typed > 0 ? '.' : ', what you usually have left.')} c={GOLD} />
        : <Result t={money(S.short) + ' still to go'} s="Type how much you can put aside each month." c={GOLD} />}
      {!ok ? <View style={{ marginTop: 10 }}><AmountField value={amt} onChangeText={setAmt} zeroOk label="Put aside each month (optional)" /></View> : null}
    </FCard>
  );
}

// ---------- Birth year box (shared by the two later-life cards) ----------
export function BirthYear({ by, setBy }: { by: number; setBy: (n: number) => void }) {
  const [t, setT] = useState(by ? String(by) : ''); const Y = new Date().getFullYear();
  useEffect(() => { if (by && !t) setT(String(by)); }, [by]);
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, fontWeight: '700', marginBottom: 5 }}>Year you were born</Text>
      <Inp value={t} onChangeText={(v: string) => { const d = v.replace(/\D/g, '').slice(0, 4); setT(d); const n = parseInt(d, 10); if (d.length === 4 && n >= Y - 100 && n <= Y - 16) setBy(n); }} keyboardType="number-pad" placeholder="For example 1995" min={Y - 100} max={Y - 16} maxLength={4} />
      <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, marginTop: 4 }}>Stays on this phone only.</Text>
    </View>
  );
}

// ---------- Savings by age ----------
export function AgeCard({ b, by, setBy }: { b: MoneyBase; by: number; setBy: (n: number) => void }) {
  const Y = new Date().getFullYear(); const age = by ? Y - by : 0;
  const how = ['Type the year you were born.', 'It takes your usual monthly income from the last 6 months and makes it a year.', 'It compares the money you have with a common guide for your age.'];
  const yearInc = b.avgIncome * 12;
  if (!by) return (<FCard icon="bars" color={PURP} title="Savings for your age" how={how} why={['Your age is needed to pick the right checkpoint.']}><BirthYear by={by} setBy={setBy} /></FCard>);
  if (yearInc <= 0) return (<FCard icon="bars" color={PURP} title="Savings for your age" how={how} why={['No income was added in the last 6 months, so there is no yearly income to compare with.']}><BirthYear by={by} setBy={setBy} /><Empty t="Add your income in My Finance to see this." /></FCard>);
  const mult = ageMultiple(age); const nx = nextCheck(age);
  const why0 = ['You are about ' + age + '. Your income is about ' + money(b.avgIncome) + ' a month, so ' + money(yearInc) + ' a year (average of ' + mths(b.incomeMonths) + ' with income).', 'The guide comes from Fidelity: save about 1 year of income by 30, 3 by 40, 6 by 50, 8 by 60 and 10 by 67. Between those ages it is shared out evenly.', 'It is a rough guide for later life, made for people who stop work around 67. Money in work pension or retirement funds counts too, if you add it as an account.'];
  if (mult == null) {
    const [ca, cm] = nx || [30, 1]; const goal = cm * yearInc; const short = Math.max(0, goal - b.have); const months = Math.max(1, (ca - age) * 12);
    return (
      <FCard icon="bars" color={PURP} title="Savings for your age" head={'First checkpoint: ' + cm + (cm === 1 ? ' year' : ' years') + ' of income by ' + ca} headC={PURP} how={how} why={why0.concat(['The first checkpoint is at 30. You have ' + yrsMths(months) + ' to get there.'])}>
        <BirthYear by={by} setBy={setBy} />
        <Step t="Step 1 · A year of income"><Row a={money(b.avgIncome) + ' × 12'} b={money(yearInc)} /></Step>
        <Step t={'Step 2 · Checkpoint at ' + ca}><Row a={cm + ' × ' + money(yearInc)} b={money(goal)} /><Row a={'You have ' + haveWord(b)} b={money(b.have)} /></Step>
        <Result t={short <= 0 ? 'Already there' : 'About ' + money(short / months) + ' a month gets you there'} s={short <= 0 ? 'You already have more than the checkpoint for ' + ca + '.' : money(short) + ' to go over ' + yrsMths(months) + '.'} c={short <= 0 ? GREEN : PURP} />
        <Note t="A common guide, not a rule. Your needs may be higher or lower." />
      </FCard>
    );
  }
  const goal = mult * yearInc; const pc = goal > 0 ? Math.round((b.have / goal) * 100) : 0;
  return (
    <FCard icon="bars" color={PURP} title="Savings for your age" head={pc >= 100 ? 'On track for ' + age : pc + '% of the guide for ' + age} headC={pc >= 100 ? GREEN : GOLD} how={how} why={why0.concat([money(b.have) + ' ÷ ' + money(goal) + ' = ' + pc + '%.'])}>
      <BirthYear by={by} setBy={setBy} />
      <Step t="Step 1 · A year of income"><Row a={money(b.avgIncome) + ' × 12'} b={money(yearInc)} /></Step>
      <Step t={'Step 2 · Guide at ' + age}><Row a={mult + ' × ' + money(yearInc)} b={money(goal)} /></Step>
      <Step t="Step 3 · What you have"><Row a={'Money ' + haveWord(b)} b={money(b.have)} /></Step>
      <Result t={pc >= 100 ? 'On track, ' + pc + '% of the guide' : pc + '% of the guide'} s={pc >= 100 ? 'You have more than the guide for your age.' : money(goal - b.have) + ' below the guide.' + (nx ? ' Next checkpoint: ' + nx[1] + ' years of income by ' + nx[0] + '.' : '')} c={pc >= 100 ? GREEN : GOLD} />
      <Note t="A common guide, not a rule. Your needs may be higher or lower." />
    </FCard>
  );
}

// ---------- Later life ----------
export function LaterCard({ b, by, setBy }: { b: MoneyBase; by: number; setBy: (n: number) => void }) {
  const [ra, setRa] = useState(1); const [amt, setAmt] = useState(''); const [pk, setPk] = useState('');
  const Y = new Date().getFullYear(); const age = by ? Y - by : 0;
  const pn = parseInt(pk, 10); const at = ra < 3 ? [55, 60, 65][ra] : (pn || 0);
  const pickErr = ra === 3 && pk.length > 0 && (!(pn > age) || pn > 100) ? (pn > 100 ? 'Pick an age up to 100.' : 'Pick an age later than your age now (' + age + ').') : '';
  useErrBuzz(pickErr);
  const how = ['Type the year you were born in Savings for your age (just above). It is used here too.', 'Pick the age you want to stop work. Choose Pick age to type your own.', 'Type the least you plan to put aside each month. Your money now (from your accounts) is the starting amount. If you leave the box empty, it uses what you saved on average.', 'It shows three results: slow, middle and good growth, because nobody knows future returns.'];
  if (!by) return (<FCard icon="hourglass" color={TEAL} title="Money for later life" how={how} why={['Your age is needed to count the years until you stop work.']}><Empty t="Type the year you were born in Savings for your age, just above." /></FCard>);
  const years = at - age;
  const typed = parseFloat(amt) || 0; const monthly = typed > 0 ? typed : b.avgSaved;
  const tabs = <View style={{ marginTop: 10 }}><EqPills tabs={['At 55', 'At 60', 'At 65', 'Pick age']} index={ra} onChange={(k) => change(() => setRa(k))} colors={['#7c9cff', '#b794ff']} fontSize={12} />
    {ra === 3 ? <View style={{ marginTop: 10 }}>
      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, fontWeight: '700', marginBottom: 5 }}>Age to count to</Text>
      <Inp value={pk} onChangeText={(v: string) => setPk(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="For example 50" maxLength={3} />
      {pickErr ? <Text style={{ color: '#ff9bb3', fontSize: 11.5, marginTop: 5 }}>{pickErr}</Text> : null}
    </View> : null}
  </View>;
  if (ra === 3 && (!pn || pickErr)) return (<FCard icon="hourglass" color={TEAL} title="Money for later life" how={how} why={['Type the age you want to count to. It must be later than your age now.']}>{tabs}<Empty t={pickErr ? 'Fix the age above to see the result.' : 'Type an age above to see what you could have then.'} /></FCard>);
  if (years <= 0) return (<FCard icon="hourglass" color={TEAL} title="Money for later life" how={how} why={['You are already ' + age + ', so there are no years left to count to ' + at + '.']}>{tabs}<Empty t={'Pick a later age. You are already ' + age + '.'} /></FCard>);
  const fv = RATES.map((r) => grow(b.have, monthly, years, r)); const put = b.have + monthly * years * 12;
  const mid = fv[1]; const midToday = todayMoney(mid, years, INFL);
  return (
    <FCard icon="hourglass" color={TEAL} title="Money for later life" head={'About ' + money(mid) + ' at ' + at} headC={TEAL} how={how}
      why={[
        'You start with ' + money(b.have) + ' ' + haveWord(b) + ' and put aside ' + money(monthly) + ' a month' + (typed > 0 ? ' (what you typed).' : ' (your average into savings).'),
        'Over ' + years + ' years that is ' + money(put) + ' of your own money.',
        'Savings can also grow each year. Slow growth is 2% a year, middle is 4%, good is 6%. The growth is added every month, so it grows on itself.',
        'Prices also go up over time. At 3% a year, ' + money(mid) + ' in ' + (Y + years) + ' buys about what ' + money(midToday) + ' buys today.',
        'This is not advice. Real returns go up and down.',
      ]}>
      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 8 }}>{'You are about ' + age + ' (from your birth year above).'}</Text>
      {tabs}
      <View style={{ marginTop: 10 }}><AmountField value={amt} onChangeText={setAmt} zeroOk label={'Put aside each month (empty = your average ' + money(b.avgSaved) + ')'} /></View>
      <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{money(b.have) + ' is the money you have now ' + haveWord(b) + '. Type the least you plan to put aside each month, and the steps below add it for every month until ' + at + '.'}</Text>
      {monthly <= 0 ? <Text style={{ color: '#ffc46b', fontSize: 12, fontWeight: '700', lineHeight: 17, marginTop: 6 }}>{'Nothing is put aside each month yet, so only your money now is counted. Type an amount above to see a real result.'}</Text> : null}
      <Step t={'Step 1 · Your own money over ' + years + ' years'}><Row a={money(b.have) + ' + ' + money(monthly) + ' × ' + years * 12} b={money(put)} /></Step>
      <Step t={'Step 2 · With growth, at ' + at}>
        <Row a="Slow, 2% a year" b={money(fv[0])} />
        <Row a="Middle, 4% a year" b={money(fv[1])} c={TEAL} />
        <Row a="Good, 6% a year" b={money(fv[2])} />
      </Step>
      <Step t="Step 3 · In today's money"><Row a={'Prices up 3% a year for ' + years + ' years'} b={money(midToday)} /></Step>
      <Result t={'About ' + money(mid) + ' at ' + at} s={'Worth about ' + money(midToday) + ' in today\'s money (middle growth).'} c={TEAL} />
      <Note t="An estimate, not advice. Real returns change from year to year." />
    </FCard>
  );
}
