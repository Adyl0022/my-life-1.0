import type { HData, HDay, Hab } from './habit';
import type { Fin, Pl, Veh } from './insights';
import type { DebtData } from './debts';
import type { PuasaData } from './fasting';
import { goalLines, type SavData } from './savings';
import { linesOf, isLiab, groupOf, type AccData, type Feeds } from './accounts';

// "Your month": a plain look back at one calendar month, worked out on this phone from what the person logged. No AI and nothing is sent anywhere.
// Pure code on purpose (no screens, no storage), so it is easy to test. Hidden modules are left out. Wording is a personal record, not medical or financial advice.

export type MIn = {
  hd: HData; fin: Fin; pl: Pl; rec: { data: Record<string, Veh> }; debts: DebtData; puasa: PuasaData; sav: SavData;
  cg: number; goal: number; rm: (n: number) => string; today: Date;
  on: { habit: boolean; finance: boolean; planner: boolean; islamic: boolean; record: boolean; documents?: boolean };
  // Other modules. Left out (or empty) = that part of the report is simply not shown.
  acc?: AccData; feeds?: Feeds;
  docs?: { docs: { expiry?: string; at?: number }[] }; col?: { items: unknown[]; loans: { done?: boolean }[] };
  subs?: { subs: { price: string; cycle: string; status?: string }[] }; notes?: { notes: { u?: number }[] };
  // Tax Records: relief receipts in a month and the totals for that year, worked out by the Tax Records code. Null = nothing to show.
  tax?: (y: number, m0: number) => MTax | null;
  // false = the person has no Pro subscription (Play edition): parts that are Pro features elsewhere in the app (the patterns we noticed) are left out of the summary and the PDF. Left out or true = everything is shown.
  pro?: boolean;
};
export type MRow = { l: string; v: string; d?: number | null; good?: boolean };
export type MTax = { year: string; monthN: number; monthAmt: number; total: number; counted: number; lines: { k: string; total: number; limit?: number }[] };
export type MSec = { k: 'health' | 'habits' | 'money' | 'tasks' | 'faith' | 'vehicle' | 'documents' | 'accounts' | 'tax'; title: string; c: string; pct?: number; rows: MRow[] };
export type MTile = { l: string; v: string; u?: string; d?: number | null; good?: boolean };
export type MCat = { l: string; v: string; p: number };
export type MAward = { e: string; t: string; s: string };
export type MDayCard = { d: string; p: number; line: string };
export type MWeek = { l: string; p: number; spent: number };
export type MTrend = { l: string; s: number | null };
export type MGoalCheck = { text: string; got: string; done: boolean };
export type MBudget = { l: string; spent: number; limit: number; p: number };
export type MDebt = { l: string; paid: number; left: number; p: number };
export type MAcc = { l: string; g: string; liab: boolean; now: number; prev: number | null };
/** Where you stood at the end of this month and of the month before. `prev` is null when there was nothing to compare with. */
export type MPos = { nowLabel: string; prevLabel: string; rows: { l: string; now: number; prev: number | null; liab?: boolean }[]; accs: MAcc[] };
export type MSave = { l: string; saved: number; target: number; p: number; added: number };
type GoalM = 'sleep' | 'steps' | 'water' | 'spend' | 'bills' | 'save' | 'log' | 'tasks';
type Goal = { text: string; m: GoalM; t: number };
export type MSum = {
  ym: string; label: string; name: string; partial: boolean; daysIn: number; upto: number; logged: number;
  hasData: boolean; score: number | null; headline: string; story: string;
  /** One value per day of the month: 0-100 for a day with something logged, -1 for an empty day. Used for the small picture on the Dashboard card. */
  daily: number[];
  stats: { l: string; v: string }[]; sections: MSec[];
  wins: string[]; improve: string[]; advice: string[]; focus: string[];
  /** Extras for the report page. */
  prevScore: number | null; prevName: string; tiles: MTile[]; best: MDayCard | null; worst: MDayCard | null; weeks: MWeek[]; cats: MCat[]; awards: MAward[]; trend: MTrend[];
  money: { income: number; spent: number; bills: number; kept: number; over: number } | null;
  /** Did you reach the goals the report of the month before set? Null when there were none. `final` is false while the month is still running. */
  goalCheck: { final: boolean; items: MGoalCheck[] } | null;
  patterns: string[]; budgets: MBudget[]; debtList: MDebt[]; savings: MSave[]; position: MPos | null;
};

/** The colour of the life score ring: green when strong, amber when steady, red when low. `pdf` colours are a little deeper so they read well on white paper. */
export const scoreTone = (score: number, pdf = false): { a: string; b: string } => score >= 80 ? (pdf ? { a: '#17b26a', b: '#4cd699' } : { a: '#34d399', b: '#5ee7b5' }) : score >= 60 ? (pdf ? { a: '#f59e0b', b: '#f8c25c' } : { a: '#ffc46b', b: '#f5a524' }) : (pdf ? { a: '#e5484d', b: '#f27a7f' } : { a: '#ff8fab', b: '#ff5d6c' });

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MOODN = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const pad = (n: number) => String(n).padStart(2, '0');
export const ymKey = (y: number, m0: number) => y + '-' + pad(m0 + 1);
const keyOf = (y: number, m0: number, d: number) => ymKey(y, m0) + '-' + pad(d);
const BLANK: HDay = { mood: -1, cups: 0, sleep: 0, steps: 0 };
const r1 = (n: number) => Math.round(n * 10) / 10;
const num = (n: any) => (typeof n === 'number' && isFinite(n) ? n : 0);
const avg = (a: number[]) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));
const pctChange = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);

type Raw = ReturnType<typeof calc>;

function calc(i: MIn, y: number, m0: number) {
  const daysIn = new Date(y, m0 + 1, 0).getDate();
  const t = i.today;
  const partial = t.getFullYear() === y && t.getMonth() === m0;
  const upto = partial ? t.getDate() : daysIn;
  const ym = ymKey(y, m0);
  const day = (d: number): HDay => ({ ...BLANK, ...((i.hd.days || {})[keyOf(y, m0, d)] || {}) });

  // Health habits
  const daily: number[] = [];
  const spendDay: Record<string, boolean> = {};
  ((i.fin && i.fin.spends) || []).forEach((x) => { if (typeof x.date === 'string' && x.date.slice(0, 7) === ymKey(y, m0)) spendDay[x.date] = true; });
  const stepsL: number[] = [], waterL: number[] = [], sleepL: number[] = [], moodL: number[] = [], pcts: number[] = [];
  let stepDays = 0, waterDays = 0, sleepOk = 0, logged = 0, run = 0, streak = 0, relax = 0, goodMood = 0, lowMood = 0;
  let best = { d: 0, p: -1 }, worst = { d: 0, p: 101 }, maxSteps = { d: 0, v: 0 }, maxCups = { d: 0, v: 0 };
  for (let d = 1; d <= upto; d++) {
    const x = day(d);
    const any = x.cups > 0 || x.sleep > 0 || x.steps > 0;
    if (!any) daily.push(spendDay[keyOf(y, m0, d)] ? 45 : -1);
    if (any) {
      logged++;
      const p = Math.round(((Math.min(x.cups / i.cg, 1)) + Math.min(x.sleep / 7, 1) + Math.min(x.steps / i.goal, 1)) / 3 * 100);
      daily.push(p); pcts.push(p); if (p > best.p) best = { d, p }; if (p < worst.p) worst = { d, p };
      if (p >= 70) { run++; streak = Math.max(streak, run); } else run = 0;
    } else run = 0;
    if (x.steps > maxSteps.v) maxSteps = { d, v: x.steps }; if (x.cups > maxCups.v) maxCups = { d, v: x.cups };
    if (x.steps > 0) { stepsL.push(x.steps); if (x.steps >= i.goal) stepDays++; }
    if (x.cups > 0) { waterL.push(x.cups); if (x.cups >= i.cg) waterDays++; }
    if (x.sleep > 0) { sleepL.push(x.sleep); if (x.sleep >= 7) sleepOk++; }
    if (x.mood >= 0) { moodL.push(x.mood); if (x.mood >= 3) goodMood++; if (x.mood <= 1) lowMood++; }
    relax += ((x.rl || []) as any[]).reduce((s, r) => s + num(r && r.s), 0) / 60;
  }

  // Money (savings put into goals are not spending)
  const all = ((i.fin && i.fin.spends) || []).filter((s) => typeof s.date === 'string' && s.date.slice(0, 7) === ym && s.date.slice(8, 10) <= pad(upto));
  const spendL = all.filter((s) => s.cat !== 'Savings');
  const spent = spendL.reduce((a, s) => a + num(s.amt), 0);
  const saved = all.filter((s) => s.cat === 'Savings').reduce((a, s) => a + num(s.amt), 0);
  const income = Object.values((i.fin && i.fin.inc && i.fin.inc[ym]) || {}).reduce((a: number, b: any) => a + num(b), 0) as number;
  const byCat: Record<string, number> = {}; const byDay: Record<string, number> = {};
  spendL.forEach((s) => { const c = s.cat || 'Other'; byCat[c] = (byCat[c] || 0) + num(s.amt); byDay[s.date] = (byDay[s.date] || 0) + num(s.amt); });
  const cats = Object.keys(byCat).map((k) => [k, byCat[k]] as [string, number]).sort((a, b) => b[1] - a[1]);
  const spendDays = Object.keys(byDay).length;
  const topDay = Object.keys(byDay).map((k) => ({ d: +k.slice(8, 10), a: byDay[k] })).sort((a, b) => b.a - a.a)[0] || null;

  // Commitments (bills, loans) paid this month
  let cPaid = 0, cDue = 0, cCount = 0, cDone = 0;
  ((i.debts && i.debts.debts) || []).forEach((x: any) => {
    const paidBefore = Object.keys(x.paid || {}).filter((k) => k < ym).reduce((a, k) => a + num(x.paid[k]), 0);
    const live = (x.since || '') <= ym && (x.fixed || num(x.paid && x.paid[ym]) > 0 || num(x.bal) - paidBefore > 0.005);
    if (!live) return;
    cCount++; const p = num(x.paid && x.paid[ym]); cPaid += p; cDue += p > 0 ? p : x.fixed ? num(x.monthly) : Math.min(num(x.monthly), Math.max(0, num(x.bal) - paidBefore));
    if (p > 0) cDone++;
  });

  // Tasks and events
  const tasks = ((i.pl && i.pl.tasks) || []).filter((x) => x.due && x.due.slice(0, 7) === ym && +x.due.slice(8, 10) <= upto);
  const tasksDone = tasks.filter((x) => x.status === 'done').length;
  const events = ((i.pl && i.pl.events) || []).filter((x) => x.date && x.date.slice(0, 7) === ym && +x.date.slice(8, 10) <= upto);
  const eventsDone = events.filter((x) => x.done).length;

  // Notes written this month
  const notes = ((i.notes && i.notes.notes) || []).filter((n) => { const t = num(n && n.u); if (!t) return false; const d = new Date(t); return d.getFullYear() === y && d.getMonth() === m0 && d.getDate() <= upto; }).length;

  // Subscriptions that still charge (paused and cancelled ones are left out), as a cost per month
  const perMonth = (x: { price: string; cycle: string }) => { const p = num(parseFloat(String(x.price).replace(/[^0-9.]/g, ''))); return x.cycle === 'year' ? p / 12 : x.cycle === 'half' ? p / 6 : x.cycle === 'quarter' ? p / 3 : x.cycle === 'week' ? (p * 52) / 12 : p; };
  const liveSubs = ((i.subs && i.subs.subs) || []).filter((x) => !x.status || x.status === 'active');
  const subsCost = liveSubs.reduce((a, x) => a + perMonth(x), 0);

  // Papers: how they stood at the end of the month (or today, while the month is still running)
  const endD = new Date(y, m0, upto, 23, 59, 59); const endK = keyOf(y, m0, upto); const soonK = (() => { const e = new Date(endD.getTime() + 60 * 86400000); return keyOf(e.getFullYear(), e.getMonth(), e.getDate()); })();
  const dl = ((i.docs && i.docs.docs) || []);
  const dated = dl.filter((d) => typeof d.expiry === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d.expiry));
  const dExpired = dated.filter((d) => (d.expiry as string).slice(0, 10) < endK).length;
  const dSoon = dated.filter((d) => { const e = (d.expiry as string).slice(0, 10); return e >= endK && e <= soonK; }).length;
  const dAdded = dl.filter((d) => { const t = num(d.at); if (!t) return false; const x = new Date(t); return x.getFullYear() === y && x.getMonth() === m0 && x.getDate() <= upto; }).length;
  const things = (i.col && i.col.items ? i.col.items.length : 0); const openLoans = ((i.col && i.col.loans) || []).filter((l) => !l.done).length;

  // Fasting (the days the person ticked)
  const fast = { r: 0, s: 0, q: 0 } as Record<string, number>;
  Object.keys((i.puasa && i.puasa.days) || {}).forEach((k) => { if (k.slice(0, 7) === ym) { const v = (i.puasa.days as any)[k]; if (v === 'r' || v === 's' || v === 'q') fast[v]++; } });

  // Vehicle: distance from odometer readings and fuel stops in the month
  let km = 0, fuel = 0, litres = 0;
  Object.keys((i.rec && i.rec.data) || {}).forEach((vk) => {
    const v = i.rec.data[vk] || {};
    const odos: number[] = [];
    (v.readings || []).forEach((r) => { if (r.date && r.date.slice(0, 7) === ym && num(r.odo) > 0) odos.push(r.odo); });
    (v.fuel || []).forEach((f) => { if (f.date && f.date.slice(0, 7) === ym) { fuel += num(f.amt); litres += num(f.liters); if (num(f.odo) > 0) odos.push(f.odo); } });
    if (odos.length >= 2) km += Math.max(...odos) - Math.min(...odos);
  });

  // My Habits: the days each habit was planned for in the month (from the day it was made) and how many were ticked
  const habL: { n: string; pl: number; dn: number }[] = [];
  ((i.hd && i.hd.habits) || []).forEach((h: Hab) => {
    const made = /^\d{12,}$/.test(String(h.id)) ? new Date(+h.id) : null; const madeK = made ? keyOf(made.getFullYear(), made.getMonth(), made.getDate()) : '';
    let pl = 0, dn = 0;
    for (let d = 1; d <= upto; d++) {
      const k = keyOf(y, m0, d); if (madeK && k < madeK) continue;
      const w = new Date(y, m0, d).getDay(); if (h.dw && h.dw.length && h.dw.indexOf(w) < 0) continue;
      pl++; if ((h.dn || []).indexOf(k) >= 0) dn++;
    }
    if (pl > 0) habL.push({ n: h.n || 'Habit', pl, dn });
  });
  const habPl = habL.reduce((a, x) => a + x.pl, 0), habDn = habL.reduce((a, x) => a + x.dn, 0);
  // Workouts logged in the month
  const wkL = ((i.hd && i.hd.wk) || []).filter((w) => typeof w.d === 'string' && w.d.slice(0, 7) === ym && +w.d.slice(8, 10) <= upto && num(w.m) > 0);
  const wkMin = wkL.reduce((a, w) => a + num(w.m), 0); const wkDays = new Set(wkL.map((w) => w.d)).size;
  const wkBy: Record<string, number> = {}; wkL.forEach((w) => { const k = w.k || 'Other'; wkBy[k] = (wkBy[k] || 0) + num(w.m); });
  const wkTop = Object.keys(wkBy).sort((a, b) => wkBy[b] - wkBy[a])[0] || '';

  return {
    ym, y, m0, daysIn, upto, partial, logged, daily, habL, habPl, habDn, wkN: wkL.length, wkMin, wkDays, wkTop,
    steps: { avg: avg(stepsL), days: stepDays, n: stepsL.length }, water: { avg: avg(waterL), days: waterDays, n: waterL.length },
    sleep: { avg: avg(sleepL), ok: sleepOk, n: sleepL.length }, mood: { avg: avg(moodL), n: moodL.length, good: goodMood, low: lowMood },
    healthPct: Math.round(avg(pcts)), streak, relax: Math.round(relax), best, worst, maxSteps, maxCups, byDay, dayAt: day,
    income, spent, saved, cats, spendDays, topDay, noSpend: spendDays > 0 ? upto - spendDays : 0, perDay: upto > 0 ? spent / upto : 0,
    cPaid, cDue, cCount, cDone, notes, subsN: liveSubs.length, subsCost, docsN: dl.length, dDated: dated.length, dExpired, dSoon, dAdded, things, openLoans, tasks: tasks.length, tasksDone, events: events.length, eventsDone, fast, km, fuel, litres,
  };
}

// Goals for the next month, written so they can be checked later against what really happened.
function goalsOf(i: MIn, c: Raw, p: Raw, full: boolean): Goal[] {
  const out: Goal[] = []; const H = i.on.habit && c.logged >= 3, F = i.on.finance && (c.spent > 0 || c.income > 0 || c.cDue > 0), P = i.on.planner && c.tasks + c.events > 0;
  if (H && c.sleep.n && c.sleep.avg < 7) { const n = Math.min(20, Math.max(10, c.sleep.ok + 5)); out.push({ m: 'sleep', t: n, text: 'Sleep at least 7 h on ' + n + ' nights.' }); }
  if (H && c.steps.n && c.steps.avg < i.goal) { const n = Math.round(Math.min(i.goal, c.steps.avg * 1.1) / 100) * 100; out.push({ m: 'steps', t: n, text: 'Raise your daily steps to ' + n.toLocaleString() + ' on average.' }); }
  if (H && c.water.n && c.water.days < c.upto * 0.6) { const n = Math.min(c.daysIn, c.water.days + 5); out.push({ m: 'water', t: n, text: 'Reach your water goal on ' + n + ' days.' }); }
  if (H && c.logged < c.upto * 0.5) { const n = Math.min(c.daysIn, c.logged + 7); out.push({ m: 'log', t: n, text: 'Log your habits on at least ' + n + ' days.' }); }
  if (F && c.spent > 0) { const t = Math.round((full && p.spent > 0 ? Math.min(c.spent, p.spent) * 0.95 : c.spent * 0.95) / 10) * 10; out.push({ m: 'spend', t, text: 'Keep spending under ' + i.rm(t) + '.' }); }
  if (F && c.cCount > 0 && c.cDone < c.cCount) out.push({ m: 'bills', t: 1, text: 'Pay every bill and loan on time.' });
  if (F && c.income > 0 && c.saved === 0) out.push({ m: 'save', t: 1, text: 'Put something into savings on payday.' });
  if (P && c.tasks + c.events - c.tasksDone - c.eventsDone >= 3) { const n = Math.min(c.tasks + c.events, c.tasksDone + c.eventsDone + 3); out.push({ m: 'tasks', t: n, text: 'Finish at least ' + n + ' planned tasks.' }); }
  return out;
}
function checkGoal(g: Goal, c: Raw, rm: (n: number) => string): MGoalCheck {
  switch (g.m) {
    case 'sleep': return { text: g.text, got: c.sleep.ok + (c.sleep.ok === 1 ? ' night' : ' nights'), done: c.sleep.ok >= g.t };
    case 'steps': return { text: g.text, got: Math.round(c.steps.avg).toLocaleString() + ' a day', done: c.steps.avg >= g.t };
    case 'water': return { text: g.text, got: c.water.days + (c.water.days === 1 ? ' day' : ' days'), done: c.water.days >= g.t };
    case 'log': return { text: g.text, got: c.logged + (c.logged === 1 ? ' day' : ' days'), done: c.logged >= g.t };
    case 'spend': return { text: g.text, got: rm(c.spent), done: c.spent <= g.t };
    case 'bills': return { text: g.text, got: c.cDone + ' of ' + c.cCount + ' paid', done: c.cCount > 0 && c.cDone === c.cCount };
    case 'save': return { text: g.text, got: c.saved > 0 ? rm(c.saved) + ' saved' : 'nothing saved', done: c.saved > 0 };
    default: return { text: g.text, got: c.tasksDone + c.eventsDone + ' done', done: c.tasksDone + c.eventsDone >= g.t };
  }
}
// Plain links between things you logged. They show a pattern, not a cause, so they only appear when there are enough days.
const WD = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
function patternsOf(i: MIn, c: Raw, y: number, m0: number): string[] {
  const out: string[] = []; const days = Array.from({ length: c.upto }, (_, k) => ({ d: k + 1, x: c.dayAt(k + 1) }));
  const pctMood = (a: typeof days) => Math.round((a.filter((z) => z.x.mood >= 3).length / a.length) * 100);
  const A = days.filter((z) => z.x.sleep >= 7 && z.x.mood >= 0), B = days.filter((z) => z.x.sleep > 0 && z.x.sleep < 7 && z.x.mood >= 0);
  if (A.length >= 4 && B.length >= 4 && pctMood(A) - pctMood(B) >= 20) out.push('Mood was Good or Great on ' + pctMood(A) + '% of the days you slept 7 h or more, against ' + pctMood(B) + '% after shorter nights.');
  const S1 = days.filter((z) => z.x.steps >= i.goal && z.x.mood >= 0), S2 = days.filter((z) => z.x.steps > 0 && z.x.steps < i.goal && z.x.mood >= 0);
  if (S1.length >= 4 && S2.length >= 4 && pctMood(S1) - pctMood(S2) >= 20) out.push('Mood was Good or Great on ' + pctMood(S1) + '% of the days you reached your step goal, against ' + pctMood(S2) + '% on other days.');
  const sp = (d: number) => c.byDay[keyOf(y, m0, d)] || 0;
  const low = days.filter((z) => z.x.mood >= 0 && z.x.mood <= 1), rest = days.filter((z) => z.x.mood >= 2);
  if (c.spendDays >= 7 && low.length >= 3 && rest.length >= 3) { const a = avg(low.map((z) => sp(z.d))), b = avg(rest.map((z) => sp(z.d))); if (b > 0 && a >= b * 1.3) out.push('On days your mood was Low you spent ' + i.rm(a) + ' on average, against ' + i.rm(b) + ' on other days.'); }
  if (c.spendDays >= 10) {
    const tot: number[] = [0, 0, 0, 0, 0, 0, 0], cnt: number[] = [0, 0, 0, 0, 0, 0, 0];
    days.forEach((z) => { const w = new Date(y, m0, z.d).getDay(); tot[w] += sp(z.d); cnt[w]++; });
    const av = tot.map((t, w) => (cnt[w] ? t / cnt[w] : 0)); const all = avg(av.filter((_, w) => cnt[w] > 0)); const top = av.indexOf(Math.max(...av));
    if (all > 0 && av[top] >= all * 1.5) out.push('You spent the most on ' + WD[top] + ', about ' + i.rm(av[top]) + ' a day on average.');
  }
  if (c.logged >= 12) {
    const g: number[][] = [[], [], [], [], [], [], []]; days.forEach((z) => { const v = c.daily[z.d - 1]; if (v >= 0 && v !== 45) g[new Date(y, m0, z.d).getDay()].push(v); });
    const av = g.map((a) => (a.length >= 3 ? avg(a) : -1)); const ok = av.map((v, w) => [v, w]).filter((q) => q[0] >= 0).sort((a, b) => b[0] - a[0]);
    if (ok.length >= 4 && ok[0][0] - ok[ok.length - 1][0] >= 15) out.push('Your habits were strongest on ' + WD[ok[0][1]] + ' and weakest on ' + WD[ok[ok.length - 1][1]] + '.');
  }
  return out.slice(0, 3);
}

const MON_OF = (y: number, m0: number) => MONTHS[m0] + ' ' + y;

export function buildMonth(i: MIn, y: number, m0: number, deep = true): MSum {
  const c = calc(i, y, m0);
  const py = m0 === 0 ? y - 1 : y, pm = m0 === 0 ? 11 : m0 - 1;
  const p = calc(i, py, pm);
  const rm = i.rm; const H = i.on.habit, F = i.on.finance, P = i.on.planner, I = i.on.islamic, R = i.on.record;
  const full = !c.partial; // totals are only compared with the month before when this month is complete
  const sections: MSec[] = []; const wins: string[] = []; const improve: string[] = []; const advice: string[] = []; const focus: string[] = [];
  const parts: number[] = []; const stats: { l: string; v: string }[] = [];
  const hasH = H && c.logged >= 3, hasM = F && (c.spent > 0 || c.income > 0 || c.cDue > 0), hasT = P && c.tasks + c.events + c.notes > 0;
  const hasF = I && c.fast.r + c.fast.s + c.fast.q > 0, hasV = R && (c.km > 0 || c.fuel > 0);
  const sub = (x: number, a: number) => (a > 0 ? Math.round(x / a * 100) : 0);

  // ----- Health -----
  if (hasH) {
    const rows: MRow[] = [];
    rows.push({ l: 'Days you logged', v: c.logged + ' of ' + c.upto });
    if (c.steps.n) rows.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString(), d: p.steps.n ? pctChange(c.steps.avg, p.steps.avg) : null, good: c.steps.avg >= p.steps.avg });
    if (c.steps.n) rows.push({ l: 'Step goal reached', v: c.steps.days + (c.steps.days === 1 ? ' day' : ' days') });
    if (c.water.n) rows.push({ l: 'Water goal reached', v: c.water.days + (c.water.days === 1 ? ' day' : ' days') });
    if (c.sleep.n) rows.push({ l: 'Average sleep per night', v: r1(c.sleep.avg) + ' h', d: p.sleep.n ? pctChange(c.sleep.avg, p.sleep.avg) : null, good: c.sleep.avg >= p.sleep.avg });
    if (c.mood.n) rows.push({ l: 'Mood on most days', v: MOODN[clamp(Math.round(c.mood.avg), 0, 4)] });
    if (c.streak >= 2) rows.push({ l: 'Longest good streak', v: c.streak + ' days' });
    if (c.relax > 0) rows.push({ l: 'Relax time', v: c.relax + ' min' });
    sections.push({ k: 'health', title: 'Body and habits', c: '#34d399', pct: c.healthPct, rows });
    parts.push(c.healthPct);
    if (c.steps.n) stats.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString() });
    // wins
    if (c.steps.days >= 10) wins.push('You reached your step goal on ' + c.steps.days + ' days.');
    if (c.water.days >= 10) wins.push('You drank enough water on ' + c.water.days + ' days.');
    if (c.sleep.n >= 7 && c.sleep.avg >= 7) wins.push('You slept ' + r1(c.sleep.avg) + ' h a night on average, right in a healthy range.');
    if (c.streak >= 5) wins.push('You kept a good streak going for ' + c.streak + ' days in a row.');
    if (c.mood.n >= 7 && c.mood.good / c.mood.n >= 0.6) wins.push('Your mood was Good or Great on most of the days you rated.');
    if (c.relax >= 60) wins.push('You gave yourself ' + c.relax + ' minutes of relax time.');
    if (p.steps.n && c.steps.n && full && c.steps.avg > p.steps.avg * 1.1) wins.push('You walked ' + pctChange(c.steps.avg, p.steps.avg) + '% more each day than the month before.');
    // improve and advice
    if (c.sleep.n >= 5 && c.sleep.avg < 7) { improve.push('Your sleep averaged ' + r1(c.sleep.avg) + ' h, a little under 7 h.'); advice.push('Try going to bed 20 minutes earlier for a week, then add another 20. Small steps stick better than a big change.'); }
    if (c.steps.n >= 5 && c.steps.avg < i.goal * 0.7) { improve.push('Steps averaged ' + Math.round(c.steps.avg).toLocaleString() + ' a day, under your goal of ' + i.goal.toLocaleString() + '.'); advice.push('A short walk after a meal adds up fast. Ten minutes is around 1,000 steps.'); }
    if (c.water.n >= 5 && c.water.days < c.water.n / 2) { improve.push('You reached your water goal on only ' + c.water.days + ' of ' + c.water.n + ' days you logged water.'); advice.push('Keep a bottle where you work and finish one glass as soon as you wake up.'); }
    if (c.mood.n >= 7 && c.mood.low / c.mood.n >= 0.4) { improve.push('Mood was Low on ' + c.mood.low + ' days.'); advice.push('Look at the days your mood was best. What did you do that day: sleep, walk, time with people? Do a bit more of that. If low days keep coming, talking to someone you trust or a health professional can help.'); }
    if (c.logged < c.upto * 0.5) { improve.push('You logged habits on only ' + c.logged + ' of ' + c.upto + ' days.'); advice.push('Log at the same moment each day, for example when you brush your teeth at night. It takes under a minute and makes this summary far more accurate.'); }
    // focus
  }

  // ----- Money -----
  if (hasM) {
    const rows: MRow[] = [];
    if (c.income > 0) rows.push({ l: 'Income', v: rm(c.income) });
    if (c.spent > 0 || c.income > 0) rows.push({ l: 'Spent', v: rm(c.spent), d: full && p.spent > 0 ? pctChange(c.spent, p.spent) : null, good: c.spent <= p.spent });
    if (c.cDue > 0) rows.push({ l: 'Bills and loans', v: rm(c.cDue) });
    if (c.saved > 0) rows.push({ l: 'Put into savings', v: rm(c.saved) });
    if (c.income > 0 && (c.spent > 0 || c.cDue > 0)) { const left = c.income - c.cDue - c.spent - c.saved; rows.push({ l: left >= 0 ? 'Left over' : 'Over income by', v: rm(Math.abs(left)) }); }
    if (c.spent > 0) rows.push({ l: 'Average a day', v: rm(c.perDay) });
    if (c.topDay && c.spent > 0) rows.push({ l: 'Biggest day', v: c.topDay.d + ' ' + MONTHS[m0].slice(0, 3) + ' · ' + rm(c.topDay.a) });
    if (c.noSpend >= 3) rows.push({ l: 'Days with no spending', v: String(c.noSpend) });
    if (c.cCount > 0) rows.push({ l: 'Bills and loans paid', v: c.cDone + ' of ' + c.cCount });
    if (c.subsN > 0) rows.push({ l: 'Active subscriptions', v: c.subsN + ' · ' + rm(c.subsCost) + ' a month' });
    let mp = 0;
    if (c.income > 0 && c.spent > 0) { const rate = (c.income - c.cDue - c.spent) / c.income; mp = rate >= 0.2 ? 100 : rate >= 0.1 ? 85 : rate >= 0 ? 65 : 30; }
    if (c.cCount > 0) { const cp = Math.round((c.cDone / c.cCount) * 100); mp = mp > 0 ? Math.round((mp + cp) / 2) : cp; }
    sections.push({ k: 'money', title: 'Money', c: '#ffc46b', pct: mp > 0 ? mp : undefined, rows });
    if (mp > 0) parts.push(mp);
    if (c.spent > 0) stats.push({ l: 'Spent', v: rm(c.spent) });
    if (c.income > 0 && c.income > c.spent + c.cDue && c.spent > 0) { const rate = Math.round(((c.income - c.cDue - c.spent) / c.income) * 100); if (rate >= 20) wins.push('You kept ' + rate + '% of your income. Saving 20% or more is a strong habit.'); else if (rate >= 5) wins.push('You spent less than you earned and kept ' + rate + '% of your income.'); }
    if (c.saved > 0) wins.push('You put ' + rm(c.saved) + ' into your savings goals.');
    if (c.cCount > 0 && c.cDone === c.cCount) wins.push('Every bill and loan was paid this month.');
    if (c.noSpend >= 5) wins.push('You had ' + c.noSpend + ' days with no spending.');
    if (full && p.spent > 0 && c.spent > 0 && c.spent < p.spent * 0.9) wins.push('You spent ' + Math.abs(pctChange(c.spent, p.spent) as number) + '% less than the month before.');
    if (c.income > 0 && c.spent > c.income) { improve.push('You spent ' + rm(c.spent - c.income) + ' more than you earned.'); advice.push('Look at your biggest category first, since that is where a small cut saves the most. Pay bills first, then set a daily amount for everything else.'); }
    if (full && p.spent > 0 && c.spent > p.spent * 1.2) { improve.push('Spending was up ' + pctChange(c.spent, p.spent) + '% on the month before.'); advice.push('Check the biggest day and the top category. One large purchase can explain most of a jump.'); }
    if (c.cats.length && c.spent > 0 && c.cats[0][1] / c.spent >= 0.4 && c.cats.length > 1) { improve.push(c.cats[0][0] + ' took ' + sub(c.cats[0][1], c.spent) + '% of your spending.'); advice.push('When one category is this big, a small change there beats cutting many small things.'); }
    if (c.cCount > 0 && c.cDone < c.cCount) { improve.push(c.cCount - c.cDone + (c.cCount - c.cDone === 1 ? ' bill or loan was' : ' bills or loans were') + ' not marked paid.'); advice.push('Set a reminder two days before each due date so nothing is missed or paid late.'); }
    if (c.income > 0 && c.saved === 0 && c.income > c.spent) advice.push('You had money left over. Moving even a small part to a savings goal on payday keeps it from being spent.');
  }

  // ----- My Habits and workouts -----
  if (H && (c.habPl > 0 || c.wkN > 0)) {
    const rows: MRow[] = [];
    const hp = c.habPl > 0 ? Math.round((c.habDn / c.habPl) * 100) : undefined;
    if (c.habPl > 0) rows.push({ l: 'Habits ticked', v: c.habDn + ' of ' + c.habPl + ' planned days', d: full && p.habPl > 0 ? pctChange(c.habDn / c.habPl, p.habDn / p.habPl) : null, good: c.habPl > 0 && p.habPl > 0 ? c.habDn / c.habPl >= p.habDn / p.habPl : true });
    const kept = c.habL.filter((x) => x.pl >= 3).map((x) => ({ n: x.n, r: x.dn / x.pl })).sort((a, b) => b.r - a.r);
    if (kept.length) rows.push({ l: 'Best kept habit', v: kept[0].n + ' · ' + Math.round(kept[0].r * 100) + '%' });
    if (kept.length > 1 && kept[kept.length - 1].r < 0.5) rows.push({ l: 'Hardest to keep', v: kept[kept.length - 1].n + ' · ' + Math.round(kept[kept.length - 1].r * 100) + '%' });
    if (c.wkN > 0) rows.push({ l: 'Workouts', v: c.wkN + (c.wkN === 1 ? ' session · ' : ' sessions · ') + c.wkMin + ' min', d: full && p.wkMin > 0 ? pctChange(c.wkMin, p.wkMin) : null, good: c.wkMin >= p.wkMin });
    if (c.wkN > 0) rows.push({ l: 'Days you worked out', v: String(c.wkDays) });
    if (c.wkTop && c.wkN > 1) rows.push({ l: 'Most time on', v: c.wkTop });
    sections.push({ k: 'habits', title: 'My habits and workouts', c: '#b794ff', pct: hp, rows });
    if (hp !== undefined) parts.push(hp);
    if (hp !== undefined && c.habPl >= 10 && hp >= 80) wins.push('You kept your own habits on ' + hp + '% of the planned days.');
    if (c.wkMin >= 300) wins.push('You worked out for ' + c.wkMin + ' minutes over ' + c.wkDays + ' days.');
    if (hp !== undefined && c.habPl >= 10 && hp < 50) { improve.push('Your own habits were ticked on ' + hp + '% of the planned days.'); advice.push('Keep one habit you care about most and plan it on fewer days. Doing it every time beats planning it every day.'); }
  }

  // ----- Tasks -----
  if (hasT) {
    const tot = c.tasks + c.events, done = c.tasksDone + c.eventsDone; const tp = tot > 0 ? Math.round((done / tot) * 100) : undefined;
    const rows: MRow[] = [];
    if (c.tasks) rows.push({ l: 'Tasks done', v: c.tasksDone + ' of ' + c.tasks });
    if (c.events) rows.push({ l: 'Events done', v: c.eventsDone + ' of ' + c.events });
    if (c.notes) rows.push({ l: 'Notes written', v: String(c.notes) });
    sections.push({ k: 'tasks', title: 'Planner', c: '#7c9cff', pct: tp, rows });
    if (tp !== undefined) parts.push(tp);
    if (tp !== undefined && tot >= 5 && tp >= 80) wins.push('You finished ' + done + ' of ' + tot + ' tasks and events planned for the month.');
    if (tot - done >= 3) { improve.push(tot - done + ' planned tasks or events were left undone.'); advice.push('Plan fewer things for each day, three at most. Move the rest to another day instead of leaving them overdue.'); }
  }

  // ----- Faith -----
  if (hasF) {
    const rows: MRow[] = [];
    if (c.fast.r) rows.push({ l: 'Ramadan days fasted', v: String(c.fast.r) });
    if (c.fast.s) rows.push({ l: 'Sunnah fasts', v: String(c.fast.s) });
    if (c.fast.q) rows.push({ l: 'Qadha fasts made up', v: String(c.fast.q) });
    sections.push({ k: 'faith', title: 'Faith', c: '#8fe9e2', rows });
    if (c.fast.s >= 4) wins.push('You kept ' + c.fast.s + ' sunnah fasts.');
    if (c.fast.q >= 1) wins.push('You made up ' + c.fast.q + (c.fast.q === 1 ? ' qadha fast.' : ' qadha fasts.'));
    if (c.fast.r >= 20) wins.push('You fasted ' + c.fast.r + ' days of Ramadan.');
  }

  // ----- Vehicle -----
  if (hasV) {
    const rows: MRow[] = [];
    if (c.km > 0) rows.push({ l: 'Distance ridden or driven', v: Math.round(c.km).toLocaleString() + ' km' });
    if (c.fuel > 0) rows.push({ l: 'Fuel spending', v: rm(c.fuel) });
    if (c.fuel > 0 && c.km > 0) rows.push({ l: 'Fuel cost per km', v: rm(c.fuel / c.km) });
    if (c.litres > 0 && c.km > 0) rows.push({ l: 'Distance per litre', v: r1(c.km / c.litres) + ' km' });
    sections.push({ k: 'vehicle', title: 'Vehicle', c: '#ff9f6b', rows });
  }

  // ----- Accounts and debts: where you stood at the end of this month and of the month before -----
  let position: MPos | null = null;
  if (F) {
    const A = i.acc || { accs: [], moves: [], nextId: 1 }; const feeds = i.feeds || {};
    const prevDays = new Date(py, pm + 1, 0).getDate(); const nowK = keyOf(y, m0, c.upto), prevK = keyOf(py, pm, prevDays);
    const spA = ((i.fin && i.fin.spends) || []) as any[];
    const balAt = (a: any, k: string): number | null => { if ((a.since || '') > k) return null; return Math.round((num(a.start) + linesOf(a, A, spA, feeds).filter((l) => (l.date || '') <= k).reduce((t, l) => t + l.delta, 0)) * 100) / 100; };
    const owedAt = (k: string) => ((i.debts && i.debts.debts) || []).reduce((t: number, x: any) => { if (x.fixed || (x.since || '') > k.slice(0, 7)) return t; const paid = Object.keys(x.paid || {}).filter((q) => q <= k.slice(0, 7)).reduce((u, q) => u + num(x.paid[q]), 0); return t + Math.max(0, num(x.bal) - paid); }, 0);
    const savedAt = (k: string) => ((i.sav && i.sav.goals) || []).reduce((t, g) => t + Math.max(0, goalLines(g, ((i.fin && i.fin.spends) || []) as any, i.debts).filter((l) => l.date.slice(0, 7) <= k.slice(0, 7)).reduce((u, l) => u + l.amt, 0)), 0);
    const accs: MAcc[] = A.accs.map((a) => ({ l: a.name || 'Account', g: groupOf(a.g).t, liab: isLiab(a), now: balAt(a, nowK) as number, prev: balAt(a, prevK) })).filter((x) => x.now !== null);
    const sum = (list: MAcc[], key: 'now' | 'prev') => list.reduce((t, x) => t + (x[key] || 0), 0);
    const hadPrev = accs.some((x) => x.prev !== null);
    const assetsL = accs.filter((x) => !x.liab), liabL = accs.filter((x) => x.liab);
    const rows: MPos['rows'] = [];
    if (assetsL.length) rows.push({ l: 'Money in your accounts', now: sum(assetsL, 'now'), prev: hadPrev ? sum(assetsL, 'prev') : null });
    if (liabL.length) rows.push({ l: 'Owed on credit cards and loan accounts', now: sum(liabL, 'now'), prev: hadPrev ? sum(liabL, 'prev') : null, liab: true });
    const dNow = owedAt(nowK), dPrev = owedAt(prevK);
    if (dNow > 0 || dPrev > 0) rows.push({ l: 'Debts and loans left to pay', now: dNow, prev: dPrev, liab: true });
    const sNow = savedAt(nowK), sPrev = savedAt(prevK);
    if (sNow > 0 || sPrev > 0) rows.push({ l: 'Saved towards your goals', now: sNow, prev: sPrev });
    if (rows.length) {
      const sgn = (r: { now: number; prev: number | null; liab?: boolean }, k: 'now' | 'prev') => (r.liab ? -1 : 1) * ((k === 'now' ? r.now : r.prev) || 0);
      const comparable = rows.every((r) => r.prev !== null);
      // Net position counts what you hold and have saved, less what you owe.
      rows.push({ l: 'Net position', now: rows.reduce((t, r) => t + sgn(r, 'now'), 0), prev: comparable ? rows.reduce((t, r) => t + sgn(r, 'prev'), 0) : null });
      position = { nowLabel: c.partial ? 'Today' : 'End of ' + MONTHS[m0], prevLabel: 'End of ' + MONTHS[pm], rows, accs };
      const prow: MRow[] = rows.map((r) => ({ l: r.l, v: rm(r.now), d: r.prev !== null && r.prev > 0 ? pctChange(r.now, r.prev) : null, good: r.liab ? r.now <= (r.prev || 0) : r.now >= (r.prev || 0) }));
      sections.push({ k: 'accounts', title: 'Accounts and debts', c: '#7c9cff', rows: prow });
      const net = rows[rows.length - 1];
      if (net.prev !== null && net.now > net.prev && !c.partial) wins.push('Your net position grew by ' + rm(net.now - net.prev) + ' compared with the end of ' + MONTHS[pm] + '.');
      const dr = rows.find((r) => r.l === 'Debts and loans left to pay');
      if (dr && dr.prev !== null && dr.now < dr.prev) wins.push('You cut what you owe in debts and loans by ' + rm(dr.prev - dr.now) + '.');
      if (net.prev !== null && net.now < net.prev && !c.partial) { improve.push('Your net position fell by ' + rm(net.prev - net.now) + ' compared with the end of ' + MONTHS[pm] + '.'); advice.push('Check My Accounts for the biggest movements this month. If spending or card use caused it, set a limit for that category.'); }
    }
  }

  // ----- Documents and collection -----
  if (i.on.documents !== false && c.docsN > 0) {
    const rows: MRow[] = [{ l: 'Papers kept', v: String(c.docsN) }];
    if (c.dAdded > 0) rows.push({ l: 'Added this month', v: String(c.dAdded) });
    if (c.dDated > 0) rows.push({ l: c.partial ? 'Expired so far' : 'Expired by the end of the month', v: String(c.dExpired) });
    if (c.dSoon > 0) rows.push({ l: 'Expiring within 60 days', v: String(c.dSoon) });
    if (c.things > 0) rows.push({ l: 'Items in your collection', v: String(c.things) });
    if (c.openLoans > 0) rows.push({ l: 'Open loans with people', v: String(c.openLoans) });
    const dp = c.dDated > 0 ? Math.round(((c.dDated - c.dExpired) / c.dDated) * 100) : undefined;
    sections.push({ k: 'documents', title: 'Documents', c: '#56b0ff', pct: dp, rows });
    if (dp !== undefined) parts.push(dp);
    if (c.dDated >= 3 && c.dExpired === 0) wins.push('All ' + c.dDated + ' of your dated papers were still valid.');
    if (c.dAdded >= 3) wins.push('You added ' + c.dAdded + ' papers to My Documents.');
    if (c.dExpired > 0) { improve.push(c.dExpired + (c.dExpired === 1 ? ' paper has' : ' papers have') + ' expired.'); advice.push('Open My Documents, tap the expired paper and follow its renewal guide. Renewing early avoids fines and delays.'); }
    else if (c.dSoon > 0) advice.push(c.dSoon + (c.dSoon === 1 ? ' paper expires' : ' papers expire') + ' within 60 days. A reminder a month ahead leaves time to renew without a rush.');
  }

  // ----- Tax relief (Tax Records) -----
  const tx = i.on.documents !== false && i.tax ? i.tax(y, m0) : null;
  if (tx && (tx.monthN > 0 || tx.counted > 0)) {
    const rows: MRow[] = [];
    rows.push({ l: 'Relief receipts this month', v: tx.monthN > 0 ? tx.monthN + ' · ' + rm(tx.monthAmt) : 'None' });
    if (tx.counted > 0) rows.push({ l: 'Counted for ' + tx.year + ' so far', v: rm(tx.total) });
    tx.lines.slice(0, 4).forEach((x) => rows.push({ l: x.k, v: x.limit ? rm(x.total) + ' of ' + rm(x.limit) : rm(x.total) }));
    sections.push({ k: 'tax', title: 'Tax relief', c: '#f5a524', rows });
    if (tx.monthN >= 3) wins.push('You kept ' + tx.monthN + ' relief receipts in Tax Records.');
    const over = tx.lines.filter((x) => x.limit && x.total > x.limit);
    if (over.length) advice.push(over.map((x) => x.k).join(', ') + (over.length === 1 ? ' is' : ' are') + ' past the limit you set. Only the limit can be claimed, so check the amounts in Tax Records.');
  }

  const hasData = sections.length > 0;
  const score = parts.length ? Math.round(avg(parts)) : null;
  const name = MONTHS[m0];
  const headline = !hasData ? 'Nothing logged in ' + name : score === null ? 'Your ' + name + ' at a glance' : score >= 80 ? 'A strong ' + name : score >= 60 ? 'A steady ' + name : 'A building ' + name;

  // The story: a few plain sentences about the month
  const s: string[] = [];
  if (hasH) {
    const bits: string[] = [];
    if (c.steps.n) bits.push('walked about ' + Math.round(c.steps.avg).toLocaleString() + ' steps a day');
    if (c.sleep.n) bits.push('slept ' + r1(c.sleep.avg) + ' h a night');
    if (c.mood.n) bits.push('felt ' + MOODN[clamp(Math.round(c.mood.avg), 0, 4)].toLowerCase() + ' on most days');
    if (bits.length) s.push((c.partial ? 'So far this month you ' : 'In ' + name + ' you ') + bits.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.');
  }
  if (hasM && c.spent > 0) {
    s.push('You spent ' + rm(c.spent) + (c.cDue > 0 ? ' and paid ' + rm(c.cDue) + ' in bills and loans' : '') + (c.income > 0 ? ' from ' + rm(c.income) + ' income' + (c.income >= c.spent + c.cDue ? ', keeping ' + rm(c.income - c.spent - c.cDue) + '.' : ', which is ' + rm(c.spent + c.cDue - c.income) + ' more than you earned.') : '.'));
  }
  if (hasT) s.push('You completed ' + (c.tasksDone + c.eventsDone) + ' of ' + (c.tasks + c.events) + ' planned tasks and events.');
  if (hasF && c.fast.s + c.fast.r + c.fast.q > 0) s.push('You fasted ' + (c.fast.s + c.fast.r + c.fast.q) + ' days.');
  const story = hasData ? s.join(' ') : 'Log your habits, spending or tasks during the month and your summary will appear here on the 1st.';

  // Always finish with a short, kind line and a general tip so the page never ends empty
  if (hasData && wins.length === 0) wins.push('You kept using My Life 1.0 this month, and that is the habit that makes everything else easier.');
  if (hasData && improve.length === 0) improve.push('Nothing stands out as a problem. Keep your routine going.');
  if (hasData && advice.length === 0) advice.push('Your month looks balanced. Pick one small thing to push a little further next month, rather than changing everything at once.');
  goalsOf(i, c, p, full).forEach((g) => focus.push(g.text));
  if (hasData && focus.length === 0) focus.push('Keep your current routine and log on most days.');
  if (hasData && c.logged < c.upto * 0.5 && !improve.some((x) => x.indexOf('logged') >= 0)) improve.push('Habits were logged on only ' + c.logged + ' of ' + c.upto + ' days.');
  if (hasData && !c.partial) focus.push('Look at this page again on the 1st and see what changed.');

  // ----- Extras for the report page -----
  const dl = (d: number) => d + ' ' + MONTHS[m0].slice(0, 3);
  const dayLine = (d: number) => { const x = c.dayAt(d); return [x.steps > 0 ? x.steps.toLocaleString() + ' steps' : '', x.cups > 0 ? x.cups + (x.cups === 1 ? ' cup of water' : ' cups of water') : '', x.sleep > 0 ? r1(x.sleep) + ' h sleep' : ''].filter(Boolean).join(' · '); };
  const best = hasH && c.best.d > 0 ? { d: dl(c.best.d), p: c.best.p, line: dayLine(c.best.d) } : null;
  const worst = hasH && c.worst.d > 0 && c.worst.d !== c.best.d && c.logged >= 4 ? { d: dl(c.worst.d), p: c.worst.p, line: dayLine(c.worst.d) } : null;
  const tiles: MTile[] = [];
  if (hasH) {
    if (c.steps.n) tiles.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString(), d: p.steps.n ? pctChange(c.steps.avg, p.steps.avg) : null, good: c.steps.avg >= p.steps.avg });
    if (c.water.n) tiles.push({ l: 'Average water per day', v: r1(c.water.avg) + '', u: 'of ' + i.cg + ' cups', d: p.water.n ? pctChange(c.water.avg, p.water.avg) : null, good: c.water.avg >= p.water.avg });
    if (c.sleep.n) tiles.push({ l: 'Average sleep per night', v: r1(c.sleep.avg) + '', u: 'h', d: p.sleep.n ? pctChange(c.sleep.avg, p.sleep.avg) : null, good: c.sleep.avg >= p.sleep.avg });
    if (c.mood.n) tiles.push({ l: 'Average mood', v: MOODN[clamp(Math.round(c.mood.avg), 0, 4)] });
  }
  const weeks: MWeek[] = [];
  for (let w = 0; w < 4; w++) {
    const a = w * 7 + 1, b = w === 3 ? c.upto : Math.min(c.upto, w * 7 + 7); if (a > c.upto) break;
    const v = c.daily.slice(a - 1, b).filter((x) => x >= 0 && x !== 45); let sp = 0;
    for (let d = a; d <= b; d++) sp += c.byDay[keyOf(y, m0, d)] || 0;
    weeks.push({ l: 'Week ' + (w + 1), p: v.length ? Math.round(avg(v)) : -1, spent: sp });
  }
  const cats: MCat[] = hasM && c.spent > 0 ? c.cats.slice(0, 4).map((k) => ({ l: k[0], v: rm(k[1]), p: sub(k[1], c.spent) })) : [];
  const awards: MAward[] = [];
  if (hasH && c.streak >= 3) awards.push({ e: '🔥', t: 'Longest streak', s: c.streak + ' good days in a row' });
  if (hasH && c.maxSteps.v > 0) awards.push({ e: '👟', t: 'Most steps in a day', s: c.maxSteps.v.toLocaleString() + ' on ' + dl(c.maxSteps.d) });
  if (hasH && c.maxCups.v > 0) awards.push({ e: '💧', t: 'Most water in a day', s: c.maxCups.v + (c.maxCups.v === 1 ? ' cup' : ' cups') + ' on ' + dl(c.maxCups.d) });
  if (hasM && c.noSpend >= 3) awards.push({ e: '🪙', t: 'No-spend days', s: c.noSpend + ' days' });
  if (hasM && c.cCount > 0 && c.cDone === c.cCount) awards.push({ e: '✅', t: 'Every bill paid', s: c.cCount + ' of ' + c.cCount });
  if (hasM && c.saved > 0) awards.push({ e: '🐷', t: 'Added to savings', s: rm(c.saved) });
  if (hasT && c.tasks + c.events >= 5 && (c.tasksDone + c.eventsDone) / (c.tasks + c.events) >= 0.8) awards.push({ e: '🎯', t: 'Planner star', s: (c.tasksDone + c.eventsDone) + ' of ' + (c.tasks + c.events) + ' done' });
  if (hasF && c.fast.s >= 4) awards.push({ e: '🌙', t: 'Sunnah fasts', s: c.fast.s + ' days' });
  const money = hasM && (c.income > 0 || c.spent > 0) ? { income: c.income, spent: c.spent, bills: c.cDue, kept: Math.max(0, c.income - c.cDue - c.spent), over: Math.max(0, c.cDue + c.spent - c.income) } : null;
  // Score of this month and the two before, so the report can show a small trend.
  const sc = (yy: number, mm: number) => { try { return buildMonth(i, yy, mm, false).score; } catch { return null; } };
  let trend: MTrend[] = [];
  if (deep) {
    const m1 = m0 === 0 ? 11 : m0 - 1, y1 = m0 === 0 ? y - 1 : y, m2 = m1 === 0 ? 11 : m1 - 1, y2 = m1 === 0 ? y1 - 1 : y1;
    trend = [{ l: MONTHS[m2].slice(0, 3), s: sc(y2, m2) }, { l: MONTHS[m1].slice(0, 3), s: sc(y1, m1) }, { l: MONTHS[m0].slice(0, 3), s: score }];
    if (trend.filter((x) => x.s !== null).length < 2) trend = [];
  }
  const prevScore = trend.length === 3 ? trend[1].s : null;
  // Did you reach the goals the month before set?
  let goalCheck: MSum['goalCheck'] = null;
  if (deep) {
    const m1 = m0 === 0 ? 11 : m0 - 1, y1 = m0 === 0 ? y - 1 : y, m2 = m1 === 0 ? 11 : m1 - 1, y2 = m1 === 0 ? y1 - 1 : y1;
    const gl = goalsOf(i, p, calc(i, y2, m2), true);
    if (gl.length && (c.logged > 0 || c.spent > 0 || c.tasks + c.events > 0)) goalCheck = { final: !c.partial, items: gl.map((g) => checkGoal(g, c, rm)) };
  }
  const patterns = sections.length > 0 && i.pro !== false ? patternsOf(i, c, y, m0) : [];
  // Spending limits, debts and savings goals, as they stood at the end of the month.
  const budgets: MBudget[] = []; const lim = (i.fin && i.fin.limits) || {};
  if (F) Object.keys(lim).forEach((k) => { if (lim[k] > 0) { const t = c.cats.filter((z) => z[0] === k).reduce((a, z) => a + z[1], 0); if (t > 0 || c.cats.length) budgets.push({ l: k, spent: t, limit: lim[k], p: Math.round((t / lim[k]) * 100) }); } });
  budgets.sort((a, b) => b.p - a.p);
  const debtList: MDebt[] = [];
  if (F) ((i.debts && i.debts.debts) || []).forEach((x: any) => {
    if (x.fixed) return; const paidTo = Object.keys(x.paid || {}).filter((k) => k <= c.ym).reduce((a, k) => a + num(x.paid[k]), 0), paid = num(x.paid && x.paid[c.ym]);
    if ((x.since || '') > c.ym || (paid <= 0 && num(x.bal) - paidTo <= 0.005)) return;
    const left = Math.max(0, num(x.bal) - paidTo); debtList.push({ l: String(x.name || 'Loan'), paid, left, p: num(x.bal) > 0 ? Math.round(((num(x.bal) - left) / num(x.bal)) * 100) : 0 });
  });
  const savings: MSave[] = [];
  if (F) ((i.sav && i.sav.goals) || []).forEach((g) => {
    const L = goalLines(g, ((i.fin && i.fin.spends) || []) as any, i.debts); const saved = Math.max(0, L.filter((l) => l.date.slice(0, 7) <= c.ym).reduce((a, l) => a + l.amt, 0)), added = L.filter((l) => l.date.slice(0, 7) === c.ym).reduce((a, l) => a + l.amt, 0);
    if (saved > 0 || added !== 0) savings.push({ l: g.name || 'Savings goal', saved, target: num(g.target), p: num(g.target) > 0 ? Math.min(100, Math.round((saved / num(g.target)) * 100)) : 0, added });
  });

  return {
    ym: ymKey(y, m0), label: MON_OF(y, m0), name, partial: c.partial, daysIn: c.daysIn, upto: c.upto, logged: c.logged, hasData, score, headline, story, daily: c.daily,
    stats: stats.slice(0, 3), sections, wins: wins.slice(0, 5), improve: improve.slice(0, 5), advice: advice.slice(0, 5), focus: focus.slice(0, 5),
    prevScore, prevName: MONTHS[m0 === 0 ? 11 : m0 - 1], tiles, best, worst, weeks, cats, awards: awards.slice(0, 4), trend, money, goalCheck, patterns, budgets: budgets.slice(0, 5), debtList: debtList.slice(0, 4), savings: savings.slice(0, 4), position,
  };
}

/** The month before today's month, as [year, month 0-11]. */
export const lastMonthOf = (d: Date): [number, number] => (d.getMonth() === 0 ? [d.getFullYear() - 1, 11] : [d.getFullYear(), d.getMonth() - 1]);
/** Show the "your month" card on the Dashboard from the 1st until this many days into the month. */
export const DASH_DAYS = 7;
