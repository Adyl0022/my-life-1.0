import { FTask, lateBase, hitsIn, isPrio } from './forecastTasks';
import { keyD, addDays } from './fasting';

// "If I slip" for tasks (Forecast > If I slip > Tasks): what happens to the tasks waiting if nothing is done for a few days.
// Only the Daily Planner list is used: tasks, due dates, repeats and the days they were done. Plain sums, nothing saved or sent.

export const TASK_DAYS = 90; // days simulated; a longer way back is shown as "more than 3 months"
const AHEAD = 30; // days of due dates read from the planner; later days use the average of these

export type TaskBase = { late: number; lateHigh: number; arrive: number[]; arriveHigh: number[]; rate: number; usual: number; done28: number; any: boolean };

/** What is waiting now, what falls due each day ahead (repeats included), and how many you usually finish in a day (last 28 days). */
export function taskBase(ts: FTask[], rest: string[] = [], t = new Date()): TaskBase {
  const lb = lateBase(ts, t, rest);
  const arrive = Array.from({ length: AHEAD }, () => 0), arriveHigh = Array.from({ length: AHEAD }, () => 0);
  ts.forEach((x) => hitsIn(x, AHEAD, t).forEach((o) => { if (o >= 0 && o < AHEAD) { arrive[o]++; if (isPrio(x)) arriveHigh[o]++; } }));
  const from = keyD(addDays(t, -28)), to = keyD(t);
  const done28 = ts.filter((x) => x.status === 'done' && /^\d{4}-\d{2}-\d{2}$/.test(x.doneAt || '') && (x.doneAt as string) >= from && (x.doneAt as string) < to).length;
  return { late: lb.late, lateHigh: lb.prio, arrive, arriveHigh, rate: arrive.reduce((a, b) => a + b, 0) / AHEAD, usual: done28 / 28, done28, any: ts.length > 0 };
}

const arr = (b: TaskBase, d: number) => (d < AHEAD ? b.arrive[d] : b.rate);
export type TaskRun = { path: number[]; end: number; capped: boolean };

/** Tasks waiting at the end of each day. skip = days nothing is done; after that you finish `pace` a day. Index 0 is now. */
export function taskRun(b: TaskBase, skip: number, pace: number): TaskRun {
  const path = [b.late]; let w = b.late;
  for (let d = 0; d < TASK_DAYS; d++) {
    const cap = d < skip ? 0 : pace;
    w = Math.max(0, w + arr(b, d) - cap);
    path.push(w);
    if (d >= skip && w < 0.005 && path.length > skip + 1) break;
  }
  const end = path.length - 1;
  return { path, end, capped: path[end] > 0.005 };
}

/** Tasks waiting once the skipped days are over, and how many of them are high priority. */
export function afterSkip(b: TaskBase, skip: number) {
  let n = b.late, h = b.lateHigh;
  for (let d = 0; d < skip; d++) { n += arr(b, d); h += d < AHEAD ? b.arriveHigh[d] : 0; }
  return { waiting: Math.round(n), high: h };
}

/** The first day (counting from the end of the skip) the pile is gone at this pace. -1 = never at that pace. */
export function daysBack(b: TaskBase, skip: number, pace: number): number {
  const r = taskRun(b, skip, pace);
  if ((r.path[Math.min(skip, r.end)] || 0) < 0.005) return 0;
  return r.capped ? -1 : Math.max(0, r.end - skip);
}

/** How many you finish in a day when you keep going as usual. With fewer than 3 finished tasks in 28 days there is no usual yet, so it is just keeping up with what arrives. */
export const usualPace = (b: TaskBase) => (b.done28 >= 3 ? b.usual : b.rate);
