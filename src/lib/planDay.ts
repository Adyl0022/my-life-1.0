import type { Real } from './assistantData';
import { keyOfDate, type HDay } from './habit';
import { modOn } from './hidden';

// "Plan my tomorrow": puts the tasks into the free time of tomorrow, around work, sleep, prayers and events. Sums only, on the phone.
// Minutes count from midnight of tomorrow and may pass 1440 (a night shift ends the day after).
export type Day = 'off' | 'work' | 'after'; // after: coming home from a night shift in the morning
export type Row = { k: 'wake' | 'work' | 'pray' | 'event' | 'fixed' | 'task' | 'sleep'; t: number; end?: number; n: string; s?: string; id?: number };
export type Plan = { date: string; rows: Row[]; left: string[]; wake: number; bed: number };
const mm = (s?: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
export const clock = (t: number) => { const m = ((Math.round(t) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
export const hhmm = (t: number) => { const m = ((Math.round(t) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const up = (t: number, s = 15) => Math.ceil(t / s) * s;

/** The usual sleep of the last days, for a night sleep or for a day sleep after a shift. Falls back to common hours. */
function sleepOf(real: Real, day: boolean): { bed: number; wake: number } {
  const l = Object.keys(real.days || {}).sort().slice(-14).map((k) => (real.days as any)[k] as HDay).map((d) => ({ b: mm(d && d.bed), w: mm(d && d.wake) })).filter((x) => x.b != null && x.w != null) as { b: number; w: number }[];
  const fit = l.filter((x) => (day ? x.b >= 300 && x.b < 780 : x.b >= 1200 || x.b < 240)).slice(-5);
  if (!fit.length) return day ? { bed: 510, wake: 930 } : { bed: 1380, wake: 420 };
  const avg = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / a.length / 15) * 15;
  return { bed: avg(fit.map((x) => (!day && x.b < 240 ? x.b + 1440 : x.b))), wake: avg(fit.map((x) => x.w)) };
}

export function planTomorrow(real: Real, kind: Day, from: string, to: string, ms: boolean, now = new Date()): Plan {
  const L = (en: string, bm: string) => (ms ? bm : en); const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12); const date = keyOfDate(d);
  const rows: Row[] = []; const busy: [number, number][] = []; let wake: number, bed: number;
  const f = mm(from), t0 = mm(to); const LEN = kind === 'work' ? 30 : 45, GAP = kind === 'work' ? 15 : 30; // shorter jobs on a work day
  const work = kind === 'work' && f != null && t0 != null && f !== t0; const wEnd = work ? (t0! <= f! ? t0! + 1440 : t0!) : 0;
  if (kind === 'after') { const s = sleepOf(real, true); wake = s.wake; bed = 1440 + 30; rows.push({ k: 'sleep', t: s.bed, end: s.wake, n: L('Sleep after your shift', 'Tidur lepas syif') }); busy.push([0, s.wake]); }
  else {
    const s = sleepOf(real, false); wake = s.wake; bed = s.bed;
    if (work && f! - 90 < wake) wake = Math.max(180, Math.floor((f! - 90) / 15) * 15);
    if (work && wEnd + 90 > bed) bed = up(wEnd + 90); else if (work && wake < s.wake) bed = Math.max(up(wEnd + 90), Math.min(bed, wake + 1440 - 450));
  }
  rows.push({ k: 'wake', t: wake, n: L('Wake up', 'Bangun') });
  if (work) { rows.push({ k: 'work', t: f!, end: wEnd, n: L('Work', 'Kerja') }); busy.push([f! - 45, wEnd + 45]); }
  if (modOn('islamic')) (real.P || []).forEach((p) => { const t = p[1] * 60 + p[2]; rows.push({ k: 'pray', t, n: p[0] }); busy.push([t - 5, t + 25]); });
  if (modOn('planner')) (real.plEvents || []).forEach((e) => { if (e.done || e.date !== date) return; const t = mm(e.time); rows.push({ k: 'event', t: t != null ? t : wake + 1, n: e.name, s: t != null ? '' : L('Any time', 'Bila-bila') }); if (t != null) busy.push([t - 15, t + 60]); });
  const today = keyOfDate(now); const open = (real.plTasks || []).filter((x) => x.status !== 'done');
  open.filter((x) => x.due === date && mm(x.time) != null).forEach((x) => { const t = mm(x.time)!; rows.push({ k: 'fixed', t, n: x.name, id: x.id }); busy.push([t - 5, t + LEN]); });
  // Tasks of tomorrow first, then late ones and today's, then important ones without a date. At most six, so the day stays doable.
  const w = (x: (typeof open)[number]) => (x.due === date ? 0 : x.due ? 1 : 2) * 10 + (x.prio === 'Priority' || x.prio === 'High' ? 0 : 1);
  const pool = open.filter((x) => (x.due === date ? mm(x.time) == null : x.due ? x.due <= today : x.prio === 'Priority' || x.prio === 'High')).sort((a, b) => w(a) - w(b) || (a.due < b.due ? -1 : 1)).slice(0, 6);
  const left: string[] = []; const stop = bed - (work ? 30 : 60); let cur = wake + 45; const end = kind === 'after' ? stop : Math.min(stop, 1380);
  pool.forEach((x) => {
    let t = up(cur); let guard = 0;
    while (guard++ < 60) { const hit = busy.find(([a, b]) => t < b && t + LEN > a); if (!hit) break; t = up(hit[1]); }
    if (t + LEN > end) { left.push(x.name); return; }
    rows.push({ k: 'task', t, n: x.name, id: x.id, s: x.due && x.due < today ? L('Late task', 'Tugasan lewat') : x.due === today ? L('From today', 'Dari hari ini') : '' }); busy.push([t, t + LEN + GAP]); cur = t + LEN + GAP;
  });
  rows.push({ k: 'sleep', t: bed, n: L('Sleep', 'Tidur') });
  // Something with its own time that falls in work or sleep is pointed out, never moved.
  rows.forEach((x) => { if ((x.k !== 'fixed' && x.k !== 'event') || x.s) return; const hit = rows.find((y) => (y.k === 'work' || y.k === 'sleep') && y.end != null && x.t >= y.t && x.t < y.end); if (hit) x.s = hit.k === 'work' ? L('You are at work then', 'Awak tengah kerja masa ni') : L('You may be asleep then', 'Awak mungkin tidur masa ni'); });
  return { date, rows: sortRows(rows), left, wake, bed };
}
export const sortRows = (r: Row[]) => r.slice().sort((a, b) => a.t - b.t);
