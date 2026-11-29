import { HData, HDay, getDay, dateOf, keyOfDate, cupsGoal, hoursBetween, medDue, hasAnyDay } from './habit';

// Health Insights. Everything here is worked out on the phone from what the person already logged. It points at patterns in their own records. It is not a diagnosis.
export type Sev = 'info' | 'care' | 'important';
export type Alert = { id: string; sev: Sev; title: string; body: string; tip: string; go?: 'today' | 'planner' | 'meds' };
export type Watch = { enough: boolean; days: number; level: 0 | 1 | 2; head: string; line: string; alerts: Alert[]; modes: string };
export type TaskLite = { status: string; doneAt?: string };

const mins = (s?: string) => { const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const circ = (a: number, b: number) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };
const hm = (h: number) => Math.floor(h) + 'h ' + String(Math.round((h % 1) * 60)).padStart(2, '0') + 'm';
// Which kind of sleep a night was, from the time of going to bed.
export const modeOf = (bed: string): 'night' | 'morning' | 'afternoon' | null => { const b = mins(bed); if (b == null) return null; if (b >= 1200 || b < 180) return 'night'; if (b < 780) return 'morning'; return 'afternoon'; };
const MODE_TXT = { night: 'night sleep', morning: 'morning sleep after a shift', afternoon: 'afternoon sleep' };

export function healthWatch(h: HData, tasks: TaskLite[] = []): Watch {
  const days: { o: number; x: HDay }[] = []; for (let o = -6; o <= 0; o++) days.push({ o, x: getDay(h, o) });
  const logged = days.filter((d) => hasAnyDay(d.x));
  const slept = days.filter((d) => d.x.sleep > 0);
  const out: Alert[] = []; const cg = cupsGoal(h);
  const add = (a: Alert) => out.push(a);

  // Sleep length: how many short nights in a row, ending with the latest record.
  let run = 0; for (let i = slept.length - 1; i >= 0; i--) { if (slept[i].x.sleep < 6) run++; else break; }
  const avg = slept.length ? slept.reduce((t, d) => t + d.x.sleep, 0) / slept.length : 0;
  const last = slept.length ? slept[slept.length - 1] : null;
  if (last && last.o >= -1 && last.x.sleep < 4.5) add({ id: 'verylow', sev: 'important', title: 'Very little sleep last night', body: 'You slept ' + hm(last.x.sleep) + '. Under 5 hours makes you slower and less alert, even when you feel fine.', tip: 'Do not drive or ride while sleepy. Take a short nap if you can, and go to bed earlier tonight.', go: 'today' });
  if (run >= 3) add({ id: 'shortrun', sev: run >= 5 || avg < 5 ? 'important' : 'care', title: run + ' short nights in a row', body: 'Each of your last ' + run + ' nights was under 6 hours (average ' + hm(avg) + ').', tip: 'Protect one long sleep in the next two days. Move non-urgent tasks later and keep the hour before bed quiet.', go: 'planner' });
  else if (slept.length >= 4 && avg < 6) add({ id: 'lowavg', sev: avg < 5 ? 'important' : 'care', title: 'Your sleep is low this week', body: 'Your average over ' + slept.length + ' nights is ' + hm(avg) + '.', tip: 'Aim to add 30 minutes tonight and keep your bed and wake times close to the same each day.', go: 'today' });

  // Sleep debt against the person\'s own need (nights they rated energetic), 7h when there is not enough to tell.
  const good: number[] = []; for (let o = -29; o <= 0; o++) { const x = getDay(h, o); if (x.sleep > 0 && x.en != null && x.en >= 0 && x.en <= 1) good.push(x.sleep); }
  good.sort((a, b) => a - b); const need = good.length >= 5 ? Math.max(6, Math.min(9, good[good.length >> 1])) : 7;
  const debt = slept.reduce((t, d) => t + Math.max(0, need - d.x.sleep), 0);
  if (slept.length >= 4 && debt >= 10) add({ id: 'debt', sev: debt >= 16 ? 'important' : 'care', title: 'Sleep debt is building', body: 'Over the last ' + slept.length + ' nights you are about ' + Math.round(debt) + ' hours short of the ' + hm(need) + ' that suits you' + (good.length >= 5 ? ' (taken from your energetic days).' : '.'), tip: 'You cannot repay it in one night. Add 30 to 60 minutes for several nights rather than one long lie-in.', go: 'today' });

  // Shift swings: the middle of the sleep moving a long way from one night to the next, and sleeping at different times of day.
  const mids: { o: number; m: number; mode: string }[] = [];
  days.forEach((d) => { const b = mins(d.x.bed), len = d.x.bed && d.x.wake ? hoursBetween(d.x.bed, d.x.wake) * 60 : 0; if (b != null && len > 0) mids.push({ o: d.o, m: (b + len / 2) % 1440, mode: modeOf(d.x.bed as string) || '' }); });
  let swings = 0, big = 0; for (let i = 1; i < mids.length; i++) { const g = circ(mids[i].m, mids[i - 1].m); if (g >= 360) swings++; if (g > big) big = g; }
  const kinds = Array.from(new Set(mids.map((m) => m.mode).filter(Boolean))) as ('night' | 'morning' | 'afternoon')[];
  if (swings >= 1) add({ id: 'swing', sev: swings >= 2 ? 'important' : 'care', title: swings >= 2 ? 'Your sleep time keeps jumping' : 'Your sleep time jumped', body: 'The middle of your sleep moved about ' + Math.round(big / 60) + ' hours' + (swings >= 2 ? ', ' + swings + ' times this week.' : ' between two nights.') + ' Fast changes like this are tiring for the body.', tip: 'When you change shift, move your sleep 1 to 2 hours a day if you can, and keep the first sleep after the change long.', go: 'today' });
  else if (kinds.length >= 2) add({ id: 'mixed', sev: 'info', title: 'You slept at different times of day', body: 'This week you had ' + kinds.map((k) => MODE_TXT[k]).join(' and ') + '. Your body clock has to keep adjusting.', tip: 'Choose one anchor sleep, the one you keep every day, and fit the others around it.' });

  // Mood and energy
  let lowN = 0; for (let i = logged.length - 1; i >= 0; i--) { const x = logged[i].x; const mo = x.mood >= 0 ? x.mood <= 1 : null; const en = x.en != null && x.en >= 0 ? x.en >= 2 : null; if (mo === true || en === true) lowN++; else if (mo === false || en === false) break; }
  if (lowN >= 5) add({ id: 'lowmood', sev: lowN >= 7 ? 'important' : 'care', title: 'Low mood or energy for ' + lowN + ' days', body: 'Your records show low mood or low energy on each of the last ' + lowN + ' days you logged.', tip: 'Be gentle with your plans. Talk to someone you trust, and if it carries on for more than two weeks, speak to a doctor.' });

  // Habits
  const wet = days.filter((d) => d.x.cups > 0 || d.x.sleep > 0 || d.x.steps > 0);
  const dry = wet.filter((d) => d.x.cups < cg / 2).length;
  if (wet.length >= 4 && dry >= 4) add({ id: 'water', sev: 'info', title: 'Low water on most days', body: 'You were under half of your ' + cg + '-glass goal on ' + dry + ' of ' + wet.length + ' days.', tip: 'Drink a glass when you wake and one with each meal. Do more when you work long hours or fast.', go: 'today' });
  const st = days.filter((d) => d.x.steps > 0); const stAvg = st.length ? st.reduce((t, d) => t + d.x.steps, 0) / st.length : 0;
  if (st.length >= 4 && stAvg < 2500) add({ id: 'steps', sev: 'info', title: 'Very little movement', body: 'Your steps average ' + Math.round(stAvg).toLocaleString() + ' a day this week.', tip: 'A ten minute walk after a meal is enough to start. Add a few more minutes each day.', go: 'today' });
  const fastBad = days.filter((d) => d.x.fast && d.x.sleep > 0 && d.x.sleep < 5 && d.x.cups < cg / 2).length;
  if (fastBad >= 1) add({ id: 'fast', sev: 'care', title: 'Fasting on little sleep and water', body: 'On ' + (fastBad === 1 ? 'one fasting day' : fastBad + ' fasting days') + ' you slept under 5 hours and drank under half your water goal.', tip: 'Drink well between iftar and sahur and rest more. If you feel faint or unwell, stop and see a doctor.', go: 'today' });

  // Medicines missed on days you logged something.
  const meds = h.meds || []; let miss = 0, due = 0;
  if (meds.length) days.filter((d) => d.o < 0 && hasAnyDay(d.x)).forEach((d) => { const dt = dateOf(d.o); meds.forEach((m) => { if (m.since && dt.getTime() < m.since) return; if (!medDue(m, dt)) return; due++; if (!(d.x.med || []).includes(m.id)) miss++; }); });
  if (due >= 4 && miss >= 3) add({ id: 'meds', sev: 'care', title: 'Medicine doses missed', body: 'You marked ' + (due - miss) + ' of ' + due + ' doses on the days you logged this week.', tip: 'Set a reminder at the usual time. If you stopped on purpose, ask your doctor first.', go: 'meds' });

  // Work load: days with many finished tasks, together with short sleep.
  const per: Record<string, number> = {}; tasks.forEach((t) => { if (t.status === 'done' && t.doneAt) per[t.doneAt.slice(0, 10)] = (per[t.doneAt.slice(0, 10)] || 0) + 1; });
  const heavy = days.filter((d) => (per[keyOfDate(dateOf(d.o))] || 0) >= 6).length;
  if (heavy >= 4) add({ id: 'load', sev: slept.length >= 3 && avg < 6.5 ? 'care' : 'info', title: 'A very full week', body: heavy + ' of the last 7 days had 6 or more tasks finished' + (slept.length >= 3 && avg < 6.5 ? ', and your sleep averaged ' + hm(avg) + '.' : '.'), tip: 'Pick one day to keep light. Move what can wait, and finish earlier on the day after a short night.', go: 'planner' });

  const rank = { important: 0, care: 1, info: 2 } as const; out.sort((a, b) => rank[a.sev] - rank[b.sev]);
  const pts = out.reduce((t, a) => t + (a.sev === 'important' ? 3 : a.sev === 'care' ? 1 : 0), 0);
  const level = pts >= 3 ? 2 : pts >= 1 ? 1 : 0;
  const enough = logged.length >= 3;
  const head = !enough ? 'Not enough records yet' : level === 2 ? 'High load on your body' : level === 1 ? 'Moderate load' : 'Light load';
  const line = !enough ? 'Log sleep, water or mood on at least 3 of the last 7 days and this card starts to watch for you.' : level === 2 ? 'Your records show strain this week. Start with the first item below.' : level === 1 ? 'A few things to watch this week.' : 'Nothing worrying in your records this week. Keep your rhythm.';
  const modes = kinds.length ? kinds.map((k) => MODE_TXT[k]).join(' · ') : '';
  return { enough, days: logged.length, level: level as 0 | 1 | 2, head, line, alerts: enough ? out : [], modes };
}
