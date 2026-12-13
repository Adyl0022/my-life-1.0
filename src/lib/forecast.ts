// Forecast: plain sums that look ahead from what the person has logged. No interest rates are stored in the app,
// so debt sums count months; savings sums use simple monthly growth with three example rates.

// ---------- Debts ----------
export type DP = { name: string; r: number; m: number; start: number; n: number };

// Month of the last payment for one debt paying `monthly` (0 = this month, -1 = nothing left).
export const ownEnd = (p: DP, r: number, monthly: number) => (r <= 0.005 ? -1 : p.start + Math.ceil(r / monthly - 1e-9) - 1);

// Month by month: each debt gets its own monthly payment, and any spare money (the extra, plus the monthly of a debt
// that has finished) goes to the debt with the least left. Gives the month of the last payment for each debt (-1 = already clear).
export function snowball(ps: DP[], rem: number[], extra: number): number[] {
  const r = rem.slice(); const end: number[] = r.map((x) => (x > 0.005 ? -2 : -1)); const first = Math.min(...ps.map((p) => p.start));
  for (let t = 0; t < 1200 && r.some((x) => x > 0.005); t++) {
    let b = t >= first ? extra : 0;
    ps.forEach((p) => { if (t >= p.start) b += p.m; });
    ps.forEach((p, i) => { if (t >= p.start && r[i] > 0.005) { const pay = Math.min(p.m, r[i]); r[i] -= pay; b -= pay; } });
    while (b > 0.005) {
      let j = -1; r.forEach((x, i) => { if (x > 0.005 && t >= ps[i].start && (j < 0 || x < r[j])) j = i; });
      if (j < 0) break; const pay = Math.min(b, r[j]); r[j] -= pay; b -= pay;
    }
    r.forEach((x, i) => { if (x <= 0.005 && end[i] === -2) end[i] = t; });
  }
  return end;
}

// ---------- Savings goals ----------
// What went into a goal each month, over the last 6 months (this month counts as one). The starting amount is left out,
// because it was not saved during these months. Months before the goal was made are not counted.
export function goalPace(lines: { date: string; amt: number; src: string }[], made: string, now = new Date()): { pace: number; months: number; put: number } {
  const from = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const madeD = made ? new Date(made.slice(0, 10) + 'T12:00:00') : from;
  const start = madeD > from ? new Date(madeD.getFullYear(), madeD.getMonth(), 1) : from;
  const months = Math.max(1, (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1);
  const key = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  const put = lines.filter((l) => l.src !== 'start' && (l.date || '') >= key(start)).reduce((a, l) => a + l.amt, 0);
  return { pace: Math.max(0, put / months), months, put: Math.max(0, put) };
}
// Months to reach a target from `left`, saving `pace` a month (null when there is no pace).
export const monthsTo = (left: number, pace: number): number | null => (left <= 0.005 ? 0 : pace > 0.005 ? Math.ceil(left / pace - 1e-9) : null);

// ---------- Month end ----------
// Money Left at the end of this month, if daily spending carries on as it has (bills and big one-off buys left out of the pace).
export type MonthEnd = { income: number; commit: number; savings: number; spent: number; pace: number; daysLeft: number; rest: number; end: number; enough: boolean; dayNo: number };
export function monthEnd(L: { income: number; commit: number; savings: number; spent: number; pace: number; daysLeft: number; projLeft: number; dayNo: number }): MonthEnd {
  const rest = Math.max(0, L.pace * Math.max(0, L.daysLeft - 1));
  return { income: L.income, commit: L.commit, savings: L.savings, spent: L.spent, pace: L.pace, daysLeft: L.daysLeft, rest, end: L.income - L.commit - L.savings - L.spent - rest, enough: L.dayNo >= 5, dayNo: L.dayNo };
}

// ---------- Safety fund ----------
// How many months of usual costs (bills plus everyday spending) the money you have could cover.
export function safety(have: number, need: number, target: number, pace: number) {
  const months = need > 0 ? have / need : 0; const goal = need * target; const short = Math.max(0, goal - have);
  return { months, goal, short, monthsToGoal: monthsTo(short, pace) };
}

// ---------- Savings by age ----------
// Fidelity's rule of thumb: savings for later life as a multiple of a year's income, reaching 10 times by 67.
export const CHECKS: [number, number][] = [[30, 1], [35, 2], [40, 3], [45, 4], [50, 6], [55, 7], [60, 8], [67, 10]];
export function ageMultiple(age: number): number | null {
  if (!(age >= 30)) return null;
  if (age >= 67) return 10;
  for (let i = 0; i < CHECKS.length - 1; i++) {
    const [a1, m1] = CHECKS[i], [a2, m2] = CHECKS[i + 1];
    if (age >= a1 && age <= a2) return Math.round((m1 + ((m2 - m1) * (age - a1)) / (a2 - a1)) * 10) / 10;
  }
  return null;
}
export const nextCheck = (age: number): [number, number] | null => CHECKS.find(([a]) => a > age) || null;

// ---------- Later life ----------
// Money now plus a monthly amount, growing at a yearly rate (added monthly).
export function grow(now: number, monthly: number, years: number, rate: number): number {
  const n = Math.max(0, Math.round(years * 12)); const r = rate / 12;
  if (n === 0) return now;
  if (Math.abs(r) < 1e-9) return now + monthly * n;
  const f = Math.pow(1 + r, n);
  return now * f + monthly * ((f - 1) / r);
}
// What a future amount is worth in today's money, if prices rise by `infl` a year.
export const todayMoney = (fv: number, years: number, infl = 0.03) => fv / Math.pow(1 + infl, Math.max(0, years));
export const RATES = [0.02, 0.04, 0.06];
export const INFL = 0.03;
