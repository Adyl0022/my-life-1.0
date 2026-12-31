// Big Malaysian events (federal public holidays + major Islamic dates), built into the app so it works offline.
// Source: official Malaysian public holiday lists (2026–2027). Lunar dates (Raya, Haji, Awal Muharram, Maulidur Rasul,
// Ramadan, Deepavali) can move by a day depending on moon sighting; the app shows a note for those.
import { useEffect, useState } from 'react';
import { builtinYear, listYear } from './holidays';
import { getItem, setItem } from './store';
export type MyEv = { date: string; name: string; kind: 'islam' | 'national' | 'cultural'; moon?: boolean; orig?: string; fixed?: boolean };

// The person can correct a public holiday that is on the wrong date in their country (or hide one that does not apply). Kept in your account, so it follows you to another phone.
// The key is the official date and name, so the correction stays with that holiday.
export type HolFix = Record<string, { date?: string; hide?: boolean }>;
let FIX: HolFix = {}; const fixSubs = new Set<() => void>();
getItem('ml_hol_fix', {}).then((v: any) => { FIX = v && typeof v === 'object' ? v : {}; fixSubs.forEach((f) => f()); });
export const holFixKey = (e: { date: string; name: string; orig?: string }) => (e.orig || e.date) + '|' + e.name;
export function setHolFix(next: HolFix) { FIX = next; setItem('ml_hol_fix', next); fixSubs.forEach((f) => f()); }
export function useHolFix(): [HolFix, (n: HolFix) => void] {
  const [, n] = useState(0);
  useEffect(() => { const f = () => n((x) => x + 1); fixSubs.add(f); getItem('ml_hol_fix', {}).then((v: any) => { const nv = v && typeof v === 'object' ? v : {}; if (JSON.stringify(nv) !== JSON.stringify(FIX)) { FIX = nv; fixSubs.forEach((g) => g()); } }); return () => { fixSubs.delete(f); }; }, []);
  return [FIX, setHolFix];
}

const L: MyEv[] = [
  { date: '2026-11-08', name: 'Deepavali', kind: 'cultural', moon: true },
  { date: '2026-12-25', name: 'Christmas Day', kind: 'cultural' },
  { date: '2027-01-01', name: "New Year's Day", kind: 'national' },
  { date: '2027-01-22', name: 'Thaipusam', kind: 'cultural' },
  { date: '2027-02-06', name: 'Chinese New Year', kind: 'cultural' },
  { date: '2027-02-07', name: 'Chinese New Year (second day)', kind: 'cultural' },
  { date: '2027-02-08', name: 'Start of Ramadan', kind: 'islam', moon: true },
  { date: '2027-02-24', name: 'Nuzul Al-Quran', kind: 'islam', moon: true },
  { date: '2027-03-10', name: 'Hari Raya Aidilfitri', kind: 'islam', moon: true },
  { date: '2027-03-11', name: 'Hari Raya Aidilfitri (second day)', kind: 'islam', moon: true },
  { date: '2027-05-01', name: 'Labour Day', kind: 'national' },
  { date: '2027-05-17', name: 'Hari Raya Haji (Aidiladha)', kind: 'islam', moon: true },
  { date: '2027-05-20', name: 'Wesak Day', kind: 'cultural' },
  { date: '2027-06-06', name: 'Awal Muharram', kind: 'islam', moon: true },
  { date: '2027-06-07', name: "Agong's Birthday", kind: 'national' },
  { date: '2027-08-15', name: 'Maulidur Rasul', kind: 'islam', moon: true },
  { date: '2027-08-31', name: 'National Day (Merdeka)', kind: 'national' },
  { date: '2027-09-16', name: 'Malaysia Day', kind: 'national' },
  { date: '2027-10-28', name: 'Deepavali', kind: 'cultural', moon: true },
  { date: '2027-12-25', name: 'Christmas Day', kind: 'cultural' },
];

export const OFFICIAL_LIST = L;

// Fixed-date holidays continue automatically after the table ends.
function fixed(y: number): MyEv[] {
  return [
    { date: y + '-01-01', name: "New Year's Day", kind: 'national' },
    { date: y + '-05-01', name: 'Labour Day', kind: 'national' },
    { date: y + '-08-31', name: 'National Day (Merdeka)', kind: 'national' },
    { date: y + '-09-16', name: 'Malaysia Day', kind: 'national' },
    { date: y + '-12-25', name: 'Christmas Day', kind: 'cultural' },
  ];
}


export function upcomingMy(today: string, n = 6, cc = 'MY'): (MyEv & { days: number })[] {
  const nf = Object.keys(FIX).length;
  if (!nf) return upcomingRaw(today, n, cc);
  const t = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)).getTime();
  const out: (MyEv & { days: number })[] = [];
  for (const e of upcomingRaw(today, n + nf + 2, cc)) {
    const f = FIX[e.date + '|' + e.name]; if (f && f.hide) continue;
    const date = f && f.date && /^\d{4}-\d{2}-\d{2}$/.test(f.date) ? f.date : e.date;
    if (date < today) continue;
    out.push({ ...e, date, orig: e.date, fixed: date !== e.date, moon: date !== e.date ? false : e.moon, days: Math.round((new Date(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)).getTime() - t) / 86400000) });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(0, n);
}

function upcomingRaw(today: string, n = 6, cc = 'MY'): (MyEv & { days: number })[] {
  const y0 = +today.slice(0, 4), all: MyEv[] = [];
  for (let y = y0; y <= y0 + 2; y++) {
    if (cc !== 'MY') { all.push(...builtinYear(cc, y)); continue; }
    const mine = L.filter((e) => e.date.slice(0, 4) === String(y)), list = mine.length ? mine : listYear('MY', y); // the table checked by hand first
    all.push(...(list.length ? list : fixed(y)));
  }
  const seen = new Set<string>(), t = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)).getTime();
  return all.filter((e) => { const k = e.date + '|' + e.name; if (e.date < today || seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(0, n)
    .map((e) => ({ ...e, days: Math.round((new Date(+e.date.slice(0, 4), +e.date.slice(5, 7) - 1, +e.date.slice(8, 10)).getTime() - t) / 86400000) }));
}
