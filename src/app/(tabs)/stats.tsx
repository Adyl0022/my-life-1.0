import { EqPills } from '../../components/TabSlide';
import { useMemo } from 'react';
import { useMergedSpends } from '../../lib/vehicleSpend';
import React, { useState } from 'react';
import { FastMonths } from '../../components/FastMonths';
import { StatsBg } from '../../components/PageBg';
import { PageIn } from '../../components/PageIn';
import { navScroll } from '../../lib/navbar';
import { View, ScrollView } from 'react-native';
import { Pressable } from '../../components/Press';
import { Text } from '../../components/Txt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Glass } from '../../components/Glass';
import { Blob } from '../../components/Bg';
import { useUsage } from '../../lib/usage';
import { Locked } from '../../components/Paywall';
import { usePro } from '../../lib/pro';
import { Rise, FillBar, GrowBar } from '../../components/Anim';
import { HeadIcon } from '../../components/HabitIcons';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useStored } from '../../lib/store';
import { MODS } from '../../lib/modules';
import { useHidden } from '../../lib/hidden';
import { weekOffs, HEMPTY, getDay, cupsGoal, dateOf, keyOfDate, MOODS } from '../../lib/habit';
import { useCore, weekly, records, hasData as hasHab, dayPct, incomeOf } from '../../lib/insights';
import { mins as relaxMins, fmtMin } from '../../lib/relax';
import { cycleInfo, statusText, SYMS, fmtD } from '../../lib/cycle';
import { ENERGY, energyEstimate, restSignal, findPatterns } from '../../lib/patterns';
import { debtSummary, remainingAt, amountDue, yearsMonths, payoffLabel, remaining, monthsLeft, endOff, offLabel } from '../../lib/debts';
import { TOP } from '../../lib/layout';
import { monthRows } from '../../lib/financeStats';
import { goalSaved } from '../../lib/savings';
import { healthMonths } from '../../components/BodyCards';
import { sunatYear, qadhaOwed, ramadanState } from '../../lib/fasting';
import { cs, useRegion } from '../../lib/region';
import { ACC_EMPTY, AccData, totals, commitTotal, incomeFeed, reservedTotal } from '../../lib/accounts';
import { SUB_EMPTY, SubStore, monthlyTotal, live } from '../../lib/subs';
import { numLoc } from '../../lib/numLoc';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MI = ({ k, s = 30 }: { k: string; s?: number }) => {
  const c = (MODS.find((m) => m.k === k) || MODS[0]).c;
  const p: any = { stroke: '#fff', strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <View style={{ width: s, height: s, borderRadius: s * 0.32, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24">
        {k === 'planner' && <><Rect x={4} y={5} width={16} height={15} rx={3} {...p} /><Path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4" {...p} /></>}
        {k === 'islamic' && <Path d="M3 21v-7h4v7M17 21v-7h4v7M7 21v-6a5 5 0 0 1 10 0v6M12 10V7M2 21h20" {...p} />}
        {k === 'finance' && <Path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18v3M3 7.5V17a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5.5A2.5 2.5 0 0 1 3 7.5zM16 13.5h2" {...p} />}
        {k === 'record' && <><Circle cx={12} cy={13} r={8} {...p} /><Path d="M12 13l4-4M12 5v2M4.5 9l1.7 1" {...p} /></>}
        {k === 'habit' && <Path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" {...p} />}
      </Svg>
    </View>
  );
};
const Lbl = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11.5, fontWeight: '700', letterSpacing: 1.2 }}>{t.toUpperCase()}</Text>;

export default function Stats() {
  useRegion();
  const hid = useHidden();
  const [tab0, setTab] = useState<'use' | 'health' | 'money'>('use');
  const [accD] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const [subS] = useStored<SubStore>('ml_subs', SUB_EMPTY);
  // A tab whose module was turned off falls back to App use.
  const tab: 'use' | 'health' | 'money' = tab0 === 'health' && !hid.on('habit') ? 'use' : tab0 === 'money' && !hid.on('finance') ? 'use' : tab0;
  const u = useUsage(16); const pro = usePro();
  const [metric, setMetric] = useState<'time' | 'opens'>('time');
  const [spMode, setSpMode] = useState(0); const [spSel, setSpSel] = useState(-1); const [dbMode, setDbMode] = useState(0);
  const days = u.days;
  const arr = days.map((d) => (metric === 'time' ? Math.round(d.min) : d.opens));
  const max = Math.max(...arr, 1);
  const sum = arr.reduce((a, b) => a + b, 0);
  const todayMin = Math.floor(u.today.sec / 60);
  const yMin = Math.round(days[28].min);
  const diff = todayMin - yMin;
  // Averages count only the days since the app started counting, so a new phone is not divided by 30.
  const firstUse = days.findIndex((d) => d.min > 0 || d.opens > 0); const nUse = firstUse < 0 ? 30 : 30 - firstUse;
  const avgOpens = days.reduce((a, d) => a + d.opens, 0) / nUse;
  const d0 = new Date(); d0.setDate(d0.getDate() - 29);
  const unit = metric === 'time' ? ' min' : '';
  const total = metric === 'time' ? Math.floor(sum / 60) + ' h ' + (sum % 60) + ' m' : String(sum);
  const hasData = sum > 0;
  const [hd] = useStored('ml_habit', HEMPTY);
  const [fin0] = useStored<{ spends: { amt: number; date: string }[] }>('ml_finance', { spends: [] } as any);
  const finSpends = useMergedSpends(fin0 && fin0.spends);
  const fin = useMemo(() => ({ ...fin0, spends: finSpends }), [fin0, finSpends]);
  const cg = cupsGoal(hd);
  const core = useCore();
  const ds = debtSummary(core.debts); const incNow = incomeOf(core);
  const PAL = ['#ff8fab', '#ffc46b', '#7c9cff', '#b794ff', '#8fe9e2', '#5ee7b5', '#ff8a5c', '#f472b6', '#facc15', '#60a5fa', '#c084fc', '#2dd4bf'];
  const segs = ds.act.map((x, i) => ({ n: x.name, v: amountDue(x, ds.ym), c: PAL[i % PAL.length] })).concat(ds.food > 0 ? [{ n: 'Food', v: ds.food, c: '#e8d5ff' }] : []);
  const curM = monthRows(core, 1)[0];
  // Spending and money put into savings goals this month are part of where the income goes, so what is left matches Money Left in My Finance.
  if (curM.spent > 0) segs.push({ n: 'Spending this month', v: curM.spent, c: '#e8d5ff' });
  if (curM.savings > 0) segs.push({ n: 'Savings goals', v: curM.savings, c: '#a3e635' });
  const used = segs.reduce((a, b) => a + b.v, 0); const base = Math.max(incNow, used, 1);
  const freeAmt = Math.max(0, incNow - used);
  const dm6 = [5, 4, 3, 2, 1, 0].map((b) => { const d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - b); const k = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0'); const has = ds.list.filter((x) => !x.fixed && x.since <= k); return { k, l: MON[d0.getMonth()], v: has.reduce((a, x) => a + remainingAt(x, k), 0), has: has.length > 0 }; });
  const dmax = Math.max(...dm6.map((x) => x.v), 1);
  const wk = weekly(core);
  const rc = records(core);
  const hh = u.hours;
  const bk = [['Night', [0, 1, 2, 3, 4, 5]], ['Morning', [6, 7, 8, 9, 10, 11]], ['Afternoon', [12, 13, 14, 15, 16, 17]], ['Evening', [18, 19, 20, 21, 22, 23]]] as [string, number[]][];
  const bt = bk.map(([n, l]) => ({ n, v: l.reduce((a, h) => a + (hh[h] || 0), 0) }));
  const bmax = Math.max(...bt.map((b) => b.v), 1);
  const btop = bt.slice().sort((a, b) => b.v - a.v)[0];
  const heat = Array.from({ length: 30 }, (_, i) => { const o = i - 29; return hasHab(core, o) ? dayPct(core, o) : -1; });
  const fd = (k: string) => { if (!k) return ''; const [y, m, d] = k.split('-'); return Number(d) + ' ' + MON[Number(m) - 1]; };
  const last7 = weekOffs(); const el = last7.indexOf(0) + 1; // days of this week so far (Monday = 1)
  const wd = last7.map((o) => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][dateOf(o).getDay()]);
  const spendOn = (o: number) => ((fin && fin.spends) || []).filter((x: any) => x.cat !== 'Savings' && x.date === keyOfDate(dateOf(o))).reduce((a, b) => a + (b.amt || 0), 0);
  // Relax and energy join the list once there is something logged
  const rl7 = last7.map((o) => relaxMins(getDay(hd, o)));
  const enEst7 = last7.map((o) => { const x = getDay(hd, o); if (x.en !== undefined && x.en >= 0) return false; return !!energyEstimate(x, cg, hd.goal || 8000, restSignal(hd, keyOfDate(dateOf(o)))); });
  const en7 = last7.map((o, i) => { const x = getDay(hd, o); if (x.en !== undefined && x.en >= 0) return 4 - x.en; if (!enEst7[i]) return 0; const e = energyEstimate(x, cg, hd.goal || 8000, restSignal(hd, keyOfDate(dateOf(o)))); return e ? 4 - e.lvl : 0; });
  type Tr = { t: string; k: string; c: string; v: number[]; fmt: (n: number) => string; unit: string; sum?: boolean; est?: boolean[] };
  const extraTr: Tr[] = [];
  if (rl7.some((v) => v > 0)) extraTr.push({ t: 'Relax', k: 'relax', c: '#8fe9e2', v: rl7, fmt: (n: number) => fmtMin(n), unit: 'min a day' });
  if (en7.some((v) => v > 0)) extraTr.push({ t: 'Energy', k: 'energy', c: '#ffc46b', v: en7, fmt: () => { const l = en7.filter((v) => v > 0); return ENERGY[Math.max(0, Math.min(3, 4 - Math.round(l.reduce((a, b) => a + b, 0) / l.length)))][0]; }, unit: 'on average', est: enEst7 });
  const trends: Tr[] = [
    { t: 'Steps', k: 'steps', c: '#34d399', v: last7.map((o) => getDay(hd, o).steps), fmt: (n: number) => Math.round(n).toLocaleString(), unit: 'a day' },
    { t: 'Water', k: 'water', c: '#5ee7df', v: last7.map((o) => getDay(hd, o).cups), fmt: (n: number) => String(Math.round(n * 10) / 10), unit: 'of ' + cg + ' glasses' },
    { t: 'Sleep', k: 'sleep', c: '#b794ff', v: last7.map((o) => getDay(hd, o).sleep), fmt: (n: number) => String(Math.round(n * 10) / 10), unit: 'hours a night (nights logged)' },
    { t: 'Mood', k: 'mood', c: '#ff8fab', v: last7.map((o) => { const m = getDay(hd, o).mood; return m >= 0 ? m + 1 : 0; }), fmt: (n: number) => { const lg = last7.map((o) => getDay(hd, o).mood).filter((m) => m >= 0); if (!lg.length) return 'None'; return MOODS[Math.max(0, Math.min(4, Math.round(lg.reduce((a, b) => a + b, 0) / lg.length)))][0]; }, unit: 'on average' },
    ...extraTr,
    { t: 'Spending', k: '', c: '#ffc46b', v: last7.map((o) => spendOn(o)), fmt: (n: number) => cs() + (Math.round(n * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }), unit: 'this week', sum: true },
  ];
  const tot: Record<string, number> = u.mods;
  const ranked = MODS.map((m) => ({ ...m, n: tot[m.k] || 0 })).filter((m) => m.n > 0 && hid.on(m.k as any)).sort((a, b) => b.n - a.n);
  const topN = ranked.length ? ranked[0].n : 1;
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <LinearGradient colors={['#0a0f2c', '#1a1048', '#0c2b4d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <StatsBg />
      <PageIn i={1}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView onScroll={navScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 130 }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Stats</Text>
          {(() => { const tl = ([['use', 'App use'], ['health', 'Health'], ['money', 'Money']] as ['use' | 'health' | 'money', string][]).filter(([k]) => k === 'use' || (k === 'health' ? hid.on('habit') : hid.on('finance'))); return <View style={{ marginTop: 14 }}><EqPills tabs={tl.map((x) => x[1])} index={Math.max(0, tl.findIndex((x) => x[0] === tab))} onChange={(i) => setTab(tl[i][0])} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>; })()}

          {tab === 'use' && (<>
          <Rise i={0}>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            <Glass radius={22} style={{ flex: 1, padding: 14 }}>
              <Lbl t="Time today" />
              <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 4 }}>{todayMin} <Text style={{ fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,.7)' }}>min</Text></Text>
              <Text style={{ fontSize: 11.5, marginTop: 2, color: diff >= 0 ? '#7df0c6' : '#ffb3a0' }}>{diff >= 0 ? '+' : '-'}{Math.abs(diff)} min vs yesterday</Text>
            </Glass>
            <Glass radius={22} style={{ flex: 1, padding: 14 }}>
              <Lbl t="Opens today" />
              <Text style={{ color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 4 }}>{u.today.opens} <Text style={{ fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,.7)' }}>{u.today.opens === 1 ? 'time' : 'times'}</Text></Text>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 2 }}>Avg {avgOpens.toFixed(1)} a day</Text>
            </Glass>
          </View>
          </Rise>

          <Rise i={1}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Last 30 days</Text>
              <View style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.28)' }}>
                {(['time', 'opens'] as const).map((k) => (
                  <Pressable key={k} onPress={() => setMetric(k)}>
                    {metric === k ? (
                      <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{k === 'time' ? 'Time' : 'Opens'}</Text></LinearGradient>
                    ) : (<View style={{ paddingVertical: 6, paddingHorizontal: 12 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{k === 'time' ? 'Time' : 'Opens'}</Text></View>)}
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={{ height: 120, marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 120 }}>
              {arr.map((v, i) => (
                <GrowBar key={i} h={Math.max(6, Math.round((v / max) * 116))} delay={i * 14} dep={metric} style={{ flex: 1 }}>
                  <LinearGradient colors={i === arr.length - 1 ? ['#8fe9e2', '#7c9cff'] : ['rgba(255,255,255,.3)', 'rgba(255,255,255,.3)']} style={{ flex: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3, borderBottomLeftRadius: 1, borderBottomRightRadius: 1 }} />
                </GrowBar>
              ))}
            </View>
            {!hasData && (
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 14, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <HeadIcon k="insight" size={34} />
                <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, fontWeight: '700' }}>No activity yet</Text>
                <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5 }}>Your days will fill in as you use the app.</Text>
              </View>
            )}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5 }}>{d0.getDate()} {MON[d0.getMonth()]}</Text>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5 }}>Today</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {[[metric === 'time' ? Math.round(sum / nUse) + unit : (sum / nUse).toFixed(1), 'Daily average'], [max + unit, 'Busiest day'], [total, '30-day total']].map(([a, b]) => (
                <View key={b} style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}>
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{hasData ? a : '-'}</Text>
                  <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11 }}>{b}</Text>
                </View>
              ))}
            </View>
          </Glass>
          </Rise>

          <Rise i={3}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Most used</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 30 days</Text></View>
            {ranked.length === 0 ? (
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 19, marginTop: 8 }}>Your most used modules will show here once the modules are open and in use.</Text>
            ) : (
              <View style={{ gap: 12, marginTop: 12 }}>
                {ranked.map((m, i) => (
                  <View key={m.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <MI k={m.k} s={34} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{m.name}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12 }}>{m.n} {m.n === 1 ? 'visit' : 'visits'}</Text>
                      </View>
                      <FillBar p={(m.n / topN) * 100} color={m.c} delay={i * 90} dep={m.n} />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Glass>
          </Rise>

          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>When you use the app</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 30 days</Text></View>
            {bt.every((b) => b.v === 0) ? (
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 19, marginTop: 8 }}>This fills in as you open modules during the day.</Text>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 84, marginTop: 12 }}>
                  {bt.map((b, i) => (
                    <View key={b.n} style={{ flex: 1, height: 84, justifyContent: 'flex-end' }}>
                      <GrowBar h={Math.max(5, Math.round((b.v / bmax) * 84))} delay={i * 70} dep={bt.map((x) => x.v).join()} style={{ width: '100%' }}>
                        <LinearGradient colors={b.n === btop.n ? ['#8fe9e2', '#7c9cff'] : ['rgba(255,255,255,.4)', 'rgba(255,255,255,.14)']} style={{ flex: 1, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
                      </GrowBar>
                    </View>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 5 }}>
                  {bt.map((b) => <Text key={b.n} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.65)', fontSize: 10.5 }}>{b.n}</Text>)}
                </View>
                <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12, marginTop: 10 }}>You open modules most in the {btop.n.toLowerCase()}.</Text>
              </>
            )}
          </Glass>
          </Rise>
          </>)}
          {tab === 'health' && (<>
          {(() => {
            const from = keyOfDate(dateOf(-6)); const rs = ((core.hd.heart || []).filter((x) => x.bpm && x.d >= from)); if (!rs.length) return null;
            const v = rs.map((x) => x.bpm as number); const avg = Math.round(v.reduce((a, b) => a + b, 0) / v.length);
            return (<Rise i={3}><Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Pulse this week</Text><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11.5 }}>{rs.length} {rs.length === 1 ? 'reading' : 'readings'}</Text></View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Average</Text><Text style={{ color: '#ff9ac0', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{avg + ' bpm'}</Text></View>
                <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Lowest</Text><Text style={{ color: '#7df0c6', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{Math.min(...v) + ' bpm'}</Text></View>
                <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Highest</Text><Text style={{ color: '#ffc46b', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{Math.max(...v) + ' bpm'}</Text></View>
              </View>
              <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 8 }}>In beats per minute (bpm). A guide only, not medical advice.</Text>
            </Glass></Rise>);
          })()}
          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Habit calendar</Text>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 30 days</Text>
            </View>
            <View style={{ gap: 6, marginTop: 12 }}>
              {[0, 1, 2].map((r) => (
                <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
                  {heat.slice(r * 10, r * 10 + 10).map((p, j) => { const i = r * 10 + j; return (
                    <View key={i} style={{ flex: 1, aspectRatio: 1, borderRadius: 6, backgroundColor: p < 0 ? 'rgba(255,255,255,.1)' : p >= 80 ? '#34d399' : p >= 50 ? 'rgba(52,211,153,.6)' : p >= 25 ? 'rgba(52,211,153,.35)' : 'rgba(52,211,153,.18)', borderWidth: i === 29 ? 1.5 : 0, borderColor: '#fff' }} />
                  ); })}
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5 }}>Less</Text>
              {['rgba(255,255,255,.08)', 'rgba(52,211,153,.18)', 'rgba(52,211,153,.35)', 'rgba(52,211,153,.6)', '#34d399'].map((c) => <View key={c} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: c }} />)}
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5 }}>More</Text>
            </View>
          </Glass>
          </Rise>

          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Last 7 days and the 7 before</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Before · Now</Text></View>
            {wk.rows.map((r) => (
              <View key={r.l} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 11 }}>
                <Text style={{ flex: 1, color: '#fff', fontSize: 12.5, fontWeight: '600' }}>{r.l}</Text>
                <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginRight: 10 }}>{r.prev}</Text>
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{r.now}</Text>
                <Text style={{ minWidth: 52, textAlign: 'right', color: r.d === null || r.d === 0 ? 'rgba(255,255,255,.6)' : r.good ? '#7df0c6' : '#ff8fab', fontSize: 12, fontWeight: '800' }}>{r.d === null ? 'new' : (r.d > 0 ? '+' : '') + r.d + '%'}</Text>
              </View>
            ))}
          </Glass>
          </Rise>


          {(() => {
            const now = new Date();
            const el: number[] = [0, 0, 0, 0]; let en30 = 0, enSum = 0;
            for (let o = -29; o <= 0; o++) { const e = getDay(hd, o).en; if (e !== undefined && e >= 0 && e <= 3) { el[e]++; en30++; enSum += 3 - e; } }
            const ci = hd.cyOn ? cycleInfo(hd) : null;
            const sy: Record<string, number> = {}; let flows = 0;
            if (ci) for (let o = -89; o <= 0; o++) { const x = getDay(hd, o); (x.sy || []).forEach((q) => { if (SYMS.indexOf(q) >= 0) sy[q] = (sy[q] || 0) + 1; }); if (x.pd && x.fl !== undefined) flows++; }
            const topSy = Object.keys(sy).sort((a, b) => sy[b] - sy[a]).slice(0, 3);
            const tile = (a: string, b: string, c: string) => (
              <View key={a} style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 10.5 }}>{a}</Text><Text style={{ color: c, fontSize: 16, fontWeight: '800', marginTop: 2 }}>{b}</Text></View>
            );
            return (<>

              {(() => {
                const fp = findPatterns(hd);
                const pats = fp.list.filter((x) => x.id.endsWith('-energy')).slice(0, 3);
                // Days where the energy rating and at least one of sleep, water or steps are on the same day (the days a pattern is worked out from).
                let both = 0;
                for (let o = -29; o <= 0; o++) { const d = getDay(hd, o); if ((d.en ?? -1) >= 0 && (d.sleep > 0 || d.cups > 0 || d.steps > 0)) both++; }
                if (!pats.length && en30 === 0) return null;
                return (
                  <Rise i={4}>
                  <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><HeadIcon k="energy" size={24} /><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700', flex: 1 }}>What helps your energy</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 30 days</Text></View>
                    {pats.length ? pats.map((x) => (
                      <View key={x.id} style={{ marginTop: 10, padding: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,196,107,.35)', backgroundColor: 'rgba(255,196,107,.1)' }}>
                        <Text style={{ color: '#ffd593', fontSize: 13, fontWeight: '800' }}>{x.title}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12, marginTop: 4, lineHeight: 17 }}>{x.detail}</Text>
                        <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, marginTop: 4 }}>{x.range}</Text>
                      </View>
                    )) : <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{both < 10
                      ? 'Nothing clear yet. You rated your energy on ' + en30 + (en30 === 1 ? ' day' : ' days') + ', but only ' + both + (both === 1 ? ' day also has' : ' days also have') + ' sleep, water or steps on the same day. This card needs 10 such days.'
                      : 'Nothing clear yet. ' + both + ' days were compared, and your energy looked about the same on days with more sleep, steps or water. A pattern shows here once the difference is clear.'}</Text>}
                    {!pats.length ? (
                      <View style={{ marginTop: 12, padding: 11, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)', gap: 8 }}>
                        <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 }}>WHAT THIS CARD NEEDS</Text>
                        {[
                          { ok: both >= 10, t: 'Your energy rated on the same day as sleep, steps or water: ' + Math.min(both, 10) + ' of 10 days' },
                          { ok: el.filter((n) => n > 0).length >= 2, t: 'Not always the same answer. Rate how you really feel, even when it is Tired or Very energetic: ' + Math.min(el.filter((n) => n > 0).length, 2) + ' of 2 different levels' },
                          { ok: false, t: 'A clear difference between days with more and days with less sleep, steps or water' },
                        ].map((r, i) => (
                          <View key={i} style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}>
                            <View style={{ width: 18, height: 18, borderRadius: 9, marginTop: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: r.ok ? '#2dd4bf' : 'transparent', borderWidth: r.ok ? 0 : 1.5, borderColor: 'rgba(255,255,255,.35)' }}>{r.ok ? <Text style={{ color: '#06241d', fontSize: 10, fontWeight: '900' }}>✓</Text> : null}</View>
                            <Text style={{ flex: 1, color: 'rgba(255,255,255,.82)', fontSize: 12, lineHeight: 17 }}>{r.t}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                    {!pats.length && both >= 10 && fp.flat.filter((x) => x.id.endsWith('-energy')).length ? (
                      <View style={{ marginTop: 10, gap: 8 }}>
                        {fp.flat.filter((x) => x.id.endsWith('-energy')).slice(0, 3).map((x) => (
                          <View key={x.id} style={{ padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                            <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.5 }}>{(x.title === 'sleep' ? 'SLEEP' : x.title === 'steps' ? 'STEPS' : 'WATER') + ' AND YOUR ENERGY'}</Text>
                            <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12, lineHeight: 17, marginTop: 3 }}>{x.detail}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                    <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 10, lineHeight: 16 }}>Only the energy you rated yourself is counted, never the estimate. It shows what went together on your days, not what caused it.</Text>
                  </Glass>
                  </Rise>
                );
              })()}


              {ci ? (
                <Rise i={4}>
                <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><HeadIcon k="cycle" size={24} /><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700', flex: 1 }}>Cycle</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>From your marks</Text></View>
                  <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, marginTop: 10 }}>{statusText(ci)}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    {tile('Average cycle', ci.avgCycle + ' days', '#ff9db5')}
                    {tile('Average period', ci.avgPeriod + ' days', '#ff9db5')}
                    {tile('Periods marked', String(ci.periods.length), '#ffd593')}
                  </View>
                  {ci.periods.length > 0 ? (<>
                    <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11, fontWeight: '700', letterSpacing: 1.1, marginTop: 14 }}>RECENT PERIODS</Text>
                    {ci.periods.slice(-3).reverse().map((q) => (
                      <View key={q.start} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: '#fff', fontSize: 12.5 }}>{fmtD(dateOf(q.start))}</Text><Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12.5 }}>{q.len} {q.len === 1 ? 'day' : 'days'}</Text></View>
                    ))}
                  </>) : null}
                  {topSy.length > 0 ? (<>
                    <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11, fontWeight: '700', letterSpacing: 1.1, marginTop: 14 }}>MOST NOTED SYMPTOMS</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      {topSy.map((q) => <View key={q} style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: 'rgba(255,143,171,.18)' }}><Text style={{ color: '#ffb3c6', fontSize: 12, fontWeight: '700' }}>{q} · {sy[q]}</Text></View>)}
                    </View>
                  </>) : null}
                  <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 12, lineHeight: 16 }}>Worked out on your phone from the period days you marked. Estimates only, not medical advice.</Text>
                </Glass>
                </Rise>
              ) : null}
            </>);
          })()}

          {hid.on('islamic') ? (
          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              const pz = core.puasa, now = new Date(), yr = sunatYear(pz, now), ow = qadhaOwed(pz, now), rs = ramadanState(pz, now);
              const mx = Math.max(...yr.months, 1); const L = ['J','F','M','A','M','J','J','A','S','O','N','D'];
              return (<>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Fasting</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 12 months</Text></View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {[['Sunnah fasts', String(yr.total), '#7df0c6'], ['Make-up done', String(yr.qadha), '#ffd593'], ['Make-up owed', String(ow), ow > 0 ? '#ff9db5' : '#7df0c6']].map(([a, b, c]) => (
                    <View key={a} style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 10.5 }}>{a}</Text><Text style={{ color: c, fontSize: 17, fontWeight: '800', marginTop: 2 }}>{b}</Text></View>
                  ))}
                </View>
                {rs.phase === 'during' ? <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, marginTop: 10 }}>Ramadan: {rs.fasted} of {rs.r.len} days fasted</Text> : rs.phase === 'before' ? <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, marginTop: 10 }}>Next Ramadan in {rs.daysTo} days</Text> : null}
                <FastMonths months={yr.months} now={now} />
              </>);
            })()}
          </Glass>
          </Rise>
          ) : null}

          {hid.on('finance') ? (
          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              const hm = healthMonths((fin && (fin as any).spends) || []); const mx = Math.max(...hm.map((m) => m.v), 1); const tot = hm.reduce((a, m) => a + m.v, 0);
              return (<>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Health spending</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 6 months</Text></View>
                <Text style={{ color: '#ff9db5', fontSize: 20, fontWeight: '800', marginTop: 8 }}>{cs()}{(Math.round(hm[hm.length - 1].v * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, fontWeight: '500' }}>  this month</Text></Text>
                {tot > 0 ? (<>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 60, marginTop: 12 }}>
                    {hm.map((m, i) => <View key={m.ym} style={{ flex: 1, height: 60, justifyContent: 'flex-end' }}><View style={{ height: Math.max(4, Math.round((m.v / mx) * 56)), borderRadius: 5, backgroundColor: i === hm.length - 1 ? '#ff8fab' : 'rgba(255,255,255,.35)' }} /></View>)}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{hm.map((m) => <Text key={m.ym} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.55)', fontSize: 9.5 }}>{m.label}</Text>)}</View>
                </>) : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, marginTop: 8 }}>Add a clinic visit in Habit & Health, or log it in My Finance under Health.</Text>}
              </>);
            })()}
          </Glass>
          </Rise>
          ) : null}

          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Personal records</Text>
            {rc.steps + rc.water + rc.streak === 0 ? (
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 19, marginTop: 8 }}>Log steps, water and sleep to set your first records.</Text>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                {[
                  ['Best step day', rc.steps.toLocaleString(), fd(rc.stepsDate), 'steps'],
                  ['Most water', rc.water + ' glasses', fd(rc.waterDate), 'water'],
                  ['Best score', rc.score + ' / 100', fd(rc.scoreDate), 'insight'],
                  ['Longest streak', rc.streak + (rc.streak === 1 ? ' day' : ' days'), 'Goal at 70 or more', 'streak'],
                  ...(rc.relax > 0 ? [['Longest relax', fmtMin(rc.relax) + ' min', fd(rc.relaxDate), 'relax']] : []),
                  ...(rc.relaxStreak > 0 ? [['Relax streak', rc.relaxStreak + (rc.relaxStreak === 1 ? ' day' : ' days'), 'In a row now', 'relax']] : []),
                ].map(([a, b, c, k]) => (
                  <View key={a} style={{ width: '47.5%', flexGrow: 1, borderRadius: 16, padding: 11, backgroundColor: 'rgba(255,255,255,.08)' }}>
                    <HeadIcon k={k} size={26} />
                    <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 6 }}>{b}</Text>
                    <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 11, marginTop: 1 }}>{a}</Text>
                    {!!c && <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, marginTop: 1 }}>{c}</Text>}
                  </View>
                ))}
              </View>
            )}
          </Glass>
          </Rise>

          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>This week</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>From Monday</Text></View>
            <View style={{ gap: 16, marginTop: 14 }}>
              {trends.filter((x) => x.k).map((tr, ti) => {
                const mx = Math.max(...tr.v, 1); const logged = tr.v.slice(0, el).filter((v) => v > 0); const avg = tr.k === 'sleep' || tr.k === 'steps' ? (logged.length ? logged.reduce((a, b) => a + b, 0) / logged.length : 0) : tr.v.reduce((a, b) => a + b, 0) / el;
                return (
                  <View key={tr.t}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      {tr.k ? <HeadIcon k={tr.k} size={24} /> : <MI k="finance" s={24} />}
                      <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', flex: 1 }}>{tr.t}</Text>
                      <Text style={{ color: tr.c, fontSize: 13, fontWeight: '800' }}>{tr.fmt((tr as any).sum ? avg * el : avg)}</Text>
                      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>{tr.unit}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 44 }}>
                      {tr.v.map((v, i) => (
                        <View key={i} style={{ flex: 1, height: 44, justifyContent: 'flex-end' }}>
                          <GrowBar h={Math.max(4, Math.round((v / mx) * 44))} delay={ti * 60 + i * 40} dep={tr.v.join()} style={{ width: '100%' }}>
                            <View style={tr.est && tr.est[i] ? { flex: 1, borderRadius: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: tr.c, backgroundColor: tr.c + '33' } : { flex: 1, borderRadius: 4, backgroundColor: tr.c, opacity: i === el - 1 ? 1 : 0.5 }} />
                          </GrowBar>
                        </View>
                      ))}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                      {wd.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.55)', fontSize: 9.5 }}>{d}</Text>)}
                    </View>
                    {tr.est && tr.est.some(Boolean) ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 6, lineHeight: 15 }}>{'You rated ' + tr.v.filter((v, i) => v > 0 && !(tr.est as boolean[])[i]).length + ' of ' + el + (el === 1 ? ' day' : ' days') + ' yourself. '}Dashed bars are estimates worked out from your sleep, water, steps, mood and night pulse. Rate your energy in Habit and Health and your own rating replaces the estimate.</Text> : null}
                  </View>
                );
              })}
            </View>
          </Glass>
          </Rise>
          </>)}
          {tab === 'money' && (<>
          {(accD.accs.length > 0 || subS.subs.some(live)) && (
          <Rise i={3}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              const at = totals(accD, ((fin && fin.spends) || []) as any, commitTotal((core.debts && core.debts.debts) || []), { debts: ((core.debts && core.debts.debts) || []) as any, incomes: incomeFeed((fin as any).inc || {}, (fin as any).incAcc) });
              const fm = (n: number) => cs() + Math.round(Math.abs(n)).toLocaleString(numLoc());
              const act = subS.subs.filter(live); const mt = monthlyTotal(subS.subs);
              return (<>
                {accD.accs.length > 0 && (<>
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Money now, after debts</Text>
                  <Text style={{ color: at.total < 0 ? '#ff9aa9' : '#7df0c6', fontSize: 22, fontWeight: '800', marginTop: 6 }}>{at.total < 0 ? '-' : ''}{fm(at.total)}</Text>
                  <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11.5, marginTop: 2 }}>What you have, minus what you owe, across {accD.accs.length} {accD.accs.length === 1 ? 'account' : 'accounts'}.</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>All my money</Text><Text style={{ color: '#9fb6ff', fontSize: 15, fontWeight: '800', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{fm(at.assets)}</Text></View>
                    <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Liabilities</Text><Text style={{ color: '#ff8fab', fontSize: 15, fontWeight: '800', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{fm(at.liab)}</Text></View>
                    {reservedTotal(accD) > 0 ? <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Can spend</Text><Text style={{ color: '#7df0c6', fontSize: 15, fontWeight: '800', marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{fm(Math.max(0, at.assets - reservedTotal(accD)))}</Text></View> : null}
                  </View>
                </>)}
                {act.length > 0 && (<>
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700', marginTop: accD.accs.length > 0 ? 18 : 0 }}>Subscriptions</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Every month</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: '#ffc46b', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{cs() + (Math.round(mt * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text></View>
                    <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Every year</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: '#ffc46b', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{fm(mt * 12)}</Text></View>
                    <View style={{ flex: 1, borderRadius: 14, padding: 10, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 11 }}>Active</Text><Text style={{ color: '#fff', fontSize: 15, fontWeight: '800', marginTop: 2 }}>{act.length}</Text></View>
                  </View>
                </>)}
              </>);
            })()}
          </Glass>
          </Rise>
          )}
          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              const rows = monthRows(core, 6); const cur = rows[rows.length - 1]; const any = rows.some((r) => r.has);
              const fm = (n: number) => cs() + Math.round(Math.abs(n)).toLocaleString(numLoc());
              const mxL = Math.max(...rows.map((r) => Math.abs(r.left)), 1); const mxS = Math.max(...rows.map((r) => r.savings), 1);
              const totS = rows.reduce((a, r) => a + r.savings, 0); const rate = cur.income > 0 ? Math.round((cur.savings / cur.income) * 100) : 0;
              const best = rows.filter((r) => r.income > 0).sort((a, b) => b.left - a.left)[0];
              const goalsSaved = ((core.sav && core.sav.goals) || []).reduce((a, g) => a + goalSaved(g, ((fin && (fin as any).spends) || []) as any, core.debts), 0);
              return (<>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Money left each month</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 6 months</Text></View>
                {any ? (<>
                  {cur.income <= 0 ? (<>
                    <Text style={{ color: '#ffd593', fontSize: 15, fontWeight: '800', marginTop: 8 }}>No income added for this month yet</Text>
                    <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, lineHeight: 17, marginTop: 3 }}>{(cur.left < 0 ? fm(cur.left) + ' is already planned this month (subscriptions and spending). ' : '') + 'Add this month\'s income in My Finance to see how much is left.'}</Text>
                  </>) : (
                  <Text style={{ color: cur.left < 0 ? '#ff9aa9' : '#7df0c6', fontSize: 20, fontWeight: '800', marginTop: 8 }}>{cur.left < 0 ? '-' : ''}{fm(cur.left)}<Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, fontWeight: '500' }}>{'  ' + (cur.left < 0 ? 'over budget' : 'left') + ' this month'}</Text></Text>)}
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 60, marginTop: 12 }}>
                    {rows.map((r, i) => <View key={r.ym} style={{ flex: 1, height: 60, justifyContent: 'flex-end' }}><View style={{ height: r.income > 0 ? Math.max(4, Math.round((Math.abs(r.left) / mxL) * 56)) : 4, borderRadius: 5, backgroundColor: r.income <= 0 ? 'rgba(255,255,255,.18)' : r.left < 0 ? '#ff7a8a' : i === rows.length - 1 ? '#5ee7b5' : 'rgba(94,231,181,.5)' }} /></View>)}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{rows.map((r) => <Text key={r.ym} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.55)', fontSize: 9.5 }}>{r.label}</Text>)}</View>
                  <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 8 }}>{best && best.ym !== cur.ym ? 'Your best month was ' + best.label + ' with ' + fm(best.left) + ' left. ' : ''}Green bars are money left, red bars are months over budget, and grey means no income was added.</Text>
                </>) : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, marginTop: 8 }}>Add your income and spending in My Finance to see how much you keep each month.</Text>}
              </>);
            })()}
          </Glass>
          </Rise>

          <Rise i={4}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              const rows = monthRows(core, 6); const cur = rows[rows.length - 1]; const mxS = Math.max(...rows.map((r) => r.savings), 1);
              const rate = cur.income > 0 ? Math.round((cur.savings / cur.income) * 100) : 0;
              const goalsSaved = ((core.sav && core.sav.goals) || []).reduce((a, g) => a + goalSaved(g, ((fin && (fin as any).spends) || []) as any, core.debts), 0);
              const nGoals = ((core.sav && core.sav.goals) || []).length; const totS = rows.reduce((a, r) => a + r.savings, 0);
              return (<>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Savings</Text><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>Last 6 months</Text></View>
                <Text style={{ color: '#7df0c6', fontSize: 20, fontWeight: '800', marginTop: 8 }}>{cs()}{Math.round(cur.savings).toLocaleString(numLoc())}<Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, fontWeight: '500' }}>{'  saved this month' + (cur.income > 0 && cur.savings > 0 ? ' (' + rate + '% of income)' : '')}</Text></Text>
                {nGoals > 0 ? (<>
                  {totS > 0 ? (<>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 60, marginTop: 12 }}>
                      {rows.map((r, i) => <View key={r.ym} style={{ flex: 1, height: 60, justifyContent: 'flex-end' }}><View style={{ height: Math.max(4, Math.round((r.savings / mxS) * 56)), borderRadius: 5, backgroundColor: i === rows.length - 1 ? '#7c9cff' : 'rgba(255,255,255,.35)' }} /></View>)}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{rows.map((r) => <Text key={r.ym} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.55)', fontSize: 9.5 }}>{r.label}</Text>)}</View>
                  </>) : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, marginTop: 8 }}>Nothing saved in the last 6 months. Choose Savings in the Spending Tracker to start.</Text>}
                  {(() => { const gl = ((core.sav && core.sav.goals) || []).filter((g: any) => g.target > 0); const rem = gl.reduce((a: number, g: any) => a + Math.max(0, g.target - goalSaved(g, ((fin && (fin as any).spends) || []) as any, core.debts)), 0); const act = rows.filter((r) => r.savings > 0); const av = act.length ? act.reduce((a, r) => a + r.savings, 0) / act.length : 0; if (!gl.length || av <= 0) return null; if (rem <= 0) return <Text style={{ color: '#7df0c6', fontSize: 11.5, marginTop: 8 }}>All your goals with a target are fully saved.</Text>; const mo = Math.ceil(rem / av); return <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{'Est. at about ' + cs() + Math.round(av).toLocaleString(numLoc()) + ' a month (your usual of the last 6 months), ' + cs() + Math.round(rem).toLocaleString(numLoc()) + ' still to save takes about ' + mo + (mo === 1 ? ' month.' : ' months.')}</Text>; })()}
                  <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 8 }}>{'All goals together: ' + cs() + Math.round(goalsSaved).toLocaleString(numLoc()) + ' across ' + nGoals + (nGoals === 1 ? ' goal.' : ' goals.')}</Text>
                </>) : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, marginTop: 8 }}>Create a goal in My Finance, Savings Goals, then put money into it from the Spending Tracker or a monthly commitment.</Text>}
              </>);
            })()}
          </Glass>
          </Rise>

          {accD.accs.length > 0 && (() => {
            const ymN = keyOfDate(dateOf(0)).slice(0, 7); const sp = ((fin && (fin as any).spends) || []).filter((x: any) => x.cat !== 'Savings' && (x.date || '').slice(0, 7) === ymN);
            const by: Record<string, number> = {}; sp.forEach((x: any) => { const a = x.acc ? accD.accs.find((q) => q.id === x.acc) : null; const k = a ? a.name : 'Not linked'; by[k] = (by[k] || 0) + (x.amt || 0); });
            const list = Object.keys(by).map((k) => ({ k, v: by[k] })).sort((x, y) => y.v - x.v); const tot = list.reduce((q, x) => q + x.v, 0);
            if (!list.some((x) => x.k !== 'Not linked')) return null;
            return (<Rise i={4}><Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Spending by account</Text>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 2 }}>This month, where the money came out from.</Text>
              <View style={{ gap: 10, marginTop: 12 }}>{list.slice(0, 6).map((x) => (<View key={x.k}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '600' }}>{x.k}</Text><Text style={{ color: '#ffc46b', fontSize: 12.5, fontWeight: '800' }}>{cs()}{Math.round(x.v).toLocaleString(numLoc())}</Text></View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 4 }}><View style={{ height: 6, borderRadius: 3, width: Math.max(4, Math.round((x.v / (tot || 1)) * 100)) + '%', backgroundColor: x.k === 'Not linked' ? 'rgba(255,255,255,.4)' : '#7c9cff' }} /></View>
              </View>))}</View>
            </Glass></Rise>);
          })()}
          <Rise i={5}>
          <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
            {(() => {
              // Week: Monday to today. Month: the 1st to today. Tap a bar to see that day.
              const month = spMode === 1; const nowD = new Date(); const dom = nowD.getDate();
              const offs = month ? Array.from({ length: dom }, (_, k) => k - (dom - 1)) : last7;
              const vals = offs.map((o, k) => (!month && k >= el ? 0 : spendOn(o))); const upTo = month ? dom : el;
              const tot = vals.slice(0, upTo).reduce((a, b) => a + b, 0); const avgD = upTo ? tot / upTo : 0; const mx = Math.max(...vals, 1);
              const zero = vals.slice(0, upTo).filter((v) => v === 0).length; const top = vals.indexOf(Math.max(...vals));
              const money = (n: number) => cs() + (Math.round(n * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              const dayName = (o: number) => { const d = dateOf(o); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
              const sel = spSel >= 0 && spSel < upTo ? spSel : -1; const H = month ? 70 : 44;
              return (<>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, color: '#fff', fontSize: 14, fontWeight: '700' }}>{month ? 'Spending this month' : 'Spending this week'}</Text>
                  <EqPills tabs={['Week', 'Month']} index={spMode} onChange={(k) => { setSpSel(-1); setSpMode(k); }} colors={['#ffc46b', '#ff9f6b']} textOn="#2a1600" fontSize={12} width={150} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 12 }}>
                  <Text style={{ color: '#ffc46b', fontSize: 20, fontWeight: '800' }}>{money(tot)}</Text>
                  <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5 }}>{month ? 'from 1 ' + MON[nowD.getMonth()] + ' to today' : 'from Monday to today'}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: month ? 2 : 6, height: H + (month ? 0 : 16), marginTop: 12 }}>
                  {vals.map((v, k) => (
                    <Pressable key={spMode + '-' + k} onPress={() => setSpSel(sel === k ? -1 : k)} disabled={k >= upTo} accessibilityLabel={dayName(offs[k]) + ', ' + money(v)} style={{ flex: 1, height: H + (month ? 0 : 16), justifyContent: 'flex-end' }}>
                      {!month ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ textAlign: 'center', color: v > 0 ? '#fff' : 'rgba(255,255,255,.35)', fontSize: 9.5, fontWeight: '700', marginBottom: 3 }}>{k >= upTo ? '' : v > 0 ? (v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : String(Math.round(v))) : '0'}</Text> : null}
                      <GrowBar h={v > 0 ? Math.max(5, Math.round((v / mx) * (H - 2))) : 3} delay={k * (month ? 12 : 40)} dep={spMode + vals.join()} style={{ width: '100%' }}>
                        <View style={{ flex: 1, borderRadius: month ? 2 : 4, backgroundColor: v > 0 ? '#ffc46b' : 'rgba(255,255,255,.18)', opacity: sel === k ? 1 : v > 0 ? (sel >= 0 ? 0.4 : k === upTo - 1 ? 1 : 0.6) : 1 }} />
                      </GrowBar>
                    </Pressable>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: month ? 2 : 6, marginTop: 4 }}>
                  {offs.map((o, k) => <Text key={k} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.55)', fontSize: 9.5 }} numberOfLines={1}>{month ? ((k + 1) % 5 === 1 || k === dom - 1 ? String(k + 1) : '') : wd[k]}</Text>)}
                </View>
                <View style={{ marginTop: 10, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 11, backgroundColor: 'rgba(255,255,255,.08)' }}>
                  <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>{sel >= 0 ? dayName(offs[sel]) + ': ' + money(vals[sel]) : 'Tap a bar to see that day'}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  {[['Per day', money(avgD)], ['Highest', tot > 0 ? dayName(offs[top]).split(' ').slice(1).join(' ') : '-'], ['No-spend days', String(zero)]].map(([a, b]) => (
                    <View key={a} style={{ flex: 1, borderRadius: 12, paddingVertical: 7, paddingHorizontal: 9, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 10.5 }}>{a}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: '#fff', fontSize: 13.5, fontWeight: '800', marginTop: 2 }}>{b}</Text></View>
                  ))}
                </View>
                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 8, lineHeight: 15 }}>Money put into savings goals is not counted as spending.</Text>
              </>);
            })()}
          </Glass>
          </Rise>
          {ds.commit + ds.food > 0 ? (
            <Rise i={4}>
            <Locked on={!pro} title="Where your income goes" mt={12}><Glass style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Where your income goes</Text>
              <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 2 }}>{incNow > 0 ? 'This month, out of ' + cs() + Math.round(incNow).toLocaleString() : 'Add this month\'s income in My Finance to see the full split.'}</Text>
              <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 12, backgroundColor: 'rgba(255,255,255,.1)' }}>
                {segs.map((g) => <View key={g.n} style={{ width: (g.v / base) * 100 + '%', backgroundColor: g.c }} />)}
                {freeAmt > 0 ? <View style={{ width: (freeAmt / base) * 100 + '%', backgroundColor: '#34d399' }} /> : null}
              </View>
              <View style={{ marginTop: 10, gap: 6 }}>
                {segs.concat(incNow > 0 ? [{ n: freeAmt > 0 ? 'Left' : 'Over budget', v: freeAmt > 0 ? freeAmt : used - incNow, c: freeAmt > 0 ? '#34d399' : '#ff8fab' }] : []).map((g) => (
                  <View key={g.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: g.c }} />
                    <Text style={{ flex: 1, color: '#fff', fontSize: 12.5 }}>{g.n}</Text>
                    <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5 }}>{Math.round((g.v / base) * 100)}%</Text>
                    <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', minWidth: 78, textAlign: 'right' }}>{cs()}{Math.round(g.v).toLocaleString()}</Text>
                  </View>
                ))}
              </View>
            </Glass></Locked>
            </Rise>
          ) : null}

          {ds.debts.length > 0 ? (
            <Rise i={4}>
            <Glass style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
              {(() => {
                const ahead = dbMode === 1; const nowD = new Date();
                const paidNow = (x: any) => (x.paid || {})[ds.ym] > 0;
                const monLab = (k: number) => { const d = new Date(nowD.getFullYear(), nowD.getMonth() + k, 1); return MON[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2); };
                // Past: what was left at the end of each of the last 12 months. Ahead: an estimate, if every monthly payment is made.
                const past = Array.from({ length: 12 }, (_, n) => { const b = 11 - n; const d = new Date(nowD.getFullYear(), nowD.getMonth() - b, 1); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); const has = ds.list.filter((x) => !x.fixed && x.since <= k); return { l: MON[d.getMonth()].slice(0, 1), v: has.reduce((a, x) => a + remainingAt(x, k), 0), has: has.length > 0 }; });
                const leftAt = (k: number) => ds.debts.reduce((a, x) => a + Math.max(0, remaining(x) - x.monthly * (k + (paidNow(x) ? 0 : 1))), 0);
                const endK = ds.debts.reduce((a, x) => Math.max(a, monthsLeft(x) - (paidNow(x) ? 0 : 1)), 0);
                const step = Math.max(1, Math.ceil((endK + 1) / 9)); const ks: number[] = []; for (let k = step - 1; k < endK; k += step) ks.push(k); ks.push(endK);
                const aheadBars = [{ l: 'Now', v: ds.totalLeft, has: true }].concat(ks.map((k) => ({ l: monLab(k), v: leftAt(k), has: true })));
                const bars = ahead ? aheadBars : past; const mx = Math.max(...bars.map((x) => x.v), 1);
                const list = ds.debts.slice().sort((a, b) => monthsLeft(a) - monthsLeft(b) || remaining(a) - remaining(b));
                return (<>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Debt remaining</Text>
                    <Text style={{ color: '#ffd593', fontSize: 13, fontWeight: '800' }}>{cs()}{Math.round(ds.totalLeft).toLocaleString()}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 10 }}>
                    <EqPills tabs={['Past 12 months', 'Ahead']} index={dbMode} onChange={setDbMode} colors={['#ffc46b', '#ff9f6b']} textOn="#2a1600" fontSize={12} width={200} />
                    <View style={{ alignItems: 'flex-end', flexShrink: 1 }}><Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5 }}>Debt-free</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#7df0c6', fontSize: 12.5, fontWeight: '800' }}>{offLabel(Math.max(...ds.debts.map(endOff)))}</Text></View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 96, marginTop: 14 }}>
                    {bars.map((x, i) => {
                      const est = ahead && i > 0; const cur = ahead ? i === 0 : i === bars.length - 1;
                      return (
                        <View key={dbMode + '-' + i} style={{ flex: 1, height: 96, justifyContent: 'flex-end' }}>
                          <Text style={{ textAlign: 'center', color: x.has ? '#fff' : 'rgba(255,255,255,.4)', fontSize: 9, fontWeight: '700', marginBottom: 3 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{x.has ? (x.v >= 1000 ? (Math.round(x.v / 100) / 10) + 'k' : Math.round(x.v).toLocaleString(numLoc())) : '–'}</Text>
                          <GrowBar h={x.has && x.v > 0 ? Math.max(6, Math.round((x.v / mx) * 74)) : 4} delay={i * 45} dep={dbMode + bars.map((y) => y.v).join()} style={{ width: '100%' }}>
                            {est
                              ? <View style={{ flex: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#7df0c6', backgroundColor: 'rgba(125,240,198,.14)' }} />
                              : <LinearGradient colors={cur ? ['#ffc46b', '#ff8fab'] : ['rgba(255,255,255,.4)', 'rgba(255,255,255,.14)']} style={{ flex: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, opacity: x.has ? 1 : 0.3 }} />}
                          </GrowBar>
                        </View>
                      );
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 4, marginTop: 5 }}>{bars.map((x, i) => <Text key={i} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,.6)', fontSize: 9.5 }}>{x.l}</Text>)}</View>
                  <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 8, lineHeight: 15 }}>{ahead ? 'Dashed bars are estimates, if you keep paying every month as you do now.' + (step > 1 ? ' Each bar is about ' + step + ' months apart.' : '') : past.some((x) => !x.has) ? 'A dash means no debt was recorded that month yet. Amounts are what was left to pay at the end of each month.' : 'Amounts are what was left to pay at the end of each month.'}</Text>
                  <View style={{ marginTop: 10 }}>
                    {list.map((x) => (
                      <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.09)' }}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>{x.name}</Text>
                          <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, marginTop: 1 }}>{cs() + Math.round(x.monthly).toLocaleString() + ' a month · ends ' + payoffLabel(monthsLeft(x), paidNow(x))}</Text>
                        </View>
                        <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '800', flexShrink: 0 }}>{cs()}{Math.round(remaining(x)).toLocaleString()}</Text>
                      </View>
                    ))}
                  </View>
                </>);
              })()}
            </Glass>
            </Rise>
          ) : null}
          {ds.commit + ds.food <= 0 && ds.debts.length === 0 ? (
            <Rise i={1}>
            <Glass style={{ marginTop: 14, paddingVertical: 16, paddingHorizontal: 16 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>No money plan yet</Text>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 19, marginTop: 6 }}>Add your monthly commitments and debts in My Finance. Your income split and debt progress will show here.</Text>
            </Glass>
            </Rise>
          ) : null}

          </>)}
          {tab === 'use' ? <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 18, marginTop: 12, marginHorizontal: 4 }}>App use is counted on this device and kept for 30 days.</Text> : null}
        </ScrollView>
      </SafeAreaView>
      </PageIn>
    </View>
  );
}
