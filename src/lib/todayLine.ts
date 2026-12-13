// Pure logic for the Today timeline in Daily Planner: your daily rhythm, meal names, daily tips and the order of the line.
// No React here, so scripts/test-todayline.js can test it with made-up days.

const hm = (s: string) => { const p = s.split(':'); return +p[0] * 60 + +p[1]; };
const okT = (s?: string) => /^\d{1,2}:\d{2}$/.test(s || '') && +(s as string).split(':')[0] < 24 && +(s as string).split(':')[1] < 60;

// Your daily rhythm, from the latest wake and bed times logged (days[0] is today, days[1] yesterday and so on).
// A wake time logged for today that is still ahead of the clock cannot be right yet, so the last real one is used.
// Shift work: when your bedtime is after midnight, the early hours still belong to the day you woke up in, so nowA counts on past midnight.
export function rhythm(days: { wake?: string; bed?: string }[], nowM: number): { wk0: number; bed: number; nowA: number } {
  let wk0 = 7 * 60, bd0 = -1;
  for (let k = 0; k < days.length; k++) {
    const z = days[k] || {};
    if (!okT(z.wake)) continue;
    const w = hm(z.wake as string);
    if (k === 0 && w > nowM + 30) continue;
    wk0 = w; if (okT(z.bed)) bd0 = hm(z.bed as string);
    break;
  }
  let bed = wk0 + 16 * 60;
  if (bd0 >= 0) { let b = bd0; while (b < wk0 + 10 * 60) b += 1440; if (b <= wk0 + 20 * 60) bed = b; }
  const nowA = nowM < wk0 && nowM + 1440 <= bed + 120 ? nowM + 1440 : nowM;
  return { wk0, bed, nowA };
}

export const clk = (m: number) => ((m % 1440) + 1440) % 1440;
// Meals are named by the clock, not by how long you have been awake: 8 AM is breakfast, 2 AM is a light night meal.
export const mealOf = (m: number) => { const c = clk(m); return c >= 300 && c < 660 ? 'Breakfast' : c >= 660 && c < 960 ? 'Lunch' : c >= 960 && c < 1320 ? 'Dinner' : 'A light meal'; };
export function meals(wk0: number) {
  const n1 = mealOf(wk0 + 75); const r2 = mealOf(wk0 + 300); const n2 = r2 === n1 ? 'A healthy snack' : r2;
  const sub = (n: string, first: boolean) => (n === 'A light meal' ? 'At night, keep it light and skip heavy, oily food so you stay alert and sleep better later.' : n === 'A healthy snack' ? 'Fruit, nuts or yoghurt keeps you going until your next proper meal.' : first ? 'A good time to eat, about an hour after you woke up.' : 'A proper meal keeps your energy steady for the hours ahead.');
  const ic = (n: string, first: boolean) => (n === 'A light meal' ? '🥪' : n === 'A healthy snack' ? '🍎' : first ? '🍳' : '🍽️');
  return { n1, n2, s1: sub(n1, true), s2: sub(n2, false), i1: ic(n1, true), i2: ic(n2, false) };
}
export function lightTip(wk0: number) {
  const c = clk(wk0);
  const name = c >= 300 && c < 720 ? 'Water and morning light' : c >= 720 && c < 1020 ? 'Water and daylight' : 'Water and bright light';
  const sub = c >= 300 && c < 1020 ? 'A glass of water, then a few minutes outside in daylight.' : 'A glass of water, then bright lights on. Light soon after waking helps your body clock on shift work.';
  return { name, sub };
}

export type Tip = { id: string; at: number; ic: string; name: string; sub: string };
export const TIP_PR: Record<string, number> = { wnd: 100, phn: 100, slp: 100, stp: 80, pln: 75, nap: 72, wtr: 70, wt2: 70, lat: 68, top: 65, wkr: 62, spd: 60, exr: 55, wake: 50, din: 50, brk: 74, lun: 74, caf: 45, wlk: 40, eye: 38, mov: 35 };
const SLEEPY = (id: string) => id === 'wnd' || id === 'phn' || id === 'slp';

// One choice of tips for the whole day, so the day count stays steady as the hours pass. Meal tips rank high so a busy day never loses them.
// Tips never sit within an hour of something planned for a time, two tips are never within 25 minutes (the more useful one stays), at most two in each 4 hour block from waking (the most useful first), and at most 12 a day. The sleep tips are always kept.
export function chooseTips(tips: Tip[], o: { wk0: number; nowA: number; busy: number[]; hidden: Set<string> }): { future: (Tip & { ro: number })[]; passed: number } {
  const ok = tips.filter((t) => !o.hidden.has(t.id) && !o.busy.some((b) => Math.abs(b - t.at) < 60 || Math.abs(b + 1440 - t.at) < 60));
  // The most useful tip wins when two would sit close together.
  const per: Record<number, number> = {}; const keep: Tip[] = [];
  ok.slice().sort((x, y) => (TIP_PR[y.id] || 40) - (TIP_PR[x.id] || 40) || x.at - y.at).forEach((t) => {
    if (keep.length >= 12 || keep.some((q) => Math.abs(q.at - t.at) < 25)) return;
    const sl = Math.floor((t.at - o.wk0) / 240); const sleepy = SLEEPY(t.id);
    if (sleepy || (per[sl] || 0) < 2) { keep.push(t); if (!sleepy) per[sl] = (per[sl] || 0) + 1; }
  });
  keep.sort((x, y) => x.at - y.at);
  const shift = o.nowA >= 1440 ? 1440 : 0;
  return {
    future: keep.filter((t) => t.at > o.nowA).map((t) => ({ ...t, ro: t.at - shift })),
    passed: keep.filter((t) => t.at <= o.nowA).length + o.hidden.size,
  };
}
// "9:30" style clock for a tip, and whether it falls tomorrow.
export const tipWhen = (ro: number) => ({ tomorrow: ro >= 1440, hhmm: String(Math.floor(clk(ro) / 60)).padStart(2, '0') + ':' + String(clk(ro) % 60).padStart(2, '0') });

// Everything after now sits in one time order. Things with no time sit half an hour from now, so something that starts in the next few minutes is never pushed down, and late things come first.
export function orderLine<T extends { min?: number }>(items: T[], nowM: number): T[] {
  const sk = (z: T) => (z.min == null ? nowM + 30 : z.min);
  return items.map((x, i) => ({ x, i })).sort((a, b) => sk(a.x) - sk(b.x) || a.i - b.i).map((z) => z.x);
}
// A long list shows the next five, plus the next prayer and the nearest tip if they are further down.
export function showFew<T>(body: T[], open: boolean, isPrayer: (x: T) => boolean, isTip: (x: T) => boolean): T[] {
  if (body.length <= 5 || open) return body;
  const pick = new Set(body.slice(0, 5)); const p1 = body.find(isPrayer); const t1 = body.find(isTip);
  if (p1) pick.add(p1); if (t1) pick.add(t1);
  return body.filter((z) => pick.has(z));
}
// The label above the item that is happening now.
export const nowLabel = (x: { late?: boolean; min?: number }, nowM: number) => (x.late ? 'LATE' : x.min != null && x.min - nowM > 20 ? 'NEXT' : 'NOW');
