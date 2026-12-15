import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { LineIcon } from '../components/LineIcon';
import { useRouter } from 'expo-router';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { Rise } from '../components/Anim';
import { SlidePills } from '../components/TabSlide';
import { FScreen } from '../components/forecast/Screen';
import { Slide } from '../components/forecast/SlipUi';
import { FCard, Row, Step, Result, Note, Empty, GREEN, GOLD, PINK, money, money2 } from '../components/forecast/Parts';
import { useCore } from '../lib/insights';
import { useHidden } from '../lib/hidden';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { ForecastUnlock } from '../components/ProPreview';
import { usePro } from '../lib/pro';
import { numLoc } from '../lib/numLoc';
import { lifeOn } from '../lib/forecastPlus';
import { lifeBase, moneyYearBefore } from '../lib/forecastPlusData';
import { slideOpen } from '../components/EditBox';

const PRESETS = [7, 30, 91, 365]; const TABS = ['1 week', '1 month', '3 months', '1 year'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (d: Date) => d.toLocaleDateString(numLoc(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dShort = (s: string) => { const d = new Date(s + 'T12:00:00'); return d.getDate() + ' ' + MON[d.getMonth()]; };
const n1 = (n: number) => String(Math.round(n * 10) / 10);
const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);

// A small round button with a chevron that turns smoothly when the row opens or closes.
function Chev({ open, c }: { open: boolean; c: string }) {
  const t = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { Animated.timing(t, { toValue: open ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [open]);
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: open ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: open && c.length === 7 ? c + '88' : open ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.18)' }}>
      <Animated.View style={{ transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}><LineIcon name="chev" c={open ? c : 'rgba(255,255,255,.8)'} size={15} /></Animated.View>
    </View>
  );
}

// A part of life on the chosen date: a title, the answer, and the working when opened. Tap Open to go to its full card.
function Part({ title, value, c = '#fff', sub, go, children }: { title: string; value: string; c?: string; sub?: string; go?: string; children?: React.ReactNode }) {
  const router = useRouter(); const [open, setOpen] = useState(false);
  return (
    <View style={{ marginTop: 8, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
      <Pressable onPress={() => { slideOpen(); setOpen(!open); }} accessibilityRole="button" accessibilityLabel={title + ' ' + value + (open ? ', hide working' : ', show working')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ flex: 1, color: 'rgba(255,255,255,.88)', fontSize: 12.5, fontWeight: '700', lineHeight: 17 }}>{title}</Text>
          {/* The answer sits in a box of fixed width, so a longer number never pushes the title onto a new line while the slider moves. */}
          <View style={{ width: '36%', alignItems: 'flex-end' }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ textAlign: 'right', color: c, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text></View>
          <Chev open={open} c={c} />
        </View>
        {sub ? <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, lineHeight: 15, marginTop: 3 }}>{sub}</Text> : null}
      </Pressable>
      {open ? <View>{children}{go ? <Pressable onPress={() => router.push(go as any)} accessibilityRole="button" accessibilityLabel={'Open the full card for ' + title}><Text style={{ color: GOLD, fontSize: 12, fontWeight: '800', marginTop: 8 }}>Open the full card ›</Text></Pressable> : null}</View> : null}
    </View>
  );
}

// Forecast > Life on a date: pick a day up to a year ahead and see where each part of life stands then, from the same sums as the other Forecast cards.
function ForecastDateMain() {
  useRegion(); useToday();
  const core = useCore(); const hid = useHidden();
  const [days, setDays] = useState(30);
  const now = new Date(); const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const base = lifeBase(core, now);
  const fin = hid.on('finance');
  const R = lifeOn({ ...base, hasMoney: base.hasMoney && fin, debts: fin ? base.debts : [], big: fin ? base.big : [], tasks: hid.on('planner') ? base.tasks : [], sleep: hid.on('habit') ? base.sleep : null, renew: (hid.on('record') || hid.on('documents')) ? base.renew : [], lastYear: null }, target);
  // A year before: the end of that month, only once that month is over.
  const ly = new Date(target.getFullYear() - 1, target.getMonth(), 1);
  const lyDone = ly.getFullYear() * 12 + ly.getMonth() < now.getFullYear() * 12 + now.getMonth();
  const lastYear = fin && lyDone ? moneyYearBefore(core, target) : null;
  const idx = PRESETS.indexOf(days);
  const m = R.money; const nothing = !m && !R.debt && !R.tasks && !R.sleep && !R.renew.length && lastYear == null;
  const dayWord = plural(R.days, 'day', 'days');
  return (
    <FScreen title="Life on a date" sub="Pick a date and see where things stand then.">
      <Rise i={0}>
        <FCard icon="calclock" color="#8fe9e2" title={when(R.date)} head={'In ' + dayWord} headC={GOLD}
          how={['Pick a date with the buttons, or drag the white dot along the track, up to 1 year ahead.', 'Tap a row to see how it is worked out, step by step. Open the full card goes to that part of Forecast.', 'Only parts with data are shown. Nothing to type.']}
          why={[
            'Every row uses the same sums as its own Forecast card, so the numbers agree: the daily spending pace is the one in End of this month, and debt payments fall on their own due dates.',
            'Income is spread evenly over the days, because the app does not know your pay day. Lowest point, next 30 days leaves income out, so it can show a lower number for a nearby date.',
            'The sleep target of 7 hours a night is the adult guide from the American Academy of Sleep Medicine and Sleep Research Society (2015).',
            'Far dates are less sure, because pay and spending change. Money far ahead says "about". These are estimates, not financial advice.',
          ]}>
          <View style={{ marginTop: 10 }}><SlidePills key={idx < 0 ? 'free' : 'preset'} tabs={TABS} index={idx} onChange={(i) => { slideOpen(); setDays(PRESETS[i]); }} colors={['#7c9cff', '#b794ff']} fontSize={12} padX={11} /></View>
          <Slide q="Or drag to any day" value={days} onChange={setDays} min={1} max={365} unit={(n) => plural(n, 'day', 'days')} label="Days ahead" color={GOLD} />
          {nothing ? <Empty t="Nothing to show yet. Add your accounts, tasks or documents and this fills in by itself." /> : null}

          {m ? (
            <Part title="Money you have" value={(m.far ? 'About ' : '') + money(m.about)} c={m.about < 0 ? PINK : GREEN} sub={'You have ' + money(m.now) + ' now in bank, cash and e-wallets. Cards are not counted.'} go="/forecast-money">
              <Step t="Step 1 · Money now"><Row a="Bank, cash and e-wallets" b={money(m.now)} /></Step>
              <Step t={'Step 2 · Income for ' + dayWord}><Row a={money(m.incomeM) + ' a month × ' + n1(m.months) + (m.months === 1 ? ' month' : ' months')} b={'+ ' + money(m.income)} /></Step>
              <Step t="Step 3 · Commitments on their due dates">
                {m.pays.length ? m.pays.map((p, i) => <Row key={i} a={p.name + ' × ' + plural(p.n, 'payment', 'payments')} b={'− ' + money(p.amt)} />) : <Row a="None due before this date" b={money(0)} />}
                {m.subs > 0 ? <Row a={'Monthly subscriptions, ' + money(m.subsM) + ' a month'} b={'− ' + money(m.subs)} /> : null}
              </Step>
              <Step t="Step 4 · Usual spending">
                <Row a={money2(m.paceDay) + ' a day × ' + dayWord} b={'− ' + money(m.spend)} />
                {m.bills > 0 ? <Row a={'Bills, ' + money(m.billsM) + ' a month'} b={'− ' + money(m.bills)} /> : null}
              </Step>
              <Step t="Step 5 · Big payments">
                {m.big.length ? m.big.map((p, i) => <Row key={i} a={p.name + ' · ' + dShort(p.date)} b={'− ' + money(p.amount)} />) : <Row a="None with an amount before this date" b={money(0)} />}
              </Step>
              <Result t={'About ' + money(m.about) + ' on ' + when(R.date)} c={R.result.tone === 'warn' ? PINK : GREEN} />
            </Part>
          ) : null}

          {R.debt ? (
            <Part title="Debt left" value={money(R.debt.left)} c={R.debt.left < R.debt.now ? GREEN : '#fff'} sub={'It is ' + money(R.debt.now) + ' now.'} go="/forecast-money">
              <Step t="Step 1 · Owed now"><Row a="Loans with a balance" b={money(R.debt.now)} /></Step>
              <Step t="Step 2 · Paid before this date">{m && m.pays.filter((p) => p.left != null).length ? m.pays.filter((p) => p.left != null).map((p, i) => <Row key={i} a={p.name + ' × ' + plural(p.n, 'payment', 'payments')} b={'− ' + money(p.amt)} />) : <Row a={'Your usual payments'} b={'− ' + money(R.debt.paid)} />}</Step>
              <Result t={money(R.debt.left) + ' left on ' + when(R.date)} s="A loan stops once it is paid off. Fixed commitments such as rent are not debts." />
            </Part>
          ) : null}

          {R.tasks ? (
            <Part title="Tasks still open by then" value={plural(R.tasks.open, 'task', 'tasks')} sub={'At your usual pace, about ' + plural(R.tasks.done, 'task', 'tasks') + ' will be finished by then.'} go="/forecast-tasks">
              <Step t="Step 1 · Open tasks due by this date"><Row a="From Daily Planner" b={plural(R.tasks.open, 'task', 'tasks')} />{R.tasks.late ? <Row a="Of these, already late" b={plural(R.tasks.late, 'task', 'tasks')} c={GOLD} /> : null}</Step>
              <Step t="Step 2 · Your usual pace"><Row a="Finished in the last 4 weeks (28 days)" b={plural(R.tasks.last28, 'task', 'tasks')} /></Step>
              <Step t="Step 3 · Finished by then"><Row a={R.tasks.last28 + ' ÷ 28 days × ' + dayWord + ', rounded'} b={plural(R.tasks.done, 'task', 'tasks')} /></Step>
              <Result t={'About ' + plural(R.tasks.done, 'task', 'tasks') + ' finished by then'} s="Repeating tasks count once here." />
            </Part>
          ) : null}

          {R.renew.length ? (
            <Part title="Renewals and end dates by then" value={plural(R.renew.length, 'item', 'items')} go={hid.on('documents') ? '/forecast-docs' : '/forecast-record'}>
              <Step t="Ending before this date">{R.renew.map((r, i) => <Row key={i} a={r.name} b={dShort(r.date)} />)}</Step>
            </Part>
          ) : null}

          {R.sleep ? (
            <Part title="Sleep short of 7 hours, until then" value={n1(R.sleep.total) + ' hours'} c={GOLD} sub="If your nights stay as they are now." go="/forecast-health">
              <Step t={'Step 1 · Short each night, last ' + plural(R.sleep.nights, 'night', 'nights')}><Row a="Average below 7 hours" b={n1(R.sleep.perNight) + ' hours'} /></Step>
              <Step t="Step 2 · Until this date"><Row a={n1(R.sleep.perNight) + ' hours × ' + plural(R.days, 'night', 'nights')} b={n1(R.sleep.total) + ' hours'} /></Step>
              <Result t={n1(R.sleep.total) + ' hours of sleep missed by then'} s="Adding a little sleep each night brings this down." c={GOLD} />
            </Part>
          ) : null}

          {lastYear != null ? (
            <Part title={'A year before, end of ' + MON[ly.getMonth()] + ' ' + ly.getFullYear()} value={money(lastYear)} sub="What was in bank, cash and e-wallets then, to compare.">
              <Step t="From your account history"><Row a={'Bank, cash and e-wallets, end of ' + MON[ly.getMonth()] + ' ' + ly.getFullYear()} b={money(lastYear)} />{m ? <Row a="Change to this date, about" b={(m.about - lastYear >= 0 ? '+ ' : '− ') + money(Math.abs(m.about - lastYear))} c={m.about - lastYear >= 0 ? GREEN : GOLD} /> : null}</Step>
            </Part>
          ) : null}

          {m && m.big.length ? (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: GOLD, fontSize: 12.5, fontWeight: '800' }}>Big payments ahead</Text>
              <Step t={plural(m.big.length, 'payment', 'payments') + ' before this date · ' + money(m.bigSum)}>
                {m.big.map((p, i) => <Row key={i} a={p.name + ' · ' + dShort(p.date)} b={money(p.amount)} />)}
              </Step>
              <Note t="Only payments with an amount are counted: subscriptions you pay every 3 months, 6 months or year." />
            </View>
          ) : null}
          <Note t="Built from what you saved. Real life can differ." />
        </FCard>
      </Rise>
    </FScreen>
  );
}

export default function ForecastDate() {
  const pro = usePro();
  if (!pro) return <ForecastUnlock />;
  return <ForecastDateMain />;
}
