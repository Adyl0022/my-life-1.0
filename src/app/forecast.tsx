import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { Glass } from '../components/Glass';
import { Rise } from '../components/Anim';
import { LineIcon } from '../components/LineIcon';
import { Ic } from '../components/IslamicUi';
import { FScreen } from '../components/forecast/Screen';
import { useHidden } from '../lib/hidden';
import { useStored } from '../lib/store';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { offLabel } from '../lib/debts';
import { debtFreeOff } from '../components/DebtPlan';
import { moneyBase, monthEndFor } from '../lib/forecastData';
import { money } from '../components/forecast/Parts';
import { sleepDebt, stepsBase, r1 } from '../lib/forecastHealth';
import { ramadan, owedQadha } from '../lib/forecastFaith';
import { lateBase, weekLoad, FTask } from '../lib/forecastTasks';
import { taskDue, rideBase, renewals } from '../lib/forecastRecord';
import { endings, yearAhead } from '../lib/forecastDocs';
import { numLoc } from '../lib/numLoc';
import { ForecastUnlock } from '../components/ProPreview';
import { usePro } from '../lib/pro';
import { keyOfDate } from '../lib/habit';
import { links } from '../lib/forecastPlus';
import { linkDays } from '../lib/forecastPlusData';

// Forecast: one row for each part of life that has forecasts. A part shows only when its module is on.
function ForecastMain() {
  useRegion(); useToday();
  const router = useRouter(); const hid = useHidden(); const core = useCore();
  const lk = links(linkDays(core, 60));
  const hasTasks = ((((core.pl || {}) as any).tasks || []) as any[]).length > 0;
  const [gentle] = useStored<{ rest?: string[] }>('ml_gentle', {});
  const parts: { k: string; t: string; icon: string; c: string; line: string; lineC: string; n: number; go: string }[] = [];
  if (hid.on('finance')) {
    const b = moneyBase(core); const off = debtFreeOff(core.debts); const E = monthEndFor(core);
    const line = off >= 0 ? 'Debt-free ' + offLabel(off) : E.income > 0 && E.enough ? (E.end >= 0 ? 'About ' + money(E.end) + ' left this month' : 'About ' + money(-E.end) + ' short this month') : 'Goals, safety fund and later life';
    parts.push({ k: 'money', t: 'Money', icon: 'wallet', c: '#ffc46b', line, lineC: off >= 0 || E.end >= 0 ? '#7df0c6' : '#ff8fab', n: 5 + (off >= 0 ? 2 : 0) + (b.goals.some((x) => x.g.target > 0) ? 2 : 0), go: '/forecast-money' });
  }
  if (hid.on('habit')) {
    const h = core.hd; const sd = sleepDebt(h); const st = stepsBase(h);
    const line = sd.nights >= 3 && sd.debt > 0.05 ? r1(sd.debt) + ' hours of sleep debt' : st.days >= 3 ? 'Steps average ' + st.avg.toLocaleString(numLoc()) + ' a day' : 'Sleep, steps, water and more';
    parts.push({ k: 'health', t: 'Health', icon: 'pulse', c: '#b794ff', line, lineC: sd.nights >= 3 && sd.debt > 0.05 ? '#d7c4ff' : '#7df0c6', n: 5 + ((h.kg || []).length ? 1 : 0) + ((h.heart || []).length ? 1 : 0), go: '/forecast-health' });
  }
  if (hid.on('islamic')) {
    const r = ramadan(core.puasa); const q = owedQadha(core.puasa);
    const line = r.phase === 'during' ? 'Ramadan, day ' + r.day + ' of ' + r.r.len : q > 0 ? q + ' qadha ' + (q === 1 ? 'fast' : 'fasts') + ' · Ramadan in ' + r.daysTo + ' days' : 'Ramadan in about ' + r.daysTo + ' days';
    parts.push({ k: 'faith', t: 'Faith', icon: 'moon', c: '#5fe0b5', line, lineC: '#9ff0d2', n: 5 + (hid.on('finance') ? 1 : 0), go: '/forecast-faith' });
  }
  if (hid.on('planner')) {
    const ts = (((core.pl || {}) as any).tasks || []) as FTask[]; const l = lateBase(ts, undefined, gentle.rest || []); const w = weekLoad(ts);
    const line = l.late > 0 ? l.late + ' late ' + (l.late === 1 ? 'task' : 'tasks') + ' to catch up' : w.total > 0 ? w.total + ' tasks in the next 7 days' : 'Your week, repeats and best day';
    parts.push({ k: 'tasks', t: 'Tasks', icon: 'checks', c: '#7c9cff', line, lineC: l.late > 0 ? '#ffc49b' : '#7df0c6', n: 7, go: '/forecast-tasks' });
  }
  if (hid.on('record')) {
    const data = ((core.rec || {}) as any).data || {}; const v: any = Object.values(data).find((x: any) => x && ((x.readings || []).length || (x.fuel || []).length || (x.tasks || []).length || (x.renew && Object.keys(x.renew).length)));
    if (v) {
      const t = taskDue(v, rideBase(v).perDay)[0]; const r = renewals(v)[0];
      const line = t && (t.due as number) < 0 ? t.name + ' is late' : r && r.left <= 30 ? r.name + (r.left < 0 ? ' has ended' : ' ends in ' + r.left + (r.left === 1 ? ' day' : ' days')) : t ? t.name + ' in ' + t.due + ((t.due as number) === 1 ? ' day' : ' days') : 'Service, fuel and running cost';
      parts.push({ k: 'record', t: 'Record', icon: 'motorcycle', c: '#ff9fbf', line, lineC: (t && (t.due as number) < 0) || (r && r.left <= 30) ? '#ffc49b' : '#7df0c6', n: 6, go: '/forecast-record' });
    }
  }
  if (hid.on('documents')) {
    const y = yearAhead(endings((core.docs && core.docs.docs) || [], (core.col && core.col.items) || []));
    const line = y.late.length ? y.late.length + (y.late.length === 1 ? ' paper has' : ' papers have') + ' ended' : y.soon.length ? y.soon.length + (y.soon.length === 1 ? ' paper ends' : ' papers end') + ' within a year' : 'Renewals, travel and warranties';
    parts.push({ k: 'docs', t: 'Documents', icon: 'file', c: '#6fc3ff', line, lineC: y.late.length ? '#ffb3c4' : '#7df0c6', n: 5, go: '/forecast-docs' });
  }
  return (
    <FScreen title="Forecast" sub="Where you are heading, from what you have logged. Try a what-if to change it.">
      <Rise i={0}>
        <Pressable onPress={() => router.push('/forecast-gentle' as any)} accessibilityLabel="Open Gentle Day">
          <Glass radius={24} style={{ marginTop: 14, paddingVertical: 15, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(255,196,107,.55)' }}>
            <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffc46b2e', borderWidth: 1, borderColor: '#ffc46b66' }}><LineIcon name="heart" c="#ffc46b" size={23} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>Gentle Day</Text>
              <Text style={{ color: '#ffd9a0', fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{(gentle.rest || []).indexOf(keyOfDate(new Date())) >= 0 ? 'Rest day. Nothing is asked of you.' : 'A few small things for today'}</Text>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, marginTop: 2 }}>Nothing to fill in</Text>
            </View>
            <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 22 }}>›</Text>
          </Glass>
        </Pressable>
      </Rise>
      {parts.length > 0 ? (
        <Rise i={1}>
          <Pressable onPress={() => router.push('/forecast-date' as any)} accessibilityLabel="Open Life on a date">
            <Glass radius={22} style={{ marginTop: 12, paddingVertical: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(143,233,226,.55)' }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#8fe9e22e', borderWidth: 1, borderColor: '#8fe9e255' }}><LineIcon name="calclock" c="#8fe9e2" size={22} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>Life on a date</Text>
                <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>Pick a day, see where things stand</Text>
              </View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 22 }}>›</Text>
            </Glass>
          </Pressable>
        </Rise>
      ) : null}
      {parts.length > 0 && (hid.on('finance') || (hid.on('planner') && hasTasks) || hid.on('habit') || hid.on('documents') || hid.on('record') || hid.on('islamic')) ? (
        <Rise i={1}>
          <Pressable onPress={() => router.push('/forecast-slip' as any)} accessibilityLabel="Open If I slip">
            <Glass radius={22} style={{ marginTop: 12, paddingVertical: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: 'rgba(255,143,171,.55)' }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ff8fab2e', borderWidth: 1, borderColor: '#ff8fab55' }}><LineIcon name="trend" c="#ff8fab" size={22} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>If I slip</Text>
                <Text style={{ color: '#ff8fab', fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>See what a stretch off track costs</Text>
              </View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 22 }}>›</Text>
            </Glass>
          </Pressable>
        </Rise>
      ) : null}
      {parts.length > 0 ? <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>By area</Text> : null}
      {parts.length === 0 ? (
        <Glass style={{ marginTop: 16, padding: 16 }}><Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>Nothing to forecast yet</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 17 }}>Turn on a module such as My Finance, Habit & Health or Daily Planner in Settings, then add a few days of data.</Text></Glass>
      ) : parts.map((p, i) => (
        <Rise key={p.k} i={i + 2}>
          <Pressable onPress={() => router.push(p.go as any)} accessibilityLabel={'Open ' + p.t + ' forecast'}>
            <Glass radius={22} style={{ marginTop: 12, paddingVertical: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {p.k === 'faith'
                ? <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: p.c + '2e', borderWidth: 1, borderColor: p.c + '55' }}><Ic n="moon" size={22} color={p.c} /></View>
                : <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: p.c + '2e', borderWidth: 1, borderColor: p.c + '55' }}><LineIcon name={p.icon} c={p.c} size={22} /></View>}
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>{p.t}</Text>
                <Text numberOfLines={1} style={{ color: p.lineC, fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{p.line}</Text>
                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 2 }}>{p.n + ' forecasts'}</Text>
              </View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 22 }}>›</Text>
            </Glass>
          </Pressable>
        </Rise>
      ))}
      {parts.length > 0 ? (<>
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, fontWeight: '800', marginTop: 22, marginHorizontal: 4 }}>Links</Text>
        <Rise i={parts.length + 2}>
          <Pressable onPress={() => router.push('/forecast-links' as any)} accessibilityLabel="Open Links between areas">
            <Glass radius={22} style={{ marginTop: 10, paddingVertical: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7c9cff2e', borderWidth: 1, borderColor: '#7c9cff55' }}><LineIcon name="spark" c="#7c9cff" size={22} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>Links between areas</Text>
                <Text numberOfLines={1} style={{ color: lk.ok ? (lk.items.length ? '#ffc46b' : '#7df0c6') : 'rgba(255,255,255,.55)', fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{lk.ok ? (lk.items.length ? lk.items.length + (lk.items.length === 1 ? ' link found' : ' links found') : 'No clear link yet') : 'Needs 10 nights of sleep logged'}</Text>
              </View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 22 }}>›</Text>
            </Glass>
          </Pressable>
        </Rise>
      </>) : null}
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 17, marginTop: 18, marginHorizontal: 4 }}>Worked out on this phone from what you logged. Estimates only, not financial, medical or religious advice.</Text>
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function Forecast() {
  const pro = usePro();
  if (!pro) return <ForecastUnlock />;
  return <ForecastMain />;
}
