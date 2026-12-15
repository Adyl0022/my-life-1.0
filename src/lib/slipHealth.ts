// Same target as forecastHealth.SLEEP_TARGET (7 hours); kept here so this file stays pure and testable. The screen passes the real one in.
const SLEEP_TARGET = 7;

// "If I slip" for health (Forecast > If I slip > Health): what a few short nights or low-step days do to the numbers you logged yourself.
// Only your own sleep and step logs are used. This shows numbers, not health advice. Nothing is saved or sent.

export const HEALTH_DAYS = 60; // days simulated; a longer way back is shown as "more than 2 months"
export type HRun = { path: number[]; end: number; capped: boolean };

/**
 * Hours of sleep you are short of, day by day. debt = what you are short of now (last 7 logged nights).
 * For `skip` nights you sleep `hours`; after that you sleep `usual + extra` and every hour above the target pays the shortage back, down to where you started.
 */
export function sleepRun(debt: number, usual: number, skip: number, hours: number, extra: number, target = SLEEP_TARGET): HRun {
  const path = [debt]; let owed = debt;
  const spare = Math.max(0, usual + extra - target);
  for (let d = 0; d < HEALTH_DAYS; d++) {
    if (d < skip) owed += Math.max(0, target - hours);
    else { owed = Math.max(debt, owed - spare); }
    path.push(owed);
    if (d >= skip && owed <= debt + 0.005) break;
  }
  const end = path.length - 1;
  return { path, end, capped: path[end] > debt + 0.005 };
}
/** Hours short once the short nights are over. */
export const sleepAfter = (debt: number, skip: number, hours: number, target = SLEEP_TARGET) => debt + skip * Math.max(0, target - hours);
/** Nights from the end of the short nights until you are back to where you started. -1 = never at that sleep. */
export function nightsBack(debt: number, usual: number, skip: number, hours: number, extra: number): number {
  const r = sleepRun(debt, usual, skip, hours, extra);
  if (r.path[Math.min(skip, r.end)] <= debt + 0.005) return 0;
  return r.capped ? -1 : Math.max(0, r.end - skip);
}

/**
 * Your 7-day step average, day by day. Earlier days count as your current average. For `skip` days you walk `low` steps;
 * after that `back` steps a day, until the average is back to where it started.
 */
export function stepsRun(avgNow: number, skip: number, low: number, back: number): HRun {
  const win = Array.from({ length: 7 }, () => avgNow); const mean = () => win.reduce((a, b) => a + b, 0) / 7;
  const path = [avgNow];
  for (let d = 0; d < HEALTH_DAYS; d++) {
    win.shift(); win.push(d < skip ? low : back);
    path.push(mean());
    if (d >= skip && mean() >= avgNow - 0.5) break;
  }
  const end = path.length - 1;
  return { path, end, capped: path[end] < avgNow - 0.5 };
}
/** Days from the end of the low days until the average is back to where it started. -1 = never at that many steps. */
export function stepsDaysBack(avgNow: number, skip: number, low: number, back: number): number {
  const r = stepsRun(avgNow, skip, low, back);
  if ((r.path[Math.min(skip, r.end)] || 0) >= avgNow - 0.5) return 0;
  return r.capped ? -1 : Math.max(0, r.end - skip);
}
