import { type DebtData, isActive, amountDue, dueDay, ymOf } from './debts';
import { subsDueList } from './subs';
import { type AccData, type Feeds, type AccSpend, isLiab, balanceOf, keepOf, warnOf, totals, commitTotal, reservedTotal } from './accounts';

export type Bill = { name: string; kind: 'Commitment' | 'Fixed bill' | 'Subscription'; date: string; amount: number; overdue: boolean; acc?: number; risk?: boolean };
export type AccAvail = { id: number; name: string; avail: number; keep?: number; warn?: number };
export type AccShort = { id: number; name: string; need: number; have: number; short: number; bills: Bill[] };
const p2 = (n: number) => String(n).padStart(2, '0');
const r2 = (n: number) => Math.round(n * 100) / 100;

/** What each money account can really spend now (its balance without the minimum the bank keeps), and the total of them. */
export function availOf(data: AccData, spends: AccSpend[], feeds: Feeds, debts: any[]): { accs: AccAvail[]; canSpend: number } {
  const accs = data.accs.filter((a) => !isLiab(a)).map((a) => ({ id: a.id, name: a.name, avail: r2(balanceOf(a, data, spends, feeds) - keepOf(a)), keep: keepOf(a), warn: warnOf(a) }));
  const t = totals(data, spends, commitTotal(debts as any), feeds);
  return { accs, canSpend: r2(t.assets - reservedTotal(data)) };
}

/** The money that is really free: what you can spend now, minus every payment still to come before the end of this month (commitments, fixed bills and subscriptions that are not paid yet).
 *  It also finds the payments that the money cannot cover: one by one in date order, for the account the payment is paid from, and for all your money together. */
export function freeAfterBills(canSpend: number, debts: DebtData | null | undefined, now: Date, accs: AccAvail[] = [], subs = true) {
  const ym = ymOf(now); const today = ym + '-' + p2(now.getDate()); const bills: Bill[] = [];
  ((debts && debts.debts) || []).forEach((d) => {
    if (!isActive(d, ym) || (d.paid || {})[ym] > 0) return; const amt = amountDue(d, ym); if (!(amt > 0)) return;
    const date = ym + '-' + p2(dueDay(d, now.getFullYear(), now.getMonth()));
    bills.push({ name: d.name, kind: d.fixed ? 'Fixed bill' : 'Commitment', date, amount: amt, overdue: date < today, acc: d.acc });
  });
  if (subs) subsDueList(now).forEach((s) => bills.push({ name: s.name, kind: 'Subscription', date: s.date, amount: s.amount, overdue: false, acc: s.acc }));
  bills.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));
  const total = r2(bills.reduce((a, b) => a + b.amount, 0));
  const result = r2(canSpend - total);
  // Pay the bills in date order and see which ones the money cannot reach.
  const used: Record<number, number> = {}; let all = 0;
  bills.forEach((b) => {
    all += b.amount; const a = b.acc != null ? accs.find((x) => x.id === b.acc) : undefined; let bad = all > canSpend + 0.005;
    if (a) { used[a.id] = r2((used[a.id] || 0) + b.amount); if (used[a.id] > a.avail + 0.005) bad = true; }
    b.risk = bad;
  });
  const accShort: AccShort[] = [];
  accs.forEach((a) => { const mine = bills.filter((b) => b.acc === a.id); const need = r2(mine.reduce((s, b) => s + b.amount, 0)); if (need > a.avail + 0.005) accShort.push({ id: a.id, name: a.name, need, have: Math.max(0, a.avail), short: r2(need - Math.max(0, a.avail)), bills: mine }); });
  // Getting tight: only when the person set an amount for the account (Warn me when less than). The money must still be enough, but what is left after its bills is below that amount.
  const tight = false;
  const accTight: { id: number; name: string; left: number }[] = [];
  accs.forEach((a) => { const need = bills.filter((b) => b.acc === a.id).reduce((x, b) => x + b.amount, 0); const room = r2(a.avail - need); const left = r2(room + (a.keep || 0)); if (need > 0 && room >= 0 && (a.warn || 0) > 0 && left < (a.warn || 0)) accTight.push({ id: a.id, name: a.name, left }); });
  const status: 'short' | 'tight' | 'good' = result < 0 || accShort.length ? 'short' : tight || accTight.length ? 'tight' : 'good';
  return { bills, total, result, short: result < 0, accShort, risky: bills.filter((b) => b.risk), tight, accTight, status };
}
