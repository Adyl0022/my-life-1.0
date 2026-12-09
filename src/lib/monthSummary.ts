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
/** A block of days: 1-7, 8-14, 15-21, 22-28 and the days after 28. `n` is how many days it has so far. */
export type MWeek = { l: string; p: number; spent: number; n?: number };
/** `n` = how many areas the score of that month was made from. */
export type MTrend = { l: string; s: number | null; n?: number };
export type MGoalCheck = { text: string; got: string; done: boolean };
export type MBudget = { l: string; spent: number; limit: number; p: number };
export type MDebt = { l: string; paid: number; left: number; p: number };
export type MAcc = { l: string; g: string; liab: boolean; now: number; prev: number | null };
/** Where you stood at the end of this month and of the month before. `prev` is null when there was nothing to compare with. The last row is always the net position. */
export type MPos = { nowLabel: string; prevLabel: string; rows: { l: string; now: number; prev: number | null; liab?: boolean }[]; accs: MAcc[] };
export type MSave = { l: string; saved: number; target: number; p: number; added: number };
/** One area that counted towards the Month Score, with its own score out of 100 and what it was based on. */
export type MPart = { k: 'health' | 'money' | 'habits' | 'tasks'; l: string; v: number; basis: string };
type GoalM = 'sleep' | 'steps' | 'water' | 'spend' | 'bills' | 'save' | 'log' | 'tasks';
type Goal = { text: string; m: GoalM; t: number };
export type MSum = {
  ym: string; label: string; name: string; partial: boolean; daysIn: number; upto: number;
  /** Days with something the person entered themselves (water, sleep, mood, a note, a habit tick, a workout...). Steps the phone counts on its own are not counted here. */
  logged: number;
  hasData: boolean;
  /** The Month Score (0-100), or null when fewer than two areas have enough data. */
  score: number | null; headline: string; story: string;
  /** One value per day of the month: 0-100 for a day with health data, -1 for a day without. Used for the small picture on the Dashboard card. */
  daily: number[];
  stats: { l: string; v: string }[]; sections: MSec[];
  wins: string[]; improve: string[]; advice: string[]; focus: string[];
  /** Extras for the report page. `prevScore` is last month's score over the same days when this month is still running. */
  prevScore: number | null; prevName: string; tiles: MTile[]; best: MDayCard | null; worst: MDayCard | null; weeks: MWeek[]; cats: MCat[]; awards: MAward[]; trend: MTrend[];
  /** `bills` = bills and loans actually paid this month. `due` = what was not marked paid. `kept` = income less spending and bills paid. */
  money: { income: number; spent: number; bills: number; kept: number; over: number; due?: number } | null;
  /** Did you reach the goals the report of the month before set? Null when there were none. `final` is false while the month is still running. */
  goalCheck: { final: boolean; items: MGoalCheck[] } | null;
  patterns: string[]; budgets: MBudget[]; debtList: MDebt[]; savings: MSave[]; position: MPos | null;
  /** The areas the Month Score was made from, and one line on how it was worked out (or why there is no score). */
  parts: MPart[]; scoreNote: string;
  /** How much data each area had this month, so the reader knows what the report rests on. */
  coverage: { l: string; v: string }[];
  /** What the changes are compared with: "November", or "1-9 November" while the month is still running. */
  cmpLabel: string;
  /** Days that only have spending (no health data), for the daily strip. 1 = 1st of the month. */
  spendOnly: number[];
  /** Days with steps counted, and the days among them with no other health entry. */
  stepDays: number;
  /** Plain notes about limits of this report, such as values that are as of today. */
  notes: string[];
};

/** The colour of the score ring: green when strong, amber when steady, red when low. `pdf` colours are a little deeper so they read well on white paper. */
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
const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
const norm = (x: any) => String(x || '').trim().toLowerCase();

// ---------- The rules for the Month Score, in one place ----------
// An area only counts when it has enough data to say something fair about the month. With less, it is shown in the report but left out of the score.
// Health: days with steps, water or sleep on at least 7 days AND on a third of the days so far (10 of 30 in a full month). One week covers every weekday once.
export const MIN_HEALTH = (upto: number) => Math.max(7, Math.ceil(upto / 3));
// Money: only for a complete month (income usually comes once, so part of a month says little), with income recorded and spending on at least 7 days and a third of the month.
export const MIN_SPEND_DAYS = (upto: number) => Math.max(7, Math.ceil(upto / 3));
// My Habits: at least 10 planned days. Planner: at least 5 tasks and events.
export const MIN_HABIT_DAYS = 10, MIN_PLAN_ITEMS = 5;
// The score needs at least two areas, so one area alone cannot decide it.
export const MIN_PARTS = 2;
// "Days with no spending recorded" is only shown when spending was recorded on enough days to make empty days meaningful.
const MIN_NOSPEND_BASIS = (upto: number) => Math.max(7, Math.ceil(upto / 3));

type Raw = ReturnType<typeof calc>;

/** Works out one month from the saved data. `cap` stops at that day of the month, so a running month can be compared with the same days of the month before. */
function calc(i: MIn, y: number, m0: number, cap?: number) {
  const daysIn = new Date(y, m0 + 1, 0).getDate();
  const t = i.today;
  const running = t.getFullYear() === y && t.getMonth() === m0;
  const upto = Math.min(daysIn, cap && cap > 0 ? cap : running ? t.getDate() : daysIn);
  const partial = upto < daysIn || running;
  const ym = ymKey(y, m0);
  const inM = (k: any) => typeof k === 'string' && k.slice(0, 7) === ym && +k.slice(8, 10) <= upto;
  const day = (d: number): HDay => ({ ...BLANK, ...((i.hd.days || {})[keyOf(y, m0, d)] || {}) });

  // My Habits ticks and workouts by day, used for "days you logged".
  const habits = ((i.hd && i.hd.habits) || []) as Hab[];
  const tickDay: Record<string, boolean> = {};
  habits.forEach((h) => (h.dn || []).forEach((k) => { if (inM(k)) tickDay[k] = true; }));
  const wkL = ((i.hd && i.hd.wk) || []).filter((w) => inM(w.d) && num(w.m) > 0);
  const wkDay: Record<string, boolean> = {}; wkL.forEach((w) => { wkDay[w.d] = true; });

  // Money first, so the daily strip can mark days that only have spending.
  const all = ((i.fin && i.fin.spends) || []).filter((s) => inM(s.date));
  // A bill paid in Commitments and also typed in Spending (same name and amount, category Bills) is counted once, as a bill.
  const paidBills: { n: string; a: number }[] = [];
  ((i.debts && i.debts.debts) || []).forEach((x: any) => { const a = num(x.paid && x.paid[ym]); if (a > 0) paidBills.push({ n: norm(x.name), a }); });
  let dupN = 0, dupAmt = 0;
  const used = paidBills.map(() => false);
  const spendL = all.filter((s) => {
    if (s.cat === 'Savings') return false;
    if (s.cat === 'Bills') { const j = paidBills.findIndex((b, k) => !used[k] && b.n && b.n === norm(s.name) && Math.abs(b.a - num(s.amt)) < 0.01); if (j >= 0) { used[j] = true; dupN++; dupAmt += num(s.amt); return false; } }
    return true;
  });
  const spent = spendL.reduce((a, s) => a + num(s.amt), 0);
  const saved = all.filter((s) => s.cat === 'Savings').reduce((a, s) => a + num(s.amt), 0);
  const income = Object.values((i.fin && i.fin.inc && i.fin.inc[ym]) || {}).reduce((a: number, b: any) => a + num(b), 0) as number;
  const byCat: Record<string, number> = {}; const byDay: Record<string, number> = {};
  spendL.forEach((s) => { const c = s.cat || 'Other'; byCat[c] = (byCat[c] || 0) + num(s.amt); byDay[s.date] = (byDay[s.date] || 0) + num(s.amt); });
  const cats = Object.keys(byCat).map((k) => [k, byCat[k]] as [string, number]).sort((a, b) => b[1] - a[1]);
  const spendDays = Object.keys(byDay).length;
  const topDay = Object.keys(byDay).map((k) => ({ d: +k.slice(8, 10), a: byDay[k] })).sort((a, b) => b.a - a.a)[0] || null;

  // Health: a day is scored only on what was recorded that day (steps, water, sleep). A missing measure is not a zero.
  const daily: number[] = []; const spendOnly: number[] = [];
  const stepsL: number[] = [], waterL: number[] = [], sleepL: number[] = [], moodL: number[] = [], pcts: number[] = [];
  const moodN = [0, 0, 0, 0, 0];
  let stepDays = 0, waterDays = 0, sleepOk = 0, logged = 0, healthDays = 0, stepCounted = 0, run = 0, streak = 0, relax = 0, goodMood = 0, lowMood = 0;
  let best = { d: 0, p: -1 }, worst = { d: 0, p: 101 }, maxSteps = { d: 0, v: 0 }, maxCups = { d: 0, v: 0 };
  for (let d = 1; d <= upto; d++) {
    const k = keyOf(y, m0, d); const x = day(d);
    const autoSteps = x.hc != null; // the phone or Health Connect filled in the steps
    const typed = x.cups > 0 || x.sleep > 0 || x.mood >= 0 || !!(x.note && String(x.note).trim()) || x.en != null || ((x.rl || []) as any[]).length > 0 || ((x.sy || []) as any[]).length > 0 || x.fl != null || !!x.pd || !!x.fast || !!x.bed || !!x.wake || (x.steps > 0 && !autoSteps) || !!tickDay[k] || !!wkDay[k];
    if (typed) logged++;
    if (x.steps > 0) stepCounted++;
    const ms: number[] = [];
    if (x.steps > 0) ms.push(Math.min(x.steps / i.goal, 1));
    if (x.cups > 0) ms.push(Math.min(x.cups / i.cg, 1));
    if (x.sleep > 0) ms.push(Math.min(x.sleep / 7, 1));
    if (ms.length) {
      healthDays++;
      const p = Math.round(avg(ms) * 100);
      daily.push(p); pcts.push(p);
      // Best day, quietest day and streaks need at least two measures, so a day with only counted steps does not decide them.
      if (ms.length >= 2) { if (p > best.p) best = { d, p }; if (p < worst.p) worst = { d, p }; if (p >= 70) { run++; streak = Math.max(streak, run); } else run = 0; } else run = 0;
    } else { daily.push(-1); run = 0; if (byDay[k]) spendOnly.push(d); }
    if (x.steps > maxSteps.v) maxSteps = { d, v: x.steps }; if (x.cups > maxCups.v) maxCups = { d, v: x.cups };
    if (x.steps > 0) { stepsL.push(x.steps); if (x.steps >= i.goal) stepDays++; }
    if (x.cups > 0) { waterL.push(x.cups); if (x.cups >= i.cg) waterDays++; }
    if (x.sleep > 0) { sleepL.push(x.sleep); if (x.sleep >= 7) sleepOk++; }
    if (x.mood >= 0 && x.mood <= 4) { moodL.push(x.mood); moodN[x.mood]++; if (x.mood >= 3) goodMood++; if (x.mood <= 1) lowMood++; }
    relax += ((x.rl || []) as any[]).reduce((s, r) => s + num(r && r.s), 0) / 60;
  }
  // The mood picked most often (ties go to the calmer middle), and its share of rated days.
  let moodTop = -1; moodN.forEach((n, m) => { if (n > 0 && (moodTop < 0 || n > moodN[moodTop] || (n === moodN[moodTop] && Math.abs(m - 2) < Math.abs(moodTop - 2)))) moodTop = m; });

  // Commitments (bills, loans) of this month: what was paid, and what was not marked paid.
  let cPaid = 0, cLeft = 0, cCount = 0, cDone = 0;
  ((i.debts && i.debts.debts) || []).forEach((x: any) => {
    const paidBefore = Object.keys(x.paid || {}).filter((k) => k < ym).reduce((a, k) => a + num(x.paid[k]), 0);
    const p = num(x.paid && x.paid[ym]);
    const live = (x.since || '') <= ym && (x.fixed || p > 0 || num(x.bal) - paidBefore > 0.005);
    if (!live) return;
    // While the month runs, a bill whose due day has not come yet is not counted as missed.
    const dueDay = Math.min(daysIn, Math.max(1, num(x.due) || 1));
    if (p <= 0 && partial && dueDay > upto) return;
    cCount++; cPaid += p;
    if (p > 0) cDone++; else cLeft += x.fixed ? num(x.monthly) : Math.min(num(x.monthly), Math.max(0, num(x.bal) - paidBefore));
  });

  // Tasks and events due in the days covered
  const tasks = ((i.pl && i.pl.tasks) || []).filter((x) => inM(x.due));
  const tasksDone = tasks.filter((x) => x.status === 'done').length;
  const events = ((i.pl && i.pl.events) || []).filter((x) => inM(x.date));
  const eventsDone = events.filter((x) => x.done).length;

  // Notes changed in the days covered (the app keeps the last change, not the day a note was first written)
  const notes = ((i.notes && i.notes.notes) || []).filter((n) => { const t2 = num(n && n.u); if (!t2) return false; const d = new Date(t2); return d.getFullYear() === y && d.getMonth() === m0 && d.getDate() <= upto; }).length;

  // Subscriptions that still charge, as a cost per month. This is the list as it is today.
  const perMonth = (x: { price: string; cycle: string }) => { const p = num(parseFloat(String(x.price).replace(/[^0-9.]/g, ''))); return x.cycle === 'year' ? p / 12 : x.cycle === 'half' ? p / 6 : x.cycle === 'quarter' ? p / 3 : x.cycle === 'week' ? (p * 52) / 12 : p; };
  const liveSubs = ((i.subs && i.subs.subs) || []).filter((x) => !x.status || x.status === 'active');
  const subsCost = liveSubs.reduce((a, x) => a + perMonth(x), 0);

  // Papers: how they stood at the last day covered. Papers added later are left out when the time they were added is known.
  const endD = new Date(y, m0, upto, 23, 59, 59); const endK = keyOf(y, m0, upto); const soonK = (() => { const e = new Date(endD.getTime() + 60 * 86400000); return keyOf(e.getFullYear(), e.getMonth(), e.getDate()); })();
  const dl = ((i.docs && i.docs.docs) || []).filter((d) => { const a = num(d.at); return !a || a <= endD.getTime(); });
  const dated = dl.filter((d) => typeof d.expiry === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d.expiry));
  const dExpired = dated.filter((d) => (d.expiry as string).slice(0, 10) < endK).length;
  const dSoon = dated.filter((d) => { const e = (d.expiry as string).slice(0, 10); return e >= endK && e <= soonK; }).length;
  const dAdded = dl.filter((d) => { const a = num(d.at); if (!a) return false; const x = new Date(a); return x.getFullYear() === y && x.getMonth() === m0 && x.getDate() <= upto; }).length;
  const things = (i.col && i.col.items ? i.col.items.length : 0); const openLoans = ((i.col && i.col.loans) || []).filter((l) => !l.done).length;

  // Fasting (the days the person ticked)
  const fast = { r: 0, s: 0, q: 0 } as Record<string, number>;
  Object.keys((i.puasa && i.puasa.days) || {}).forEach((k) => { if (inM(k)) { const v = (i.puasa.days as any)[k]; if (v === 'r' || v === 's' || v === 'q') fast[v]++; } });

  // Vehicle: distance from odometer readings. The last reading before the month is the starting point when there is one.
  let km = 0, fuel = 0, litres = 0;
  const startK = ym + '-01';
  Object.keys((i.rec && i.rec.data) || {}).forEach((vk) => {
    const v = i.rec.data[vk] || {};
    const pts: { d: string; o: number }[] = [];
    (v.readings || []).forEach((r) => { if (r && r.date && num(r.odo) > 0) pts.push({ d: r.date, o: r.odo }); });
    (v.fuel || []).forEach((f) => { if (f && f.date && inM(f.date)) { fuel += num(f.amt); litres += num(f.liters); } if (f && f.date && num(f.odo) > 0) pts.push({ d: f.date, o: f.odo }); });
    const inside = pts.filter((q) => inM(q.d)).map((q) => q.o);
    const before = pts.filter((q) => q.d < startK).map((q) => q.o);
    if (!inside.length) return;
    const from = before.length ? Math.max(...before) : inside.length >= 2 ? Math.min(...inside) : null;
    if (from !== null) km += Math.max(0, Math.max(...inside) - from);
  });

  // My Habits: the days each habit was planned for (from the day it was made) and how many were ticked
  const habL: { n: string; pl: number; dn: number }[] = [];
  habits.forEach((h: Hab) => {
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
  const wkMin = wkL.reduce((a, w) => a + num(w.m), 0); const wkDays = new Set(wkL.map((w) => w.d)).size;
  const wkBy: Record<string, number> = {}; wkL.forEach((w) => { const k = w.k || 'Other'; wkBy[k] = (wkBy[k] || 0) + num(w.m); });
  const wkTop = Object.keys(wkBy).sort((a, b) => wkBy[b] - wkBy[a])[0] || '';

  const noSpendOk = spendDays >= MIN_NOSPEND_BASIS(upto);
  return {
    ym, y, m0, daysIn, upto, partial, running, logged, healthDays, stepCounted, daily, spendOnly, habL, habPl, habDn, wkN: wkL.length, wkMin, wkDays, wkTop,
    steps: { avg: avg(stepsL), days: stepDays, n: stepsL.length }, water: { avg: avg(waterL), days: waterDays, n: waterL.length },
    sleep: { avg: avg(sleepL), ok: sleepOk, n: sleepL.length }, mood: { avg: avg(moodL), n: moodL.length, good: goodMood, low: lowMood, top: moodTop, topN: moodTop >= 0 ? moodN[moodTop] : 0 },
    healthPct: Math.round(avg(pcts)), streak, relax: Math.round(relax), best, worst, maxSteps, maxCups, byDay, dayAt: day,
    income, spent, saved, cats, spendDays, topDay, dupN, dupAmt,
    // Days with no spending recorded: only when spending was recorded on enough days, otherwise it says nothing.
    noSpend: noSpendOk ? upto - spendDays : 0, noSpendOk, perDay: upto > 0 ? spent / upto : 0,
    cPaid, cLeft, cCount, cDone, notes, subsN: liveSubs.length, subsCost, docsN: dl.length, dDated: dated.length, dExpired, dSoon, dAdded, things, openLoans, tasks: tasks.length, tasksDone, events: events.length, eventsDone, fast, km, fuel, litres,
  };
}

/** The areas that have enough data to count towards the Month Score, each 0-100. */
function partsOf(i: MIn, c: Raw): MPart[] {
  const out: MPart[] = [];
  if (i.on.habit && c.healthDays >= MIN_HEALTH(c.upto)) out.push({ k: 'health', l: 'Health', v: c.healthPct, basis: plural(c.healthDays, 'day', 'days') + ' with steps, water or sleep' });
  // Money: kept share of income (0% kept = 50, 20% or more = 100, spending 20% over income = 0), and bills paid. Only for a complete month.
  if (i.on.finance && !c.partial && c.income > 0 && c.spendDays >= MIN_SPEND_DAYS(c.upto)) {
    const rate = (c.income - c.spent - c.cPaid) / c.income;
    const rp = Math.round(clamp(50 + rate * 250));
    const v = c.cCount > 0 ? Math.round(rp * 0.7 + (c.cDone / c.cCount) * 100 * 0.3) : rp;
    out.push({ k: 'money', l: 'Money', v, basis: 'Income, spending on ' + plural(c.spendDays, 'day', 'days') + (c.cCount > 0 ? ' and ' + c.cDone + ' of ' + c.cCount + ' bills paid' : '') });
  }
  if (i.on.habit && c.habPl >= MIN_HABIT_DAYS) out.push({ k: 'habits', l: 'My Habits', v: Math.round((c.habDn / c.habPl) * 100), basis: c.habDn + ' of ' + c.habPl + ' planned days ticked' });
  const tot = c.tasks + c.events, done = c.tasksDone + c.eventsDone;
  if (i.on.planner && tot >= MIN_PLAN_ITEMS) out.push({ k: 'tasks', l: 'Planner', v: Math.round((done / tot) * 100), basis: done + ' of ' + tot + ' tasks and events done' });
  return out;
}
const scoreOf = (parts: MPart[]) => (parts.length >= MIN_PARTS ? Math.round(avg(parts.map((p) => p.v))) : null);

// Goals for the next month, written so they can be checked later against what really happened. Only areas with enough data get a goal.
function goalsOf(i: MIn, c: Raw, p: Raw): Goal[] {
  const out: Goal[] = [];
  // A month with nothing in it sets no goals: there is nothing to base them on.
  if (c.logged + c.healthDays + c.spendDays + c.tasks + c.events + c.habPl === 0) return out;
  const H = i.on.habit && c.healthDays >= MIN_HEALTH(c.upto), F = i.on.finance && c.spendDays >= MIN_SPEND_DAYS(c.upto), P = i.on.planner && c.tasks + c.events >= MIN_PLAN_ITEMS;
  if (H && c.sleep.n >= 7 && c.sleep.avg < 7) { const n = Math.min(20, Math.max(10, c.sleep.ok + 5)); out.push({ m: 'sleep', t: n, text: 'Sleep at least 7 h on ' + n + ' nights.' }); }
  if (H && c.steps.n >= 7 && c.steps.avg < i.goal) { const n = Math.round(Math.min(i.goal, c.steps.avg * 1.1) / 100) * 100; out.push({ m: 'steps', t: n, text: 'Raise your daily steps to ' + n.toLocaleString() + ' on average.' }); }
  if (H && c.water.n >= 7 && c.water.days < c.water.n * 0.6) { const n = Math.min(c.daysIn, c.water.days + 5); out.push({ m: 'water', t: n, text: 'Reach your water goal on ' + n + ' days.' }); }
  if (i.on.habit && c.logged > 0 && c.logged < c.upto * 0.5) { const n = Math.min(28, c.logged + 7); out.push({ m: 'log', t: n, text: 'Log your day on at least ' + n + ' days.' }); }
  if (F && c.spent > 0) {
    // A running month is judged on its pace: spending a day so far times the days in the month.
    const whole = c.partial ? (c.spent / Math.max(1, c.upto)) * c.daysIn : c.spent;
    const base = !p.partial && p.spent > 0 ? Math.min(whole, p.spent) : whole;
    const t = Math.round((base * 0.95) / 10) * 10; out.push({ m: 'spend', t, text: 'Keep spending under ' + i.rm(t) + ' for the month.' });
  }
  if (i.on.finance && c.cCount > 0 && c.cDone < c.cCount) out.push({ m: 'bills', t: 1, text: 'Pay every bill and loan on time.' });
  if (i.on.finance && c.income > 0 && c.saved === 0 && c.income > c.spent + c.cPaid) out.push({ m: 'save', t: 1, text: 'Put something into savings on payday.' });
  if (P && c.tasks + c.events - c.tasksDone - c.eventsDone >= 3) { const n = Math.min(c.tasks + c.events, c.tasksDone + c.eventsDone + 3); out.push({ m: 'tasks', t: n, text: 'Finish at least ' + n + ' planned tasks.' }); }
  return out;
}
function checkGoal(g: Goal, c: Raw, rm: (n: number) => string): MGoalCheck {
  switch (g.m) {
    case 'sleep': return { text: g.text, got: plural(c.sleep.ok, 'night', 'nights'), done: c.sleep.ok >= g.t };
    case 'steps': return { text: g.text, got: Math.round(c.steps.avg).toLocaleString() + ' a day', done: c.steps.n > 0 && c.steps.avg >= g.t };
    case 'water': return { text: g.text, got: plural(c.water.days, 'day', 'days'), done: c.water.days >= g.t };
    case 'log': return { text: g.text, got: plural(c.logged, 'day', 'days'), done: c.logged >= g.t };
    case 'spend': {
      if (c.partial) { const pace = (c.spent / Math.max(1, c.upto)) * c.daysIn; return { text: g.text, got: rm(c.spent) + ' so far, on pace for ' + rm(pace), done: pace <= g.t }; }
      return { text: g.text, got: rm(c.spent), done: c.spent <= g.t };
    }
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
  if (A.length >= 5 && B.length >= 5 && pctMood(A) - pctMood(B) >= 20) out.push('Mood was Good or Great on ' + pctMood(A) + '% of the days you slept 7 h or more (' + A.length + ' days), against ' + pctMood(B) + '% after shorter nights (' + B.length + ' days).');
  const S1 = days.filter((z) => z.x.steps >= i.goal && z.x.mood >= 0), S2 = days.filter((z) => z.x.steps > 0 && z.x.steps < i.goal && z.x.mood >= 0);
  if (S1.length >= 5 && S2.length >= 5 && pctMood(S1) - pctMood(S2) >= 20) out.push('Mood was Good or Great on ' + pctMood(S1) + '% of the days you reached your step goal (' + S1.length + ' days), against ' + pctMood(S2) + '% on other days (' + S2.length + ' days).');
  const sp = (d: number) => c.byDay[keyOf(y, m0, d)] || 0;
  const low = days.filter((z) => z.x.mood >= 0 && z.x.mood <= 1), rest = days.filter((z) => z.x.mood >= 2);
  if (c.spendDays >= 10 && low.length >= 4 && rest.length >= 4) { const a = avg(low.map((z) => sp(z.d))), b = avg(rest.map((z) => sp(z.d))); if (b > 0 && a >= b * 1.3) out.push('On days your mood was Low you recorded ' + i.rm(a) + ' of spending on average, against ' + i.rm(b) + ' on other days.'); }
  if (c.spendDays >= 14) {
    const tot: number[] = [0, 0, 0, 0, 0, 0, 0], cnt: number[] = [0, 0, 0, 0, 0, 0, 0];
    days.forEach((z) => { const w = new Date(y, m0, z.d).getDay(); tot[w] += sp(z.d); cnt[w]++; });
    const av = tot.map((t, w) => (cnt[w] ? t / cnt[w] : 0)); const all = avg(av.filter((_, w) => cnt[w] > 0)); const top = av.indexOf(Math.max(...av));
    if (all > 0 && av[top] >= all * 1.5) out.push('You recorded the most spending on ' + WD[top] + ', about ' + i.rm(av[top]) + ' a day on average.');
  }
  if (c.healthDays >= 14) {
    const g: number[][] = [[], [], [], [], [], [], []]; days.forEach((z) => { const v = c.daily[z.d - 1]; if (v >= 0) g[new Date(y, m0, z.d).getDay()].push(v); });
    const av = g.map((a) => (a.length >= 3 ? avg(a) : -1)); const ok = av.map((v, w) => [v, w]).filter((q) => q[0] >= 0).sort((a, b) => b[0] - a[0]);
    if (ok.length >= 4 && ok[0][0] - ok[ok.length - 1][0] >= 15) out.push('Your health days were strongest on ' + WD[ok[0][1]] + ' and weakest on ' + WD[ok[ok.length - 1][1]] + '.');
  }
  return out.slice(0, 3);
}

const MON_OF = (y: number, m0: number) => MONTHS[m0] + ' ' + y;
const prevOf = (y: number, m0: number): [number, number] => (m0 === 0 ? [y - 1, 11] : [y, m0 - 1]);

/** The report for one month. `cap` limits it to the first days of the month (used to compare a running month fairly). */
export function buildMonth(i: MIn, y: number, m0: number, deep = true, cap?: number): MSum {
  const c = calc(i, y, m0, cap);
  const [py, pm] = prevOf(y, m0);
  // The month before over the same days while this month is still running, the whole month otherwise.
  const p = calc(i, py, pm, c.partial ? c.upto : undefined);
  const pFull = c.partial ? calc(i, py, pm) : p;
  const rm = i.rm; const H = i.on.habit, F = i.on.finance, P = i.on.planner, I = i.on.islamic, R = i.on.record;
  const full = !c.partial;
  const cmpLabel = c.partial ? '1-' + Math.min(c.upto, p.daysIn) + ' ' + MONTHS[pm] : MONTHS[pm];
  const sections: MSec[] = []; const wins: string[] = []; const improve: string[] = []; const advice: string[] = []; const focus: string[] = [];
  const stats: { l: string; v: string }[] = []; const notesL: string[] = [];
  const healthOk = H && c.healthDays >= MIN_HEALTH(c.upto);
  const hasH = H && (c.healthDays >= 3 || c.logged >= 3), hasM = F && (c.spent > 0 || c.income > 0 || c.cCount > 0), hasT = P && c.tasks + c.events + c.notes > 0;
  const hasF = I && c.fast.r + c.fast.s + c.fast.q > 0, hasV = R && (c.km > 0 || c.fuel > 0);
  const sub = (x: number, a: number) => (a > 0 ? Math.round(x / a * 100) : 0);
  const parts = partsOf(i, c);
  const partOf = (k: MPart['k']) => parts.find((x) => x.k === k);
  const moodWord = c.mood.top >= 0 ? MOODN[c.mood.top] : '';

  // ----- Health -----
  if (hasH) {
    const rows: MRow[] = [];
    rows.push({ l: 'Days you logged', v: c.logged + ' of ' + c.upto });
    if (c.stepCounted) rows.push({ l: 'Days with steps counted', v: c.stepCounted + ' of ' + c.upto });
    if (c.steps.n) rows.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString(), d: p.steps.n ? pctChange(c.steps.avg, p.steps.avg) : null, good: c.steps.avg >= p.steps.avg });
    if (c.steps.n) rows.push({ l: 'Step goal reached', v: c.steps.days + ' of ' + plural(c.steps.n, 'day', 'days') });
    if (c.water.n) rows.push({ l: 'Water goal reached', v: c.water.days + ' of ' + plural(c.water.n, 'day', 'days') });
    if (c.sleep.n) rows.push({ l: 'Average sleep per night', v: r1(c.sleep.avg) + ' h', d: p.sleep.n ? pctChange(c.sleep.avg, p.sleep.avg) : null, good: c.sleep.avg >= p.sleep.avg });
    if (c.mood.n) rows.push({ l: 'Most common mood', v: moodWord + ' · ' + c.mood.topN + ' of ' + plural(c.mood.n, 'day', 'days') });
    if (c.streak >= 2) rows.push({ l: 'Longest good streak', v: c.streak + ' days' });
    if (c.relax > 0) rows.push({ l: 'Relax time', v: c.relax + ' min' });
    const hp = partOf('health');
    sections.push({ k: 'health', title: 'Body and habits', c: '#34d399', pct: hp ? hp.v : undefined, rows });
    if (c.steps.n) stats.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString() });
    if (c.steps.days >= 10) wins.push('You reached your step goal on ' + c.steps.days + ' days.');
    if (c.water.days >= 10) wins.push('You reached your water goal on ' + c.water.days + ' days.');
    if (c.sleep.n >= 7 && c.sleep.avg >= 7) wins.push('You slept ' + r1(c.sleep.avg) + ' h a night on average over ' + c.sleep.n + ' nights you logged.');
    if (c.streak >= 5) wins.push('You kept a good streak going for ' + c.streak + ' days in a row.');
    if (c.mood.n >= 7 && c.mood.good / c.mood.n >= 0.6) wins.push('Your mood was Good or Great on ' + c.mood.good + ' of the ' + c.mood.n + ' days you rated.');
    if (c.relax >= 60) wins.push('You gave yourself ' + c.relax + ' minutes of relax time.');
    if (full && p.steps.n >= 7 && c.steps.n >= 7 && c.steps.avg > p.steps.avg * 1.1) wins.push('You walked ' + pctChange(c.steps.avg, p.steps.avg) + '% more a day than in ' + MONTHS[pm] + '.');
    if (c.sleep.n >= 7 && c.sleep.avg < 7) { improve.push('Your sleep averaged ' + r1(c.sleep.avg) + ' h over ' + c.sleep.n + ' nights, under 7 h.'); advice.push('Try going to bed 20 minutes earlier for a week, then add another 20. Small steps stick better than a big change.'); }
    if (c.steps.n >= 7 && c.steps.avg < i.goal * 0.7) { improve.push('Steps averaged ' + Math.round(c.steps.avg).toLocaleString() + ' a day, under your goal of ' + i.goal.toLocaleString() + '.'); advice.push('A short walk after a meal adds up fast. Ten minutes is around 1,000 steps.'); }
    if (c.water.n >= 7 && c.water.days < c.water.n / 2) { improve.push('You reached your water goal on only ' + c.water.days + ' of the ' + c.water.n + ' days you logged water.'); advice.push('Keep a bottle where you work and finish one glass as soon as you wake up.'); }
    if (c.mood.n >= 7 && c.mood.low / c.mood.n >= 0.4) { improve.push('Mood was Low or Awful on ' + c.mood.low + ' of the ' + c.mood.n + ' days you rated.'); advice.push('Look back at the days you rated highest and see what they had in common. If low days keep coming, talking to someone you trust or a health professional can help.'); }
    if (c.logged < c.upto * 0.5) { improve.push('You logged on ' + c.logged + ' of ' + c.upto + ' days, so parts of this report rest on few days.'); advice.push('Log at the same moment each day, for example before bed. It takes under a minute and makes this report more accurate.'); }
  }

  // ----- Money -----
  if (hasM) {
    const rows: MRow[] = [];
    const left = c.income - c.spent - c.cPaid;
    if (c.income > 0) rows.push({ l: 'Income', v: rm(c.income) });
    if (c.spent > 0 || c.income > 0) rows.push({ l: 'Spent', v: rm(c.spent), d: p.spent > 0 ? pctChange(c.spent, p.spent) : null, good: c.spent <= p.spent });
    if (c.cCount > 0) rows.push({ l: 'Bills and loans paid', v: rm(c.cPaid) + ' · ' + c.cDone + ' of ' + c.cCount });
    if (c.cLeft > 0) rows.push({ l: c.partial ? 'Bills due so far, not marked paid' : 'Bills not marked paid', v: rm(c.cLeft) });
    if (c.income > 0) rows.push({ l: left >= 0 ? 'Left over' : 'Over income by', v: rm(Math.abs(left)) });
    if (c.saved > 0) rows.push({ l: 'Put into savings goals', v: rm(c.saved) });
    if (c.spent > 0) rows.push({ l: 'Average spending a day', v: rm(c.perDay) });
    if (c.topDay && c.spent > 0) rows.push({ l: 'Biggest day', v: c.topDay.d + ' ' + MONTHS[m0].slice(0, 3) + ' · ' + rm(c.topDay.a) });
    if (c.spendDays > 0) rows.push({ l: 'Days with spending recorded', v: c.spendDays + ' of ' + c.upto });
    if (c.noSpendOk && c.noSpend > 0) rows.push({ l: 'Days with no spending recorded', v: String(c.noSpend) });
    if (c.subsN > 0) rows.push({ l: full ? 'Active subscriptions (as of today)' : 'Active subscriptions', v: c.subsN + ' · ' + rm(c.subsCost) + ' a month' });
    if (c.dupN > 0) notesL.push(plural(c.dupN, 'bill was', 'bills were') + ' recorded in both Spending and Commitments with the same name and amount (' + rm(c.dupAmt) + '). Counted once, as a bill.');
    const mp = partOf('money');
    sections.push({ k: 'money', title: 'Money', c: '#ffc46b', pct: mp ? mp.v : undefined, rows });
    if (c.spent > 0) stats.push({ l: 'Spent', v: rm(c.spent) });
    if (full && c.income > 0 && left > 0 && c.spendDays >= MIN_SPEND_DAYS(c.upto)) { const rate = Math.round((left / c.income) * 100); if (rate >= 20) wins.push('After spending and bills, ' + rate + '% of your income was left. Keeping 20% or more is a strong habit.'); else if (rate >= 5) wins.push('You spent less than you earned and ' + rate + '% of your income was left.'); }
    if (c.saved > 0) wins.push('You put ' + rm(c.saved) + ' into your savings goals.');
    if (c.cCount > 0 && c.cDone === c.cCount) wins.push(c.partial ? 'Every bill due so far is marked paid.' : 'Every bill and loan was marked paid this month.');
    if (full && p.spent > 0 && c.spent > 0 && c.spent < p.spent * 0.9 && c.spendDays >= MIN_SPEND_DAYS(c.upto)) wins.push('You recorded ' + Math.abs(pctChange(c.spent, p.spent) as number) + '% less spending than in ' + MONTHS[pm] + '.');
    if (c.income > 0 && left < 0) { improve.push('Spending and bills paid came to ' + rm(-left) + ' more than your income.'); advice.push('Look at your biggest category first, since that is where a small cut saves the most. Pay bills first, then set a daily amount for everything else.'); }
    if (full && p.spent > 0 && c.spent > p.spent * 1.2) { improve.push('Recorded spending was up ' + pctChange(c.spent, p.spent) + '% on ' + MONTHS[pm] + '.'); advice.push('Check the biggest day and the top category. One large purchase can explain most of a jump.'); }
    if (c.cats.length > 1 && c.spent > 0 && c.cats[0][1] / c.spent >= 0.4) { improve.push(c.cats[0][0] + ' took ' + sub(c.cats[0][1], c.spent) + '% of your recorded spending.'); advice.push('When one category is this big, a small change there beats cutting many small things.'); }
    if (c.cCount > 0 && c.cDone < c.cCount) { improve.push(plural(c.cCount - c.cDone, 'bill or loan was', 'bills or loans were') + ' not marked paid (' + rm(c.cLeft) + ').'); advice.push('Set a reminder two days before each due date so nothing is missed or paid late.'); }
    if (c.income > 0 && c.saved === 0 && left > 0) advice.push('You had money left over. Moving even a small part to a savings goal on payday keeps it from being spent.');
    if (c.spendDays > 0 && c.spendDays < MIN_SPEND_DAYS(c.upto)) notesL.push('Spending was recorded on ' + plural(c.spendDays, 'day', 'days') + ' only, so totals may be lower than what you really spent.');
  }

  // ----- My Habits and workouts -----
  if (H && (c.habPl > 0 || c.wkN > 0)) {
    const rows: MRow[] = [];
    const hb = partOf('habits');
    const rate = c.habPl > 0 ? Math.round((c.habDn / c.habPl) * 100) : 0, prate = p.habPl > 0 ? Math.round((p.habDn / p.habPl) * 100) : null;
    // The change is in percentage points, written into the value, so it is not read as a percent change.
    if (c.habPl > 0) rows.push({ l: 'Habits ticked', v: c.habDn + ' of ' + c.habPl + ' planned days (' + rate + '%' + (prate !== null && rate !== prate ? ', ' + (rate > prate ? '+' : '') + (rate - prate) + ' pts' : '') + ')' });
    const kept = c.habL.filter((x) => x.pl >= 5).map((x) => ({ n: x.n, r: x.dn / x.pl })).sort((a, b) => b.r - a.r);
    if (kept.length) rows.push({ l: 'Best kept habit', v: kept[0].n + ' · ' + Math.round(kept[0].r * 100) + '%' });
    if (kept.length > 1 && kept[kept.length - 1].r < 0.5) rows.push({ l: 'Hardest to keep', v: kept[kept.length - 1].n + ' · ' + Math.round(kept[kept.length - 1].r * 100) + '%' });
    if (c.wkN > 0) rows.push({ l: 'Workouts', v: plural(c.wkN, 'session', 'sessions') + ' · ' + c.wkMin + ' min', d: p.wkMin > 0 ? pctChange(c.wkMin, p.wkMin) : null, good: c.wkMin >= p.wkMin });
    if (c.wkN > 0) rows.push({ l: 'Days you worked out', v: String(c.wkDays) });
    if (c.wkTop && c.wkN > 1) rows.push({ l: 'Most time on', v: c.wkTop });
    sections.push({ k: 'habits', title: 'My Habits and workouts', c: '#b794ff', pct: hb ? hb.v : undefined, rows });
    if (hb && hb.v >= 80) wins.push('You kept your own habits on ' + hb.v + '% of the planned days.');
    if (c.wkMin >= 300) wins.push('You worked out for ' + c.wkMin + ' minutes over ' + c.wkDays + ' days.');
    if (hb && hb.v < 50) { improve.push('Your own habits were ticked on ' + hb.v + '% of the planned days.'); advice.push('Keep the habit you care about most and plan it on fewer days. Doing it every time beats planning it every day.'); }
  }

  // ----- Planner -----
  if (hasT) {
    const tot = c.tasks + c.events, done = c.tasksDone + c.eventsDone; const tp = partOf('tasks');
    const rows: MRow[] = [];
    if (c.tasks) rows.push({ l: 'Tasks done', v: c.tasksDone + ' of ' + c.tasks });
    if (c.events) rows.push({ l: 'Events done', v: c.eventsDone + ' of ' + c.events });
    if (c.notes) rows.push({ l: 'Notes updated', v: String(c.notes) });
    sections.push({ k: 'tasks', title: 'Planner', c: '#7c9cff', pct: tp ? tp.v : undefined, rows });
    if (tp && tp.v >= 80) wins.push('You finished ' + done + ' of ' + tot + ' tasks and events planned for these days.');
    if (tot >= MIN_PLAN_ITEMS && tot - done >= 3) { improve.push(tot - done + ' planned tasks or events were not marked done.'); advice.push('Plan fewer things for each day, three at most. Move the rest to another day instead of leaving them overdue.'); }
  }

  // ----- Faith -----
  if (hasF) {
    const rows: MRow[] = [];
    if (c.fast.r) rows.push({ l: 'Ramadan days fasted', v: String(c.fast.r) });
    if (c.fast.s) rows.push({ l: 'Sunnah fasts', v: String(c.fast.s) });
    if (c.fast.q) rows.push({ l: 'Qadha fasts made up', v: String(c.fast.q) });
    sections.push({ k: 'faith', title: 'Faith', c: '#8fe9e2', rows });
    if (c.fast.s >= 4) wins.push('You kept ' + c.fast.s + ' sunnah fasts.');
    if (c.fast.q >= 1) wins.push('You made up ' + plural(c.fast.q, 'qadha fast.', 'qadha fasts.'));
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

  // ----- Accounts and debts: where you stood at the end of this month (or today) and of the month before -----
  // Net position uses the same rule as Net worth in My Accounts: money in your accounts, less what you owe on cards, loan accounts and Commitments.
  // Savings goals are shown for reference only. Their money is already in your accounts, so it is not added again.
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
    const counted: MPos['rows'] = [];
    if (assetsL.length) counted.push({ l: 'Money in your accounts', now: sum(assetsL, 'now'), prev: hadPrev ? sum(assetsL, 'prev') : null });
    if (liabL.length) counted.push({ l: 'Owed on credit cards and loan accounts', now: sum(liabL, 'now'), prev: hadPrev ? sum(liabL, 'prev') : null, liab: true });
    const dNow = owedAt(nowK), dPrev = owedAt(prevK);
    if (dNow > 0 || dPrev > 0) counted.push({ l: 'Debts and loans left to pay', now: dNow, prev: dPrev, liab: true });
    const sNow = savedAt(nowK), sPrev = savedAt(prevK);
    if (counted.length) {
      const sgn = (r: { now: number; prev: number | null; liab?: boolean }, k: 'now' | 'prev') => (r.liab ? -1 : 1) * ((k === 'now' ? r.now : r.prev) || 0);
      const comparable = counted.every((r) => r.prev !== null);
      const net = { l: 'Net position', now: counted.reduce((t, r) => t + sgn(r, 'now'), 0), prev: comparable ? counted.reduce((t, r) => t + sgn(r, 'prev'), 0) : null };
      // The savings line sits above the net line and is not part of it. The net line is always last.
      const rows: MPos['rows'] = counted.concat(sNow > 0 || sPrev > 0 ? [{ l: 'Saved towards goals (already in your accounts, not added)', now: sNow, prev: sPrev }] : [], [net]);
      position = { nowLabel: c.partial ? 'Today' : 'End of ' + MONTHS[m0], prevLabel: 'End of ' + MONTHS[pm], rows, accs };
      const prow: MRow[] = rows.map((r) => ({ l: r.l, v: rm(r.now), d: r.prev !== null && r.prev > 0 ? pctChange(r.now, r.prev) : null, good: r.liab ? r.now <= (r.prev || 0) : r.now >= (r.prev || 0) }));
      sections.push({ k: 'accounts', title: 'Accounts and debts', c: '#7c9cff', rows: prow });
      if (net.prev !== null && net.now > net.prev && full) wins.push('Your net position grew by ' + rm(net.now - net.prev) + ' compared with the end of ' + MONTHS[pm] + '.');
      const dr = counted.find((r) => r.l === 'Debts and loans left to pay');
      if (dr && dr.prev !== null && dr.now < dr.prev) wins.push('What you owe in debts and loans fell by ' + rm(dr.prev - dr.now) + '.');
      if (net.prev !== null && net.now < net.prev && full) { improve.push('Your net position fell by ' + rm(net.prev - net.now) + ' compared with the end of ' + MONTHS[pm] + '.'); advice.push('Check My Accounts for the biggest movements this month. If spending or card use caused it, set a limit for that category.'); }
    }
  }

  // ----- Documents and collection (shown, but not part of the Month Score: it is how papers stand, not what you did this month) -----
  if (i.on.documents !== false && c.docsN > 0) {
    const rows: MRow[] = [{ l: full ? 'Papers kept at the end of the month' : 'Papers kept', v: String(c.docsN) }];
    if (c.dAdded > 0) rows.push({ l: 'Added this month', v: String(c.dAdded) });
    if (c.dDated > 0) rows.push({ l: c.partial ? 'Expired so far' : 'Expired by the end of the month', v: String(c.dExpired) });
    if (c.dSoon > 0) rows.push({ l: 'Expiring within 60 days', v: String(c.dSoon) });
    if (c.things > 0) rows.push({ l: 'Items in your collection (as of today)', v: String(c.things) });
    if (c.openLoans > 0) rows.push({ l: 'Open loans with people (as of today)', v: String(c.openLoans) });
    sections.push({ k: 'documents', title: 'Documents', c: '#56b0ff', rows });
    if (c.dDated >= 3 && c.dExpired === 0) wins.push('All ' + c.dDated + ' of your dated papers were still valid.');
    if (c.dAdded >= 3) wins.push('You added ' + c.dAdded + ' papers to My Documents.');
    if (c.dExpired > 0) { improve.push(plural(c.dExpired, 'paper has', 'papers have') + ' expired.'); advice.push('Open My Documents, tap the expired paper and follow its renewal guide. Renewing early avoids fines and delays.'); }
    else if (c.dSoon > 0) advice.push(plural(c.dSoon, 'paper expires', 'papers expire') + ' within 60 days. A reminder a month ahead leaves time to renew without a rush.');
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
  const score = scoreOf(parts);
  const name = MONTHS[m0];
  const headline = !hasData ? 'Nothing logged in ' + name : score === null ? 'Your ' + name + ' at a glance' : score >= 80 ? 'A strong ' + name : score >= 60 ? 'A steady ' + name : 'A building ' + name;
  const scoreNote = !hasData ? '' : score !== null
    ? 'The average of ' + parts.map((x) => x.l).join(', ').replace(/, ([^,]*)$/, ' and $1') + ', each out of 100. Areas without enough data are left out.' + (c.partial ? ' Money is scored once the month is complete.' : '')
    : 'Not enough data for a Month Score yet. It needs at least two areas with enough data: health on ' + MIN_HEALTH(c.upto) + ' days, income with spending on ' + MIN_SPEND_DAYS(c.upto) + ' days (complete months only), ' + MIN_HABIT_DAYS + ' planned habit days, or ' + MIN_PLAN_ITEMS + ' planner items.';

  // How much data each area had
  const coverage: { l: string; v: string }[] = [];
  if (H) coverage.push({ l: 'Habit & Health', v: c.logged + ' of ' + c.upto + ' days logged' + (c.stepCounted ? ' · steps on ' + c.stepCounted : '') });
  if (F && (c.spendDays > 0 || c.income > 0)) coverage.push({ l: 'Spending', v: 'recorded on ' + plural(c.spendDays, 'day', 'days') + (c.income > 0 ? ' · income recorded' : ' · no income recorded') });
  if (H && c.habPl > 0) coverage.push({ l: 'My Habits', v: plural(c.habPl, 'planned day', 'planned days') });
  if (P && c.tasks + c.events > 0) coverage.push({ l: 'Planner', v: plural(c.tasks + c.events, 'task or event', 'tasks and events') });
  if (!full) notesL.push('This month is still running. Changes are compared with the same days of ' + MONTHS[pm] + ' (' + cmpLabel + ').');
  if (full && hasData) notesL.push('Subscriptions, spending limits and collection items use what is saved today, not what they were during ' + name + '.');

  // The story: a few plain sentences, facts only
  const s: string[] = [];
  if (hasH) {
    const bits: string[] = [];
    if (c.steps.n) bits.push('walked about ' + Math.round(c.steps.avg).toLocaleString() + ' steps a day');
    if (c.sleep.n) bits.push('slept ' + r1(c.sleep.avg) + ' h a night');
    if (c.mood.n) bits.push(c.mood.topN / c.mood.n >= 0.5 ? 'rated your mood ' + moodWord.toLowerCase() + ' on most days' : 'had a mix of moods');
    if (bits.length) s.push((c.partial ? 'So far this month you ' : 'In ' + name + ' you ') + bits.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' (on the days you logged).');
  }
  if (hasM && c.spent > 0) {
    const left = c.income - c.spent - c.cPaid;
    s.push('You recorded ' + rm(c.spent) + ' of spending' + (c.cPaid > 0 ? ' and paid ' + rm(c.cPaid) + ' in bills and loans' : '') + (c.income > 0 ? ' from ' + rm(c.income) + ' income' + (left >= 0 ? ', leaving ' + rm(left) + '.' : ', which is ' + rm(-left) + ' more than your income.') : '.'));
  }
  if (hasT && c.tasks + c.events > 0) s.push('You completed ' + (c.tasksDone + c.eventsDone) + ' of ' + (c.tasks + c.events) + ' planned tasks and events.');
  if (hasF && c.fast.s + c.fast.r + c.fast.q > 0) s.push('You fasted ' + plural(c.fast.s + c.fast.r + c.fast.q, 'day', 'days') + '.');
  const story = hasData ? s.join(' ') : 'Log your habits, spending or tasks during the month and your summary will appear here on the 1st.';

  // Only factual fallbacks: nothing is praised or blamed without data behind it.
  if (hasData && wins.length === 0) wins.push(parts.length ? 'Nothing passed the bar for a highlight this month.' : 'Not enough data yet to call out highlights. Logging on more days will change that.');
  if (hasData && improve.length === 0) improve.push(parts.length ? 'No clear problem in the data you logged.' : 'Not enough data yet to point at anything to improve.');
  goalsOf(i, c, pFull).forEach((g) => focus.push(g.text));
  if (hasData && focus.length === 0) focus.push('Log on most days so the next report has enough data to suggest goals.');

  // ----- Extras for the report page -----
  const dl = (d: number) => d + ' ' + MONTHS[m0].slice(0, 3);
  const dayLine = (d: number) => { const x = c.dayAt(d); return [x.steps > 0 ? x.steps.toLocaleString() + ' steps' : '', x.cups > 0 ? plural(x.cups, 'cup of water', 'cups of water') : '', x.sleep > 0 ? r1(x.sleep) + ' h sleep' : ''].filter(Boolean).join(' · '); };
  const best = hasH && c.best.d > 0 ? { d: dl(c.best.d), p: c.best.p, line: dayLine(c.best.d) } : null;
  const worst = hasH && c.worst.d > 0 && c.worst.d !== c.best.d && c.healthDays >= 4 ? { d: dl(c.worst.d), p: c.worst.p, line: dayLine(c.worst.d) } : null;
  const tiles: MTile[] = [];
  if (hasH) {
    if (c.steps.n) tiles.push({ l: 'Average steps per day', v: Math.round(c.steps.avg).toLocaleString(), u: plural(c.steps.n, 'day', 'days'), d: p.steps.n ? pctChange(c.steps.avg, p.steps.avg) : null, good: c.steps.avg >= p.steps.avg });
    if (c.water.n) tiles.push({ l: 'Average water per day', v: r1(c.water.avg) + '', u: 'of ' + i.cg + ' cups · ' + plural(c.water.n, 'day', 'days'), d: p.water.n ? pctChange(c.water.avg, p.water.avg) : null, good: c.water.avg >= p.water.avg });
    if (c.sleep.n) tiles.push({ l: 'Average sleep per night', v: r1(c.sleep.avg) + '', u: 'h · ' + plural(c.sleep.n, 'night', 'nights'), d: p.sleep.n ? pctChange(c.sleep.avg, p.sleep.avg) : null, good: c.sleep.avg >= p.sleep.avg });
    if (c.mood.n) tiles.push({ l: 'Most common mood', v: moodWord, u: c.mood.topN + ' of ' + plural(c.mood.n, 'day', 'days') });
  }
  // Blocks of 7 days, then the days after the 28th, so no block is longer than a week.
  const weeks: MWeek[] = [];
  for (let w = 0; w < 5; w++) {
    const a = w * 7 + 1, b = w === 4 ? c.upto : Math.min(c.upto, w * 7 + 7); if (a > c.upto) break;
    const v = c.daily.slice(a - 1, b).filter((x) => x >= 0); let sp = 0;
    for (let d = a; d <= b; d++) sp += c.byDay[keyOf(y, m0, d)] || 0;
    weeks.push({ l: w < 4 ? 'Week ' + (w + 1) : 'Days ' + a + '-' + b, p: v.length ? Math.round(avg(v)) : -1, spent: sp, n: b - a + 1 });
  }
  const cats: MCat[] = hasM && c.spent > 0 ? c.cats.slice(0, 4).map((k) => ({ l: k[0], v: rm(k[1]), p: sub(k[1], c.spent) })) : [];
  const awards: MAward[] = [];
  if (hasH && c.streak >= 3) awards.push({ e: '🔥', t: 'Longest streak', s: c.streak + ' good days in a row' });
  if (hasH && c.maxSteps.v > 0) awards.push({ e: '👟', t: 'Most steps in a day', s: c.maxSteps.v.toLocaleString() + ' on ' + dl(c.maxSteps.d) });
  if (hasH && c.maxCups.v > 0) awards.push({ e: '💧', t: 'Most water in a day', s: plural(c.maxCups.v, 'cup', 'cups') + ' on ' + dl(c.maxCups.d) });
  if (hasM && c.cCount > 0 && c.cDone === c.cCount) awards.push({ e: '✅', t: 'Every bill paid', s: c.cCount + ' of ' + c.cCount });
  if (hasM && c.saved > 0) awards.push({ e: '🐷', t: 'Added to savings', s: rm(c.saved) });
  const tp = partOf('tasks');
  if (tp && tp.v >= 80) awards.push({ e: '🎯', t: 'Planner star', s: (c.tasksDone + c.eventsDone) + ' of ' + (c.tasks + c.events) + ' done' });
  if (hasF && c.fast.s >= 4) awards.push({ e: '🌙', t: 'Sunnah fasts', s: c.fast.s + ' days' });
  const money = hasM && (c.income > 0 || c.spent > 0) ? { income: c.income, spent: c.spent, bills: c.cPaid, kept: Math.max(0, c.income - c.cPaid - c.spent), over: Math.max(0, c.cPaid + c.spent - c.income), due: c.cLeft } : null;

  // Score of this month and the two before. Past months are complete; this month is "so far". Each bar knows how many areas made it.
  let trend: MTrend[] = []; let prevScore: number | null = null;
  if (deep) {
    const sc = (yy: number, mm: number, cp?: number) => { try { const m = buildMonth(i, yy, mm, false, cp); return { s: m.score, n: m.parts.length }; } catch { return { s: null, n: 0 }; } };
    const [y2, m2] = prevOf(py, pm);
    const t1 = sc(py, pm), t2 = sc(y2, m2);
    trend = [{ l: MONTHS[m2].slice(0, 3), s: t2.s, n: t2.n }, { l: MONTHS[pm].slice(0, 3), s: t1.s, n: t1.n }, { l: MONTHS[m0].slice(0, 3), s: score, n: parts.length }];
    if (trend.filter((x) => x.s !== null).length < 2) trend = [];
    // The change shown next to the score is against the same days of last month while this month runs.
    prevScore = c.partial ? sc(py, pm, c.upto).s : t1.s;
    if (trend.length && new Set(trend.filter((x) => x.s !== null).map((x) => x.n)).size > 1) notesL.push('The scores in the 3-month trend are made from different numbers of areas, so compare them with care.');
  }
  // Did you reach the goals the month before set?
  let goalCheck: MSum['goalCheck'] = null;
  if (deep) {
    const [y2, m2] = prevOf(py, pm);
    const gl = goalsOf(i, pFull, calc(i, y2, m2));
    if (gl.length && (c.logged > 0 || c.spent > 0 || c.tasks + c.events > 0)) goalCheck = { final: !c.partial, items: gl.map((g) => checkGoal(g, c, rm)) };
  }
  const patterns = sections.length > 0 && i.pro !== false ? patternsOf(i, c, y, m0) : [];
  // Spending limits (the limits saved today), debts and savings goals, as they stood at the end of the month.
  const budgets: MBudget[] = []; const lim = (i.fin && i.fin.limits) || {};
  if (F && c.spendDays > 0) Object.keys(lim).forEach((k) => { if (lim[k] > 0) { const t = c.cats.filter((z) => z[0] === k).reduce((a, z) => a + z[1], 0); budgets.push({ l: k, spent: t, limit: lim[k], p: Math.round((t / lim[k]) * 100) }); } });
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
    prevScore, prevName: MONTHS[pm], tiles, best, worst, weeks, cats, awards: awards.slice(0, 4), trend, money, goalCheck, patterns, budgets: budgets.slice(0, 5), debtList: debtList.slice(0, 4), savings: savings.slice(0, 4), position,
    parts, scoreNote, coverage, cmpLabel, spendOnly: c.spendOnly, stepDays: c.stepCounted, notes: notesL,
  };
}

/** The month before today's month, as [year, month 0-11]. */
export const lastMonthOf = (d: Date): [number, number] => (d.getMonth() === 0 ? [d.getFullYear() - 1, 11] : [d.getFullYear(), d.getMonth() - 1]);
/** Show the "your month" card on the Dashboard from the 1st until this many days into the month. */
export const DASH_DAYS = 7;
