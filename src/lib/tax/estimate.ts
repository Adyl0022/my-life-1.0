// Tax estimate. Pure functions: a Review (what the person saved) + the rate rules of a checked year => a plain, explained estimate.
// It never guesses. A year without checked rates gives no estimate, and everything it leaves out is listed in `left`.
import type { Review } from './engine';
import type { RateRules, Situation } from './types';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Tax on a chargeable income by bands. */
export function taxOn(chargeable: number, rules: RateRules): number {
  let tax = 0, low = 0;
  for (const b of rules.brackets) {
    const top = b.upTo == null ? Infinity : b.upTo;
    if (chargeable > low) tax += (Math.min(chargeable, top) - low) * b.rate;
    low = top; if (chargeable <= top) break;
  }
  return r2(tax);
}
/** The highest rate that touches this chargeable income. */
export function topRate(chargeable: number, rules: RateRules): number {
  let low = 0, rate = 0;
  for (const b of rules.brackets) { const top = b.upTo == null ? Infinity : b.upTo; if (chargeable > low) rate = b.rate; low = top; if (chargeable <= top) break; }
  return rate;
}

export type Estimate = {
  ok: true;
  rough: boolean;
  gross: number; deductions: number; reliefs: { label: string; amount: number }[]; reliefTotal: number;
  chargeable: number; taxBefore: number; rebate: number; zakat: number; taxDue: number; withheld: number;
  /** > 0 = still to pay, < 0 = tax paid in advance is more than the tax due (refund). */
  balance: number;
  marginal: number;
  /** What was assumed, and what is not in the figure. Always shown with the number. */
  assumed: string[]; left: string[]; warnings: string[];
  /** Plain tips that come from the numbers (never advice to spend). */
  tips: string[];
} | { ok: false; why: string };

export function estimate(r: Review, rules: RateRules | undefined, o: { resident: boolean | null; sit?: Situation }): Estimate {
  if (!rules) return { ok: false, why: 'The tax rates for this year are not checked yet, so no estimate is shown.' };
  if (o.resident !== true) return { ok: false, why: 'An estimate needs your tax residency. Answer the residency questions first. Non-residents are taxed differently.' };
  if (r.totals.income <= 0) return { ok: false, why: 'Add an income record (your EA form) first. Without income there is nothing to estimate.' };
  const sit = o.sit || {};
  const warnings: string[] = [];
  const other = r.income.filter((x) => x.cat !== 'employment').reduce((t, x) => t + (x.conv && x.conv.converted !== null ? x.conv.converted : 0), 0);
  if (other > 0) warnings.push('You saved income that is not salary. It is counted in full here, without business or rental costs, so the figure can be too high.');
  if (r.totals.incomeUnconverted > 0) warnings.push('Some income is in another currency and has no exchange rate yet. It is left out.');
  if (r.totals.pending + r.totals.awaiting > 0) warnings.push('Some receipts are not reviewed. Only receipts you marked as qualifying are counted.');

  const reliefs: { label: string; amount: number }[] = [{ label: 'Individual relief', amount: 9000 }];
  if (sit.spouseNoIncome) reliefs.push({ label: 'Husband or wife with no income', amount: 4000 });
  const k1 = Math.max(0, Math.floor(sit.kidsUnder18 || 0)), k2 = Math.max(0, Math.floor(sit.kidsStudying || 0));
  if (k1) reliefs.push({ label: k1 + (k1 === 1 ? ' child' : ' children') + ' under 18', amount: k1 * 2000 });
  if (k2) reliefs.push({ label: k2 + (k2 === 1 ? ' child' : ' children') + ' in approved higher study', amount: k2 * 8000 });
  if (r.totals.relief > 0) reliefs.push({ label: 'Reliefs from your receipts (limits applied)', amount: r2(r.totals.relief) });
  const reliefTotal = r2(reliefs.reduce((t, x) => t + x.amount, 0));
  const gross = r2(r.totals.income), deductions = r2(r.totals.deduction);
  const chargeable = Math.max(0, r2(gross - deductions - reliefTotal));
  const taxBefore = taxOn(chargeable, rules);
  const rb = rules.rebate && chargeable <= rules.rebate.maxChargeable && chargeable > 0 ? Math.min(rules.rebate.amount, taxBefore) : 0;
  const afterRebate = r2(taxBefore - rb);
  const zakat = Math.min(afterRebate, r2(r.totals.rebate));
  const taxDue = r2(afterRebate - zakat);
  const withheld = r2(r.totals.withheld);
  const balance = r2(taxDue - withheld);
  const marginal = topRate(chargeable, rules);

  const tips: string[] = [];
  if (rules.rebate && chargeable > rules.rebate.maxChargeable) {
    const gap = r2(chargeable - rules.rebate.maxChargeable);
    const lowered = taxOn(rules.rebate.maxChargeable, rules) - Math.min(rules.rebate.amount, taxOn(rules.rebate.maxChargeable, rules));
    const save = r2(taxBefore - lowered);
    if (gap <= 3000) tips.push('You are RM' + gap.toFixed(2) + ' above the RM' + rules.rebate.maxChargeable.toLocaleString('en-MY') + ' line for the RM' + rules.rebate.amount + ' rebate. If you have qualifying receipts of about that amount not yet saved, the tax would drop by about RM' + save.toFixed(2) + '.');
  }
  if (marginal > 0 && r.totals.relief < 1) tips.push('Each RM1,000 of relief you can truly claim lowers this estimate by about RM' + Math.round(1000 * marginal) + ' at your top rate of ' + Math.round(marginal * 100) + '%.');
  if (balance < 0) tips.push('Your tax paid in advance (PCB) is more than the estimate, so a refund may be due. HASiL works out the real figure.');

  return {
    ok: true, rough: other > 0 || r.totals.incomeUnconverted > 0, gross, deductions, reliefs, reliefTotal, chargeable, taxBefore, rebate: rb, zakat, taxDue, withheld, balance, marginal,
    assumed: ['You are a tax resident for this year.', 'Single assessment (you file for yourself).', 'The tax paid in advance (PCB) is what is on the income records you saved.'],
    left: ['Business or rental costs.', 'The rebate for a husband or wife.', 'Reliefs for a disabled person, and other reliefs you did not add as receipts.', 'Extra instalments you paid (CP500) or CP38 deductions.', 'Tax on dividends over the limit, foreign income and other special rates.'],
    warnings, tips,
  };
}
