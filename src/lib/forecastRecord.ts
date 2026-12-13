import { odoEstimate, taskState, Tk } from './maintTasks';
import { keyD, addDays, parseK, diffDays } from './fasting';

// Pure sums behind Forecast > Record, from My Vehicle. Distances use how far you ride a day lately (odoEstimate).
const valid = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
export type VehLike = any;

export function rideBase(v: VehLike) {
  const o = odoEstimate(v);
  return { odo: o.odo, perDay: o.perDay, est: o.est, lastDate: o.lastDate, span: o.span };
}

// ---------- Maintenance tasks ----------
// Days until each task is due: by date, or by km at `perDay`, whichever comes first.
export function taskDue(v: VehLike, perDay: number) {
  const ts: Tk[] = (v && v.tasks) || []; const odo = odoEstimate(v).odo;
  return ts.map((t) => {
    const s = taskState(t, odo, false);
    const byDay = t.days && t.days > 0 ? s.dueIn : null;
    const byKm = s.kmLeft != null && perDay > 0 ? Math.floor(s.kmLeft / perDay) : null;
    const opts = [byDay, byKm].filter((x) => x != null) as number[];
    const due = opts.length ? Math.min(...opts) : null;
    return { name: t.name, byDay, byKm, kmLeft: s.kmLeft, due, why: due == null ? '' : byKm != null && (byDay == null || byKm < byDay) ? 'km' : 'date' };
  }).filter((x) => x.due != null).sort((a, b) => (a.due as number) - (b.due as number));
}

// ---------- Parts ----------
export function partsDue(v: VehLike, perDay: number) {
  const odo = odoEstimate(v).odo;
  return ((v && v.parts) || []).filter((p: any) => p.life > 0 && p.odo >= 0).map((p: any) => {
    const left = p.life - Math.max(0, odo - p.odo);
    return { name: p.name, left, used: Math.min(1, Math.max(0, (odo - p.odo) / p.life)), days: perDay > 0 ? Math.floor(left / perDay) : null };
  }).sort((a: any, b: any) => a.left - b.left);
}

// ---------- Renewals ----------
export const RENEW_NAMES: Record<string, string> = { roadtax: 'Road tax', insurance: 'Insurance', licence: 'Driving licence' };
export function renewals(v: VehLike, t = new Date()) {
  const r = (v && v.renew) || {};
  return Object.keys(RENEW_NAMES).filter((k) => valid(r[k])).map((k) => ({ k, name: RENEW_NAMES[k], date: r[k] as string, left: diffDays(parseK(r[k]), t) })).sort((a, b) => a.left - b.left);
}

// ---------- Fuel ----------
// Distance per litre from full fills in order (the first fill only sets the start), and the latest price a litre.
export function fuelBase(v: VehLike) {
  const f = ((v && v.fuel) || []).filter((x: any) => x.liters > 0 && x.odo > 0).slice().sort((a: any, b: any) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.odo - b.odo));
  if (f.length < 2) return { ok: false, fills: f.length, kmPerL: 0, price: f.length ? f[f.length - 1].amt / f[f.length - 1].liters : 0, km: 0, liters: 0 };
  const km = f[f.length - 1].odo - f[0].odo; const liters = f.slice(1).reduce((a: number, x: any) => a + x.liters, 0);
  const last = f[f.length - 1];
  return { ok: km > 0 && liters > 0, fills: f.length, kmPerL: liters > 0 ? km / liters : 0, price: last.amt / last.liters, km, liters };
}
export const fuelCost = (km: number, kmPerL: number, price: number) => (kmPerL > 0 ? (km / kmPerL) * price : 0);

// ---------- Running cost ----------
// Money spent on the vehicle (fuel and other costs) in the last 12 months, and the monthly average over the months you have records for.
export function runCost(v: VehLike, t = new Date()) {
  const cut = keyD(addDays(t, -365));
  const fuel = ((v && v.fuel) || []).filter((x: any) => valid(x.date) && x.date >= cut);
  const exps = ((v && v.exps) || []).filter((x: any) => valid(x.date) && x.date >= cut);
  const fuelT = fuel.reduce((a: number, x: any) => a + (x.amt || 0), 0); const otherT = exps.reduce((a: number, x: any) => a + (x.amt || 0), 0);
  const dates = [...fuel, ...exps].map((x: any) => x.date).sort();
  const span = dates.length ? Math.max(30, diffDays(t, parseK(dates[0]))) : 0;
  const months = span ? Math.min(12, span / 30.44) : 0;
  const total = fuelT + otherT;
  return { fuelT, otherT, total, months, perMonth: months ? total / months : 0, perYear: months ? (total / months) * 12 : 0, n: dates.length };
}

export const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dateText = (s: string) => { const d = parseK(s); return d.getDate() + ' ' + MON3[d.getMonth()] + ' ' + d.getFullYear(); };
