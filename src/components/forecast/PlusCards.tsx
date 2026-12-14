import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Pressable } from '../Press';
import { Text } from '../Txt';
import { QuickRemind } from '../QuickRemind';
import * as Haptics from '../../lib/haptics';
import { offLabel } from '../../lib/debts';
import { goalPace } from '../../lib/forecast';
import { lowPoint, goalSlip, paceLast, links, LINK_MIN } from '../../lib/forecastPlus';
import { moneyBase, monthEndFor } from '../../lib/forecastData';
import { paymentsAhead, bigPayments, linkDays } from '../../lib/forecastPlusData';
import { MON3 } from '../../lib/forecastHealth';
import type { Core } from '../../lib/insights';
import { FCard, Row, Step, Result, Empty, Note, Chips, GREEN, GOLD, PINK, money, money2, mths } from './Parts';

const BLUE = '#7c9cff', TEAL = '#8fe9e2';
const dShort = (d: Date) => d.getDate() + ' ' + MON3[d.getMonth()];
const dFrom = (s: string) => { const d = new Date(s + 'T12:00:00'); return dShort(d); };

// A small outlined button for the actions on a card.
export function ActBtn({ t, onPress, c = GOLD }: { t: string; onPress: () => void; c?: string }) {
  return (
    <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }} accessibilityRole="button" accessibilityLabel={t}
      style={({ pressed }) => ({ marginTop: 8, alignSelf: 'flex-start', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: c + (pressed ? '38' : '1f'), borderWidth: 1, borderColor: c + '88', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <Text style={{ color: c, fontSize: 12, fontWeight: '800' }}>{t}</Text>
    </Pressable>
  );
}

// ---------- Low point ----------
export function LowPointCard({ core }: { core: Core }) {
  const [qr, setQr] = useState(false); const [msg, setMsg] = useState('');
  const b = moneyBase(core);
  const how = ['Nothing to type. It reads your accounts, your commitments and subscriptions with a date and amount, and your usual daily spending.', 'The bars show the money you would have each day for the next 30 days. The gold bar is the lowest day.', 'Tap Remind me to set a reminder before the payments stack up.'];
  if (!b.hasAcc) return (<FCard icon="calclock" color={TEAL} title="Lowest point, next 30 days" how={how} why={['There are no accounts yet, so the app cannot see the money you have.']}><Empty t="Add your accounts in My Accounts to see the lowest your money will go in the next 30 days." /></FCard>);
  const now = new Date(); const E = monthEndFor(core);
  const pays = paymentsAhead(core, now, 30); const P = lowPoint(b.have, E.pace, pays, now, 30);
  if (!P.ok) return (<FCard icon="calclock" color={TEAL} title="Lowest point, next 30 days" how={how} why={['There is no money, spending or payment to look at yet.']}><Empty t="Log some spending or add commitments to see the lowest day." /></FCard>);
  const neg = P.low < 0; const c = neg ? PINK : P.low < b.have * 0.25 ? GOLD : GREEN;
  const hi = Math.max(...P.bars, 1), lo = Math.min(...P.bars, 0); const span = Math.max(1, hi - lo);
  const when = P.lowDay === 0 ? 'today' : dShort(P.lowDate); const onWhen = P.lowDay === 0 ? 'today' : 'on ' + when;
  return (
    <FCard icon="calclock" color={TEAL} title="Lowest point, next 30 days" head={(neg ? 'Below zero' : 'Lowest about ' + money(P.low)) + ' ' + onWhen} headC={c}
      how={how}
      why={[
        'You have ' + money(b.have) + ' in bank, cash and e-wallets now. Cards and loans are not counted here; Finance Rewind takes them off its Accounts total.',
        P.stack.length ? P.stack.length + (P.stack.length === 1 ? ' payment with a date and amount falls' : ' payments with a date and amount fall') + ' before ' + when + ', ' + money(P.paid) + ' in all.' : 'No payment with a date and amount falls in the next 30 days.',
        'Your usual daily spending is about ' + money2(E.pace) + ' a day, the same pace as End of this month.',
        'Money coming in, such as pay day, is not counted, because the app does not know the date it arrives. The real low may be higher. Life on a date spreads income over the days, so it can show more for a nearby date.',
        'This is your own numbers only, with no outside rates. It is an estimate, not financial advice.',
      ]}>
      <View style={{ marginTop: 10, height: 58, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
        {P.bars.map((v, i) => (
          <View key={i} style={{ flex: 1, height: Math.max(3, ((v - lo) / span) * 58), borderRadius: 3, backgroundColor: i === P.lowDay ? c : 'rgba(143,233,226,.38)' }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5 }}>Today</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5 }}>In 30 days</Text></View>
      <Step t="Step 1 · Money now"><Row a="Bank, cash and e-wallets" b={money(b.have)} /></Step>
      <Step t={'Step 2 · Payments until ' + when}>
        {P.stack.length ? P.stack.map((p, i) => <Row key={i} a={p.name + ' · ' + dFrom(p.date)} b={'− ' + money(p.amount)} />) : <Row a="No payment with an amount" b={money(0)} />}
        {P.stack.length > 1 ? <Row a="Total" b={'− ' + money(P.paid)} c={GOLD} /> : null}
      </Step>
      <Step t={'Step 3 · Usual spending until ' + when}><Row a={money2(E.pace) + ' a day × ' + P.lowDay + (P.lowDay === 1 ? ' day' : ' days')} b={'− ' + money(P.spent)} /></Step>
      <Result t={(neg ? 'About ' + money(-P.low) + ' below zero ' : 'Lowest about ' + money(P.low) + ' ') + onWhen} s="Only payments with a date and an amount are counted. Money coming in is not." c={c} />
      <ActBtn t="Remind me" onPress={() => setQr(true)} />
      {msg ? <Note t={msg} /> : null}
      {qr ? <QuickRemind onClose={() => setQr(false)} onDone={(m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); }} /> : null}
    </FCard>
  );
}

// ---------- If your goal slips ----------
export function GoalSlipCard({ core }: { core: Core }) {
  const router = useRouter(); const b = moneyBase(core); const [sel, setSel] = useState(0); const [qr, setQr] = useState(false); const [msg, setMsg] = useState('');
  const list = b.goals.filter((x) => x.g.target > 0 && x.g.target - x.saved > 0.005);
  if (!list.length) return null;
  const pick = Math.min(sel, list.length - 1); const x = list[pick]; const now = new Date();
  const left = Math.max(0, x.g.target - x.saved); const P = goalPace(x.lines, x.g.made);
  const recent = paceLast(x.lines, Math.min(3, P.months), now);
  const d90 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 90); const t90 = d90.getFullYear() + '-' + String(d90.getMonth() + 1).padStart(2, '0') + '-' + String(d90.getDate()).padStart(2, '0');
  const big = bigPayments(core, now).filter((p) => p.date <= t90); const bigSum = big.reduce((a, p) => a + p.amount, 0);
  const S = goalSlip({ left, pace: P.pace, recent, bigAhead: bigSum, bigNames: big.map((p) => p.name) });
  const how = ['Pick a goal. It uses the same pace as When you reach your goal, so the dates match.', 'It imagines the goal came late and looks in your own numbers for the likely reasons, with how many months each would add.', 'Use the buttons to act on a reason.'];
  if (!S.ok) return (<FCard icon="target" color={BLUE} title="If your goal slips" how={how} why={['This needs a goal with some money put in over the last months.']}>{list.length > 1 ? <Chips items={list.map((y) => y.g.name)} sel={pick} onSel={setSel} /> : null}<Empty t="Put some money into this goal to see what could slow it down." /></FCard>);
  const bigNames = big.length > 2 ? big.slice(0, 2).map((p) => p.name).join(', ') + ' and ' + (big.length - 2) + ' more' : big.map((p) => p.name).join(' and ');
  const text = (k: string) => k === 'slowed' ? 'Your last ' + mths(Math.min(3, P.months)) + ': about ' + money(recent) + ' a month, down from ' + money(P.pace) + '. If it stays that low:' : k === 'big' ? bigNames + ' (' + money(bigSum) + ') ' + (big.length === 1 ? 'is' : 'are') + ' due in the next 3 months. If you pay ' + (big.length === 1 ? 'it' : 'them') + ' from money you would save:' : 'If one month has nothing saved:';
  return (
    <FCard icon="target" color={BLUE} title="If your goal slips" head={x.g.name + ': about ' + offLabel(S.base) + ' now'} headC={GREEN} how={how}
      why={['You still need ' + money(left) + ' and save about ' + money(P.pace) + ' a month, so ' + mths(S.base) + '.', 'Saving slows: ' + money(left) + ' ÷ your recent pace, rounded up, minus ' + mths(S.base) + '. A big payment: its amount ÷ ' + money(P.pace) + ' a month, rounded up. A missed month adds 1 month.', 'Imagining a plan has already failed and asking why is called a pre-mortem. It comes from decision research by Gary Klein (Harvard Business Review, 2007).', 'These are likely reasons from your own numbers, not a promise that they will happen.']}>
      {list.length > 1 ? <Chips items={list.map((y) => y.g.name)} sel={pick} onSel={(i) => setSel(i)} /> : null}
      <Step t="Step 1 · Still to save"><Row a={money(x.g.target) + ' − ' + money(x.saved)} b={money(left)} /></Step>
      <Step t="Step 2 · Saving each month"><Row a={'Your usual, last ' + mths(P.months)} b={money(P.pace)} /></Step>
      <Step t="Step 3 · Months to go"><Row a={money(left) + ' ÷ ' + money(P.pace) + ', rounded up'} b={mths(S.base)} /></Step>
      <Result t={'Reach it about ' + offLabel(S.base)} s="If nothing changes." />
      <Text style={{ color: GOLD, fontSize: 12.5, fontWeight: '800', marginTop: 14 }}>What could slow it down</Text>
      {S.reasons.map((r) => (
        <View key={r.k} style={{ marginTop: 8, borderRadius: 14, padding: 11, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
          <Text style={{ color: '#fff', fontSize: 12, lineHeight: 17 }}>{text(r.k)}</Text>
          <Row a={mths(S.base) + ' + ' + mths(r.delay)} b={'About ' + offLabel(S.base + r.delay)} c={GOLD} />
          {r.k === 'slowed' ? <ActBtn t="Remind me to save" onPress={() => setQr(true)} /> : null}
          {r.k === 'big' ? <ActBtn t="See big payments" onPress={() => router.push('/forecast-date' as any)} /> : null}
        </View>
      ))}
      {msg ? <Note t={msg} /> : null}
      {qr ? <QuickRemind onClose={() => setQr(false)} onDone={(t) => { setMsg(t); setTimeout(() => setMsg(''), 2600); }} /> : null}
    </FCard>
  );
}

// ---------- Links between areas ----------
const LINK_TEXT: Record<string, (more: boolean) => string> = {
  sleepSpend: (m) => (m ? 'You tend to spend more the day after a night under 7 hours.' : 'You tend to spend less the day after a night under 7 hours.'),
  sleepTasks: (m) => (m ? 'You tend to finish more tasks the day after a night under 7 hours.' : 'You tend to finish fewer tasks the day after a night under 7 hours.'),
  weekend: (m) => (m ? 'You tend to spend more on weekends than on weekdays.' : 'You tend to spend less on weekends than on weekdays.'),
};
export function LinksCard({ core }: { core: Core }) {
  const L = links(linkDays(core, 60));
  const WHY = ['Step 1: your days are split in two, such as after a night under 7 hours and after a longer night.', 'Step 2: the average on each side is worked out. Step 3: a link shows only when the two differ by at least 20% and each side has 3 days or more.', 'Under 20 days compared it says Early sign; from 20 days it says Clear. These are the app\'s own rules.', 'A short night here is under 7 hours, the adult guide from the American Academy of Sleep Medicine and Sleep Research Society (2015).', 'A link is not a cause, and it is never a diagnosis.'];
  const how = ['Nothing to type. It compares days you already logged: sleep, spending and tasks finished, over the last 60 days.', 'It needs at least ' + LINK_MIN + ' nights of sleep logged, and at least 3 days on each side, before it says anything.', 'A link is not a cause. It only shows what tends to go together in your own days.'];
  if (!L.ok) return (<FCard icon="spark" color={BLUE} title="Links between areas" head="Not enough days yet" headC="rgba(255,255,255,.6)" how={how} why={['Links need at least ' + LINK_MIN + ' nights of sleep logged. You have ' + L.days + ' so far.', ...WHY]}><Empty t={'Needs ' + LINK_MIN + ' nights of sleep logged. You have ' + L.days + ' so far.'} /></FCard>);
  if (!L.items.length) return (<FCard icon="spark" color={BLUE} title="Links between areas" head="No clear link yet" headC={GREEN} how={how} why={['Your days do not show a clear difference yet. That is normal. Check again after a few more days.', ...WHY]}><Empty t="Nothing stands out in your last days. This card stays quiet until something does." /></FCard>);
  return (
    <FCard icon="spark" color={BLUE} title="Links between areas" head={L.items.length + (L.items.length === 1 ? ' link found' : ' links found')} headC={GOLD} how={how}
      why={WHY}>
      {L.items.map((it) => {
        const money_ = it.k !== 'sleepTasks'; const fmt = (n: number) => (money_ ? money(n) : (Math.round(n * 10) / 10) + ' tasks');
        const a = it.k === 'weekend' ? 'Weekends' : 'After under 7 hours'; const bb = it.k === 'weekend' ? 'Weekdays' : 'After 7 hours or more';
        return (
          <View key={it.k} style={{ marginTop: 10, borderRadius: 14, padding: 11, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
            <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 17 }}>{LINK_TEXT[it.k](it.dir === 'more')}</Text>
            <Row a={a + ' (' + it.nHi + ' days)'} b={fmt(it.hi)} /><Row a={bb + ' (' + it.nLo + ' days)'} b={fmt(it.lo)} />
            <Text style={{ color: it.early ? GOLD : GREEN, fontSize: 11.5, fontWeight: '800', marginTop: 6 }}>{it.early ? 'Early sign · ' : 'Clear · '}{it.n} days compared</Text>
          </View>
        );
      })}
      <Note t="A link is not a cause. It only shows what tends to go together in your own days." />
    </FCard>
  );
}
