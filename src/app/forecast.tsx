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
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { offLabel } from '../lib/debts';
import { debtFreeOff } from '../components/DebtPlan';
import { moneyBase } from '../lib/forecastData';
import { monthEnd } from '../lib/forecast';
import { money } from '../components/forecast/Parts';
import { sleepDebt, stepsBase, r1 } from '../lib/forecastHealth';
import { ramadan, owedQadha } from '../lib/forecastFaith';
import { lateBase, weekLoad, FTask } from '../lib/forecastTasks';
import { taskDue, rideBase, renewals } from '../lib/forecastRecord';
import { endings, yearAhead } from '../lib/forecastDocs';
import { numLoc } from '../lib/numLoc';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

// Forecast: one row for each part of life that has forecasts. A part shows only when its module is on.
function ForecastMain() {
  useRegion();
  const router = useRouter(); const hid = useHidden(); const core = useCore();
  const parts: { k: string; t: string; icon: string; c: string; line: string; lineC: string; n: number; go: string }[] = [];
  if (hid.on('finance')) {
    const b = moneyBase(core); const off = debtFreeOff(core.debts); const E = monthEnd(b.L);
    const line = off >= 0 ? 'Debt-free ' + offLabel(off) : E.income > 0 && E.enough ? (E.end >= 0 ? 'About ' + money(E.end) + ' left this month' : 'About ' + money(-E.end) + ' short this month') : 'Goals, safety fund and later life';
    parts.push({ k: 'money', t: 'Money', icon: 'wallet', c: '#ffc46b', line, lineC: off >= 0 || E.end >= 0 ? '#7df0c6' : '#ff8fab', n: 4 + (off >= 0 ? 2 : 0) + (b.goals.some((x) => x.g.target > 0) ? 1 : 0), go: '/forecast-money' });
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
    const ts = (((core.pl || {}) as any).tasks || []) as FTask[]; const l = lateBase(ts); const w = weekLoad(ts);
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
      {parts.length === 0 ? (
        <Glass style={{ marginTop: 16, padding: 16 }}><Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>Nothing to forecast yet</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 17 }}>Turn on a module such as My Finance, Habit & Health or Daily Planner in Settings, then add a few days of data.</Text></Glass>
      ) : parts.map((p, i) => (
        <Rise key={p.k} i={i}>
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
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 17, marginTop: 18, marginHorizontal: 4 }}>Worked out on this phone from what you logged. Estimates only, not financial, medical or religious advice.</Text>
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function Forecast() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastMain />;
}
