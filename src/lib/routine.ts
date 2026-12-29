import type { Real } from './assistantData';
import { keyOfDate, habPlanned } from './habit';
import { isActive, dueDay, amountDue, ymOf } from './debts';
import { rm } from './subs';
import { modOn } from './hidden';
import type { Day } from './planDay';

// What the person's own records say about them, for "Plan my tomorrow". Sums only, on the phone: nothing is sent anywhere and nothing new is kept.
// A pattern is only used when there is enough of it; with too little it stays null and the plan falls back to plain rules.
const mm = (s?: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const mid = (a: number[]) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
const same = (s: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
export type Me = { perDay: number | null; sleep: number | null; tired: boolean; steps: number | null; habits: string[]; weak: string; move: { k: string; at: number; min: number } | null; timeOf: (n: string) => number | null; enough: boolean };

export function learn(real: Real, day: Date, now: Date): Me {
  const back = (n: number) => keyOfDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 12)); const today = back(0);
  // Tasks finished on a day they finished any, over four weeks. Four such days are needed.
  const per: Record<string, number> = {}; const pl = modOn('planner') ? real.plTasks || [] : [];
  pl.forEach((t) => { if (t.status === 'done' && t.doneAt && t.doneAt >= back(28) && t.doneAt <= today) per[t.doneAt] = (per[t.doneAt] || 0) + 1; });
  const act = Object.values(per); const perDay = act.length >= 4 ? act.reduce((a, b) => a + b, 0) / act.length : null;
  const health = modOn('habit'); const days = (health ? real.days || {} : {}) as Record<string, any>;
  const wk = [0, 1, 2, 3, 4, 5, 6].map((n) => days[back(n)]).filter(Boolean);
  const sl = wk.map((x) => x.sleep || 0).filter((x) => x > 0); const sleep = sl.length >= 3 ? sl.reduce((a, b) => a + b, 0) / sl.length : null;
  const st = [1, 2, 3, 4, 5, 6, 7].map((n) => (days[back(n)] || {}).steps || 0).filter((x) => x > 0); const steps = st.length >= 3 ? st.reduce((a, b) => a + b, 0) / st.length : null;
  const t0 = days[today] || {}; const tired = (t0.en != null && t0.en >= 2) || t0.mood === 0; // only what they logged themselves today
  const hd: any = real.hd || {}; const hb = (health ? hd.habits || [] : []).filter((x: any) => habPlanned(x, day)) as any[];
  let weak = '', low = 0.5;
  hb.forEach((x) => { let p = 0, d = 0; for (let n = 1; n <= 21; n++) { const k = back(n); if (x.s && k < x.s) break; if (!habPlanned(x, new Date(k + 'T12:00:00'))) continue; p++; if ((x.dn || []).includes(k)) d++; } if (p >= 5 && d / p < low) { low = d / p; weak = x.n; } });
  // A workout logged on this weekday in at least two of the last five weeks. The time saved is when it was written down, so the start is the minutes before.
  const w = (health ? hd.wk || [] : []).filter((x: any) => x.d >= back(35) && new Date(x.d + 'T12:00:00').getDay() === day.getDay()) as any[];
  let move: Me['move'] = null;
  if (new Set(w.map((x) => x.d)).size >= 2) { const c: Record<string, any[]> = {}; w.forEach((x) => { (c[x.k] = c[x.k] || []).push(x); }); const k = Object.keys(c).sort((a, b) => c[b].length - c[a].length)[0]; const min = Math.max(10, Math.min(120, mid(c[k].map((x) => x.m)))); const at = mid(c[k].map((x) => mm(x.at)).filter((x) => x != null) as number[]); if (at != null) move = { k, min, at: Math.max(0, at - min) }; }
  const timeOf = (n: string) => { const l = pl.filter((t) => t.status === 'done' && same(t.name) === same(n)).map((t) => mm(t.time)).filter((x) => x != null) as number[]; return l.length >= 2 ? Math.round(mid(l) / 5) * 5 : null; };
  return { perDay, sleep, tired, steps, habits: hb.map((x) => x.n), weak, move, timeOf, enough: perDay != null || sleep != null || !!move };
}

export type Idea = { n: string; s: string; len: number; at: number; from: number; by: number; why?: string };
const WK_MS: Record<string, string> = { Walk: 'Berjalan', Run: 'Lari', Gym: 'Gim', Cycling: 'Berbasikal', Swim: 'Berenang', Yoga: 'Yoga', Sports: 'Sukan' };
/** Things worth doing that day which are not tasks yet. At most four, and never one that is already an open task. */
export function ideasFor(real: Real, me: Me, day: Date, kind: Day, ms: boolean): Idea[] {
  const L = (en: string, bm: string) => (ms ? bm : en); const out: Idea[] = [];
  const have = new Set((real.plTasks || []).filter((t) => t.status !== 'done').map((t) => same(t.name)));
  if (modOn('finance')) {
    const ym = ymOf(day);
    ((real.debts && real.debts.debts) || []).filter((b) => isActive(b, ym) && !(((b.paid || {})[ym] || 0) > 0) && b.skip !== ym && !b.goal && amountDue(b, ym) > 0 && dueDay(b, day.getFullYear(), day.getMonth()) <= day.getDate()).slice(0, 2)
      .forEach((b) => { const late = dueDay(b, day.getFullYear(), day.getMonth()) < day.getDate(); out.push({ n: L('Pay ', 'Bayar ') + b.name, s: rm(amountDue(b, ym)) + (late ? L(', not marked as paid', ', belum ditanda bayar') : L(', due that day', ', due hari itu')), len: 15, at: 600, from: 480, by: 1380 }); });
  }
  if (modOn('record')) {
    const l = (real.jobs || []).filter((j) => !j.part && (j.level === 2 || (j.dueIn != null && j.dueIn <= 1))).slice(0, 2); // parts need a workshop, so they are not squeezed into a day
    l.forEach((j, i) => out.push({ n: j.n + ', ' + j.v, s: j.level === 2 ? L('Late', 'Dah lewat') : L('Due', 'Perlu dibuat'), len: 20, at: kind === 'work' ? 1050 : 540, from: 480, by: 1290, why: i ? '' : L(j.n + ' is due for your ' + j.v + ', so I made room for it.', j.n + ' untuk ' + j.v + ' dah sampai masa, jadi saya selitkan.') }));
  }
  if (me.move && !me.tired && kind !== 'after') out.push({ n: ms ? WK_MS[me.move.k] || me.move.k : me.move.k, s: me.move.min + L(' minutes, as usual', ' minit, macam biasa'), len: me.move.min, at: me.move.at, from: me.move.at, by: 1380, why: L('You often do this on that day of the week: ' + me.move.k + '.', 'Awak selalu buat ini pada hari yang sama setiap minggu: ' + (WK_MS[me.move.k] || me.move.k) + '.') });
  else if (!me.move && !me.tired && kind !== 'after' && me.steps != null && me.steps < real.goal * 0.7) out.push({ n: L('A 20 minute walk', 'Berjalan 20 minit'), s: L('Towards your step goal', 'Untuk sasaran langkah awak'), len: 20, at: 1050, from: 1050, by: 1320, why: L('You average ' + Math.round(me.steps / 100) * 100 + ' steps a day, below your goal of ' + real.goal + '.', 'Purata langkah awak ' + Math.round(me.steps / 100) * 100 + ' sehari, bawah sasaran ' + real.goal + '.') });
  return out.filter((x) => !have.has(same(x.n))).slice(0, 4);
}
