// Pay slips (AI Studio > CREATE). Everything is typed by the person. No tax or EPF/SOCSO/EIS rates are built in: a percentage helper only
// multiplies the percentage the person types by the total earnings. Money is whole cents.
import { toBp, toCents, todayText, validDate, money } from './bizDocs';

export type SlipDesign = 'classic' | 'table' | 'global';
export const SLIP_DESIGNS: { k: SlipDesign; n: string }[] = [{ k: 'classic', n: 'Classic' }, { k: 'table', n: 'Table' }, { k: 'global', n: 'Global' }];
/** Slips saved before the Global design was named used 'modern'. */
export const designOf = (d?: string): SlipDesign => (d === 'table' ? 'table' : d === 'global' || d === 'modern' ? 'global' : 'classic');
export type PayLine = { id: string; label: string; amount: string; pct?: string };
export type PaySlip = {
  id: string; month: string; payDate: string; empName: string; empId: string; position: string; dept: string; otherNo: string; idNo: string; bank: string; bankNo: string; method: string;
  earnings: PayLine[]; deductions: PayLine[]; employer: PayLine[]; notes: string;
  design?: SlipDesign; accent?: string; useSign?: boolean; useStamp?: boolean; stampAt?: { x: number; y: number }; stampW?: number; signAt?: { x: number; y: number }; signW?: number; useYtd?: boolean; co?: string; made: number;
};
export const DEDUCTION_PRESETS = ['EPF (employee)', 'SOCSO (employee)', 'EIS (employee)', 'Income tax (PCB)'];
export const EMPLOYER_PRESETS = ['EPF (employer)', 'SOCSO (employer)', 'EIS (employer)'];
export const EARNING_PRESETS = ['Allowance', 'Overtime', 'Commission', 'Bonus', 'Claims'];
export const DEDUCTION_MORE = ['Unpaid leave', 'Advance', 'Loan', 'Other deduction'];
let seq = 0;
export const newLine = (label = '', amount = '', pct = ''): PayLine => ({ id: Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5), label, amount, ...(pct ? { pct } : {}) });
export const thisMonth = (d: Date = new Date()) => todayText(d).slice(0, 7);
export function newSlip(): PaySlip {
  return { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), month: thisMonth(), payDate: '', empName: '', empId: '', position: '', dept: '', otherNo: '', idNo: '', bank: '', bankNo: '', method: 'Bank transfer',
    earnings: [newLine('Basic salary')], deductions: DEDUCTION_PRESETS.map((l) => newLine(l)), employer: EMPLOYER_PRESETS.map((l) => newLine(l)), notes: '', made: Date.now() };
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const validMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || '');
export const periodText = (m: string) => (validMonth(m) ? MONTHS[parseInt(m.slice(5), 10) - 1] + ' ' + m.slice(0, 4) : m || '');
/** First and last day of the month as dates, for example 2026-12-01 and 2026-12-31. */
export const monthEnds = (m: string) => { if (!validMonth(m)) return null; const y = parseInt(m.slice(0, 4), 10), mo = parseInt(m.slice(5), 10); return { from: m + '-01', to: m + '-' + String(new Date(y, mo, 0).getDate()).padStart(2, '0') }; };
export const shiftMonth = (m: string, n: number) => { if (!validMonth(m)) return thisMonth(); const t = parseInt(m.slice(0, 4), 10) * 12 + parseInt(m.slice(5), 10) - 1 + n; return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0'); };
/** What one line is worth: the typed amount, or the typed percentage of the total earnings when a percentage is given. */
export const lineCents = (l: PayLine, gross: number) => (l.pct && toBp(l.pct) > 0 ? Math.round((gross * toBp(l.pct)) / 10000) : toCents(l.amount));
/** Why a typed percent cannot be used ('' when it is fine or empty). A lone "." or "," is just the start of a number. */
export const pctError = (v: string): string => {
  const t = String(v || '').trim(); if (!t || /^[.,]$/.test(t)) return '';
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(t)) return 'Not a valid percent';
  if (/[.,]\d{3,}$/.test(t)) return 'Use at most 2 decimals, for example 11.5';
  if (parseFloat(t.replace(',', '.')) > 100) return 'Too high. The most allowed is 100';
  return '';
};
const sum = (a: PayLine[], g: number) => a.reduce((t, l) => t + lineCents(l, g), 0);
export function calcSlip(s: PaySlip) {
  const gross = s.earnings.reduce((t, l) => t + toCents(l.amount), 0); const ded = sum(s.deductions, gross); const emp = sum(s.employer, gross);
  return { gross, ded, net: gross - ded, emp };
}
/** Lines that count: they have some amount. Earnings never use a percentage. */
export const usedLines = (a: PayLine[], g: number, pctOk = true) => a.filter((l) => (pctOk ? lineCents(l, g) : toCents(l.amount)) > 0).map((l) => ({ ...l, label: l.label.trim() || 'Other', c: pctOk ? lineCents(l, g) : toCents(l.amount) }));
export function slipIssues(s: PaySlip): string[] {
  const out: string[] = []; const t = calcSlip(s);
  if (!s.empName.trim()) out.push('Type the employee name.');
  if (!validMonth(s.month)) out.push('Choose the month this pay is for.');
  if (s.payDate && !validDate(s.payDate)) out.push('The pay date is not a real date.');
  if (t.gross <= 0) out.push('Type the basic salary or another amount earned.');
  if ([...s.deductions, ...s.employer].some((l) => pctError(l.pct || ''))) out.push('A percent is not valid. Please check it.');
  if (t.net < 0) out.push('The deductions are more than the earnings. Please check them.');
  return out;
}
/** Next month's slip for the same person: same lines and amounts, a fresh id, no pay date. */
export function nextSlip(s: PaySlip): PaySlip {
  const c = (a: PayLine[]) => a.map((l) => newLine(l.label, l.amount, l.pct || ''));
  return { ...s, id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), month: shiftMonth(s.month, 1), payDate: '', earnings: c(s.earnings), deductions: c(s.deductions), employer: c(s.employer), made: Date.now() };
}
export const searchSlips = (a: PaySlip[], q: string) => { const t = q.trim().toLowerCase(); return t ? a.filter((s) => [s.empName, s.empId, s.position, s.dept, s.month, periodText(s.month)].join(' ').toLowerCase().includes(t)) : a; };
/** People you made a slip for before, newest first, one each, so the next slip can start from them. */
export function recentPeople(a: PaySlip[], max = 6): PaySlip[] { const seen = new Set<string>(); const out: PaySlip[] = []; [...a].sort((x, y) => y.made - x.made).forEach((s) => { const k = s.empName.trim().toLowerCase(); if (k && !seen.has(k) && out.length < max) { seen.add(k); out.push(s); } }); return out; }
export const fileTag = (s: PaySlip) => (s.empName.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'employee') + '-' + (validMonth(s.month) ? s.month : 'month');
export const slipFileName = (s: PaySlip, ext: string) => 'Payslip-' + fileTag(s) + '-my-life-export' + ext;
export const m2 = money;
