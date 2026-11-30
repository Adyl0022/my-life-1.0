import { weekBack } from './region';
export type HDay = { mood: number; cups: number; sleep: number; steps: number; note?: string; fast?: boolean; bed?: string; wake?: string; hc?: number; adj?: number; en?: number; rl?: RSess[]; pd?: boolean; fl?: number; sy?: string[] };
export type RSess = { k: string; s: number; at: string };
export const to12 = (s: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s); if (!m) return s; const hh = +m[1]; return (hh % 12 || 12) + ':' + m[2] + ' ' + (hh < 12 ? 'AM' : 'PM'); };
/** An experiment. `goal` is the person's own target for the 'own target' kinds, `notes` are their short notes, `rem` is the daily reminder, `ok` is set when they pressed OK (kept in History, with the day in `okAt`). */
export type Exp = { id: string; tpl: string; start: string; goal?: number; notes?: { d: string; t: string }[]; rem?: boolean; ok?: boolean; okAt?: string };
export type Hab = { id: string; n: string; dw: number[]; c: string; s: string; dn: string[] };
export type Wk = { id: string; d: string; at: string; k: string; m: number };
export type HeartRead = { id: string; d: string; at: string; bpm?: number; sys?: number; dia?: number };
export type HData = { habits?: Hab[]; wk?: Wk[]; heart?: HeartRead[]; hrAuto?: boolean; hrDel?: string[]; cyOn?: boolean; cyRem?: boolean; hwRem?: boolean; px?: string[]; rlGoal?: number; rlRem?: string; rlBell?: boolean; rlSnd?: boolean; rlHap?: boolean; exps?: Exp[]; goal: number; days: Record<string, HDay>; kg?: { d: string; v: number }[]; cm?: number; goalKg?: number; age?: number; sex?: 'm' | 'f'; auto?: boolean };
export const HEMPTY: HData = { goal: 8000, days: {}, kg: [] };
export const hasAnyDay = (x: HDay) => x.steps > 0 || x.cups > 0 || x.sleep > 0 || x.mood >= 0 || (x.en ?? -1) >= 0;
export const BLANK: HDay = { mood: -1, cups: 0, sleep: 0, steps: 0 };
export const GLASS = 250;
export const MOODS: [string, string][] = [['Awful', '#ff8fab'], ['Low', '#ffc46b'], ['Okay', '#8fe9e2'], ['Good', '#7df0c6'], ['Great', '#7c9cff']];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dateOf = (off: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d; };
// Day offsets for this week, from the day the week starts on (Monday by default). Days after today are in the future.
export const weekOffs = () => { const b = weekBack(); return Array.from({ length: 7 }, (_, i) => i - b); };
export const keyOfDate = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const getDay = (h: HData, off: number): HDay => ({ ...BLANK, ...(h.days[keyOfDate(dateOf(off))] || {}) });
export const latestKg = (h: HData) => { const l = (h.kg || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)); return l.length ? l[l.length - 1].v : 0; };
// Water goal from body weight: about 33 ml per kg a day, in 250 ml glasses (4 to 16). 8 glasses until a weight is logged.
export const cupsGoal = (h: HData) => { const k = latestKg(h); return k > 0 ? Math.max(4, Math.min(16, Math.round((k * 33) / GLASS))) : 8; };
export const goalPctOf = (x: HDay, goal: number, cg = 8) => Math.round(((Math.min(x.cups / cg, 1)) + Math.min(x.sleep / 7, 1) + Math.min(x.steps / goal, 1)) / 3 * 100);
export const actOf = (x: HDay, goal: number) => Math.round(Math.min(x.steps / goal, 1) * 5);
export const scoreOf = (x: HDay, goal: number, cg = 8) => Math.round(((Math.min(x.cups / cg, 1)) + (actOf(x, goal) / 5) + Math.min(x.sleep / 7, 1)) / 3 * 4);
// Keeps only digits (max 4) and puts the colon in for the person: 0830 -> 08:30.
export const fmtTime = (s: string) => { const d = s.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; };
export const hoursBetween = (bed: string, wake: string) => {
  const re = /^([01]?\d|2[0-3]):([0-5]\d)$/; const a = re.exec(bed), b = re.exec(wake); if (!a || !b) return 0;
  let m = (+b[1] * 60 + +b[2]) - (+a[1] * 60 + +a[2]); if (m <= 0) m += 1440; return Math.round(m / 6) / 10;
};
// Days in a row that reached 70% of the goal. If today is not there yet, counting starts from yesterday.
export const curStreak = (h: HData) => { const cg = cupsGoal(h), g = h.goal || 8000; let n = 0; for (let o = goalPctOf(getDay(h, 0), g, cg) >= 70 ? 0 : -1; o > -400; o--) { if (goalPctOf(getDay(h, o), g, cg) >= 70) n++; else break; } return n; };
export const bestStreakAll = (h: HData) => { const cg = cupsGoal(h); let best = 0, run = 0; for (let o = -400; o <= 0; o++) { if (goalPctOf(getDay(h, o), h.goal || 8000, cg) >= 70) { run++; best = Math.max(best, run); } else run = 0; } return best; };
export const avgOf = (h: HData, from: number, to: number, f: (x: HDay) => number) => { const l = []; for (let o = from; o <= to; o++) { const x = getDay(h, o); if (x.cups > 0 || x.sleep > 0 || x.steps > 0) l.push(f(x)); } return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; };

// My Habits helpers. A habit with no days picked is planned every day.
export const habPlanned = (x: Hab, d: Date) => !x.dw || x.dw.length === 0 || x.dw.includes(d.getDay());
export const habDone = (x: Hab, d: Date) => x.dn.includes(keyOfDate(d));
// Days in a row a habit was done, counting only the days it was planned for. If today is not ticked yet, counting starts from yesterday.
export const habStreak = (x: Hab) => {
  let n = 0;
  for (let o = 0; o > -400; o--) {
    const d = dateOf(o); if (!habPlanned(x, d)) continue;
    if (habDone(x, d)) n++; else if (o !== 0) break;
  }
  return n;
};
