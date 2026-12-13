import { useMemo } from 'react';
import { partsOf } from './partsOf';
import { taskState, odoEstimate } from './maintTasks';
import { mergeVeh, VEH_KEY, VMode } from './vehicleSpend';
import { modOn, Mod } from './hidden';
import { useStored } from './store';
import { PUASA_EMPTY, PuasaData, ramadanState, qadhaOwed, sunatToday, isHaram } from './fasting';
import { DEBT_EMPTY, DebtData, remaining, isActive, ymOf, dueDay, amountDue, debtSummary, monthsLeft, yearsMonths, payoffLabel } from './debts';
import { SAV_EMPTY, SavData, goalSaved, perMonth, goalLines } from './savings';
import { calcLeft, commitFor } from './moneyLeft';
import { HEMPTY, HData, getDay, cupsGoal, goalPctOf, keyOfDate, dateOf, MOODS, WD, bestStreakAll } from './habit';
import { cs } from './region';
import { cycleInfo, cyclePatterns } from './cycle';
import { ENERGY } from './patterns';
import { ACC_EMPTY, AccData, balanceOf, isLiab, incomeFeed, keepOf, reservedTotal } from './accounts';
import { useSubsG, SubStore, live as subLive, dueOf, num as subNum, monthlyTotal as subMonthly } from './subs';
import { freeAfterBills } from './freeAfter';
import { EMPTY_DOCS, DocStore, statusOf as docStatus } from './documents';
import { EMPTY_COL, ColStore, warrantyBar } from './collection';
import { mins as relaxMins, weekMins, relaxStreak } from './relax';
import { numLoc } from './numLoc';

export type Sp = { amt: number; date: string; cat?: string; name?: string; id?: number; goal?: number };
export type Fin = { inc: Record<string, Record<string, number>>; spends: Sp[]; limits?: Record<string, number> };
export type Tk = { name: string; due: string; status: string };
export type Ev = { name: string; date: string; done: boolean };
export type Pl = { events: Ev[]; tasks: Tk[] };
export type Veh = { readings?: { date: string; odo: number }[]; fuel?: { date: string; liters: number; amt: number; odo: number }[]; parts?: { name: string; odo: number; life: number }[]; renew?: { roadtax?: string; insurance?: string; licence?: string } };
export type Core = { hd: HData; fin: Fin; pl: Pl; rec: { data: Record<string, Veh> }; tas: { day: string; total: number }; debts: DebtData; puasa: PuasaData; sav: SavData; off: Record<string, string>; setOff: (v: Record<string, string>) => void; acc?: AccData; subs?: SubStore; docs?: DocStore; col?: ColStore; fSubs?: number };
export type Part = { k: string; label: string; pct: number; detail: string; c: string };
export type Tip = { id: string; title: string; sub: string; why: string; go: string; k: string; pri: number };

export const useCore = (): Core => {
  const [hd] = useStored('ml_habit', HEMPTY);
  const [fin0] = useStored<Fin>('ml_finance', { inc: {}, spends: [] } as any);
  const [pl] = useStored<Pl>('ml_planner', { events: [], tasks: [] } as any);
  const [rec] = useStored<{ data: Record<string, Veh> }>('ml_record', { data: {} } as any);
  const [tas] = useStored<{ day: string; total: number }>('ml_tasbih', { day: '', total: 0 });
  const [debts] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const [puasa] = useStored<PuasaData>('ml_puasa', PUASA_EMPTY);
  const [sav] = useStored<SavData>('ml_savings', SAV_EMPTY);
  const [off, setOff] = useStored<Record<string, string>>('ml_tips_off', {});
  const [acc] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const subs = useSubsG();
  const [docs] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [col] = useStored<ColStore>('ml_collection', EMPTY_COL);
  const [fSubs] = useStored<number>('ml_free_subs', 1);
  const [vm] = useStored<VMode>(VEH_KEY, 'ask');
  const fin = useMemo(() => ({ ...fin0, spends: mergeVeh(fin0 && fin0.spends, rec as any, vm) }) as Fin, [fin0, rec, vm]);
  return { hd, fin, pl, rec, tas, debts, puasa, sav, off, setOff, acc, subs, docs, col, fSubs };
};

const tk = (o: number) => keyOfDate(dateOf(o));
const allSpends = (c: Core) => (c.fin && c.fin.spends) || [];
// Money put into savings goals is not spending, so it is left out of every spending figure.
const spends = (c: Core) => allSpends(c).filter((x) => x.cat !== 'Savings');
export const spendOn = (c: Core, o: number) => spends(c).filter((x) => x.date === tk(o)).reduce((a, b) => a + (b.amt || 0), 0);
export const spendSum = (c: Core, from: number, to: number) => { let t = 0; for (let o = from; o <= to; o++) t += spendOn(c, o); return t; };
export const hasData = (c: Core, o: number) => { const x = getDay(c.hd, o); return x.cups > 0 || x.sleep > 0 || x.steps > 0; };
export const dayPct = (c: Core, o: number) => goalPctOf(getDay(c.hd, o), c.hd.goal || 8000, cupsGoal(c.hd));
export const avgPct = (c: Core, from: number, to: number) => { let n = 0, t = 0; for (let o = from; o <= to; o++) if (hasData(c, o)) { n++; t += dayPct(c, o); } return n ? Math.round(t / n) : 0; };
const daysTo = (s: string) => { const a = new Date(s + 'T00:00:00').getTime(); const n = new Date(); n.setHours(0, 0, 0, 0); return Math.round((a - n.getTime()) / 86400000); };
export const incomeOf = (c: Core) => Object.values((c.fin && c.fin.inc && c.fin.inc[ymOf(new Date())]) || {}).reduce((a: number, b: any) => a + (b || 0), 0) as number;
const niceYm = (d: string) => { const t = new Date((d || '') + 'T00:00:00'); return isNaN(t.getTime()) ? d : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getMonth()] + ' ' + t.getFullYear(); };
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayMon = (d: Date) => d.getDate() + ' ' + MON3[d.getMonth()];
const rmf = (n: number) => cs() + (Math.round(n * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Everyday spending guide: average of days that had spending in the last 30 days.
const usualSpend = (c: Core) => { let t = 0, n = 0; for (let o = -30; o <= -1; o++) { const v = spendOn(c, o); if (v > 0) { t += v; n++; } } return n >= 3 ? t / n : 0; };
const tasksDue = (c: Core) => ((c.pl && c.pl.tasks) || []).filter((t) => t.due && t.due <= tk(0));

export function scoreParts(c: Core, week: boolean): Part[] {
  const parts: Part[] = [];
  const hAny = week ? [-6, -5, -4, -3, -2, -1, 0].some((o) => hasData(c, o)) : hasData(c, 0);
  if (hAny) { const p = week ? avgPct(c, -6, 0) : dayPct(c, 0); parts.push({ k: 'habit', label: 'Health habits', pct: p, detail: week ? 'Steps, water and sleep over 7 days' : 'Steps, water and sleep today', c: '#34d399' }); }
  const due = tasksDue(c);
  if (due.length) { const dn = due.filter((t) => t.status === 'done').length; parts.push({ k: 'tasks', label: 'Tasks', pct: Math.round((dn / due.length) * 100), detail: dn + ' of ' + due.length + ' tasks due or overdue', c: '#7c9cff' }); }
  const ds = debtSummary(c.debts);
  if (ds.commit > 0) parts.push({ k: 'bills', label: 'Commitments', pct: Math.round((ds.paid / ds.commit) * 100), detail: rmf(ds.paid) + ' of ' + rmf(ds.commit) + ' paid this month', c: '#ff8fab' });
  // Spending is measured against what Money Left says you can spend per day. Without an income or a daily amount it falls back to your usual spending.
  const ym = ymOf(new Date());
  const ml = calcLeft({ ym, income: incomeOf(c), commit: commitFor(c.debts, ym), spends: allSpends(c) as any });
  const us = usualSpend(c);
  const spendToday = spendOn(c, 0), spendWeek = spendSum(c, -6, 0);
  if (ml.income > 0 && ml.allowance > 0) {
    const al = ml.allowance;
    // "Budget left": 100% is the whole daily amount still free, 0% is used up or over. Colour and words say which one it is.
    const bl = (spent: number, per: string) => { const pct = Math.max(0, Math.min(100, Math.round((1 - spent / al) * 100))); const over = spent >= al; const near = !over && pct <= 25; return { k: 'spend', label: 'Budget left', pct, detail: rmf(spent) + ' of ' + rmf(al) + ' spent ' + per + (over ? ' · over budget' : near ? ' · nearly used' : ' · on track'), c: over ? '#ff6b81' : near ? '#ffc46b' : '#7df0c6' }; };
    if (week) { if (spendWeek > 0) parts.push(bl(spendWeek / 7, 'a day this week')); }
    else if (spendToday > 0) parts.push(bl(spendToday, 'today'));
  } else if (us > 0 && (week ? spendWeek > 0 : spendToday > 0)) {
    if (week) { const w = spendWeek / 7; const pct = w <= us ? 100 : Math.max(20, Math.round(100 - ((w - us) / us) * 60)); parts.push({ k: 'spend', label: 'Spending', pct, detail: rmf(w) + ' a day against ' + rmf(us) + ' usual', c: '#ffc46b' }); }
    else { const t = spendToday; const pct = t <= us ? 100 : Math.max(20, Math.round(100 - ((t - us) / us) * 60)); parts.push({ k: 'spend', label: 'Spending', pct, detail: rmf(t) + ' against ' + rmf(us) + ' usual', c: '#ffc46b' }); }
  }
  if (c.tas && c.tas.day && c.tas.day === tk(0) && c.tas.total > 0) parts.push({ k: 'faith', label: 'Zikir', pct: Math.min(100, Math.round((c.tas.total / 33) * 100)), detail: c.tas.total + ' tasbih today', c: '#8fe9e2' });
  try {
    const rs = ramadanState(c.puasa || PUASA_EMPTY, new Date());
    if (rs.phase === 'during') { const past = Math.max(1, rs.day - 1 - rs.excused); parts.push({ k: 'faith', label: 'Ramadan', pct: Math.min(100, Math.round((rs.fasted / past) * 100)), detail: rs.fasted + ' days fasted of ' + rs.day, c: '#34d399' }); }
  } catch (e) {}
  // Relax: minutes against your daily goal on the Relax screen. Shown once you have done a session in the period.
  { const rg = (c.hd && c.hd.rlGoal) || 10;
    if (week) { let tot = 0, any = false; for (let o = -6; o <= 0; o++) { const m = relaxMins(getDay(c.hd, o)); if (m > 0) any = true; tot += Math.min(1, m / rg); }
      if (any) parts.push({ k: 'relax', label: 'Relax', pct: Math.round((tot / 7) * 100), detail: weekMins(c.hd) + ' min this week, goal ' + rg + ' a day', c: '#8fe9e2' }); }
    else { const m = relaxMins(getDay(c.hd, 0)); if (m > 0) parts.push({ k: 'relax', label: 'Relax', pct: Math.min(100, Math.round((m / rg) * 100)), detail: (Math.round(m * 10) / 10) + ' of ' + rg + ' min today', c: '#8fe9e2' }); }
  }
  const need: Record<string, Mod> = { habit: 'habit', relax: 'habit', tasks: 'planner', bills: 'finance', spend: 'finance', faith: 'islamic' };
  return parts.filter((p) => !need[p.k] || modOn(need[p.k]));
}
export const lifeScore = (p: Part[]) => (p.length ? Math.round(p.reduce((a, b) => a + b.pct, 0) / p.length) : 0);

export type Row = { l: string; now: string; prev: string; d: number | null; good: boolean };
export function weekly(c: Core) {
  const cg = cupsGoal(c.hd);
  const avg = (from: number, to: number, f: (x: any) => number, skip0 = false) => { let t = 0, n = 0; for (let o = from; o <= to; o++) { const v = f(getDay(c.hd, o)); if (skip0 && !(v > 0)) continue; t += v; n++; } return n ? t / n : 0; };
  // Average daily score over the days that have anything logged.
  const dayAvg = (from: number, to: number) => { let t = 0, n = 0; for (let o = from; o <= to; o++) if (hasData(c, o)) { t += dayPct(c, o); n++; } return n ? t / n : 0; };
  const mk = (l: string, a: number, b: number, fmt: (n: number) => string, up: boolean): Row => ({ l, now: fmt(a), prev: fmt(b), d: b > 0 ? Math.round(((a - b) / b) * 100) : null, good: up ? a >= b : a <= b });
  const rows: Row[] = [
    mk('Steps a day', avg(-6, 0, (x) => x.steps), avg(-13, -7, (x) => x.steps), (n) => Math.round(n).toLocaleString(), true),
    mk('Water a day', avg(-6, 0, (x) => x.cups), avg(-13, -7, (x) => x.cups), (n) => (Math.round(n * 10) / 10) + ' of ' + cg, true),
    mk('Sleep a night', avg(-6, 0, (x) => x.sleep, true), avg(-13, -7, (x) => x.sleep, true), (n) => (Math.round(n * 10) / 10) + ' h', true),
    mk('Daily score', dayAvg(-6, 0), dayAvg(-13, -7), (n) => Math.round(n) + '%', true),
  ];
  // Relax and energy only appear once there is something logged in either week.
  const eAvg = (a: number, b: number) => avg(a, b, (x) => ((x.en ?? -1) >= 0 ? 4 - x.en : 0), true);
  const rAvg = (a: number, b: number) => avg(a, b, (x) => relaxMins(x));
  if (rAvg(-6, 0) > 0 || rAvg(-13, -7) > 0) rows.push(mk('Relax a day', rAvg(-6, 0), rAvg(-13, -7), (n) => (Math.round(n * 10) / 10) + ' min', true));
  if (eAvg(-6, 0) > 0 || eAvg(-13, -7) > 0) rows.push(mk('Energy', eAvg(-6, 0), eAvg(-13, -7), (n) => (n > 0 ? ENERGY[Math.max(0, Math.min(3, 4 - Math.round(n)))][0] : 'None'), true));
  let best = -1, worst = -1, bp = -1, wp = 101;
  for (let o = -6; o <= 0; o++) if (hasData(c, o)) { const p = dayPct(c, o); if (p > bp) { bp = p; best = o; } if (p < wp) { wp = p; worst = o; } }
  const dn = (o: number) => WD[dateOf(o).getDay()];
  let head = 'Log a few days to see your weekly review.';
  const cand = rows.filter((r) => r.d !== null && r.d !== 0).map((r) => ({ r, s: (r.good ? 1 : -1) * Math.abs(r.d as number) }));
  if (cand.length) { const top = cand.sort((a, b) => b.s - a.s)[0]; head = top.r.l.replace(' a day', '').replace(' a night', '').replace(' taken', '') + ' is ' + ((top.r.d as number) > 0 ? 'up ' : 'down ') + Math.abs(top.r.d as number) + '% on last week.'; }
  else if (best !== -1) head = 'Your best day was ' + dn(best) + '.';
  return { rows, best: best !== -1 ? { day: dn(best), pct: bp } : null, worst: worst !== -1 && worst !== best ? { day: dn(worst), pct: wp } : null, head };
}

export function patterns(c: Core): string[] {
  if (!modOn('habit')) return [];
  const out: string[] = [];
  const cg = cupsGoal(c.hd), goal = c.hd.goal || 8000;
  const days: ReturnType<typeof getDay>[] = [];
  for (let o = -59; o <= 0; o++) { const x = getDay(c.hd, o); if (x.mood >= 0) days.push(x); }
  const mn = (n: number) => MOODS[Math.max(0, Math.min(4, Math.round(n)))][0];
  const cmp = (f: (x: any) => boolean, hi: string, lo: string, key: string) => {
    const a = days.filter(f), b = days.filter((x) => !f(x));
    if (a.length < 3 || b.length < 3) return;
    const ma = a.reduce((s, x) => s + x.mood, 0) / a.length, mb = b.reduce((s, x) => s + x.mood, 0) / b.length;
    if (ma - mb >= 0.4) out.push('On days ' + hi + ', your mood averages ' + mn(ma) + ', against ' + mn(mb) + ' ' + lo + '.');
  };
  cmp((x) => x.sleep >= 7, 'you sleep 7 h or more', 'on shorter nights', 's');
  cmp((x) => x.cups >= cg, 'you reach your water goal', 'on other days', 'w');
  cmp((x) => x.steps >= goal, 'you reach your step goal', 'on other days', 't');
  cmp((x) => (x.rl || []).length > 0, 'you do a relax session', 'on other days', 'r');
  // Your own energy rating (never the estimate) against sleep, water and steps
  const en: ReturnType<typeof getDay>[] = [];
  for (let o = -59; o <= 0; o++) { const x = getDay(c.hd, o); if ((x.en ?? -1) >= 0) en.push(x); }
  const en3 = (x: any) => 3 - (x.en as number);
  const cmpE = (f: (x: any) => boolean, hi: string, lo: string) => {
    const a = en.filter(f), b = en.filter((x) => !f(x));
    if (a.length < 3 || b.length < 3) return;
    const ma = a.reduce((s2, x) => s2 + en3(x), 0) / a.length, mb = b.reduce((s2, x) => s2 + en3(x), 0) / b.length;
    if (ma - mb >= 0.5) out.push('On days ' + hi + ', your energy averages ' + ENERGY[Math.max(0, Math.min(3, 3 - Math.round(ma)))][0].toLowerCase() + ', against ' + ENERGY[Math.max(0, Math.min(3, 3 - Math.round(mb)))][0].toLowerCase() + ' ' + lo + '.');
  };
  cmpE((x) => x.sleep >= 7, 'you sleep 7 h or more', 'on shorter nights');
  cmpE((x) => x.cups >= cg, 'you reach your water goal', 'on other days');
  cmpE((x) => x.steps >= goal, 'you reach your step goal', 'on other days');
  // Cycle: only when the person turned it on
  if (c.hd && c.hd.cyOn) { try { cyclePatterns(c.hd).forEach((p) => out.push(p.title + '. ' + p.detail)); } catch (e) {} }
  const sum = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0];
  for (let o = -27; o <= 0; o++) if (hasData(c, o)) { const w = dateOf(o).getDay(); sum[w] += dayPct(c, o); cnt[w]++; }
  let bw = -1, bv = -1; for (let w = 0; w < 7; w++) if (cnt[w] >= 2 && sum[w] / cnt[w] > bv) { bv = sum[w] / cnt[w]; bw = w; }
  if (bw >= 0) out.push('Your strongest day is ' + ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][bw] + ', averaging ' + Math.round(bv) + ' out of 100.');
  return out.slice(0, 5);
}

const sleepDebtBig = (c: Core) => { let debt = 0, logged = 0; for (let o = -6; o <= 0; o++) { const s = getDay(c.hd, o).sleep; if (s > 0) { logged++; debt += Math.max(0, 7 - s); } } return logged >= 3 && debt >= 5; };

export function tips(c: Core, week: boolean): Tip[] {
  const L: Tip[] = [];
  const add = (t: Tip) => L.push(t);
  const L_has = (id: string) => L.some((t) => t.id === id);
  const cg = cupsGoal(c.hd), goal = c.hd.goal || 8000, ht = getDay(c.hd, 0);
  const now = new Date(), hr = now.getHours(), dow = now.getDay();
  const todayK = tk(0);
  const inRam0 = (() => { try { return ramadanState(c.puasa || PUASA_EMPTY, new Date()).phase === 'during'; } catch (e) { return false; } })();
  // Health
  if (!week) {
    if (ht.cups < cg && !inRam0) { const n = Math.min(2, cg - ht.cups); add({ id: 'water', title: 'Drink ' + n + ' more ' + (n === 1 ? 'glass' : 'glasses') + ' of water', sub: 'You are at ' + ht.cups + ' of ' + cg + '. Log it in Habit & Health.', why: 'Water is a third of your daily score. Your goal comes from your body weight.', go: '/habit', k: 'water', pri: 60 }); }
    if (ht.steps < goal) add({ id: 'steps', title: 'Walk ' + (goal - ht.steps).toLocaleString() + ' more steps', sub: 'Your goal today is ' + goal.toLocaleString() + ' steps.', why: 'Steps count toward your activity score. A short walk after a meal adds up fast.', go: '/habit', k: 'steps', pri: 55 });
    if (!(ht.sleep > 0)) add({ id: 'sleeplog', title: 'Log last night\'s sleep', sub: 'Sleep is a third of your daily score.', why: 'Without a sleep entry your score cannot include it.', go: '/habit', k: 'sleep', pri: 58 });
    else if (ht.sleep < 6 && !sleepDebtBig(c)) add({ id: 'sleeplow', title: 'Aim for 7 hours tonight', sub: 'You slept ' + ht.sleep + ' h. A little more rest lifts your score.', why: 'Seven hours is the target used in your score.', go: '/habit', k: 'sleep', pri: 70 });
    if (ht.mood < 0) add({ id: 'mood', title: 'Log how you feel today', sub: 'Tracking mood shows patterns over time.', why: 'After a few days, Insights can show what lifts your mood.', go: '/habit', k: 'mood', pri: 40 });
  } else {
    const wl = [-6, -5, -4, -3, -2, -1, 0].filter((o) => hasData(c, o)).length;
    if (wl < 5) add({ id: 'wlog', title: 'Log more days this week', sub: 'You logged ' + wl + ' of 7 days. A fuller week gives a truer score.', why: 'Averages are only as good as the days you record.', go: '/habit', k: 'week', pri: 62 });
  }
  // Shift worker: sleep debt over last 7 days
  let debt = 0, logged = 0; for (let o = -6; o <= 0; o++) { const s = getDay(c.hd, o).sleep; if (s > 0) { logged++; debt += Math.max(0, 7 - s); } }
  if (logged >= 3 && debt >= 5) add({ id: 'debt', title: 'Sleep debt: ' + (Math.round(debt * 10) / 10) + ' h this week', sub: 'Try an earlier bedtime or a short nap before your next shift.', why: 'Counted as hours below 7 h on the nights you logged. After night shifts, a 20 to 30 minute nap helps.', go: '/habit', k: 'sleep', pri: 75 });
  // Relax
  { const rg = c.hd.rlGoal || 10, m0 = relaxMins(ht), st = relaxStreak(c.hd), wm = weekMins(c.hd);
    if (!week) {
      if (m0 <= 0 && ht.mood >= 0 && ht.mood <= 1) add({ id: 'relaxlow', title: 'Feeling low? Try a short breathing session', sub: 'Two or three minutes in Relax can settle you.', why: 'You rated your mood low today and have not done a relax session yet.', go: '/relax', k: 'relax', pri: 68 });
      else if (m0 <= 0 && (st >= 2 || hr >= 16)) add({ id: 'relax', title: st >= 2 ? 'Keep your ' + st + '-day relax streak' : 'Take ' + rg + ' minutes to unwind', sub: st >= 2 ? 'One short session today keeps it going.' : 'Breathing or a calm sit from the Relax screen.', why: 'No relax session is logged today. Your goal is ' + rg + ' minutes a day.', go: '/relax', k: 'relax', pri: 42 });
      else if (m0 > 0 && m0 < rg) add({ id: 'relaxmore', title: (Math.round((rg - m0) * 10) / 10) + ' more minutes to reach your relax goal', sub: 'You are at ' + (Math.round(m0 * 10) / 10) + ' of ' + rg + ' minutes today.', why: 'Counted from the sessions you finished in Relax today.', go: '/relax', k: 'relax', pri: 36 });
    } else if (wm > 0) {
      let dys = 0; for (let o = -6; o <= 0; o++) if (relaxMins(getDay(c.hd, o)) > 0) dys++;
      add({ id: 'relaxweek', title: wm + ' minutes of relax this week', sub: dys + ' of 7 days. Your goal is ' + rg + ' minutes a day.', why: 'Counted from the sessions you finished in Relax over the last 7 days.', go: '/relax', k: 'relax', pri: 30 });
    }
  }
  // Energy (your own rating from Habit & Health)
  { const lowE = (o: number) => { const e = getDay(c.hd, o).en; return e !== undefined && e >= 2; };
    let lows = 0; for (let o = -3; o <= 0; o++) if (lowE(o)) lows++;
    if (lows >= 3) add({ id: 'energystreak', title: 'Tired on ' + lows + ' of the last 4 days', sub: 'Check your sleep and water. If it keeps up, a doctor can help.', why: 'You rated your energy tired or exhausted on most recent days. A personal record, not medical advice.', go: '/habit', k: 'energy', pri: 74 });
    else if (!week && lowE(0)) add({ id: 'energylow', title: 'Your energy is low today', sub: ht.sleep > 0 && ht.sleep < 6 ? 'Short sleep may be why. An early night helps.' : ht.cups < cg / 2 ? 'Water is low. Drink a glass.' : 'A short walk or a few minutes in Relax can help.', why: 'You rated your energy tired or exhausted today.', go: '/habit', k: 'energy', pri: 64 });
  }
  // Cycle (only when turned on in Habit & Health)
  if (c.hd && c.hd.cyOn) { try {
    const ci = cycleInfo(c.hd);
    if (ci.onPeriod) { const e0 = getDay(c.hd, 0).en; if ((e0 !== undefined && e0 >= 2) || (ht.sleep > 0 && ht.sleep < 6)) add({ id: 'cyrest', title: 'Go gently today', sub: 'You are on day ' + (ci.cycleDay || 1) + ' of your period and energy is low. Rest and warm drinks can help.', why: 'You marked a period day, and today you logged tired energy or short sleep.', go: '/cycle', k: 'cycle', pri: 62 }); }
    else if (ci.nextOff != null && ci.nextOff >= 0 && ci.nextOff <= 3) add({ id: 'cysoon', title: ci.nextOff === 0 ? 'Period expected today' : ci.nextOff === 1 ? 'Period expected tomorrow' : 'Period expected in ' + ci.nextOff + ' days', sub: 'An estimate from your own marks. Mark the first day when it starts.', why: 'Worked out on your phone from the period days you marked. It can be off by a few days.', go: '/cycle', k: 'cycle', pri: 66 });
    else if (ci.nextOff != null && ci.nextOff < 0 && ci.nextOff >= -14) add({ id: 'cylate', title: 'Period is ' + -ci.nextOff + (ci.nextOff === -1 ? ' day' : ' days') + ' later than the estimate', sub: 'Cycles vary. Mark the first day when it starts.', why: 'The estimate comes from your marked cycles and is not a diagnosis. Stress, travel and sleep can shift it.', go: '/cycle', k: 'cycle', pri: 58 });
  } catch (e) {} }
  // Health spending (Health category in My Finance)
  { const ymC = ymOf(new Date()), d0 = new Date(); d0.setDate(1); d0.setMonth(d0.getMonth() - 1); const ymP = ymOf(d0);
    const hs = (ym: string) => ((c.fin && c.fin.spends) || []).filter((x) => x.cat === 'Health' && (x.date || '').slice(0, 7) === ym).reduce((a, x) => a + (x.amt || 0), 0);
    const hc = hs(ymC), hp = hs(ymP);
    if (hc > 0 && hp > 0 && hc >= hp * 1.3) add({ id: 'hspend', title: 'Health spending is up', sub: rmf(hc) + ' this month, ' + rmf(hp) + ' last month.', why: 'Counted from entries under Health in My Finance. A short note on what each cost was for helps you see what changed.', go: '/habit', k: 'spend', pri: 44 });
  }
  // Fasting sunnah
  const tomorrow = (dow + 1) % 7;
  const inRamNow = (() => { try { return ramadanState(c.puasa || PUASA_EMPTY, new Date()).phase === 'during'; } catch (e) { return false; } })();
  if (inRamNow) { /* Ramadan has its own tips */ }
  else if ((dow === 1 || dow === 4) && !ht.fast && !(c.puasa && c.puasa.days && c.puasa.days[tk(0)]) && hr < 11) add({ id: 'fast', title: 'Today is a sunnah fasting day', sub: dow === 1 ? 'Monday is a recommended day to fast.' : 'Thursday is a recommended day to fast.', why: 'You can log your fast in Habit & Health.', go: '/habit', k: 'streak', pri: 45 });
  else if ((tomorrow === 1 || tomorrow === 4) && hr >= 17) add({ id: 'fastnext', title: 'Tomorrow is a sunnah fasting day', sub: tomorrow === 1 ? 'Monday is a recommended day to fast.' : 'Thursday is a recommended day to fast.', why: 'A gentle reminder the evening before, so you can plan suhoor.', go: '/habit', k: 'streak', pri: 42 });
  // Puasa module
  try {
    const now = new Date(), pz = c.puasa || PUASA_EMPTY, rs = ramadanState(pz, now), ow = qadhaOwed(pz, now), po = pz.off || 0;
    if (rs.phase === 'during') {
      const ht2 = getDay(c.hd, 0), cg2 = cupsGoal(c.hd);
      if (hr >= 19 && ht2.cups < cg2 / 2) add({ id: 'ramwater', title: 'Drink between iftar and sahur', sub: 'You are at ' + ht2.cups + ' of ' + cg2 + ' glasses today.', why: 'You cannot drink while fasting, so spread your water through the night. Aim for about 2 glasses at iftar, 4 through the evening and 2 at sahur.', go: '/habit', k: 'water', pri: 66 });
      const sl = getDay(c.hd, 0).sleep; const sl1 = getDay(c.hd, -1).sleep;
      if ((sl > 0 && sl < 6) || (sl === 0 && sl1 > 0 && sl1 < 6)) add({ id: 'ramsleep', title: 'Short on sleep in Ramadan', sub: 'A short nap in the afternoon can help your energy.', why: 'Late nights and early sahur cut sleep. Even 20 to 30 minutes helps. Avoid hard exercise while fasting.', go: '/habit', k: 'sleep', pri: 64 });
      if (rs.unmarked > 0) add({ id: 'ramgap', title: rs.unmarked + (rs.unmarked === 1 ? ' day' : ' days') + ' not marked in Ramadan', sub: 'Mark the days you fasted or were excused.', why: 'Unmarked days count as missed and are added to your make-up after Ramadan.', go: '/puasa', k: 'streak', pri: 74 });
      if (!(rs.todayDone as string | undefined)) add({ id: 'ramtoday', title: 'Mark today\'s Ramadan fast', sub: 'Day ' + rs.day + ' of ' + rs.r.len + '. Tap to record it.', why: 'Marking each day keeps your Ramadan count and make-up correct.', go: '/puasa', k: 'streak', pri: 80 });
    } else {
      if (ow > 0) add({ id: 'qadha', title: ow + (ow === 1 ? ' missed fast' : ' missed fasts') + ' to make up', sub: rs.phase === 'before' ? 'Ramadan is ' + rs.daysTo + ' days away.' : 'Try to finish before next Ramadan.', why: 'Missed Ramadan days are owed. Mondays and Thursdays are a good time to make them up.', go: '/puasa', k: 'streak', pri: rs.phase === 'before' && rs.daysTo < ow * 7 ? 72 : 52 });
      if (rs.phase === 'before' && rs.daysTo <= 30) add({ id: 'ramsoon', title: 'Ramadan in ' + rs.daysTo + ' days', sub: 'A good time to settle your make-up and plan your routine.', why: 'The date is a calendar estimate. Confirm with the official announcement.', go: '/puasa', k: 'insight', pri: 55 });
      const st = sunatToday(now, po);
      if (st && !isHaram(now, po) && !(pz.days || {})[tk(0)] && st !== 'Monday sunnah fast' && st !== 'Thursday sunnah fast') add({ id: 'sunat', title: 'Today: ' + st, sub: 'A recommended day to fast.', why: 'Open Puasa to log it and see your yearly count.', go: '/puasa', k: 'streak', pri: 56 });
    }
  } catch (e) {}
  // Islamic
  if (dow === 5) add({ id: 'kahfi', title: 'Read Surah Al-Kahfi today', sub: 'It is Friday. Verses 1 to 10 and 101 to 110 are ready to read.', why: 'Reading Al-Kahfi on Friday is a well known sunnah.', go: '/surah/kahfi10', k: 'link', pri: 80 });
  add(hr < 12 ? { id: 'zikir', title: 'Read morning Al-Ma\'thurat', sub: 'Best read after Subuh. It takes about 10 minutes.', why: 'Morning zikir is read after Subuh until the sun is well up.', go: '/mathurat', k: 'link', pri: 35 } : { id: 'zikir', title: 'Read evening Al-Ma\'thurat', sub: 'Best read after Asar. It takes about 10 minutes.', why: 'Evening zikir is read after Asar until Maghrib.', go: '/mathurat', k: 'link', pri: 35 });
  if (hr >= 20 && !(c.tas && c.tas.day === todayK && c.tas.total > 0)) add({ id: 'tasbih', title: 'A few minutes of tasbih tonight', sub: 'You have not counted any zikir today.', why: 'Counted from your Tasbih screen. It resets every day.', go: '/tasbih', k: 'insight', pri: 30 });
  // Planner
  const tasks = (c.pl && c.pl.tasks) || [], events = (c.pl && c.pl.events) || [];
  const over = tasks.filter((t) => t.status !== 'done' && t.due && t.due < todayK);
  if (over.length) add({ id: 'overdue', title: over.length + (over.length === 1 ? ' task is overdue' : ' tasks are overdue'), sub: over.slice(0, 2).map((t) => t.name).join(', ') + (over.length > 2 ? ' and more' : ''), why: 'These tasks have a due date before today and are not marked done.', go: '/planner', k: 'goal', pri: 85 });
  const dueToday = tasks.filter((t) => t.status !== 'done' && t.due === todayK);
  if (dueToday.length) add({ id: 'duetoday', title: dueToday.length + (dueToday.length === 1 ? ' task is due today' : ' tasks are due today'), sub: dueToday.slice(0, 2).map((t) => t.name).join(', '), why: 'Due today and not marked done yet.', go: '/planner', k: 'goal', pri: 78 });
  const soon = events.filter((e) => !e.done && e.date && daysTo(e.date) >= 0 && daysTo(e.date) <= 2).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (soon.length) { const d = daysTo(soon[0].date); add({ id: 'event', title: soon[0].name + (d === 0 ? ' is today' : d === 1 ? ' is tomorrow' : ' is in 2 days'), sub: soon.length > 1 ? 'And ' + (soon.length - 1) + ' more coming up.' : 'Open Daily Planner for details.', why: 'Shows events in the next 2 days that are not marked done.', go: '/planner', k: 'week', pri: 82 }); }
  // Finance
  const mk = todayK.slice(0, 7), pk = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
  const sm = spends(c).filter((x) => (x.date || '').slice(0, 7) === mk), sp = spends(c).filter((x) => (x.date || '').slice(0, 7) === pk && Number((x.date || '').slice(8, 10)) <= now.getDate()); // last month only up to the same day, so a part month is never set against a whole one
  const tm = sm.reduce((a, b) => a + (b.amt || 0), 0), tp = sp.reduce((a, b) => a + (b.amt || 0), 0);
  if (sm.length >= 3) {
    const cat: Record<string, number> = {}; sm.forEach((x) => { const k = x.cat || 'Other'; cat[k] = (cat[k] || 0) + (x.amt || 0); });
    const top = Object.keys(cat).sort((a, b) => cat[b] - cat[a])[0];
    add({ id: 'topcat', title: top + ' is your biggest spending', sub: rmf(cat[top]) + ' this month, ' + Math.round((cat[top] / tm) * 100) + '% of what you spent.', why: 'Based on the spending you added in My Finance this month.', go: '/finance', k: 'goal', pri: 50 });
  }
  if (tp > 0 && tm > 0 && now.getDate() >= 7) { const d = Math.round(((tm - tp) / tp) * 100); if (Math.abs(d) >= 10) add({ id: 'mom', title: 'Spending is ' + (d > 0 ? 'up ' : 'down ') + Math.abs(d) + '% on last month', sub: rmf(tm) + ' so far, against ' + rmf(tp) + ' by the same day last month.', why: 'Compares this month so far with last month up to the same day.', go: '/finance', k: 'goal', pri: d > 0 ? 66 : 38 }); }
  const dm = now.getDate(); let nsd = 0; for (let o = -(dm - 1); o <= -1; o++) if (spendOn(c, o) === 0) nsd++;
  if (dm >= 7 && sm.length >= 1 && nsd >= 3) add({ id: 'nospend', title: nsd + ' no-spend days this month', sub: 'Keep it going. Small gaps in spending add up.', why: 'Counts days this month before today with nothing added in My Finance.', go: '/finance', k: 'badge', pri: 32 });
  {
    const inc = incomeOf(c);
    if (inc > 0) {
      const L = calcLeft({ ym: mk, income: inc, commit: commitFor(c.debts, mk), spends: allSpends(c) as any });
      if (L.left > 0 && L.daysLeft > 0) add({ id: 'allow', title: 'About ' + rmf(L.allowance) + ' a day left to spend', sub: rmf(L.left) + ' left this month after commitments and savings, for ' + L.daysLeft + ' days.', why: 'The same Money Left figure you see in My Finance: income minus commitments, spending and money put into savings goals.', go: '/finance', k: 'goal', pri: 52 });
      else if (L.left <= 0) add({ id: 'over', title: 'You are over budget this month', sub: 'Commitments, spending and savings add up to ' + rmf(-L.left) + ' more than your income.', why: 'The same Money Left figure you see in My Finance.', go: '/finance', k: 'goal', pri: 88 });
      if (L.isCur && L.projLeft < 0 && L.left > 0) add({ id: 'pace', title: 'At this pace you will run short', sub: 'Your usual daily spending would leave you about ' + rmf(-L.projLeft) + ' short by month end.', why: 'Projection from your regular daily spending, leaving out bills and big one-off buys.', go: '/finance', k: 'goal', pri: 70 });
      // Category limits
      const lim = (c.fin && c.fin.limits) || {};
      Object.keys(lim).forEach((k2) => {
        if (!(lim[k2] > 0)) return; const t = sm.filter((x) => (x.cat || 'Other') === k2).reduce((a, b) => a + (b.amt || 0), 0); const r = t / lim[k2];
        if (r > 1) add({ id: 'lim-' + k2, title: k2 + ' is over its limit', sub: rmf(t) + ' spent against a limit of ' + rmf(lim[k2]) + '.', why: 'Compares this month\'s ' + k2 + ' spending with the limit you set in My Finance.', go: '/finance', k: 'goal', pri: 72 });
        else if (r >= 0.8) add({ id: 'lim-' + k2, title: k2 + ' is at ' + Math.round(r * 100) + '% of its limit', sub: rmf(lim[k2] - t) + ' left before you reach ' + rmf(lim[k2]) + '.', why: 'Compares this month\'s ' + k2 + ' spending with the limit you set in My Finance.', go: '/finance', k: 'goal', pri: 60 });
      });
    }
  }
  // Savings goals
  {
    const goals = (c.sav && c.sav.goals) || []; const all = allSpends(c) as any;
    const savedThisMonth = all.filter((x: any) => x.cat === 'Savings' && (x.date || '').slice(0, 7) === mk).reduce((a: number, b: any) => a + (b.amt || 0), 0);
    goals.forEach((g) => {
      const sv = goalSaved(g, all, c.debts); const pct = g.target > 0 ? Math.round((sv / g.target) * 100) : 0;
      if (g.target > 0 && sv >= g.target) add({ id: 'goal-done-' + g.id, title: g.name + ' is fully saved', sub: rmf(sv) + ' saved. You reached your target.', why: 'Counted from the savings goal you set.', go: '/savings', k: 'badge', pri: 45 });
      else if (g.target > 0 && pct >= 75) add({ id: 'goal-near-' + g.id, title: g.name + ' is ' + pct + '% saved', sub: rmf(g.target - sv) + ' to go. Almost there.', why: 'Counted from the savings goal you set.', go: '/savings', k: 'goal', pri: 44 });
      else { const pm = perMonth(g, sv); if (pm) add({ id: 'goal-pm-' + g.id, title: 'Save about ' + rmf(pm) + ' a month for ' + g.name, sub: rmf(g.target - sv) + ' to go by ' + niceYm(g.due) + '.', why: 'Remaining amount spread over the months until your target date.', go: '/savings', k: 'goal', pri: 40 }); }
    });
    if (goals.length > 0 && savedThisMonth <= 0 && now.getDate() >= 10) add({ id: 'goal-none', title: 'Nothing saved to your goals this month', sub: 'Even a small amount keeps ' + (goals[0].name) + ' moving.', why: 'No Savings entries or linked commitments were found for this month.', go: '/savings', k: 'goal', pri: 42 });
  }
  // Debts
  const dym = ymOf(now);
  ((c.debts && c.debts.debts) || []).filter((x) => isActive(x, dym) && !((x.paid || {})[dym] > 0)).forEach((x) => {
    const dd = dueDay(x, now.getFullYear(), now.getMonth()) - now.getDate();
    if (dd < 0) add({ id: 'debt-' + x.id, title: x.name + ' is ' + -dd + (dd === -1 ? ' day' : ' days') + ' overdue', sub: rmf(amountDue(x, dym)) + ' is still unpaid this month.', why: 'The due day has passed and this month is not ticked as paid in My Finance.', go: '/finance', k: 'goal', pri: 92 });
    else if (dd <= 3) add({ id: 'debt-' + x.id, title: x.name + (dd === 0 ? ' is due today' : dd === 1 ? ' is due tomorrow' : ' is due in ' + dd + ' days'), sub: rmf(amountDue(x, dym)) + '. Tick it off in My Finance once paid.', why: 'Based on the due day you saved for this debt.', go: '/finance', k: 'goal', pri: 89 });
  });
  // Commitments
  {
    const ds = debtSummary(c.debts), inc = incomeOf(c);
    const dmonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    if (ds.commit > 0 && inc > 0) {
      const share = Math.round(((ds.commit + ds.food) / inc) * 100), free = inc - ds.commit - ds.food;
      if (free < 0 && !L_has('over')) add({ id: 'cm-over', title: 'Commitments are higher than your income', sub: rmf(-free) + ' short this month after bills and food.', why: 'Income minus all monthly commitments and your food amount is below zero.', go: '/finance', k: 'goal', pri: 87 });
      else {
        if (share >= 60) add({ id: 'cm-share', title: 'Commitments take ' + share + '% of your income', sub: 'Little room is left for surprises. Try to clear the smallest debt first.', why: 'A common guide is to keep fixed payments below about half of take-home pay.', go: '/finance', k: 'goal', pri: 64 });
        if (free > 50 && !L_has('allow')) add({ id: 'cm-free', title: rmf(free) + ' is free this month', sub: ds.debts.length ? 'Put half of it toward ' + ds.debts.slice().sort((a, b) => remaining(a) - remaining(b))[0].name + ' or into savings.' : 'Consider moving some of it into savings.', why: 'Income minus bills, debts and food. Paying extra early shortens how long a debt lasts and cuts interest.', go: '/finance', k: 'goal', pri: 46 });
      }
    }
    if (ds.debts.length >= 2) {
      const sm = ds.debts.slice().sort((a, b) => remaining(a) - remaining(b))[0];
      add({ id: 'cm-snow', title: 'Clear ' + sm.name + ' first', sub: rmf(remaining(sm)) + ' left, about ' + yearsMonths(monthsLeft(sm)) + '. Then add its ' + rmf(sm.monthly) + ' to the next debt.', why: 'Paying off the smallest balance first frees up monthly cash sooner and keeps you motivated. This is often called the snowball method.', go: '/finance', k: 'badge', pri: 48 });
    }
    if (ds.debts.length === 1) {
      const big = ds.debts.slice().sort((a, b) => remaining(b) - remaining(a))[0];
      const extra = Math.max(20, Math.round((big.monthly * 0.2) / 10) * 10); const was = monthsLeft(big), now2 = Math.ceil(remaining(big) / (big.monthly + extra));
      if (was - now2 >= 1) add({ id: 'cm-extra', title: 'Pay ' + cs() + extra + ' extra on ' + big.name, sub: 'You would finish ' + (was - now2) + (was - now2 === 1 ? ' month' : ' months') + ' sooner.', why: 'Works out how long the balance lasts at ' + rmf(big.monthly + extra) + ' a month instead of ' + rmf(big.monthly) + '. Extra payments often save interest too.', go: '/finance', k: 'goal', pri: 47 });
    }
    if (ds.debts.length >= 1) {
      add({ id: 'cm-free-date', title: 'Debt-free by ' + payoffLabel(ds.worst, ds.unpaid.every((x) => x.fixed) || ds.debts.every((x) => (x.paid || {})[ds.ym] > 0)), sub: 'About ' + yearsMonths(ds.worst) + ' to go, ' + rmf(ds.totalLeft) + ' remaining.', why: 'Based on your balances and monthly payments if you keep paying every month.', go: '/finance', k: 'badge', pri: 24 });
    }
    if (ds.unpaid.length > 0 && dmonth - now.getDate() <= 5) add({ id: 'cm-left', title: ds.unpaid.length + (ds.unpaid.length === 1 ? ' payment is' : ' payments are') + ' not ticked yet', sub: rmf(ds.toPay) + ' with ' + (dmonth - now.getDate()) + (dmonth - now.getDate() === 1 ? ' day' : ' days') + ' left this month.', why: 'Tick each payment in My Finance once paid so your balances stay right.', go: '/finance', k: 'goal', pri: 70 });
    const lastD = new Date(now.getFullYear(), now.getMonth() - 1, 1), lastYm = ymOf(lastD);
    const ms = ds.list.filter((x) => x.since <= lastYm && !((x.paid || {})[lastYm] > 0) && (x.fixed || remaining(x) > 0));
    if (ms.length) add({ id: 'cm-miss', title: ms.length + (ms.length === 1 ? ' payment' : ' payments') + ' not ticked last month', sub: ms.map((x) => x.name).slice(0, 3).join(', ') + '. Mark them paid to keep balances right.', why: 'Debt balances only go down when a month is ticked as paid.', go: '/finance', k: 'goal', pri: 56 });
  }
  // My Accounts and Subscriptions
  if (!week && c.acc && c.acc.accs.length) {
    const sp = allSpends(c) as any[]; const feeds = { debts: ((c.debts && c.debts.debts) || []) as any, incomes: incomeFeed((c.fin as any).inc || {}, (c.fin as any).incAcc) };
    const neg = c.acc.accs.filter((a) => !isLiab(a) && balanceOf(a, c.acc as AccData, sp, feeds) < 0);
    if (neg.length) add({ id: 'acc-neg', title: neg.length === 1 ? neg[0].name + ' is below zero' : neg.length + ' accounts are below zero', sub: neg.slice(0, 2).map((a) => a.name + ' ' + rmf(balanceOf(a, c.acc as AccData, sp, feeds))).join(', ') + '. Add money or move some in so it matches your real balance.', why: 'Worked out from the start balance and what you added in My Accounts. If it does not match your bank, set the balance in the account.', go: '/accounts', k: 'goal', pri: 66 });
  }
  if (!week && c.acc && c.acc.accs.length) {
    const sp2 = allSpends(c) as any[]; const feeds2 = { debts: ((c.debts && c.debts.debts) || []) as any, incomes: incomeFeed((c.fin as any).inc || {}, (c.fin as any).incAcc) };
    const ad = c.acc as AccData;
    const low = ad.accs.filter((a) => !isLiab(a) && keepOf(a) > 0).map((a) => ({ a, b: balanceOf(a, ad, sp2, feeds2) })).filter((x) => x.b >= 0 && x.b < keepOf(x.a));
    if (low.length) add({ id: 'acc-keep', title: low.length === 1 ? low[0].a.name + ' is below its minimum' : low.length + ' accounts are below their minimum', sub: low.slice(0, 2).map((x) => x.a.name + ' has ' + rmf(x.b) + ', minimum ' + rmf(keepOf(x.a))).join('. ') + '. Your bank may charge a fee, so try not to spend from it.', why: 'Compares each balance in My Accounts with the minimum you set for that account.', go: '/accounts', k: 'bills', pri: 66 });
    const assets = ad.accs.filter((a) => !isLiab(a)).reduce((t, a) => t + balanceOf(a, ad, sp2, feeds2), 0);
    const can = Math.max(0, assets - reservedTotal(ad));
    const mlx = calcLeft({ ym: ymOf(now), income: incomeOf(c), commit: commitFor(c.debts, ymOf(now)), spends: sp2 as any });
    if (mlx.income > 0 && mlx.left > 0 && mlx.left > can + 0.005) add({ id: 'acc-left', title: 'Left is more than you can really spend', sub: 'Money Left says ' + rmf(mlx.left) + ', but you can spend ' + rmf(can) + ' from your accounts. Part of it may be income you have not received yet.', why: 'Compares Left in Money Left with the money in My Accounts after the minimums.', go: '/finance', k: 'bills', pri: 64 });
  }
  if (!week && c.subs) {
    const inc0 = incomeOf(c); const sm = subMonthly(c.subs.subs);
    if (inc0 > 0 && sm > 0 && sm / inc0 >= 0.1) add({ id: 'sub-share', title: 'Subscriptions take ' + Math.round((sm / inc0) * 100) + '% of your income', sub: rmf(sm) + ' a month out of ' + rmf(inc0) + '. Cancel the ones you no longer use.', why: 'Your active subscriptions in a month against the income you entered for this month.', go: '/subscriptions', k: 'bills', pri: 50 });
    const soon = c.subs.subs.filter(subLive).map((s) => ({ s, d: dueOf(s, todayK) })).filter((x) => x.d.days >= 0 && x.d.days <= 3).sort((a, b) => a.d.days - b.d.days);
    if (soon.length) { const x = soon[0]; add({ id: 'sub-soon', title: x.s.name + (x.s.trial ? ' trial ends ' : ' is charged ') + (x.d.days === 0 ? 'today' : x.d.days === 1 ? 'tomorrow' : 'in ' + x.d.days + ' days'), sub: rmf(subNum(x.s.price)) + (soon.length > 1 ? '. ' + (soon.length - 1) + ' more due soon.' : '. Cancel it first if you no longer use it.'), why: 'Based on the next date in your Subscriptions list.', go: '/subscriptions', k: 'goal', pri: x.s.trial ? 72 : 58 }); }
  }
  // Free after payments: the same check as the card in My Accounts, for the bills still to pay this month.
  if (!week && c.acc && c.acc.accs.length) {
    const ad = c.acc as AccData; const sp3 = allSpends(c) as any[]; const feeds3 = { debts: ((c.debts && c.debts.debts) || []) as any, incomes: incomeFeed((c.fin as any).inc || {}, (c.fin as any).incAcc) };
    const live = ad.accs.filter((a) => !isLiab(a)); const assets = live.reduce((t, a) => t + balanceOf(a, ad, sp3, feeds3), 0);
    const fa = freeAfterBills(assets - reservedTotal(ad), c.debts, now, live.map((a) => ({ id: a.id, name: a.name, avail: Math.round((balanceOf(a, ad, sp3, feeds3) - keepOf(a)) * 100) / 100, keep: keepOf(a), warn: Math.max(0, (a as any).warn || 0) })), c.fSubs !== 0);
    const below = new Set(live.filter((a) => keepOf(a) > 0 && balanceOf(a, ad, sp3, feeds3) < keepOf(a)).map((a) => a.id)); const accShort = fa.accShort.filter((a) => !below.has(a.id));
    const nm = (xs: { name: string }[]) => xs.length === 1 ? xs[0].name : xs.length === 2 ? xs[0].name + ' and ' + xs[1].name : xs.length + ' accounts';
    if (fa.short) add({ id: 'fa-short', title: 'Not enough for this month\'s bills', sub: 'Your accounts are short by ' + rmf(-fa.result) + ' for the payments still to come. Move money in before the due dates.', why: 'The same check as Free after payments in My Accounts: what you can spend now, minus the commitments, fixed bills' + (c.fSubs !== 0 ? ' and subscriptions' : '') + ' not paid yet this month.', go: '/accounts', k: 'bills', pri: 87 });
    else if (accShort.length) add({ id: 'fa-acc', title: 'Not enough in ' + nm(accShort) + ' for its bills', sub: accShort.slice(0, 2).map((a) => a.name + ' is short by ' + rmf(a.short)).join('. ') + '. Move money in before the due dates.', why: 'Counts only bills linked to that account, against its money after the minimum you keep.', go: '/accounts', k: 'bills', pri: 84 });
    else if (fa.accTight.length) add({ id: 'fa-tight', title: 'Getting tight in ' + nm(fa.accTight), sub: fa.accTight.slice(0, 2).map((a) => a.name + ' will have ' + rmf(a.left) + ' left after its bills').join('. ') + ', below the amount you set.', why: 'You set "Warn me when less than" for this account. The money left after its bills is below it.', go: '/accounts', k: 'bills', pri: 62 });
  }
  // My Documents: papers that end soon (locked papers are left out so their names stay private)
  if (!week && c.docs && c.docs.docs) {
    const ending = c.docs.docs.filter((x) => !x.lock).map((x) => ({ x, n: docStatus(x).n })).filter((y) => y.n != null && (y.n as number) <= 30 && (y.n as number) >= -60).sort((a, b) => (a.n as number) - (b.n as number));
    if (ending.length) { const f = ending[0], n = f.n as number; add({ id: 'doc-end', title: f.x.title + (n < 0 ? ' ended ' + -n + (n === -1 ? ' day ago' : ' days ago') : n === 0 ? ' ends today' : ' ends in ' + n + (n === 1 ? ' day' : ' days')), sub: ending.length > 1 ? (ending.length - 1) + ' more ' + (ending.length === 2 ? 'paper ends' : 'papers end') + ' within 30 days. Renew early to avoid a rush.' : 'Renew it early to avoid a rush.', why: 'Based on the expiry dates saved in My Documents.', go: '/documents', k: 'badge', pri: n <= 7 ? 83 : 63 }); }
  }
  // Personal Collection: warranties that end soon
  if (!week && c.col && c.col.items) {
    const wr = c.col.items.map((x) => ({ x, b: warrantyBar(x, now) })).filter((y) => y.b && y.b.left >= 0 && y.b.left <= 30).sort((a, b) => (a.b as any).left - (b.b as any).left);
    if (wr.length) { const f = wr[0], n = (f.b as any).left as number; add({ id: 'war-end', title: f.x.name + ' warranty ' + (n === 0 ? 'ends today' : 'ends in ' + n + (n === 1 ? ' day' : ' days')), sub: 'Check it for faults now, while repairs are still free.' + (wr.length > 1 ? ' ' + (wr.length - 1) + ' more ending soon.' : ''), why: 'Based on the warranty date saved in Personal Collection.', go: '/collection', k: 'badge', pri: 54 }); }
  }
  // Pulse (from the watch or typed in Habit & Health)
  if (!week) {
    const hv = ((c.hd.heart || []).filter((x) => x.bpm && x.d >= tk(-2)).map((x) => x.bpm as number));
    if (hv.length >= 3 && Math.min(...hv) >= 100) add({ id: 'hrhigh', title: 'Your pulse has stayed high', sub: 'Every reading in the last 2 days was ' + Math.min(...hv) + ' bpm or more. If you feel unwell, see a doctor.', why: 'Counted from the pulse readings in Habit & Health. It is only a guide, not medical advice.', go: '/habit', k: 'energy', pri: 70 });
  }
  // Record
  const vs = Object.entries((c.rec && c.rec.data) || {});
  let hadOdo = false, anyReading = false;
  vs.forEach(([name, v]) => {
    const r = (v.readings || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const f = (v.fuel || []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const latest = Math.max(0, ...r.map((x) => x.odo), ...f.map((x) => x.odo));
    if (r.length) { anyReading = true; if ((r[r.length - 1].date || '').slice(0, 7) === mk) hadOdo = true; }
    partsOf(v).forEach((p) => { if (latest > 0 && p.life > 0) { const left = p.life - Math.max(0, latest - p.odo); if (left <= 500) add({ id: 'part-' + name + p.name, title: p.name + (left <= 0 ? ' is due for a change' : ' due in about ' + Math.round(left).toLocaleString() + ' km'), sub: name + ' · lasts about ' + p.life.toLocaleString() + ' km.', why: 'From the last change and your latest odometer in My Record.', go: '/vehicle', k: 'insight', pri: left <= 0 ? 86 : 72 }); } });
    ((v as any).tasks || []).forEach((t: any) => { if (!t || !t.name || t.kind === 'part' && t.km > 0 && t.odo != null && !t.days) return; const oe = odoEstimate(v); const s = taskState(t, oe.odo, oe.est); if (s.level < 1) return; const st0 = s.text.split(' · ')[0]; add({ id: 'task-' + name + t.id, title: t.name + ': ' + st0.toLowerCase(), sub: name + (t.kind === 'part' ? ' · replace a part' : ' · repeat job') + '. Tap to mark it done in My Record.', why: 'From your last ' + (t.kind === 'part' ? 'change' : 'time done') + ' and the interval you set in Maintenance tasks.', go: '/vehicle', k: 'goal', pri: s.level === 2 ? 64 : 46 }); });
    const rn = v.renew || {}; ([['roadtax', 'Road tax'], ['insurance', 'Insurance'], ['licence', 'Driving licence']] as [keyof typeof rn, string][]).forEach(([k, lab]) => { const s = rn[k]; if (s) { const d = daysTo(s); if (d <= 30) add({ id: 'ren-' + name + k, title: lab + (d < 0 ? ' expired ' + -d + (d === -1 ? ' day ago' : ' days ago') : d === 0 ? ' expires today' : ' expires in ' + d + (d === 1 ? ' day' : ' days')), sub: name + ' · renew before it lapses.', why: 'Based on the expiry date saved in My Record.', go: '/vehicle', k: 'badge', pri: d <= 7 ? 90 : 74 }); } });
    if (f.length >= 3) {
      const span = f[f.length - 1].odo - f[0].odo; const cost = f.slice(0, -1).reduce((a, b) => a + (b.amt || 0), 0);
      if (span > 50 && cost > 0) add({ id: 'cpk-' + name, title: 'Fuel costs about ' + rmf(cost / span) + ' a km', sub: name + ' · from your last ' + f.length + ' fill-ups.', why: 'Money spent on fuel divided by the distance between your first and last fill-up.', go: '/vehicle', k: 'insight', pri: 28 });
    }
  });
  if (vs.length && anyReading && !hadOdo && dm >= 25) add({ id: 'odo', title: 'Add this month\'s odometer reading', sub: 'Keep your mileage and suggestions in My Record up to date.', why: 'No reading has been saved yet this month.', go: '/vehicle', k: 'insight', pri: 44 });
  else if (vs.length && !anyReading) add({ id: 'odo0', title: 'Add your first odometer reading', sub: 'My Record can then track mileage and service needs.', why: 'No odometer reading is saved yet.', go: '/vehicle', k: 'insight', pri: 26 });

  // ---- Smarter suggestions: they look ahead or join two modules, and only show when there is enough data to be fair ----
  const sp9 = allSpends(c) as any[];
  const inDays = (dt: string, from: number, to: number) => dt >= tk(from) && dt <= tk(to);
  // 1. When an account will run low at your usual pace, before its next bill
  if (!week && c.acc && c.acc.accs.length && modOn('finance')) {
    const ad = c.acc as AccData; const feeds9 = { debts: ((c.debts && c.debts.debts) || []) as any, incomes: incomeFeed((c.fin as any).inc || {}, (c.fin as any).incAcc) };
    let best: Tip | null = null;
    ad.accs.filter((a) => !isLiab(a)).forEach((a) => {
      const mine = sp9.filter((x) => x.acc === a.id && x.cat !== 'Savings' && inDays(x.date || '', -30, -1)); if (mine.length < 5) return;
      const daily = mine.reduce((t, x) => t + (x.amt || 0), 0) / 30; if (!(daily > 0)) return;
      const room = balanceOf(a, ad, sp9, feeds9) - keepOf(a); if (room <= 0) return;
      const ym9 = ymOf(now); const next = ((c.debts && c.debts.debts) || []).filter((x) => x.acc === a.id && isActive(x, ym9) && !((x.paid || {})[ym9] > 0) && dueDay(x, now.getFullYear(), now.getMonth()) > now.getDate()).map((x) => ({ x, day: dueDay(x, now.getFullYear(), now.getMonth()), amt: amountDue(x, ym9) })).sort((p, q) => p.day - q.day)[0];
      const lowIn = Math.floor(room / daily); const lowD = dateOf(lowIn);
      if (next) { const gap = next.day - now.getDate(); if (room - daily * gap < next.amt) { const t: Tip = { id: 'run-' + a.id, title: 'At this pace ' + a.name + ' runs low around ' + dayMon(lowIn < gap ? lowD : dateOf(gap)), sub: 'Before ' + next.x.name + ' (' + rmf(next.amt) + ') on ' + dayMon(dateOf(gap)) + '. Spend a little less from it or move money in.', why: 'You spend about ' + rmf(daily) + ' a day from ' + a.name + ' (last 30 days). It has ' + rmf(room) + ' to spend after its minimum.', go: '/accounts', k: 'bills', pri: 80 }; if (!best || t.pri > best.pri) best = t; } }
      else if (lowIn <= 7) { const t: Tip = { id: 'run-' + a.id, title: 'At this pace ' + a.name + ' runs low around ' + dayMon(lowD), sub: 'About ' + lowIn + (lowIn === 1 ? ' day' : ' days') + ' of your usual spending is left in it.', why: 'You spend about ' + rmf(daily) + ' a day from ' + a.name + ' (last 30 days). It has ' + rmf(room) + ' to spend after its minimum.', go: '/accounts', k: 'bills', pri: 68 }; if (!best) best = t; }
    });
    if (best) add(best);
  }
  // 2. A spend far above your usual for that category (last 3 days)
  if (!week) {
    let odd: { x: any; m: number } | null = null;
    sp9.filter((x) => x.cat && x.cat !== 'Savings' && x.cat !== 'Bills' && inDays(x.date || '', -2, 0) && (x.amt || 0) >= 50).forEach((x) => {
      const prev = sp9.filter((y) => y.cat === x.cat && y !== x && inDays(y.date || '', -90, -3)).map((y) => y.amt || 0).sort((p, q) => p - q); if (prev.length < 5) return;
      const med = prev[Math.floor(prev.length / 2)]; if (med > 0 && x.amt >= med * 3 && (!odd || x.amt / med > odd.x.amt / odd.m)) odd = { x, m: med };
    });
    if (odd) { const o = odd as { x: any; m: number }; add({ id: 'odd-' + (o.x.id || o.x.date), title: rmf(o.x.amt) + ' on ' + o.x.cat + ' is about ' + Math.round(o.x.amt / o.m) + ' times your usual', sub: (o.x.name ? o.x.name + '. ' : '') + 'If it was planned, all good. If not, it is worth a look.', why: 'Your usual ' + o.x.cat + ' spend is about ' + rmf(o.m) + ' (the middle of your last 90 days).', go: '/finance', k: 'goal', pri: 61 }); }
  }
  // 3. Sleep and spending: only when the pattern holds over enough days
  {
    const short: number[] = [], ok: number[] = [];
    for (let o = -60; o <= -1; o++) { const sl = getDay(c.hd, o).sleep; if (!(sl > 0)) continue; (sl < 6 ? short : ok).push(spendOn(c, o)); }
    if (short.length >= 4 && ok.length >= 4) { const a1 = short.reduce((t, v) => t + v, 0) / short.length, a2 = ok.reduce((t, v) => t + v, 0) / ok.length;
      if (a2 > 0 && a1 >= a2 * 1.25 && a1 - a2 >= 5) add({ id: 'sleepspend', title: 'On days you sleep under 6 hours, you spend about ' + Math.round((a1 / a2 - 1) * 100) + '% more', sub: rmf(a1) + ' a day against ' + rmf(a2) + ' after a good night. Tired days may lead to more takeaways and quick buys.', why: 'From ' + short.length + ' short nights and ' + ok.length + ' longer nights in the last 60 days, with the spending you logged on those days. A pattern, not a rule.', go: '/habit', k: 'insight', pri: 46 }); }
  }
  // 4. Many bills close together this month
  if (!week && c.acc) {
    const fb = freeAfterBills(0, c.debts, now, [], c.fSubs !== 0).bills.filter((b) => b.date >= tk(0));
    let bw: { from: string; to: string; sum: number; n: number } | null = null;
    fb.forEach((b, i) => { const end = keyOfDate(new Date(new Date(b.date + 'T00:00:00').getTime() + 3 * 864e5)); const inW = fb.filter((x) => x.date >= b.date && x.date <= end); const sum = inW.reduce((t, x) => t + x.amount, 0); if (inW.length >= 3 && (!bw || sum > bw.sum)) bw = { from: b.date, to: inW[inW.length - 1].date, sum, n: inW.length }; });
    if (bw) { const w = bw as { from: string; to: string; sum: number; n: number }; const tot = fb.reduce((t, x) => t + x.amount, 0); if (w.sum >= tot * 0.4) { const f = new Date(w.from + 'T00:00:00'), t2 = new Date(w.to + 'T00:00:00'); add({ id: 'bunch', title: rmf(w.sum) + ' of bills fall between ' + f.getDate() + ' and ' + dayMon(t2), sub: w.n + ' payments in a few days. Keep that money aside before then.', why: 'Counted from your unpaid commitments, fixed bills' + (c.fSubs !== 0 ? ' and subscriptions' : '') + ' this month.', go: '/finance', k: 'bills', pri: 57 }); } }
  }
  // 5. Savings goals that will finish after their date at your real pace
  {
    const goals = (c.sav && c.sav.goals) || [];
    goals.forEach((g) => {
      const sv = goalSaved(g, sp9, c.debts); if (!(g.target > sv) || !/^\d{4}-\d{2}-\d{2}$/.test(g.due || '')) return;
      const recent = goalLines(g, sp9, c.debts).filter((l) => l.src !== 'start' && inDays(l.date || '', -90, 0)).reduce((t, l) => t + l.amt, 0); const rate = recent / 3; if (!(rate > 0)) return;
      const months = Math.ceil((g.target - sv) / rate); const fin = new Date(now.getFullYear(), now.getMonth() + months, 1); const due = new Date(g.due + 'T00:00:00');
      const late = (fin.getFullYear() - due.getFullYear()) * 12 + fin.getMonth() - due.getMonth();
      if (late >= 1) { for (let i = L.length - 1; i >= 0; i--) if (L[i].id === 'goal-pm-' + g.id) L.splice(i, 1);
        add({ id: 'goal-late-' + g.id, title: 'At your pace, ' + g.name + ' is reached in ' + MON3[fin.getMonth()] + ' ' + fin.getFullYear(), sub: late + (late === 1 ? ' month' : ' months') + ' after your date. ' + (perMonth(g, sv) ? 'Saving about ' + rmf(perMonth(g, sv) as number) + ' a month keeps it on time.' : 'Saving a little more each month helps.'), why: 'You saved about ' + rmf(rate) + ' a month for it over the last 3 months.', go: '/savings', k: 'goal', pri: 50 }); }
    });
  }
  // 6. Two or more subscriptions doing the same job
  if (!week && c.subs) {
    const grp: Record<string, any[]> = {}; c.subs.subs.filter(subLive).forEach((x) => { if (x.cat && x.cat !== 'other') (grp[x.cat] = grp[x.cat] || []).push(x); });
    const k6 = Object.keys(grp).filter((k) => grp[k].length >= 2).sort((a, b) => grp[b].length - grp[a].length)[0];
    if (k6) { const xs = grp[k6]; const lab = ({ video: 'video', music: 'music', ai: 'AI', cloud: 'cloud storage', games: 'game' } as any)[k6] || k6; add({ id: 'sub-dup-' + k6, title: 'You pay for ' + xs.length + ' ' + lab + ' services', sub: xs.slice(0, 3).map((x) => x.name).join(', ') + '. Keep the one you use most and save the rest.', why: 'They are all in the ' + lab + ' group of your Subscriptions.', go: '/subscriptions', k: 'bills', pri: 48 }); }
  }
  // 7. Fuel use getting worse than usual
  Object.entries((c.rec && c.rec.data) || {}).forEach(([name, v]) => {
    const f = (v.fuel || []).filter((x) => x.odo > 0 && x.liters > 0).slice().sort((a, b) => a.odo - b.odo); if (f.length < 6) return;
    const kpl: number[] = []; for (let i = 1; i < f.length; i++) { const r = (f[i].odo - f[i - 1].odo) / f[i].liters; if (r > 1 && r < 120) kpl.push(r); }
    if (kpl.length < 5) return; const lastTwo = (kpl[kpl.length - 1] + kpl[kpl.length - 2]) / 2; const before = kpl.slice(0, -2).sort((a, b) => a - b); const usual = before[Math.floor(before.length / 2)];
    if (usual > 0 && lastTwo <= usual * 0.85) add({ id: 'fuel-' + name, title: name + ' uses about ' + Math.round((1 - lastTwo / usual) * 100) + '% more fuel than usual', sub: 'Check tyre pressure, the chain or a coming service.', why: 'Your last 2 fill-ups gave about ' + (Math.round(lastTwo * 10) / 10) + ' km a litre, against ' + (Math.round(usual * 10) / 10) + ' usual. Worked out from the odometer and litres in My Vehicle.', go: '/vehicle', k: 'insight', pri: 57 });
  });
  // 8. Passport with less than 6 months left (many countries ask for it)
  if (!week && c.docs && c.docs.docs) {
    const ps = c.docs.docs.filter((x) => !x.lock && /passport/i.test((x.type || '') + ' ' + (x.kind || '') + ' ' + (x.cat || ''))).map((x) => ({ x, n: docStatus(x).n })).filter((y) => y.n != null && (y.n as number) > 30 && (y.n as number) <= 183).sort((a, b) => (a.n as number) - (b.n as number))[0];
    if (ps) { const e = new Date((ps.x.expiry || '') + 'T00:00:00'); add({ id: 'pass6', title: ps.x.title + ' has under 6 months left', sub: 'It ends on ' + dayMon(e) + ' ' + e.getFullYear() + '. Many countries need 6 months left to let you in, so renew before you travel.', why: 'Based on the expiry date in My Documents. Check the rules of the country you plan to visit.', go: '/documents', k: 'badge', pri: 52 }); }
  }
  // Savings goals: keep only the first 2 "save about … a month" tips so many goals do not fill the list.
  { let k = 0; for (let i = 0; i < L.length; i++) if (L[i].id.indexOf('goal-pm-') === 0 && ++k > 2) { L.splice(i, 1); i--; } }
  const today = tk(0);
  return L.filter((t) => tipMods(t.id).every((m) => modOn(m))).filter((t) => !(c.off && c.off[t.id] && c.off[t.id] >= today)).sort((a, b) => b.pri - a.pri);
}
// The kind of a tip, so all of one kind (for example every savings goal) are learnt together.
const tipBase = (id: string) => (id.indexOf('-') > 0 ? id.slice(0, id.indexOf('-') + 1) : id);
/** How long the next Hide lasts: 7 days, or 30 days once you have hidden this kind of tip twice before (it is not useful to you). */
export const hideDays = (c: Core, id: string) => (Number((c.off || {})['#n:' + tipBase(id)] || 0) >= 2 ? 30 : 7);
export const hideTip = (c: Core, id: string) => { const n = Number((c.off || {})['#n:' + tipBase(id)] || 0); const days = n >= 2 ? 30 : 7; c.setOff({ ...(c.off || {}), [id]: keyOfDate(dateOf(days)), ['#n:' + tipBase(id)]: String(days === 30 ? 0 : n + 1) }); };

export function records(c: Core) {
  const k0 = (o: number) => keyOfDate(dateOf(o));
  let bs = 0, bsd = '', bw = 0, bwd = '', bsc = 0, bscd = '';
  for (let o = -120; o <= 0; o++) {
    const x = getDay(c.hd, o); const k = tk(o);
    if (x.steps > bs) { bs = x.steps; bsd = k; }
    if (x.cups > bw) { bw = x.cups; bwd = k; }
    if (hasData(c, o)) { const p = dayPct(c, o); if (p > bsc) { bsc = p; bscd = k; } }
  }
  let br = 0, brd = ''; for (let o = -120; o <= 0; o++) { const m = relaxMins(getDay(c.hd, o)); if (m > br) { br = m; brd = k0(o); } }
  return { streak: bestStreakAll(c.hd), steps: bs, stepsDate: bsd, water: bw, waterDate: bwd, score: bsc, scoreDate: bscd, relax: br, relaxDate: brd, relaxStreak: relaxStreak(c.hd) };
}

// Which modules a tip needs. A tip is shown only when all of them are on.
export const tipMods = (id: string): Mod[] => {
  if (id === 'hspend') return ['habit', 'finance'];
  if (id === 'doc-end' || id === 'pass6') return ['documents'];
  if (id === 'sleepspend') return ['habit', 'finance'];
  if (id === 'war-end') return ['record'];
  if (id === 'ramwater' || id === 'ramsleep') return ['habit', 'islamic'];
  if (/^(fast|fastnext)$/.test(id)) return ['islamic'];
  const cat = tipCat(id);
  return [cat === 'Health' ? 'habit' : cat === 'Faith' ? 'islamic' : cat === 'Tasks' ? 'planner' : cat === 'Vehicle' ? 'record' : 'finance'];
};
export const tipCat = (id: string): string => {
  if (/^(water|steps|sleeplog|sleeplow|mood|wlog|debt|ramwater|ramsleep|hspend|relax|relaxlow|relaxmore|relaxweek|energystreak|energylow|cyrest|cysoon|cylate|hrhigh)$/.test(id)) return 'Health';
  if (/^(fast|fastnext|kahfi|zikir|tasbih|ramtoday|qadha|ramsoon|sunat|ramgap)$/.test(id)) return 'Faith';
  if (/^(overdue|duetoday|event)$/.test(id)) return 'Tasks';
  if (/^(part-|task-|ren-|cpk-|odo|fuel-)/.test(id)) return 'Vehicle';
  if (/^(doc-end|war-end|pass6)$/.test(id)) return 'Records';
  return 'Money';
};
