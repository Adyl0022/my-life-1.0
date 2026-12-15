// "If I slip" (Forecast > Money): works out what a stretch of missed payments does to one debt.
// The app keeps no interest rate or late charge for a debt, so every term here is typed by the person and is optional.
// Empty terms mean nothing is counted except the delay. Plain sums, no data is stored or sent anywhere.

export type SlipTerms = {
  ir: number; // interest a year (%), while you keep paying
  up: boolean; // does the rate go up after a missed payment
  ir2: number; // interest a year (%) once a payment is missed
  lt: 'none' | 'pct' | 'fixed'; // late charge: nothing, a percentage, or a fixed fee for each missed payment
  lp: number; // late charge percent
  basis: 'owed' | 'missed'; // percent of what you owe, or of the missed payments
  per: 'year' | 'month'; // the percent is a yearly or a monthly one
  mn: number; // smallest fee (0 = none)
  mx: number; // largest fee (0 = none)
  fix: number; // fixed fee for each missed payment
};
export const NO_TERMS: SlipTerms = { ir: 0, up: false, ir2: 0, lt: 'none', lp: 0, basis: 'owed', per: 'year', mn: 0, mx: 0, fix: 0 };

export const SLIP_MAX = 60; // months simulated; more than this is shown as "more than 5 years"
export type SlipRun = { bal: number[]; paid: number; end: number; capped: boolean };

/** Typed text to a number (comma or dot as the decimal mark). Empty, wrong or negative text is 0; max keeps a typo from exploding the sums. */
export function termNum(text: string, max = 100): number {
  const n = parseFloat(String(text == null ? '' : text).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
}

/** True when at least one term would change the money, not only the date. */
export function hasTerms(t: SlipTerms): boolean {
  return t.ir > 0 || (t.up && t.ir2 > 0) || (t.lt === 'pct' && (t.lp > 0 || t.mn > 0)) || (t.lt === 'fixed' && t.fix > 0);
}

// One late charge for one missed month. owed = what is owed after this month's interest, missed = payments missed so far (including this one).
function lateFee(t: SlipTerms, owed: number, missed: number): number {
  if (t.lt === 'fixed') return Math.max(0, t.fix);
  if (t.lt !== 'pct' || !(t.lp > 0 || t.mn > 0)) return 0;
  let fee = (t.basis === 'owed' ? owed : missed) * (t.lp / 100) * (t.per === 'year' ? 1 / 12 : 1);
  if (t.mn > 0) fee = Math.max(fee, t.mn);
  if (t.mx > 0) fee = Math.min(fee, t.mx);
  return Math.max(0, fee);
}

/**
 * Month by month balance. skip = how many months from now nothing is paid (0 = keep paying). after = the monthly payment once paying again (default: the usual one).
 * Month 1 is your next payment, so index 0 of the result is what you owe now.
 */
export function slipRun(bal: number, pay: number, skip: number, t: SlipTerms, after?: number): SlipRun {
  const out = [Math.max(0, bal)]; let B = Math.max(0, bal); let paid = 0; let m = 0;
  const i1 = t.ir / 1200; const i2 = (t.up ? t.ir2 : t.ir) / 1200;
  const pay2 = after && after > 0 ? after : pay;
  while (B > 0.005 && m < SLIP_MAX) {
    m++;
    if (skip > 0 && m <= skip) { B = B * (1 + i2); B += lateFee(t, B, m * pay); }
    else { B = B * (1 + (skip > 0 ? i2 : i1)); const p = Math.min(pay2, B); B -= p; paid += p; }
    out.push(Math.max(0, B));
  }
  return { bal: out, paid, end: out.length - 1, capped: B > 0.005 };
}

export type SlipCompare = { plan: SlipRun; slip: SlipRun; late: number; extra: number };
export function slipCompare(bal: number, pay: number, skip: number, t: SlipTerms): SlipCompare {
  const plan = slipRun(bal, pay, 0, t); const slip = slipRun(bal, pay, skip, t);
  return { plan, slip, late: slip.end - plan.end, extra: Math.max(0, slip.paid - plan.paid) };
}

/** The smallest monthly payment (whole currency units) that brings the end back to the planned month. null = not possible within 6 times the usual payment, or no time left. */
export function backOnTime(bal: number, pay: number, skip: number, t: SlipTerms): number | null {
  const plan = slipRun(bal, pay, 0, t);
  if (plan.capped || plan.end - skip <= 0) return null;
  const reach = (q: number) => { const r = slipRun(bal, pay, skip, t, q); return !r.capped && r.end <= plan.end; };
  let lo = pay, hi = pay * 6;
  if (!reach(hi)) return null;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reach(mid)) hi = mid; else lo = mid; }
  return Math.ceil(hi - 1e-9);
}
