// Reads what My Finance already keeps and hands it to the Finance Rewind maths (src/lib/rewind.ts). Nothing is saved or sent.
import type { Core } from './insights';
import { commitFor } from './moneyLeft';
import { isActive, amountDue } from './debts';
import { subsStillToCome } from './subs';
import { linesOf, incomeFeed, isLiab, ACC_EMPTY } from './accounts';
import type { AccSpend } from './accounts';
import { commitRows } from './rewind';
import type { RwIn } from './rewind';

export function buildRewindInput(c: Core): RwIn {
  const fin: any = c.fin || { inc: {}, spends: [] };
  const spends: any[] = fin.spends || [];
  const debts = (c.debts && c.debts.debts) || [];
  const acc = c.acc || ACC_EMPTY;
  const feeds = { debts: debts as any, incomes: incomeFeed(fin.inc || {}, fin.incAcc) };
  const now = new Date();
  return {
    cur: now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'),
    inc: fin.inc || {},
    spends,
    // Same commitments figure as Money Left: loans due that month, plus subscriptions still to come this month.
    commitOf: (ym) => commitFor(c.debts, ym) + subsStillToCome(ym, now),
    // The same parts as the total above: each loan or bill, and one row for subscriptions not charged yet this month.
    commitRowsOf: (ym) => commitRows(debts.filter((d) => isActive(d, ym)).map((d) => ({ name: d.name, amt: amountDue(d, ym) })), subsStillToCome(ym, now)),
    // Income that was paid into one of your accounts that month (set in My Finance > Income).
    incLinked: (ym) => Object.keys(fin.incAcc || {}).some((k) => k.slice(0, 7) === ym && !!(fin.incAcc[k] && fin.incAcc[k].acc)),
    accounts: acc.accs.map((a) => ({
      name: a.name, liab: isLiab(a), start: a.start, since: a.since,
      lines: linesOf(a, acc, spends as AccSpend[], feeds).map((l) => ({ date: l.date, delta: l.delta })),
    })),
  };
}

/** Commitments of this month that are not paid yet, plus subscriptions still to come this month. */
export function commitLeftNow(c: Core, now = new Date()): number {
  const ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const debts = (c.debts && c.debts.debts) || [];
  const loans = debts.filter((d) => isActive(d, ym) && !((d.paid || {})[ym] > 0)).reduce((a, d) => a + amountDue(d, ym), 0);
  return Math.round((loans + subsStillToCome(ym, now)) * 100) / 100;
}
