// Reads the person's own saved data once for the newer Forecast cards (Low point, If your goal slips, Life on a date, Links).
// The sums themselves live in forecastPlus.ts; this file only gathers the inputs from what is already in the app.
import type { Core } from './insights';
import { moneyBase, monthEndFor } from './forecastData';
import { isActive, amountDue, remaining, dueDay, ymOf } from './debts';
import { nextCharge, addCycle, live as subLive, num as subNum, monthly as subMonthlyOf, ymd, validDate } from './subs';
import { lifeOn, LDIn, Pay, LDay } from './forecastPlus';
import { endings } from './forecastDocs';
import { renewals } from './forecastRecord';
import { sleepDebt } from './forecastHealth';
import { getDay, dateOf, keyOfDate } from './habit';
import { buildRewindInput } from './rewindData';
import { accountsAt, ymShift } from './rewind';
import { FTask } from './forecastTasks';

const BIG_CYCLES = ['quarter', 'half', 'year'];

/** Payments with a date and an amount in the next `days` days: commitments not yet paid, and subscription charges. */
export function paymentsAhead(core: Core, now = new Date(), days = 30): Pay[] {
  const out: Pay[] = []; const today = ymd(now); const end = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  const list = (core.debts && core.debts.debts) || [];
  for (let m = 0; m < 3; m++) {
    const t = new Date(now.getFullYear(), now.getMonth() + m, 1); const ym = ymOf(t);
    list.forEach((d) => {
      if (!isActive(d, ym) || ((d.paid || {})[ym] > 0)) return;
      const date = ym + '-' + String(dueDay(d, t.getFullYear(), t.getMonth())).padStart(2, '0');
      const amt = amountDue(d, ym);
      if (amt > 0 && date >= today && date < end) out.push({ name: d.name, date, amount: amt });
    });
  }
  const subs = (core.subs && core.subs.subs) || [];
  subs.forEach((s) => {
    const p = subNum(s.price); if (!subLive(s) || !(p > 0) || !validDate(s.next)) return;
    let d = nextCharge(s, today), i = 0; while (d && d < end && i++ < 60) { if (d !== s.rec) out.push({ name: s.name, date: d, amount: p }); d = addCycle(d, s.cycle); }
  });
  return out;
}

/** Charges that do not come every month (every 3 months, 6 months or year), for the next year. Only ones with an amount. */
export function bigPayments(core: Core, now = new Date()): Pay[] {
  const out: Pay[] = []; const today = ymd(now); const end = ymd(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()));
  ((core.subs && core.subs.subs) || []).forEach((s) => {
    const p = subNum(s.price); if (!subLive(s) || !(p > 0) || !validDate(s.next) || BIG_CYCLES.indexOf(s.cycle) < 0) return;
    let d = nextCharge(s, today), i = 0; while (d && d <= end && i++ < 10) { out.push({ name: s.name, date: d, amount: p }); d = addCycle(d, s.cycle); }
  });
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

// Bills logged in the Bills category, a month on average over the given months (the daily pace leaves bills out).
function billsAvg(core: Core, yms: string[]): number {
  if (!yms.length) return 0; const sp = ((core.fin && core.fin.spends) || []) as any[];
  return yms.reduce((a, ym) => a + sp.filter((x) => x.cat === 'Bills' && (x.date || '').slice(0, 7) === ym).reduce((t, x) => t + (x.amt || 0), 0), 0) / yms.length;
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Everything Life on a date needs, except the date. */
export function lifeBase(core: Core, now = new Date()): LDIn {
  const b = moneyBase(core); const ym = ymOf(now);
  const used = b.past.filter((r) => r.spent > 0 || r.savings > 0).slice(-3);
  const subs = (core.subs && core.subs.subs) || [];
  const debtsAll = (core.debts && core.debts.debts) || [];
  // Monthly and weekly subscriptions, spread per month. Yearly, half-yearly and quarterly ones are counted on their own dates as big payments.
  const subsM = subs.filter((s) => subLive(s) && BIG_CYCLES.indexOf(s.cycle) < 0 && subNum(s.price) > 0).reduce((a, s) => a + subMonthlyOf(s), 0);
  const tasks = (((core.pl || {}) as any).tasks || []) as FTask[];
  const cut = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28));
  const doneN = tasks.filter((x) => x.status === 'done' && /^\d{4}-\d{2}-\d{2}$/.test(x.doneAt || '') && (x.doneAt as string) >= cut).length;
  const rec = ((core.rec || {}) as any).data || {};
  const renew: { name: string; date: string }[] = [];
  Object.keys(rec).forEach((k) => renewals(rec[k], now).forEach((r) => renew.push({ name: r.name, date: r.date })));
  endings((core.docs && core.docs.docs) || [], (core.col && core.col.items) || [], now).forEach((e) => renew.push({ name: e.title, date: e.date }));
  const sd = sleepDebt(core.hd);
  return {
    today: now, moneyNow: b.have, hasMoney: b.hasAcc && (b.avgIncome > 0 || used.length > 0),
    incomeM: b.avgIncome || b.cur.income, subsM, paceDay: monthEndFor(core, 0, now).pace, billsM: billsAvg(core, used.map((r) => r.ym)),
    debts: debtsAll.filter((d) => isActive(d, ym) && d.monthly > 0).map((d) => ({ name: d.name, monthly: d.monthly, left: d.fixed ? null : remaining(d), due: d.due || 1, paidNow: ((d.paid || {})[ym] || 0) > 0 })),
    big: bigPayments(core, now), tasks: tasks.map((x) => ({ name: x.name, due: x.due, status: x.status })), doneRate: doneN / 28,
    renew, sleep: sd.nights >= 3 ? { shortPerNight: sd.debt / sd.nights, nights: sd.nights } : null, lastYear: null,
  };
}

/** The money in bank, cash and e-wallets at the end of the month a year before `target`, only when the accounts already existed then. */
export function moneyYearBefore(core: Core, target: Date): number | null {
  // Bank, cash and e-wallets only (cards and loans left out), the same money as "Money now" in Forecast.
  const d = buildRewindInput(core); const ym = ymShift(ymOf(target), -12);
  const a = accountsAt({ ...d, accounts: d.accounts.filter((x) => !x.liab) }, ym);
  return a.rows.length ? a.total : null;
}

export { lifeOn };

/** One row per day for Links: sleep that night, spending that day and tasks finished that day (oldest first, last 60 days). */
export function linkDays(core: Core, n = 60): LDay[] {
  const spends = ((core.fin && core.fin.spends) || []) as any[]; const tasks = (((core.pl || {}) as any).tasks || []) as FTask[];
  const out: LDay[] = [];
  for (let o = -(n - 1); o <= 0; o++) {
    const k = keyOfDate(dateOf(o)); const h = getDay(core.hd, o);
    out.push({ k, sleep: h.sleep, spend: spends.filter((x) => x.date === k && x.cat !== 'Savings').reduce((a, x) => a + (x.amt || 0), 0), tasks: tasks.filter((x) => x.status === 'done' && x.doneAt === k).length });
  }
  // Days before anything was logged are left out, so quiet days from before the person started do not count as "no spending".
  const first = out.findIndex((d) => d.sleep > 0 || d.spend > 0 || d.tasks > 0);
  return first < 0 ? [] : out.slice(first);
}

export { monthEndFor };
