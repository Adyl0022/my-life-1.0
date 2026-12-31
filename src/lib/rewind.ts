// Finance Rewind: compare any two months of My Finance. Pure functions only (no screens, no storage),
// so every number can be tested. The screen passes in what it already reads (income, spending, commitments, accounts).

export type RwSpend = { amt: number; date: string; cat?: string };
export type RwAcc = { name: string; liab: boolean; start: number; since: string; lines: { date: string; delta: number }[] };
export type RwIn = {
  inc: Record<string, Record<string, number>>;
  spends: RwSpend[];
  commitOf: (ym: string) => number;
  commitRowsOf: (ym: string) => { name: string; amt: number }[];
  accounts: RwAcc[];
  /** True when income of that month was paid into one of your accounts (optional). */
  incLinked?: (ym: string) => boolean;
  /** The month that is still running. Its commitments count from day one, and it is never judged as good or bad against a full month. */
  cur?: string;
};
export type RwRow = { name: string; now: number; prev: number };
export type RwKey = 'income' | 'spent' | 'savings' | 'categories' | 'commitments' | 'accounts';
export type RwItem = { key: RwKey; label: string; title: string; now: number; prev: number; good: 'up' | 'down'; share: number | null; history: number[]; rows: RwRow[]; note?: string;
  /** True when one of the two months is still running, so more or less is not good or bad yet. */
  open?: boolean;
  /** Which months of the history count for average, highest and lowest: finished months with records. */
  use?: boolean[] };

const r2 = (n: number) => Math.round(n * 100) / 100;
// Income is saved under short keys; show the same names as the My Finance income list.
const INCOME_NAMES: Record<string, string> = { salary: 'Basic salary', overtime: 'Overtime', claim: 'Claim', sunday: 'Sunday work', holiday: 'Public holiday work', other: 'Other' };
export const incomeName = (k: string) => INCOME_NAMES[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1) : 'Other');
const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-11" moved by n months (negative goes back). */
export function ymShift(ym: string, n: number): string {
  const y = parseInt(ym.slice(0, 4), 10), m = parseInt(ym.slice(5, 7), 10) - 1 + n;
  const yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  return yy + '-' + pad(mm + 1);
}
/** The last n months, oldest first, ending with ym. */
export const monthsBack = (ym: string, n: number): string[] => Array.from({ length: n }, (_, i) => ymShift(ym, i - (n - 1)));
export const defaultPair = (cur: string) => ({ a: cur, b: ymShift(cur, -1) });
export const canCompare = (a: string, b: string) => !!a && !!b && a !== b;

export const SUBS_ROW = 'Subscriptions still to come';
/** The rows under Commitments: each loan or bill, plus one row for subscriptions not charged yet this month, so the rows add up to the total. */
export const commitRows = (loans: { name: string; amt: number }[], subsToCome: number) => (subsToCome > 0.005 ? [...loans, { name: SUBS_ROW, amt: r2(subsToCome) }] : loans);
const CARD_NOTE = 'Cards and loans are taken off, because they are money you owe.';

export type MonthFig = { ym: string; income: number; spent: number; savings: number; commit: number; byCat: Record<string, number>; has: boolean };
export function monthFigures(d: RwIn, ym: string): MonthFig {
  const income = r2(Object.values((d.inc && d.inc[ym]) || {}).reduce((a: number, x: any) => a + (Number(x) || 0), 0));
  const byCat: Record<string, number> = {}; let spent = 0, savings = 0;
  (d.spends || []).forEach((p) => {
    if ((p.date || '').slice(0, 7) !== ym) return;
    if (p.cat === 'Savings') savings += p.amt; else { spent += p.amt; const k = p.cat || 'Other'; byCat[k] = r2((byCat[k] || 0) + p.amt); }
  });
  spent = r2(spent); savings = r2(savings);
  const commit = income > 0 || spent > 0 || savings > 0 || ym === d.cur ? r2(d.commitOf(ym) || 0) : 0;
  return { ym, income, spent, savings, commit, byCat, has: income > 0 || spent > 0 || savings > 0 };
}

/** What each account held at the end of the month. Cards and loans count as money owed (negative). An account that did not exist yet is left out. */
export function accountsAt(d: RwIn, ym: string): { total: number; rows: { name: string; amt: number }[] } {
  const end = ym + '-31';
  const rows = (d.accounts || []).filter((a) => (a.since || '').slice(0, 7) <= ym).map((a) => {
    const bal = a.start + a.lines.filter((l) => (l.date || '') <= end).reduce((s, l) => s + l.delta, 0);
    return { name: a.name, amt: r2(a.liab ? -bal : bal) };
  });
  return { total: r2(rows.reduce((s, r) => s + r.amt, 0)), rows };
}

export type Cmp = { diff: number; pct: number; better: boolean | null };
/** Difference between this month and last month. "better" is null when nothing changed. */
export function compare(now: number, prev: number, good: 'up' | 'down'): Cmp {
  const diff = r2(now - prev);
  return { diff, pct: prev ? Math.round((diff / Math.abs(prev)) * 100) : 0, better: diff === 0 ? null : (diff > 0) === (good === 'up') };
}

/** A percentage for display. Anything past 999 is written ">999%" so it never overflows a small box. */
export const pctLabel = (pct: number): string => (Math.abs(pct) > 999 ? (pct > 0 ? '>999%' : '<-999%') : (pct > 0 ? '+' : '') + pct + '%');

/** Average, highest and lowest. With `use`, months without records and the month still running are left out (when at least one month is left). */
export function historyStats(h: number[], use?: boolean[]): { avg: number; hi: number; lo: number } {
  if (!h.length) return { avg: 0, hi: 0, lo: 0 };
  let ix = h.map((_, i) => i).filter((i) => !use || use[i]); if (!ix.length) ix = h.map((_, i) => i);
  let hi = ix[0], lo = ix[0]; ix.forEach((i) => { if (h[i] > h[hi]) hi = i; if (h[i] < h[lo]) lo = i; });
  return { avg: r2(ix.reduce((a, i) => a + h[i], 0) / ix.length), hi, lo };
}

const mergeRows = (now: Record<string, number>, prev: Record<string, number>, max = 5): RwRow[] => {
  const names = Array.from(new Set([...Object.keys(now), ...Object.keys(prev)]));
  const all = names.map((n) => ({ name: n, now: r2(now[n] || 0), prev: r2(prev[n] || 0) })).sort((a, b) => b.now - a.now || b.prev - a.prev);
  if (all.length <= max) return all;
  const head = all.slice(0, max - 1), rest = all.slice(max - 1);
  const restRow = { name: 'Other', now: r2(rest.reduce((a, r) => a + r.now, 0)), prev: r2(rest.reduce((a, r) => a + r.prev, 0)) };
  const same = head.find((r) => r.name === 'Other');
  if (same) { same.now = r2(same.now + restRow.now); same.prev = r2(same.prev + restRow.prev); return head; }
  return [...head, restRow];
};
const asMap = (rows: { name: string; amt: number }[]) => { const o: Record<string, number> = {}; rows.forEach((r) => { o[r.name] = r2((o[r.name] || 0) + r.amt); }); return o; };
const pctOf = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 100) : null);

// Subscriptions not charged yet count in this month's commitments (the same as Money Left). Once charged they are saved as spending,
// so past months show them under Spent instead. Say so whenever such a row is shown.
const subsNote = (d: RwIn, ym: string) => (d.commitRowsOf(ym).some((r) => r.name === SUBS_ROW) ? SUBS_ROW + ' this month are counted here. In past months they are under Spent, once they were charged.' : undefined);

/** The six items shown around the hologram. a is this month, b is the month it is compared with. */
export function rewindItems(d: RwIn, a: string, b: string): RwItem[] {
  const A = monthFigures(d, a), B = monthFigures(d, b), six = monthsBack(a, 6), F = six.map((ym) => monthFigures(d, ym));
  const incRows = (ym: string) => { const o: Record<string, number> = {}; Object.keys((d.inc && d.inc[ym]) || {}).forEach((k) => { const n = incomeName(k); o[n] = r2((o[n] || 0) + (Number(d.inc[ym][k]) || 0)); }); return o; };
  const top = Object.keys(A.byCat).sort((x, y) => A.byCat[y] - A.byCat[x])[0] || '';
  const catRows = mergeRows(A.byCat, B.byCat);
  const cA = accountsAt(d, a), cB = accountsAt(d, b);
  const open = !!d.cur && (a === d.cur || b === d.cur), use = F.map((x) => x.has && x.ym !== d.cur), useAcc = six.map((ym) => accountsAt(d, ym).rows.length > 0);
  const out: RwItem[] = [
    { key: 'income', label: 'Income', title: 'Income', now: A.income, prev: B.income, good: 'up', share: null, history: F.map((x) => x.income), rows: mergeRows(incRows(a), incRows(b)) },
    { key: 'spent', label: 'Spent', title: 'Spent', now: A.spent, prev: B.spent, good: 'down', share: pctOf(A.spent, A.income), history: F.map((x) => x.spent), rows: catRows },
    { key: 'savings', label: 'Savings', title: 'Savings', now: A.savings, prev: B.savings, good: 'up', share: pctOf(A.savings, A.income), history: F.map((x) => x.savings), rows: [{ name: 'Saved', now: A.savings, prev: B.savings }] },
    { key: 'categories', label: 'Categories', title: top || 'No spending', now: top ? A.byCat[top] : 0, prev: top ? B.byCat[top] || 0 : 0, good: 'down', share: top ? pctOf(A.byCat[top], A.spent) : null, history: F.map((x) => (top ? x.byCat[top] || 0 : 0)), rows: catRows },
    { key: 'commitments', label: 'Commitments', title: 'Commitments', now: A.commit, prev: B.commit, good: 'down', share: pctOf(A.commit, A.income), history: F.map((x) => x.commit), rows: mergeRows(asMap(d.commitRowsOf(a)), asMap(d.commitRowsOf(b))), note: subsNote(d, a) },
    { key: 'accounts', label: 'Accounts', title: 'Accounts', now: cA.total, prev: cB.total, good: 'up', share: null, history: six.map((ym) => accountsAt(d, ym).total), rows: mergeRows(asMap(cA.rows.map((r) => ({ name: r.name, amt: r.amt }))), asMap(cB.rows.map((r) => ({ name: r.name, amt: r.amt })))), note: CARD_NOTE },
  ];
  // Commitments are known for the whole month from day one, and an account balance is what it is, so only the money that is still moving waits for the month to end.
  // Subscriptions still to come sit under Commitments this month but under Spent in past months, so that is not a like for like change either.
  const subs = !!(subsNote(d, a) || subsNote(d, b));
  return out.map((x) => ({ ...x, open: x.key === 'commitments' ? subs : open && x.key !== 'accounts', use: x.key === 'accounts' ? useAcc : use }));
}

/** Every spending category for the two months, biggest first (no cut-off). */
export function categoryRows(d: RwIn, a: string, b: string): RwRow[] { return mergeRows(monthFigures(d, a).byCat, monthFigures(d, b).byCat, 999); }
/** Every account for the two months. Cards and loans are negative (owed). */
export function accountRows(d: RwIn, a: string, b: string): RwRow[] { return mergeRows(asMap(accountsAt(d, a).rows), asMap(accountsAt(d, b).rows), 999); }
/** The last n months for the Trend tab, oldest first. */
export function trendRows(d: RwIn, a: string, n = 6): (MonthFig & { rate: number | null })[] {
  return monthsBack(a, n).map((ym) => { const m = monthFigures(d, ym); return { ...m, rate: m.income > 0 ? Math.round((m.savings / m.income) * 100) : null }; });
}

/** A short form of a big amount for small boxes: 1,250,000 becomes "1.25M". The unit words follow the phone's language. */
export function shortAmount(v: number, _dec: number, locale: string): string {
  try { return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 } as any).format(v); } catch (e) { /* fall back below */ }
  const abs = Math.abs(v), sign = v < 0 ? '-' : '';
  const [div, suf] = abs >= 1e9 ? [1e9, 'B'] : abs >= 1e6 ? [1e6, 'M'] : abs >= 1e3 ? [1e3, 'K'] : [1, ''];
  return sign + String(Math.round((abs / div) * 100) / 100) + suf;
}

/** The full amount if it fits the room (in characters), then without small coins, then the short form. */
export function fitAmount(v: number, dec: number, locale: string, room: number): string {
  const fmt = (n: number) => { try { return n.toLocaleString(locale, { minimumFractionDigits: n === v ? dec : 0, maximumFractionDigits: n === v ? dec : 0 }); } catch (e) { return n.toFixed(dec); } };
  const full = fmt(v); if (full.length <= room) return full;
  const whole = Math.round(v).toLocaleString(locale, { maximumFractionDigits: 0 }); if (whole.length <= room) return whole;
  return shortAmount(v, dec, locale);
}

// ---------------- Future: a careful guess of how this month will end ----------------
// How it guesses (each part is shown to the user as a step):
// 1. Day-to-day spending: the daily pace so far, blended with the pace of the last 3 full months. Early in the month the past months
//    count more, later this month counts more, so one big day at the start does not swing the guess.
// 2. Big one-off buys and bills are left out of the pace (they do not repeat every day).
// 3. Bills that came in each of the last months but not yet this month are added as "still to come".
// 4. A likely range is given from how much your daily spending moves up and down.
export type Forecast = {
  ym: string; day: number; dim: number; daysLeft: number; ok: boolean; level: 'early' | 'fair' | 'good';
  income: number; incomeGuessed: boolean; incomeToCome: number; commit: number; savings: number;
  spentSoFar: number; regularSoFar: number; oneOffSoFar: number; paceNow: number; paceHist: number | null; pace: number; weightNow: number;
  dailyRest: number; billsToCome: number; spent: number; low: number; high: number; left: number; leftLow: number; leftHigh: number;
  byCat: Record<string, number>; top: string; accountsNow: number; accountsEnd: number; commitLeft: number;
};
const isBill = (p: RwSpend) => p.cat === 'Bills';
const bigLine = (room: number, items: RwSpend[]) => {
  const amts = items.map((p) => p.amt).sort((a, b) => a - b);
  const med = amts.length ? amts[Math.floor(amts.length / 2)] : 0;
  return Math.max(room > 0 ? room * 0.15 : 0, med * 4, 1e-9);
};
function regularOf(d: RwIn, ym: string, room: number) {
  const items = (d.spends || []).filter((p) => (p.date || '').slice(0, 7) === ym && p.cat !== 'Savings');
  const big = bigLine(room, items.filter((p) => !isBill(p)));
  let reg = 0, one = 0; const days: Record<string, number> = {}; const bills: Record<string, number> = {};
  items.forEach((p) => { if (isBill(p) || p.amt >= big) { one += p.amt; if (isBill(p)) bills.Bills = (bills.Bills || 0) + p.amt; } else { reg += p.amt; days[p.date] = (days[p.date] || 0) + p.amt; } });
  return { reg: r2(reg), one: r2(one), days, bills, items };
}
const dimOf = (ym: string) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();

export function forecastMonth(d: RwIn, ym: string, now: Date, accountsNow = 0, commitLeft = 0): Forecast {
  const dim = dimOf(ym), day = Math.min(dim, Math.max(1, now.getDate())), daysLeft = dim - day;
  const M = monthFigures(d, ym);
  // Income: what is saved this month, or the average of the last 3 months that had income.
  const past3 = [1, 2, 3].map((k) => monthFigures(d, ymShift(ym, -k)));
  const incHist = past3.filter((m) => m.income > 0);
  const incomeGuessed = M.income <= 0 && incHist.length > 0;
  const income = M.income > 0 ? M.income : incHist.length ? r2(incHist.reduce((a, m) => a + m.income, 0) / incHist.length) : 0;
  const commit = r2(d.commitOf(ym) || 0);
  const room = Math.max(0, income - commit - M.savings);
  const cur = regularOf(d, ym, room);
  const paceNow = cur.reg / day;
  // Past pace: day-to-day spending of the last 3 full months that had any spending.
  const hist = past3.map((m, i) => ({ m, r: regularOf(d, ymShift(ym, -(i + 1)), Math.max(0, (m.income || income) - (d.commitOf(m.ym) || 0) - m.savings)), dim: dimOf(m.ym) })).filter((x) => x.m.spent > 0);
  const paceHist = hist.length ? hist.reduce((a, x) => a + x.r.reg / x.dim, 0) / hist.length : null;
  const weightNow = paceHist == null ? 1 : Math.min(1, day / 20);
  const pace = paceHist == null ? paceNow : weightNow * paceNow + (1 - weightNow) * paceHist;
  const dailyRest = r2(pace * daysLeft);
  // Bills seen in most of the last months but not yet this month.
  const billHist = hist.map((x) => Object.values(x.r.bills).reduce((a, b) => a + b, 0));
  const billAvg = billHist.length >= 2 ? billHist.reduce((a, b) => a + b, 0) / billHist.length : 0;
  const billsNow = Object.values(cur.bills).reduce((a, b) => a + b, 0);
  const billsToCome = daysLeft > 0 ? r2(Math.max(0, billAvg - billsNow)) : 0;
  const spent = r2(M.spent + dailyRest + billsToCome);
  // Likely range from how much daily spending moved, both this month and before.
  const vals: number[] = []; for (let i = 1; i <= day; i++) vals.push(cur.days[ym + '-' + String(i).padStart(2, '0')] || 0);
  const mean = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
  const sd = Math.sqrt(vals.reduce((a, v) => a + (v - mean) * (v - mean), 0) / Math.max(1, vals.length - 1));
  // Early in the month there are too few days to know how much spending moves, so the days of the past months are used too.
  const hv: number[] = []; hist.forEach((x) => { for (let i = 1; i <= x.dim; i++) hv.push(x.r.days[x.m.ym + '-' + String(i).padStart(2, '0')] || 0); });
  const hm = hv.reduce((a, b) => a + b, 0) / Math.max(1, hv.length), sdHist = Math.sqrt(hv.reduce((a, v) => a + (v - hm) * (v - hm), 0) / Math.max(1, hv.length - 1));
  const sdUse = hv.length ? weightNow * sd + (1 - weightNow) * sdHist : sd;
  const spread = daysLeft > 0 ? r2(1.28 * sdUse * Math.sqrt(daysLeft) + billsToCome * 0.25) : 0;
  const low = r2(Math.max(M.spent, spent - spread)), high = r2(spent + spread);
  const left = r2(income - commit - M.savings - spent);
  // Categories: what is spent so far, plus the rest of the day-to-day spending shared the same way as so far (or as in past months).
  const share: Record<string, number> = {};
  const baseItems = cur.reg > 0 ? cur.items : hist.flatMap((x) => x.r.items);
  const big = bigLine(room, baseItems.filter((p) => !isBill(p)));
  let tot = 0; baseItems.forEach((p) => { if (!isBill(p) && p.amt < big) { const k = p.cat || 'Other'; share[k] = (share[k] || 0) + p.amt; tot += p.amt; } });
  const byCat: Record<string, number> = { ...M.byCat };
  Object.keys(share).forEach((k) => { byCat[k] = r2((byCat[k] || 0) + (tot > 0 ? (dailyRest * share[k]) / tot : 0)); });
  if (billsToCome > 0) byCat.Bills = r2((byCat.Bills || 0) + billsToCome);
  const top = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a])[0] || '';
  const level: Forecast['level'] = day < 5 && paceHist == null ? 'early' : day >= 15 || (paceHist != null && day >= 7) ? 'good' : 'fair';
  // Income guessed for this month (none saved yet) is still to come. It is added to the accounts only when your income
  // usually goes into an account, otherwise the accounts never see it.
  const linked = !!d.incLinked && past3.some((m) => m.income > 0 && (d.incLinked as (ym: string) => boolean)(m.ym));
  const incomeToCome = incomeGuessed && linked && daysLeft > 0 ? income : 0;
  const accountsEnd = r2(accountsNow + incomeToCome - dailyRest - billsToCome - commitLeft);
  return {
    ym, day, dim, daysLeft, ok: income > 0 || M.spent > 0 || paceHist != null, level, income, incomeGuessed, commit, savings: M.savings,
    spentSoFar: M.spent, regularSoFar: cur.reg, oneOffSoFar: cur.one, paceNow: r2(paceNow), paceHist: paceHist == null ? null : r2(paceHist), pace: r2(pace), weightNow: Math.round(weightNow * 100) / 100,
    dailyRest, billsToCome, spent, low, high, left, leftLow: r2(income - commit - M.savings - high), leftHigh: r2(income - commit - M.savings - low),
    byCat, top, accountsNow: r2(accountsNow), accountsEnd, commitLeft: r2(commitLeft), incomeToCome: r2(incomeToCome),
  };
}

/** The six panels in Future mode: the guess for the end of this month, compared with last month. */
export function futureItems(d: RwIn, F: Forecast): RwItem[] {
  const b = ymShift(F.ym, -1), B = monthFigures(d, b), five = monthsBack(b, 5), H = five.map((ym) => monthFigures(d, ym));
  const catRows = mergeRows(F.byCat, B.byCat);
  const accB = accountsAt(d, b).total;
  const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);
  const use = [...H.map((x) => x.has), false], useAcc = [...five.map((ym) => accountsAt(d, ym).rows.length > 0), false];
  const out: RwItem[] = [
    { key: 'income', label: 'Income', title: 'Income', now: F.income, prev: B.income, good: 'up', share: null, history: [...H.map((x) => x.income), F.income], rows: [] },
    { key: 'spent', label: 'Spent', title: 'Spent', now: F.spent, prev: B.spent, good: 'down', share: pct(F.spent, F.income), history: [...H.map((x) => x.spent), F.spent], rows: catRows },
    { key: 'savings', label: 'Savings', title: 'Savings', now: F.savings, prev: B.savings, good: 'up', share: pct(F.savings, F.income), history: [...H.map((x) => x.savings), F.savings], rows: [] },
    { key: 'categories', label: 'Categories', title: F.top || 'No spending', now: F.top ? F.byCat[F.top] : 0, prev: F.top ? B.byCat[F.top] || 0 : 0, good: 'down', share: F.top ? pct(F.byCat[F.top], F.spent) : null, history: [...H.map((x) => (F.top ? x.byCat[F.top] || 0 : 0)), F.top ? F.byCat[F.top] : 0], rows: catRows },
    { key: 'commitments', label: 'Commitments', title: 'Commitments', now: F.commit, prev: B.commit, good: 'down', share: pct(F.commit, F.income), history: [...H.map((x) => x.commit), F.commit], rows: [], note: subsNote(d, F.ym) },
    { key: 'accounts', label: 'Accounts', title: 'Accounts', now: F.accountsEnd, prev: accB, good: 'up', share: null, history: [...five.map((ym) => accountsAt(d, ym).total), F.accountsEnd], rows: [], note: CARD_NOTE },
  ];
  // Savings are never guessed: only what was put aside so far is shown, so it is not judged yet.
  return out.map((x) => ({ ...x, open: (x.key === 'savings' && F.daysLeft > 0) || (x.key === 'commitments' && !!subsNote(d, F.ym)), use: x.key === 'accounts' ? useAcc : use }));
}
