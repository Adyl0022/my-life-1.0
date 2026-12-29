import type { Real } from './assistantData';
import { keyOfDate, type HDay } from './habit';
import { modOn } from './hidden';
import { learn, ideasFor } from './routine';

// "Plan my tomorrow": puts the tasks into the free time of tomorrow, around work, sleep, prayers and events. Sums only, on the phone.
// Minutes count from midnight of tomorrow and may pass 1440 (a night shift ends the day after).
export type Day = 'off' | 'work' | 'after'; // after: coming home from a night shift in the morning
export type Row = { k: 'wake' | 'work' | 'pray' | 'event' | 'fixed' | 'task' | 'idea' | 'habit' | 'sleep'; // idea: something the plan suggests itself (id below zero)
  t: number; end?: number; n: string; s?: string; id?: number };
export type Plan = { date: string; rows: Row[]; left: string[]; wait: number; why: string[]; wake: number; bed: number };
const mm = (s?: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
export const clock = (t: number) => { const m = ((Math.round(t) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
export const hhmm = (t: number) => { const m = ((Math.round(t) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const hm = (h: number, ms: boolean) => { const m = Math.round((h * 60) / 5) * 5; return Math.floor(m / 60) + (ms ? ' jam' : ' h') + (m % 60 ? ' ' + (m % 60) + (ms ? ' minit' : ' min') : ''); };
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
  const me = learn(real, d, now); const why: string[] = [];
  // Short of sleep lately: bed half an hour earlier, when the evening allows it.
  if (kind !== 'after' && me.sleep != null && me.sleep < 6.5 && bed - 30 >= wEnd + 60 && bed - 30 > wake + 720) { bed -= 30; why.push(L('You slept about ' + hm(me.sleep, ms) + ' a day lately, so bedtime is 30 minutes earlier.', 'Purata tidur awak kebelakangan ini ' + hm(me.sleep, ms) + ', jadi waktu tidur saya awalkan 30 minit.')); }
  rows.push({ k: 'wake', t: wake, n: L('Wake up', 'Bangun') });
  if (work) { rows.push({ k: 'work', t: f!, end: wEnd, n: L('Work', 'Kerja') }); busy.push([f! - 45, wEnd + 45]); }
  if (modOn('islamic')) (real.P || []).forEach((p) => { const t = p[1] * 60 + p[2]; rows.push({ k: 'pray', t, n: p[0] }); busy.push([t - 5, t + 25]); });
  if (modOn('planner')) (real.plEvents || []).forEach((e) => { if (e.done || e.date !== date) return; const t = mm(e.time); rows.push({ k: 'event', t: t != null ? t : wake + 1, n: e.name, s: t != null ? '' : L('Any time', 'Bila-bila') }); if (t != null) busy.push([t - 15, t + 60]); });
  const today = keyOfDate(now); const open = (real.plTasks || []).filter((x) => x.status !== 'done');
  open.filter((x) => x.due === date && mm(x.time) != null).forEach((x) => { const t = mm(x.time)!; rows.push({ k: 'fixed', t, n: x.name, id: x.id }); busy.push([t - 5, t + LEN]); });
  // Tasks of tomorrow first, then late ones and today's, then important ones without a date. At most six, so the day stays doable.
  const w = (x: (typeof open)[number]) => (x.due === date ? 0 : x.due ? 1 : 2) * 10 + (x.prio === 'Priority' || x.prio === 'High' ? 0 : 1);
  const all = open.filter((x) => (x.due === date ? mm(x.time) == null : x.due ? x.due <= today : x.prio === 'Priority' || x.prio === 'High')).sort((a, b) => w(a) - w(b) || (a.due < b.due ? -1 : 1));
  // How many tasks fit this person: what they usually finish in a day, fewer when tired or after a night shift. What is due tomorrow always stays.
  let cap = me.perDay != null ? Math.max(2, Math.min(6, Math.round(me.perDay) + 1)) : 6; const tired = me.tired || (me.sleep != null && me.sleep < 5.5);
  if (tired) cap = Math.max(2, Math.min(cap, 4) - 1); if (kind === 'after') cap = Math.min(cap, 3);
  const must = all.filter((x) => x.due === date).length; const pool = all.slice(0, Math.min(6, Math.max(cap, must))); const wait = all.length - pool.length;
  if (pool.length && me.perDay != null && !tired && kind !== 'after' && wait > 0) why.push(L('You usually finish about ' + Math.round(me.perDay) + ' a day, so I kept it to ' + pool.length + '.', 'Awak biasa siapkan lebih kurang ' + Math.round(me.perDay) + ' tugasan sehari, jadi saya susun ' + pool.length + ' sahaja.'));
  else if (tired && wait > 0) why.push(L('You have been low on rest, so I kept the day lighter.', 'Awak nampak kurang rehat, jadi saya ringankan hari esok.'));
  else if (kind === 'after' && wait > 0) why.push(L('After a night shift I keep it to a few tasks.', 'Lepas syif malam, saya letak sikit sahaja tugasan.'));
  const free = (from0: number, len: number) => { let t = from0, guard = 0; while (guard++ < 80) { const hit = busy.find(([a, b]) => t < b && t + len > a); if (!hit) break; t = up(hit[1]); } return t; };
  const left: string[] = []; const stop = bed - (work ? 30 : 60); let cur = wake + 45; const end = kind === 'after' ? stop : Math.min(stop, 1380);
  pool.forEach((x) => {
    // A task done before at a set time goes back to that time when it is free.
    const own = me.timeOf(x.name); const o = own == null ? null : [0, -15, -30, -45, 15, 30, 45, 60].map((z) => own + z).find((z) => z >= wake && z + LEN <= end && !busy.some(([a, b]) => z < b && z + LEN > a)) ?? null; // or as near to it as the day allows
    const t = o != null ? o : free(up(cur), LEN);
    if (t + LEN > end) { left.push(x.name); return; }
    rows.push({ k: 'task', t, n: x.name, id: x.id, s: x.due && x.due < today ? L('Late task', 'Tugasan lewat') : x.due === today ? L('From today', 'Dari hari ini') : '' }); busy.push([t, t + LEN + GAP]); if (o == null) cur = t + LEN + GAP; else if (!why.some((y) => y.indexOf(x.name) >= 0)) why.push(L(x.name + ' is close to the time you usually do it.', x.name + ' saya letak dekat masa yang awak biasa buat.'));
  });
  // Things worth doing that are not tasks yet: a bill, a vehicle job, the usual workout, a short walk.
  let nid = -10;
  ideasFor(real, me, d, kind, ms).forEach((x) => {
    const want = Math.max(x.at, wake + 45); let t = free(up(want), x.len); if (t + x.len > Math.min(end, x.by)) t = free(up(Math.max(wake + 45, x.from)), x.len);
    if (t + x.len > Math.min(end, x.by)) return; rows.push({ k: 'idea', t, n: x.n, id: nid--, s: x.s }); busy.push([t, t + x.len + 15]); if (x.why) why.push(x.why);
  });
  if (me.habits.length) { rows.push({ k: 'habit', t: wake + 5, n: me.habits.slice(0, 4).join(', ') + (me.habits.length > 4 ? ' +' + (me.habits.length - 4) : ''), s: L('My Habits for the day', 'My Habits untuk hari itu') }); if (me.weak) why.push(L(me.weak + ' is the habit you miss most. Try it early.', me.weak + ' paling kerap tertinggal. Cuba buat awal.')); }
  rows.push({ k: 'sleep', t: bed, n: L('Sleep', 'Tidur') });
  // Something with its own time that falls in work or sleep is pointed out, never moved.
  rows.forEach((x) => { if ((x.k !== 'fixed' && x.k !== 'event') || x.s) return; const hit = rows.find((y) => (y.k === 'work' || y.k === 'sleep') && y.end != null && x.t >= y.t && x.t < y.end); if (hit) x.s = hit.k === 'work' ? L('You are at work then', 'Awak tengah kerja masa ni') : L('You may be asleep then', 'Awak mungkin tidur masa ni'); });
  return { date, rows: sortRows(rows), left, wait, why: why.slice(0, 4), wake, bed };
}
export const sortRows = (r: Row[]) => r.slice().sort((a, b) => a.t - b.t);
