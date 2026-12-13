import { PuasaData, ramadanState, ramadanOf, qadhaOwed, sunatToday, hijriOf, hijriStart, keyD, addDays, diffDays, HMON } from './fasting';
import { HubLog, streaks, weekDays } from './hubInsight';

// Pure sums behind Forecast > Faith. Hijri dates use the app's calendar and your day shift, so they can move by a day after the moon is sighted.

export const MUSHAF_PAGES = 604; // pages in the common Madinah mushaf

// ---------- Ramadan and qadha ----------
export const ramadan = (p: PuasaData, today = new Date()) => ramadanState(p, today);
export const owedQadha = (p: PuasaData, today = new Date()) => qadhaOwed(p, today);
// Weeks to finish `owed` qadha at `perWeek` fasts a week, and whether that is before the next Ramadan (`daysTo` away).
export function qadhaPlan(owed: number, perWeek: number, daysTo: number) {
  if (owed <= 0) return { weeks: 0, days: 0, before: true, need: 0 };
  const weeks = Math.ceil(owed / perWeek - 1e-9);
  const days = Math.ceil((owed * 7) / perWeek - 1e-9); // fasts spread evenly through each week
  const fullWeeks = Math.max(1, Math.floor(daysTo / 7));
  return { weeks, days, before: days <= daysTo, need: Math.ceil(owed / fullWeeks - 1e-9) };
}

// ---------- Sunnah fasts ahead ----------
export type SunDay = { off: number; label: string };
export function sunnahAhead(p: PuasaData, days = 30, today = new Date()) {
  const list: SunDay[] = [];
  for (let o = 0; o < days; o++) { const d = addDays(today, o); const l = sunatToday(d, p.off || 0); if (l) list.push({ off: o, label: l }); }
  const monThu = list.filter((x) => /Monday|Thursday/.test(x.label)).length;
  const special: SunDay[] = [];
  list.filter((x) => !/Monday|Thursday/.test(x.label)).forEach((x) => { const prev = special[special.length - 1]; if (!(prev && prev.label === x.label && x.off - prev.off <= 3)) special.push(x); });
  return { all: list.length, monThu, special };
}

// ---------- Important days ----------
export const DAYS_LIST: { n: string; m: number; d: number }[] = [
  { n: 'Islamic New Year (1 Muharram)', m: 1, d: 1 },
  { n: 'Asyura (10 Muharram)', m: 1, d: 10 },
  { n: 'Maulidur Rasul (12 Rabiulawal)', m: 3, d: 12 },
  { n: "Isra' Mi'raj (27 Rejab)", m: 7, d: 27 },
  { n: 'Nisfu Syaaban (15 Syaaban)', m: 8, d: 15 },
  { n: 'Day of Arafah (9 Zulhijjah)', m: 12, d: 9 },
  { n: 'Eid al-Adha (10 Zulhijjah)', m: 12, d: 10 },
];
export function importantDays(p: PuasaData, today = new Date()) {
  const off = p.off || 0; const hy = hijriOf(today, off).y; const out: { n: string; off: number }[] = [];
  DAYS_LIST.forEach((x) => { for (const y of [hy, hy + 1]) { const g = hijriStart(y, x.m, x.d, off); const dd = diffDays(g, today); if (dd >= 0) { out.push({ n: x.n, off: dd }); break; } } });
  for (const y of [hy, hy + 1]) { const r = ramadanOf(y, p); const s = diffDays(r.start, today); const e = diffDays(addDays(r.end, 1), today); if (e >= 0) { if (s >= 0) out.push({ n: 'First day of Ramadan', off: s }); out.push({ n: 'Eid al-Fitr (1 Syawal)', off: e }); break; } }
  return out.sort((a, b) => a.off - b.off);
}

// ---------- Khatam ----------
// Days to finish from `page` at `ppd` pages a day. Reading on only some days stretches it: `readDays` of 7.
export function khatam(page: number, ppd: number, readDays = 7) {
  const left = Math.max(0, MUSHAF_PAGES - page);
  const sessions = left > 0 ? Math.ceil(left / ppd - 1e-9) : 0;
  const cal = readDays > 0 ? Math.ceil((sessions * 7) / readDays - 1e-9) : -1;
  return { left, sessions, cal };
}
export const pagesFor = (left: number, days: number) => (days > 0 ? Math.ceil(left / days - 1e-9) : left);

// ---------- Reading and zikir runs ----------
export function hubRun(l: HubLog, kind: 'q' | 'z', today = new Date()) {
  const s = streaks(l, kind, today); const on = !!(l[keyD(today)] && l[keyD(today)][kind]);
  const need = Math.max(0, s.best + 1 - s.cur);
  return { cur: s.cur, best: s.best, week: weekDays(l, kind, today), todayIn: on, need, endOff: need > 0 ? (on ? 1 : 0) + need - 1 : 0 };
}

// ---------- Zakat on savings ----------
export const ZAKAT_RATE = 0.025;
export const zakatOf = (have: number, nisab: number) => (nisab > 0 && have >= nisab ? have * ZAKAT_RATE : 0);

export const hijriLabel = (offDays: number, p: PuasaData) => { const h = hijriOf(addDays(new Date(), offDays), p.off || 0); return h.d + ' ' + HMON[h.m - 1] + ' ' + h.y; };
