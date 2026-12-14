// Pure maths for the newer Forecast cards: Low point, If your goal slips, Life on a date and Links between areas.
// Everything is worked out from what the person saved; nothing here reads or writes the app's data.

const DAY = 86400000;
const r2 = (n: number) => Math.round(n * 100) / 100;
const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const parse = (s: string) => new Date(s + 'T12:00:00');
const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const off = (s: string, today: Date) => Math.round((parse(s).getTime() - start(today).getTime() - 12 * 3600000) / DAY);
export const MONTH_DAYS = 30.44;

export type Pay = { name: string; date: string; amount: number };

// ---------- Low point ----------
/** The balance for each of the next `days` days with usual spending and the payments that have a date and an amount. Money coming in is not counted. */
export function lowPoint(now: number, daily: number, pays: Pay[], today: Date, days = 30) {
  const inside = pays.filter((p) => valid(p.date) && p.amount > 0 && off(p.date, today) >= 0 && off(p.date, today) < days).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const bars: number[] = [];
  for (let i = 0; i < days; i++) bars.push(r2(now - daily * i - inside.filter((p) => off(p.date, today) <= i).reduce((a, p) => a + p.amount, 0)));
  let lowDay = 0; bars.forEach((b, i) => { if (b < bars[lowDay] - 1e-9) lowDay = i; });
  const stack = inside.filter((p) => off(p.date, today) <= lowDay);
  const paid = r2(stack.reduce((a, p) => a + p.amount, 0));
  const lowDate = new Date(start(today).getTime() + lowDay * DAY + 12 * 3600000);
  return { ok: now > 0 || daily > 0 || inside.length > 0, bars, low: bars[lowDay], lowDay, lowDate, stack, paid, spent: r2(daily * lowDay), now, daily };
}

// ---------- If your goal slips ----------
/** What went into a goal each month, over the last `months` months (this month counts). The starting amount is left out.
 *  Like goalPace, a new month with nothing put in yet is skipped, so the months end with last month. */
export function paceLast(lines: { date: string; amt: number; src: string }[], months: number, now = new Date()): number {
  const k = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  const inThis = lines.some((l) => l.src !== 'start' && (l.date || '') >= k(now) && l.amt > 0);
  const end = inThis ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const from = new Date(end.getFullYear(), end.getMonth() - (months - 1), 1);
  const endKey = k(new Date(end.getFullYear(), end.getMonth() + 1, 1));
  return Math.max(0, lines.filter((l) => l.src !== 'start' && (l.date || '') >= k(from) && (l.date || '') < endKey).reduce((a, l) => a + l.amt, 0) / months);
}
const monthsTo = (left: number, pace: number) => (left <= 0.005 ? 0 : pace > 0.005 ? Math.ceil(left / pace - 1e-9) : null);
export type SlipReason = { k: 'slowed' | 'big' | 'miss'; delay: number };
/** The likeliest reasons a goal takes longer, each with how many months it adds, from the person's own numbers. */
export function goalSlip(i: { left: number; pace: number; recent: number; bigAhead: number; bigNames: string[] }) {
  const base = monthsTo(i.left, i.pace);
  if (i.left <= 0.005 || i.pace <= 0.005 || base == null) return { ok: false, base: 0, reasons: [] as SlipReason[] };
  const reasons: SlipReason[] = [];
  if (i.recent > 0.005 && i.recent < i.pace * 0.85) { const m = monthsTo(i.left, i.recent); if (m != null && m > base) reasons.push({ k: 'slowed', delay: m - base }); }
  if (i.bigAhead > 0.005) { const d = Math.ceil(i.bigAhead / i.pace - 1e-9); if (d > 0) reasons.push({ k: 'big', delay: d }); }
  reasons.push({ k: 'miss', delay: 1 });
  reasons.sort((a, b) => b.delay - a.delay);
  return { ok: true, base, reasons };
}

// ---------- Life on a date ----------
// `due` is the day of the month a commitment is paid, `paidNow` is true when this month's payment is already ticked,
// `left` is what is still owed (null for a fixed commitment such as rent, which has no balance).
export type LDDebt = { name: string; monthly: number; left: number | null; due: number; paidNow: boolean };
export type LDIn = {
  today: Date; moneyNow: number; hasMoney: boolean; incomeM: number; subsM: number; paceDay: number; billsM: number;
  debts: LDDebt[]; big: Pay[];
  tasks: { name: string; due: string; status: string }[]; doneRate: number;
  renew: { name: string; date: string }[]; sleep: { shortPerNight: number; nights: number } | null; lastYear: number | null;
};
/** How many due dates of a monthly payment fall after today and on or before `end`. This month's counts only when it is not paid yet. */
export function duesIn(due: number, paidNow: boolean, today: Date, end: Date): number {
  const t0 = start(today).getTime(), t1 = start(end).getTime(); let n = 0;
  for (let m = 0; m < 14; m++) {
    const y = today.getFullYear(), mo = today.getMonth() + m; const dim = new Date(y, mo + 1, 0).getDate();
    const d = new Date(y, mo, Math.min(Math.max(1, due || 1), dim)).getTime();
    if (d > t1) break;
    if (m === 0 ? (paidNow ? false : d >= t0) : d > t0) n++;
  }
  return n;
}
/** One view of a chosen date (1 day to 1 year ahead). Commitments are counted on their own due dates, so Debt left and Money agree. */
export function lifeOn(i: LDIn, target: Date) {
  const days = Math.min(365, Math.max(1, Math.round((start(target).getTime() - start(i.today).getTime()) / DAY)));
  const end = new Date(start(i.today).getTime() + days * DAY + 12 * 3600000);
  // Months as shown (1 decimal), so the steps multiply out exactly: 30 days = 1 month, 365 days = 12 months.
  const months = Math.max(0.1, Math.round((days / MONTH_DAYS) * 10) / 10);
  const inWin = (s: string) => valid(s) && off(s, i.today) > 0 && off(s, i.today) <= days;
  const big = i.big.filter((p) => p.amount > 0 && inWin(p.date)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const bigSum = r2(big.reduce((a, p) => a + p.amount, 0));
  // Each commitment: how many payments fall in the window, and what they add up to (a loan stops when it is paid off).
  const pays = i.debts.map((d) => { const n = duesIn(d.due, d.paidNow, i.today, end); const amt = d.left == null ? d.monthly * n : Math.min(d.left, d.monthly * n); return { name: d.name, n, amt: r2(amt), left: d.left == null ? null : r2(Math.max(0, d.left - amt)) }; });
  const commitPaid = r2(pays.reduce((a, p) => a + p.amt, 0));
  const income = r2(i.incomeM * months), subs = r2(i.subsM * months), spend = r2(i.paceDay * days), bills = r2(i.billsM * months);
  const money = i.hasMoney ? { now: i.moneyNow, income, commit: commitPaid, subs, spend, bills, paceDay: i.paceDay, billsM: i.billsM, incomeM: i.incomeM, subsM: i.subsM, big, bigSum, about: r2(i.moneyNow + income - commitPaid - subs - spend - bills - bigSum), months, far: days > 90, pays: pays.filter((p) => p.n > 0) } : null;
  const loans = pays.filter((p) => p.left != null); const owed = i.debts.filter((d) => d.left != null);
  const debt = owed.some((d) => (d.left as number) > 0.005) ? { now: r2(owed.reduce((a, d) => a + (d.left as number), 0)), paid: r2(loans.reduce((a, p) => a + p.amt, 0)), left: r2(loans.reduce((a, p) => a + (p.left as number), 0)) } : null;
  const open = i.tasks.filter((t) => t.status !== 'done' && valid(t.due) && off(t.due, i.today) <= days);
  const late = open.filter((t) => off(t.due, i.today) < 0).length;
  // Finished in the last 4 weeks, then carried over the days: done ÷ 28 × days, so the step shows whole tasks.
  const last28 = Math.round(i.doneRate * 28);
  const tasks = i.tasks.length ? { open: open.length, late, last28, done: Math.round((last28 / 28) * days) } : null;
  const renew = i.renew.filter((r) => inWin(r.date)).sort((a, b) => (a.date < b.date ? -1 : 1));
  // The total uses the per-night figure as shown (1 decimal), so Step 1 × the nights gives exactly the total.
  const pn = Math.round((i.sleep ? i.sleep.shortPerNight : 0) * 10) / 10;
  const sleep = i.sleep && pn > 0 ? { perNight: pn, nights: i.sleep.nights, total: Math.round(pn * days * 10) / 10 } : null;
  const tone: 'good' | 'warn' = money && money.about < 0 ? 'warn' : 'good';
  return { days, date: end, money, debt, tasks, renew, sleep, lastYear: i.lastYear, result: { tone } };
}

// ---------- Links between areas ----------
export type LDay = { k: string; sleep: number; spend: number; tasks: number };
export const LINK_GAP = 0.2;
export const LINK_MIN = 10; // days of data, the same minimum the Habit patterns use
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
// `hi` is the average on the short-night / weekend side and `lo` the other side (the names are kept; `dir` says which is larger).
export type Link = { k: 'sleepSpend' | 'sleepTasks' | 'weekend'; dir: 'more' | 'less'; lo: number; hi: number; nLo: number; nHi: number; n: number; early: boolean };
export const SHORT = 7; // a night under 7 hours counts as short, the adult guide the app uses everywhere (AASM and Sleep Research Society, 2015)
const GAP = LINK_GAP; // the two averages must differ by at least this share of the smaller one
function compare(k: Link['k'], A: number[], B: number[]): Link | null {
  // A = the "short sleep / weekend" side, B = the other side
  if (A.length < 3 || B.length < 3) return null;
  const a = avg(A), b = avg(B); const lo = Math.min(a, b), hi = Math.max(a, b);
  if (hi <= 0 || hi - lo < Math.max(1e-9, lo * GAP)) return null;
  const n = A.length + B.length;
  return { k, dir: a > b ? 'more' : 'less', lo: r2(b), hi: r2(a), nLo: B.length, nHi: A.length, n, early: n < 20 };
}
/** What tends to follow a short night, and weekend vs weekday spending. Only with enough days; never a cause. Days are oldest first. */
export function links(all: LDay[]) {
  // Days with nothing logged at all are left out, so a blank day is not read as "spent nothing".
  const days = all.filter((d) => d.sleep > 0 || d.spend > 0 || d.tasks > 0);
  const logged = days.filter((d) => d.sleep > 0);
  if (logged.length < LINK_MIN) return { ok: false, days: logged.length, items: [] as Link[] };
  const short: LDay[] = [], good: LDay[] = [];
  for (let i = 1; i < days.length; i++) { const p = days[i - 1]; if (p.sleep <= 0) continue; (p.sleep < SHORT ? short : good).push(days[i]); }
  const items: Link[] = [];
  const s1 = compare('sleepSpend', short.map((d) => d.spend), good.map((d) => d.spend)); if (s1) items.push(s1);
  const s2 = compare('sleepTasks', short.map((d) => d.tasks), good.map((d) => d.tasks)); if (s2) items.push(s2);
  const we: number[] = [], wd: number[] = [];
  days.forEach((d) => { if (!valid(d.k)) return; const w = parse(d.k).getDay(); (w === 0 || w === 6 ? we : wd).push(d.spend); });
  const s3 = compare('weekend', we, wd); if (s3) items.push(s3);
  return { ok: true, days: logged.length, items };
}

// ---------- This month's end (one estimate for the whole app) ----------
// The same guess Finance Rewind shows in Future mode (forecastMonth), reshaped for the Forecast cards so the two never disagree.
export type MonthEndIn = { ok: boolean; income: number; incomeGuessed: boolean; commit: number; savings: number; spentSoFar: number; dailyRest: number; billsToCome: number; pace: number; daysLeft: number; day: number; paceHist: number | null; left: number; leftLow: number; leftHigh: number };
export function monthEndOf(F: MonthEndIn, cutPct = 0) {
  const rest = r2(F.dailyRest * (1 - cutPct));
  const end = r2(F.left + F.dailyRest * cutPct);
  return { income: F.income, guessed: F.incomeGuessed, commit: F.commit, savings: F.savings, spent: F.spentSoFar, pace: F.pace, daysLeft: F.daysLeft, rest, bills: F.billsToCome, end, low: r2(F.leftLow + F.dailyRest * cutPct), high: r2(F.leftHigh + F.dailyRest * cutPct), enough: F.ok && (F.day >= 5 || F.paceHist != null), dayNo: F.day };
}
