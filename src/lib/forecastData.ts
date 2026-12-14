// Reads the person's own data once for the Money forecasts, so every card uses the same numbers.
import type { Core } from './insights';
import { monthRows, MonthRow } from './financeStats';
import { totals, commitTotal, incomeFeed, ACC_EMPTY, AccData } from './accounts';
import { goalSaved, goalLines } from './savings';
import { calcLeft, commitFor } from './moneyLeft';
import { ymOf } from './debts';
import { forecastMonth, accountsAt } from './rewind';
import { buildRewindInput, commitLeftNow } from './rewindData';
import { monthEndOf } from './forecastPlus';

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export type MoneyBase = ReturnType<typeof moneyBase>;
export function moneyBase(core: Core) {
  const spends = ((core.fin && core.fin.spends) || []) as any[];
  const debts = (core.debts && core.debts.debts) || [];
  const acc = (core.acc || ACC_EMPTY) as AccData;
  const t = totals(acc, spends, commitTotal(debts as any), { debts: debts as any, incomes: incomeFeed((core.fin as any).inc || {}, (core.fin as any).incAcc) });
  const hasAcc = acc.accs.length > 0;
  const rows: MonthRow[] = monthRows(core, 7); const past = rows.slice(0, 6); const cur = rows[6];
  const withInc = past.filter((r) => r.income > 0);
  // Only months where spending was logged count for costs and savings; a month with just income would make them look too small.
  const used = past.filter((r) => r.spent > 0 || r.savings > 0);
  const last3 = used.slice(-3);
  const goals = ((core.sav && core.sav.goals) || []).map((g) => ({ g, saved: goalSaved(g, spends, core.debts), lines: goalLines(g, spends, core.debts) }));
  const goalsSaved = goals.reduce((a, x) => a + x.saved, 0);
  const ym = ymOf(new Date());
  const L = calcLeft({ ym, income: cur.income, commit: commitFor(core.debts, ym), spends });
  return {
    rows, past, cur, L,
    assets: t.assets, hasAcc, goals, goalsSaved,
    // What you have: your accounts when you use them (goal money sits inside them), otherwise what is in your savings goals.
    have: hasAcc ? Math.max(0, t.assets) : goalsSaved, haveFrom: hasAcc ? 'accounts' : goals.length ? 'goals' : 'none',
    avgIncome: avg(withInc.map((r) => r.income)), incomeMonths: withInc.length,
    need: avg(last3.map((r) => r.commit + r.spent)), needMonths: last3.length,
    usualLeft: avg(used.filter((r) => r.income > 0).slice(-3).map((r) => Math.max(0, r.left))),
    avgSaved: avg(used.map((r) => r.savings)), savedMonths: used.length,
  };
}

// This month's end, from the same guess Finance Rewind shows in Future mode, so the two always agree.
export function monthEndFor(core: Core, cut = 0, now = new Date()) {
  const d = buildRewindInput(core); const ym = ymOf(now);
  return monthEndOf(forecastMonth(d, ym, now, accountsAt(d, ym).total, commitLeftNow(core, now)), cut);
}
