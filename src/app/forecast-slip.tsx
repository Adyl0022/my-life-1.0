import React from 'react';
import { View } from 'react-native';
import { Text } from '../components/Txt';
import { Glass } from '../components/Glass';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { DebtSlip } from '../components/DebtSlip';
import { TaskSlip } from '../components/TaskSlip';
import { HealthSlip } from '../components/HealthSlip';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { useHidden } from '../lib/hidden';
import { useStored } from '../lib/store';
import { remaining } from '../lib/debts';
import { DocSlip, papersOf } from '../components/DocSlip';
import { RecordSlip, dueItems } from '../components/RecordSlip';
import { FaithSlip } from '../components/FaithSlip';
import { AllSlip, AllRow } from '../components/AllSlip';
import { endedBy } from '../lib/slipDocs';
import { lateAfter } from '../lib/slipRecord';
import { qadhaSlip } from '../lib/slipFaith';
import { ramadan, owedQadha } from '../lib/forecastFaith';
import { taskBase, afterSkip } from '../lib/slipTasks';
import { sleepDebt } from '../lib/forecastHealth';
import { sleepAfter } from '../lib/slipHealth';
import { money as mny } from '../components/forecast/Parts';
import { Chips, Empty } from '../components/forecast/Parts';
import { moneyBase } from '../lib/forecastData';
import { regionCC } from '../lib/region';
import { ForecastUnlock } from '../components/ProPreview';
import { usePro } from '../lib/pro';
import { SaveSlip } from '../components/SaveSlip';
import { Evidence, MONEY_DEBT, MONEY_DEBT_MY, MONEY_SAVE_MY, TASKS, HEALTH, DOCS } from '../components/forecast/Evidence';
import { FTask } from '../lib/forecastTasks';

// One big box per topic, so Saving, Commitments, Tasks and Health never mix. Everything about a topic sits inside its own box.
function Box({ title, sub, color, children }: { title: string; sub: string; color: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22, borderRadius: 30, borderWidth: 1, borderColor: color + '66', backgroundColor: 'rgba(255,255,255,.035)', paddingHorizontal: 10, paddingTop: 16, paddingBottom: 14 }}>
      <View style={{ paddingHorizontal: 8, paddingBottom: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{title}</Text>
        </View>
        <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 17, marginTop: 4 }}>{sub}</Text>
      </View>
      {children}
    </View>
  );
}

// Forecast > If I slip: what a stretch of missed payments, tasks left undone or short nights does, and the way back.
// Each area shows only while its module is on and has something to look at.
function ForecastSlipMain() {
  useRegion(); useToday();
  const core = useCore(); const hid = useHidden();
  const [gs] = useStored<{ rest?: string[] }>('ml_gentle', {});
  const [fp, setFp] = useStored<{ by?: number }>('ml_forecast', {});
  const my = regionCC() === 'MY';
  const [vi, setVi] = React.useState(0);
  const data = ((core.rec || {}) as any).data || {};
  const used = (v: any) => !!v && ((v.readings || []).length || (v.fuel || []).length || (v.tasks || []).length || (v.parts || []).length || (v.exps || []).length || (v.renew && Object.keys(v.renew).length));
  const vkeys = Object.keys(data).filter((k) => used(data[k]));
  const vk = vkeys[Math.min(vi, vkeys.length - 1)]; const veh = vk ? data[vk] : null;
  const docs = (core.docs && core.docs.docs) || []; const items = (core.col && core.col.items) || [];
  const hasDocs = hid.on('documents') && papersOf(docs, items).length > 0;
  const hasRec = hid.on('record') && !!veh;
  const owed = hid.on('islamic') ? owedQadha(core.puasa) : 0; const ram = hid.on('islamic') ? ramadan(core.puasa) : null;
  const hasFaith = hid.on('islamic') && owed > 0 && !!ram && ram.phase !== 'during';
  const money = hid.on('finance');
  const b = money ? moneyBase(core) : null;
  const hasDebt = money && ((core.debts && core.debts.debts) || []).some((x) => !x.fixed && x.monthly > 0 && remaining(x) > 0);
  const ts = (((core.pl || {}) as any).tasks || []) as FTask[];
  const hasTasks = hid.on('planner') && ts.length > 0;
  const hasHealth = hid.on('habit');
  const calc = (n: number): AllRow[] => {
    const out: AllRow[] = [];
    if (hasDocs) { const e = endedBy(papersOf(docs, items), n); out.push({ area: 'Papers', color: '#6fc3ff', rank: 1, hit: e.total > 0, line: e.total ? e.total + (e.total === 1 ? ' paper would have ended.' : ' papers would have ended.') : 'No paper ends in that time.' }); }
    if (hasRec) { const a = lateAfter(dueItems(veh), n); out.push({ area: 'Vehicle', color: '#ff9fbf', rank: 2, hit: a.list.length > 0, line: a.list.length ? a.list.length + (a.list.length === 1 ? ' upkeep item would be late.' : ' upkeep items would be late.') : 'Nothing falls due in that time.' }); }
    if (hasTasks) { const tb = taskBase(ts, gs.rest || []); const af = afterSkip(tb, n); out.push({ area: 'Tasks', color: '#ffc46b', rank: 3, hit: af.high > 0, line: af.waiting + (af.waiting === 1 ? ' task waiting' : ' tasks waiting') + (af.high ? ', ' + af.high + ' of high priority.' : '.') }); }
    if (hasDebt) { const per = ((core.debts && core.debts.debts) || []).filter((x) => !x.fixed && x.monthly > 0 && remaining(x) > 0).reduce((a, x) => a + x.monthly, 0); const miss = (per * n) / 30; out.push({ area: 'Commitments', color: '#ff8fab', rank: 4, hit: n >= 30, line: n >= 30 ? 'About ' + mny(miss) + ' of payments would be missed.' : 'Payments due about ' + mny(miss) + ' in that time. A missed month needs 30 days.' }); }
    if (hasHealth) { const sd = sleepDebt(core.hd); if (sd.nights >= 3) out.push({ area: 'Sleep', color: '#b794ff', rank: 5, hit: n > 0, line: 'At 5 hours a night, sleep debt goes from ' + Math.round(sd.debt * 10) / 10 + ' to ' + Math.round(sleepAfter(sd.debt, n, 5) * 10) / 10 + ' hours.' }); }
    if (hasFaith && ram) { const q = qadhaSlip(owed, 2, ram.daysTo, Math.ceil(n / 7)); const q0 = qadhaSlip(owed, 2, ram.daysTo, 0); out.push({ area: 'Qadha', color: '#5fe0b5', rank: 6, hit: q.need > q0.need, line: q.weeksFree > 0 ? 'You would need ' + q.need + ' a week instead of ' + q0.need + ' to finish before Ramadan.' : 'No full week left before Ramadan.' }); }
    return out;
  };
  const anyAll = hasDocs || hasRec || hasTasks || hasDebt || hasHealth || hasFaith;
  return (
    <FScreen title="If I slip" sub="What a stretch off track does, and the way back.">
      {anyAll ? <Box title="All together" sub="How everything adds up if you are off track for a few days." color="#ffffff"><Rise i={0}><AllSlip calc={calc} /></Rise></Box> : null}
      {money && b ? <Box title="Saving" sub="What waiting to save does by the age you stop work." color="#7df0c6"><Rise i={0}><SaveSlip b={b} by={fp.by || 0} setBy={(n) => setFp({ ...fp, by: n })} /></Rise>{my ? <Rise i={1}><Evidence items={MONEY_SAVE_MY} /></Rise> : null}</Box> : null}
      {hasDebt ? <Box title="Commitments" sub="What missed payments on your debts do, and the way back." color="#ff8fab"><Rise i={2}><DebtSlip data={core.debts} /></Rise><Rise i={3}><Evidence items={my ? MONEY_DEBT.concat(MONEY_DEBT_MY) : MONEY_DEBT} /></Rise></Box> : null}
      {hasTasks ? <Box title="Tasks" sub="What leaving tasks undone does, and how long to catch up." color="#ffc46b"><Rise i={4}><TaskSlip ts={ts} rest={gs.rest || []} /></Rise><Rise i={5}><Evidence items={TASKS} /></Rise></Box> : null}
      {hasHealth ? <Box title="Health" sub="What short nights and low-step days do to your own logs." color="#b794ff"><Rise i={6}><HealthSlip h={core.hd} /></Rise><Rise i={7}><Evidence items={HEALTH} /></Rise></Box> : null}
      {hasDocs ? <Box title="Documents" sub="What leaving your papers and renewals does, and what to start first." color="#6fc3ff"><Rise i={8}><DocSlip docs={docs} items={items} /></Rise><Rise i={9}><Evidence items={DOCS} /></Rise></Box> : null}
      {hasRec ? <Box title="Vehicle" sub="What putting off upkeep and renewals does." color="#ff9fbf">{vkeys.length > 1 ? <Chips items={vkeys.map((x) => (data[x] && data[x].profile && data[x].profile.model) || x)} sel={Math.min(vi, vkeys.length - 1)} onSel={setVi} /> : null}<Rise i={10}><RecordSlip v={veh} /></Rise></Box> : null}
      {hasFaith ? <Box title="Faith" sub="What putting qadha off does to the weeks left before Ramadan." color="#5fe0b5"><Rise i={11}><FaithSlip p={core.puasa} /></Rise></Box> : null}
      {!money && !hasTasks && !hasHealth && !hasDocs && !hasRec && !hasFaith ? (
        <Glass style={{ marginTop: 16, padding: 16 }}>
          <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>Nothing to look at yet</Text>
          <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 17 }}>Turn on My Finance, add tasks in Daily Planner, or log your sleep and steps, then come back.</Text>
        </Glass>
      ) : null}
    </FScreen>
  );
}

/** If I slip is for subscribers in the Play edition, like the rest of Forecast. */
export default function ForecastSlip() {
  const pro = usePro();
  if (!pro) return <ForecastUnlock />;
  return <ForecastSlipMain />;
}
