import type { Real } from './assistantData';
import { keyOfDate, to12, WD, MON } from './habit';

// The lines of "My day today" with their details: what, when, and what it says about itself. Pure, so it can be checked on its own.
export type Line = { l: string; v: string; s?: string; note?: string; c?: string; dot?: string; dim?: boolean };
const DAY_MS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s || ''); const isTime = (s: string) => /^\d{1,2}:\d{2}$/.test(s || '');
export const RED = '#ff8fa3', GOLD = '#ffd24a', BLUE = '#8ea8ff', PINK = '#ff8fab', GREY = 'rgba(255,255,255,.42)';
const off = (s: string, now: Date) => { const [y, m, d] = s.split('-').map(Number); return Math.round((new Date(y, m - 1, d, 12).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime()) / 864e5); };
/** "Today", "Tomorrow", "2 days late" or "Thu, 31 Dec". */
export function dayWord(date: string, ms: boolean, now: Date, late = true): string {
  const d = off(date, now); const x = new Date(date + 'T12:00:00');
  if (d === 0) return ms ? 'Hari ini' : 'Today'; if (d === 1) return ms ? 'Esok' : 'Tomorrow';
  if (d < 0 && late) return ms ? 'Lewat ' + -d + ' hari' : -d + (d === -1 ? ' day late' : ' days late');
  return (ms ? DAY_MS[x.getDay()] : WD[x.getDay()]) + ', ' + x.getDate() + ' ' + MON[x.getMonth()];
}
/** Every open task: late first, then by day and time, the ones without a date last. */
export function taskLines(real: Real, ms: boolean, now = new Date()): Line[] {
  const today = keyOfDate(now); const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'); const pr = (p: string) => p === 'Priority' || p === 'High';
  const key = (x: { due: string; time: string }) => (isDay(x.due) ? x.due : '9999') + (isTime(x.time) ? x.time.padStart(5, '0') : '99');
  return (real.plTasks || []).filter((x) => x.status !== 'done').sort((a, b) => (isDay(a.due) ? a.due : '9999').localeCompare(isDay(b.due) ? b.due : '9999') || (pr(a.prio) ? 0 : 1) - (pr(b.prio) ? 0 : 1) || key(a).localeCompare(key(b))).map((x) => {
    const dated = isDay(x.due), timed = isTime(x.time); const past = dated && (x.due < today || (x.due === today && timed && x.time.padStart(5, '0') < hm));
    const bits = [dated ? (past && x.due === today ? (ms ? 'Hari ini, masa dah lepas' : 'Today, time has passed') : dayWord(x.due, ms, now)) : ms ? 'Tiada tarikh' : 'No date'];
    if (pr(x.prio)) bits.push(ms ? 'Penting' : 'Priority'); if (x.cat && x.cat !== 'Tasks') bits.push(x.cat);
    if (x.steps) bits.push(ms ? x.stepsDone + ' daripada ' + x.steps + ' langkah siap' : x.stepsDone + ' of ' + x.steps + ' steps done');
    if (x.repeat) bits.push(ms ? 'Berulang' : 'Repeats');
    return { l: x.name, v: timed ? to12(x.time) : dated ? (ms ? 'Tiada masa' : 'No time') : '', dim: !timed, s: bits.join(', '), note: (x.note || '').trim().split('\n')[0].slice(0, 120), c: past && timed ? RED : undefined, dot: past ? RED : pr(x.prio) ? GOLD : dated ? BLUE : GREY };
  });
}
/** Events of today and the next seven days. */
export function eventLines(real: Real, ms: boolean, now = new Date()): Line[] {
  return (real.plEvents || []).filter((e) => !e.done && isDay(e.date) && off(e.date, now) >= 0 && off(e.date, now) <= 7).sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')))
    .map((e) => ({ l: e.name, v: isTime(e.time) ? to12(e.time) : ms ? 'Tiada masa' : 'No time', dim: !isTime(e.time), s: dayWord(e.date, ms, now), dot: PINK }));
}
/** What was spent today, newest first. */
export const spendLines = (real: Real, now = new Date()): { l: string; s: string; amt: number }[] => { const k = keyOfDate(now); return (real.spends || []).filter((x) => x.date === k && x.cat !== 'Savings').map((x) => ({ l: x.name || x.cat, s: x.cat && x.cat !== x.name ? x.cat : '', amt: x.amt })); };
