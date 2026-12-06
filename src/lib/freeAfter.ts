import { type DebtData, isActive, amountDue, dueDay, ymOf } from './debts';
import { subsDueList } from './subs';

export type Bill = { name: string; kind: 'Commitment' | 'Fixed bill' | 'Subscription'; date: string; amount: number; overdue: boolean };
const p2 = (n: number) => String(n).padStart(2, '0');
/** The money that is really free: what you can spend now, minus every payment still to come before the end of this month (commitments, fixed bills and subscriptions that are not paid yet). */
export function freeAfterBills(canSpend: number, debts: DebtData | null | undefined, now: Date) {
  const ym = ymOf(now); const today = ym + '-' + p2(now.getDate()); const bills: Bill[] = [];
  ((debts && debts.debts) || []).forEach((d) => {
    if (!isActive(d, ym) || (d.paid || {})[ym] > 0) return; const amt = amountDue(d, ym); if (!(amt > 0)) return;
    const date = ym + '-' + p2(dueDay(d, now.getFullYear(), now.getMonth()));
    bills.push({ name: d.name, kind: d.fixed ? 'Fixed bill' : 'Commitment', date, amount: amt, overdue: date < today });
  });
  subsDueList(now).forEach((s) => bills.push({ name: s.name, kind: 'Subscription', date: s.date, amount: s.amount, overdue: false }));
  bills.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));
  const total = Math.round(bills.reduce((a, b) => a + b.amount, 0) * 100) / 100;
  const result = Math.round((canSpend - total) * 100) / 100;
  return { bills, total, result, short: result < 0 };
}
