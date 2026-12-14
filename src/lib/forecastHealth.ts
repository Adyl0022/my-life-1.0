import { HData, HDay, getDay, dateOf, keyOfDate, cupsGoal, curStreak, bestStreakAll, weekOffs } from './habit';

// Pure sums behind Forecast > Health. Only days you logged are counted, so a day you forgot does not pull an average down.

export const SLEEP_TARGET = 7; // hours a night, the adult guide used across the app
export const MOVE_WEEK = 150; // minutes of activity a week, the WHO guide for adults

const lastN = (h: HData, n: number): HDay[] => Array.from({ length: n }, (_, i) => getDay(h, i - (n - 1)));
const avg = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
export const r1 = (n: number) => Math.round(n * 10) / 10;

// ---------- Sleep ----------
// Debt = the hours short of the target over the last 7 nights, counting only nights you logged. A night above target does not pay it back here; nightsToClear does that.
export function sleepDebt(h: HData, target = SLEEP_TARGET) {
  const nights = lastN(h, 7).map((x) => x.sleep).filter((s) => s > 0);
  const debt = nights.reduce((a, s) => a + Math.max(0, target - s), 0);
  return { nights: nights.length, avg: avg(nights), debt, target };
}
// With your usual sleep plus `extra` hours, how many nights to clear the debt. 0 = no debt; -1 = never (still under target).
export function nightsToClear(debt: number, usual: number, extra: number, target = SLEEP_TARGET) {
  if (debt <= 0.05) return 0;
  const spare = usual + extra - target;
  return spare > 0.05 ? Math.ceil(debt / spare - 1e-9) : -1;
}

// ---------- Steps ----------
// Days until your 7-day average reaches the goal if every day from now is `daily` steps. 0 = already there; -1 = never at that level.
export function daysToAvg(avgNow: number, daily: number, goal: number, win = 7) {
  if (avgNow >= goal) return 0;
  if (daily < goal) return -1;
  return Math.max(1, Math.ceil((win * (goal - avgNow)) / (daily - avgNow) - 1e-9));
}
export function stepsBase(h: HData) {
  const l = lastN(h, 7).map((x) => x.steps).filter((s) => s > 0);
  return { days: l.length, avg: Math.round(avg(l)), goal: h.goal || 8000, best: l.length ? Math.max(...l) : 0 };
}

// ---------- Water ----------
export function waterBase(h: HData) {
  const l = lastN(h, 7).map((x) => x.cups).filter((c) => c > 0);
  const goal = cupsGoal(h);
  return { days: l.length, list: l, avg: r1(avg(l)), goal, met: l.filter((c) => c >= goal).length };
}
export const metWith = (list: number[], plus: number, goal: number) => list.filter((c) => c + plus >= goal).length;

// ---------- Activity ----------
export function moveBase(h: HData) {
  const offs = weekOffs(); const keys = offs.map((o) => keyOfDate(dateOf(o)));
  const wk = h.wk || [];
  const done = wk.filter((w) => keys.indexOf(w.d) >= 0).reduce((a, w) => a + (w.m || 0), 0);
  const left = offs.filter((o) => o >= 0).length; // today and the days after it in this week
  const k28 = Array.from({ length: 28 }, (_, i) => keyOfDate(dateOf(-i)));
  const last28 = wk.filter((w) => k28.indexOf(w.d) >= 0).reduce((a, w) => a + (w.m || 0), 0);
  const need = Math.max(0, MOVE_WEEK - done);
  return { done, left, need, perDay: left > 0 ? Math.ceil(need / left) : need, weekAvg: Math.round(last28 / 4), any: wk.length > 0 };
}

// ---------- Weight ----------
// A straight line through your weigh-ins of the last 90 days. Needs 2 or more weigh-ins at least 14 days apart.
export function weightTrend(h: HData) {
  const cut = keyOfDate(dateOf(-90));
  const l = (h.kg || []).filter((x) => x.d >= cut && x.v > 0).slice().sort((a, b) => (a.d < b.d ? -1 : 1));
  const day0 = l.length ? Date.parse(l[0].d + 'T12:00:00') : 0;
  const pts = l.map((x) => [(Date.parse(x.d + 'T12:00:00') - day0) / 864e5, x.v]);
  const span = pts.length ? pts[pts.length - 1][0] : 0;
  const now = l.length ? l[l.length - 1].v : 0;
  if (pts.length < 2 || span < 14) return { ok: false, n: pts.length, span, now, perWeek: 0, first: l.length ? l[0].v : 0 };
  const mx = avg(pts.map((p) => p[0])), my = avg(pts.map((p) => p[1]));
  const num = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), den = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const perWeek = den > 0 ? (num / den) * 7 : 0;
  return { ok: true, n: pts.length, span, now, perWeek, first: l[0].v };
}
// Weeks to go from `now` to `goal` at `pace` kg a week in the right direction. -1 = moving the wrong way or not moving.
export function weeksToGoal(now: number, goal: number, pace: number) {
  const gap = goal - now;
  if (Math.abs(gap) < 0.05) return 0;
  if (!pace || Math.sign(pace) !== Math.sign(gap)) return -1;
  return Math.ceil(Math.abs(gap) / Math.abs(pace) - 1e-9);
}

// ---------- Heart ----------
export type BpCat = { t: string; c: 'ok' | 'mid' | 'high' };
// American Heart Association groups for blood pressure (top/bottom number).
export function bpCat(sys: number, dia: number): BpCat {
  if (sys >= 140 || dia >= 90) return { t: 'High, stage 2', c: 'high' };
  if (sys >= 130 || dia >= 80) return { t: 'High, stage 1', c: 'high' };
  if (sys >= 120) return { t: 'Elevated', c: 'mid' };
  return { t: 'Normal', c: 'ok' };
}
export function heartBase(h: HData) {
  const k30 = keyOfDate(dateOf(-29)), k60 = keyOfDate(dateOf(-59));
  const r = h.heart || [];
  const part = (from: string, to: string) => {
    const l = r.filter((x) => x.d >= from && x.d < to);
    const bp = l.filter((x) => (x.sys || 0) > 0 && (x.dia || 0) > 0);
    const hr = l.filter((x) => (x.bpm || 0) > 0);
    return { n: l.length, bpN: bp.length, hrN: hr.length, sys: Math.round(avg(bp.map((x) => x.sys || 0))), dia: Math.round(avg(bp.map((x) => x.dia || 0))), bpm: Math.round(avg(hr.map((x) => x.bpm || 0))) };
  };
  return { now: part(k30, '9999'), before: part(k60, k30) };
}

// ---------- Streak ----------
// The day you beat your best run of days at 70% or more of your daily goals, if you keep it going.
export function streakPlan(h: HData) {
  const cur = curStreak(h), best = bestStreakAll(h);
  const cg = cupsGoal(h), g = h.goal || 8000; const t = getDay(h, 0);
  const todayPct = Math.round(((Math.min(t.cups / cg, 1)) + Math.min(t.sleep / 7, 1) + Math.min(t.steps / g, 1)) / 3 * 100);
  const todayIn = todayPct >= 70;
  const need = Math.max(0, best + 1 - cur);
  const startOff = todayIn ? 1 : 0;
  return { cur, best, need, todayIn, todayPct, endOff: need > 0 ? startOff + need - 1 : 0 };
}

export const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayLabel = (off: number) => { const d = dateOf(off); return d.getDate() + ' ' + MON3[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); };
