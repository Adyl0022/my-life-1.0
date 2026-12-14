import { keyD, addDays, parseK, diffDays } from './fasting';
import { nextMonthly, anchorOf } from './repeatDate';

// Pure sums behind Forecast > Tasks, from the Daily Planner list.
export type FTask = { id?: number; name: string; due: string; status: string; prio?: string; repeat?: string; doneAt?: string; rd?: number };

const today0 = () => new Date();
const tk = (o: number, t = today0()) => keyD(addDays(t, o));
const open = (x: FTask) => x.status !== 'done';
export const isPrio = (x: FTask) => x.prio === 'High';
const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

// ---------- Late tasks ----------
// `rest` are the days the person marked as rest days in Gentle Day; a task that was due on one of them is not counted as late.
export function lateBase(ts: FTask[], t = today0(), rest: string[] = []) {
  const k0 = keyD(t);
  const late = ts.filter((x) => open(x) && valid(x.due) && x.due < k0 && rest.indexOf(x.due) < 0);
  const oldest = late.length ? late.map((x) => diffDays(t, parseK(x.due))).reduce((a, b) => Math.max(a, b), 0) : 0;
  return { late: late.length, oldest, prio: late.filter(isPrio).length };
}
// Days to clear `late` at `perDay` a day, counting today as the first day.
export const daysToClear = (late: number, perDay: number) => (late > 0 ? Math.ceil(late / perDay - 1e-9) : 0);

// ---------- Repeats ----------
const stepOnce = (d: Date, r: string, anchor = 0) => { const m = /^d:(\d+)$/.exec(r); const x = new Date(d); if (m) x.setDate(x.getDate() + +m[1]); else if (r === 'day') x.setDate(x.getDate() + 1); else if (r === 'week') x.setDate(x.getDate() + 7); else if (r === 'month') return parseK(nextMonthly(keyD(d), anchor)); else x.setFullYear(x.getFullYear() + 100); return x; };
// Dates (as offsets from today) a task falls on within the next `n` days, repeats included.
export function hitsIn(x: FTask, n: number, t = today0()) {
  if (!open(x) || !valid(x.due)) return [] as number[];
  const r = x.repeat || 'none'; const out: number[] = [];
  const hm = /^h:(\d+)$/.exec(r);
  if (hm) { const per = Math.max(1, Math.floor(24 / +hm[1])); for (let o = 0; o < n; o++) for (let i = 0; i < per; i++) out.push(o); return out; }
  let d = parseK(x.due); let g = 0;
  if (r === 'none') { const o = diffDays(d, t); return o >= 0 && o < n ? [o] : []; }
  const an = anchorOf(x);
  while (diffDays(d, t) < 0 && g++ < 2000) d = stepOnce(d, r, an);
  while (diffDays(d, t) < n && g++ < 4000) { out.push(diffDays(d, t)); d = stepOnce(d, r, an); }
  return out;
}
export function repeatsAhead(ts: FTask[], n = 30, t = today0()) {
  const rep = ts.filter((x) => open(x) && x.repeat && x.repeat !== 'none');
  const rows = rep.map((x) => ({ name: x.name, n: hitsIn(x, n, t).length, repeat: x.repeat || '' })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
  return { tasks: rows.length, total: rows.reduce((a, r) => a + r.n, 0), rows };
}

// ---------- Next 7 days ----------
export function weekLoad(ts: FTask[], t = today0()) {
  const per = Array.from({ length: 7 }, () => 0);
  ts.forEach((x) => hitsIn(x, 7, t).forEach((o) => { per[o]++; }));
  const max = Math.max(...per), min = Math.min(...per);
  return { per, total: per.reduce((a, b) => a + b, 0), busy: per.indexOf(max), light: per.indexOf(min), max, min };
}

// ---------- Done rate ----------
// Of the tasks due in the last 30 days (today not counted), how many are done.
export function doneRate(ts: FTask[], t = today0()) {
  const a = tk(-30, t), b = keyD(t);
  const due = ts.filter((x) => valid(x.due) && x.due >= a && x.due < b);
  const done = due.filter((x) => !open(x)).length;
  return { due: due.length, done, pct: due.length ? Math.round((done / due.length) * 100) : 0 };
}

// ---------- Best day and run ----------
export function bestDay(ts: FTask[], t = today0()) {
  const cut = tk(-56, t); const by = [0, 0, 0, 0, 0, 0, 0];
  ts.forEach((x) => { if (!open(x) && valid(x.doneAt || '') && (x.doneAt as string) >= cut) by[parseK(x.doneAt as string).getDay()]++; });
  const total = by.reduce((a, b) => a + b, 0); const max = Math.max(...by);
  return { by, total, best: by.indexOf(max), max };
}
export function doneRun(ts: FTask[], t = today0()) {
  const days = new Set(ts.filter((x) => !open(x) && valid(x.doneAt || '')).map((x) => x.doneAt as string));
  const on = (o: number) => days.has(tk(o, t));
  let cur = 0, o = on(0) ? 0 : -1; while (on(o)) { cur++; o--; }
  let best = 0, run = 0; for (let i = -365; i <= 0; i++) { if (on(i)) { run++; best = Math.max(best, run); } else run = 0; }
  const need = Math.max(0, best + 1 - cur);
  return { cur, best, todayIn: on(0), need, endOff: need > 0 ? (on(0) ? 1 : 0) + need - 1 : 0 };
}

// ---------- Priority ----------
export function prioSoon(ts: FTask[], t = today0()) {
  const k7 = tk(6, t);
  return ts.filter((x) => open(x) && isPrio(x) && valid(x.due) && x.due <= k7).map((x) => ({ name: x.name, off: diffDays(parseK(x.due), t) })).sort((a, b) => a.off - b.off);
}
