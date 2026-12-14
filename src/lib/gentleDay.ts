// Gentle Day: a few small steps for today, built only from what is already saved. Pure functions, nothing is stored here.

export type GTask = { name: string; due: string; status: string; prio?: string };
export type GStep = { k: 'body' | 'task' | 'heart' | 'move' | 'faith'; title: string; sub: string; done: boolean; auto: boolean };
export type GMode = 'light' | 'normal' | 'more';
export type GIn = { today: string; cups: number; note: boolean; steps: number; tasks: GTask[]; manual: string[]; rest: boolean; mode: GMode; faithOn: boolean };

export const MOVE_AT = 1000; // steps that count as "stepped outside"

/** The steps for today. A rest day has none. Each step ticks itself from saved data, or by hand. */
export function gentleSteps(i: GIn): GStep[] {
  if (i.rest) return [];
  const hand = (k: string) => i.manual.indexOf(k) >= 0;
  const body: GStep = { k: 'body', title: 'Drink a glass of water', sub: 'Small, easy, and it counts.', done: i.cups > 0 || hand('body'), auto: i.cups > 0 };
  // The task for today: one that is due today and still open (high priority first); if all are done, show one done.
  const due = i.tasks.filter((x) => x.due === i.today);
  const rank = (x: GTask) => (x.prio === 'High' ? 0 : 1);
  const open = due.filter((x) => x.status !== 'done').sort((a, b) => rank(a) - rank(b));
  const pick = open[0] || due.sort((a, b) => rank(a) - rank(b))[0];
  const task: GStep | null = pick ? { k: 'task', title: 'Do one thing from your list', sub: pick.name, done: pick.status === 'done' || hand('task'), auto: pick.status === 'done' } : null;
  const heart: GStep = { k: 'heart', title: 'Write one line', sub: 'How today feels, in today\'s note in Habit & Health.', done: i.note || hand('heart'), auto: i.note };
  const move: GStep = { k: 'move', title: 'Step outside for 5 minutes', sub: 'Fresh air, no goal.', done: i.steps >= MOVE_AT || hand('move'), auto: i.steps >= MOVE_AT };
  const faith: GStep = { k: 'faith', title: 'Take a quiet moment', sub: 'Pray or read a short verse.', done: hand('faith'), auto: false };
  if (i.mode === 'light') return [body];
  const main = [body, ...(task ? [task] : []), heart];
  if (i.mode === 'more') return [...main, move, ...(i.faithOn ? [faith] : [])];
  return main;
}

/** A day counts when anything was done, or it was a rest day. */
export const dayCounts = (d: { cups: number; note: boolean; doneTasks: number; manual: number; rest: boolean }) => d.rest || d.cups > 0 || d.note || d.doneTasks > 0 || d.manual > 0;

/** "Today counts" from the last days (oldest first): the share that counted, carried over the next 7 days. Says nothing when no day counted. */
export function weekLine(days: boolean[]) {
  const n = days.length; const counted = days.filter(Boolean).length;
  if (!n || !counted) return { counted, days: n, next: 0, line: '' };
  const next = Math.round((counted / n) * 7);
  return { counted, days: n, next, line: 'Keep this up and ' + next + ' of the next 7 days will count.' };
}

const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
/** The day in short, from the logs. No input needed. */
export function smallWins(d: { cups: number; tasksDone: number; note: boolean }): string[] {
  const out: string[] = [];
  if (d.cups > 0) out.push('Water ' + plural(d.cups, 'time', 'times'));
  if (d.tasksDone > 0) out.push(d.tasksDone + (d.tasksDone === 1 ? ' task finished' : ' tasks finished'));
  if (d.note) out.push('1 line written');
  return out;
}

const dayBefore = (k: string) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/** How many rest days in a row, counting back from today (0 when today is not a rest day). */
export function restRun(rest: string[], today: string): number {
  let n = 0; let k = today;
  while (rest.indexOf(k) >= 0 && n < 400) { n++; k = dayBefore(k); }
  return n;
}

/** The next dates for the gentle nudge: at the chosen time, skipping rest days and times that have passed. */
export function nudgeDates(time: string, rest: string[], now: Date, n = 7): Date[] {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time || ''); if (!m || +m[1] > 23 || +m[2] > 59) return [];
  const out: Date[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, +m[1], +m[2], 0);
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (d.getTime() <= now.getTime() + 5000 || rest.indexOf(k) >= 0) continue;
    out.push(d);
  }
  return out;
}

export const to12h = (h: number, m: number) => ({ h: h % 12 || 12, m, ap: (h < 12 ? 'AM' : 'PM') as 'AM' | 'PM' });
export const to24h = (h: number, m: number, ap: 'AM' | 'PM') => String((h % 12) + (ap === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + String(m).padStart(2, '0');
