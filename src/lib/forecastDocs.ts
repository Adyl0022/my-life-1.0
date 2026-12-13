import { Doc, typeOf } from './documents';
import { Item } from './collection';
import { keyD, addDays, parseK, diffDays } from './fasting';

// Pure sums behind Forecast > Documents, from My Documents and the warranty dates in Personal Collection.
const valid = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
export type Ends = { title: string; kind: string; date: string; left: number; remind: boolean; src: 'doc' | 'item' };

export function endings(docs: Doc[], items: Item[], t = new Date()) {
  const a: Ends[] = docs.filter((d) => valid(d.expiry)).map((d) => ({ title: d.title || typeOf(d.type).label, kind: d.type, date: d.expiry as string, left: diffDays(parseK(d.expiry as string), t), remind: d.remind !== 'off', src: 'doc' as const }));
  const b: Ends[] = items.filter((x) => valid(x.warranty)).map((x) => ({ title: x.name + ' warranty', kind: 'warranty', date: x.warranty, left: diffDays(parseK(x.warranty), t), remind: false, src: 'item' as const }));
  return [...a, ...b].sort((x, y) => x.left - y.left);
}
export function yearAhead(l: Ends[]) {
  const late = l.filter((x) => x.left < 0); const soon = l.filter((x) => x.left >= 0 && x.left <= 365);
  const byMonth: Record<string, number> = {}; soon.forEach((x) => { const k = x.date.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + 1; });
  const busy = Object.keys(byMonth).sort((p, q) => byMonth[q] - byMonth[p] || (p < q ? -1 : 1))[0] || '';
  return { late, soon, busy, busyN: busy ? byMonth[busy] : 0 };
}

// ---------- Travel ----------
export const PASSPORT_MONTHS = 6; // many countries ask for a passport valid 6 months after you arrive
export function travelCheck(docs: Doc[], tripOff: number, t = new Date()) {
  const trip = addDays(t, tripOff); const need = new Date(trip); need.setMonth(need.getMonth() + PASSPORT_MONTHS);
  const pp = docs.filter((d) => d.type === 'passport');
  const withDate = pp.filter((d) => valid(d.expiry)).sort((a, b) => ((a.expiry as string) < (b.expiry as string) ? 1 : -1));
  const best = withDate[0];
  if (!best) return { has: pp.length > 0, ok: false, trip: keyD(trip), need: keyD(need), exp: '', short: 0 };
  const short = diffDays(need, parseK(best.expiry as string));
  return { has: true, ok: short <= 0, trip: keyD(trip), need: keyD(need), exp: best.expiry as string, short: Math.max(0, short), title: best.title };
}

// ---------- When to start ----------
// Usual time to allow before the end date, in days. A guide only: it differs by country and office.
export const LEAD: Record<string, number> = { passport: 60, mykad: 30, idother: 30, permit: 30, cidb: 30, insurance: 30, agreement: 60, property: 60, certificate: 30, bank: 14, member: 14, warranty: 14, other: 30 };
export const leadOf = (kind: string) => LEAD[kind] || 30;
export function startBy(l: Ends[]) {
  return l.filter((x) => x.left >= 0 && x.left <= 365).map((x) => ({ ...x, lead: leadOf(x.kind), start: x.left - leadOf(x.kind) })).sort((a, b) => a.start - b.start);
}

// ---------- No end date ----------
const NEEDS = ['passport', 'permit', 'cidb', 'insurance', 'bank', 'member', 'warranty', 'idother'];
export const missingDates = (docs: Doc[]) => docs.filter((d) => NEEDS.indexOf(d.type) >= 0 && !valid(d.expiry));
