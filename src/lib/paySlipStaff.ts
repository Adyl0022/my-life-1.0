// Pay slips for many people: the staff list, slips for everyone in one go, importing a list from a CSV file, the monthly summary and year-to-date totals.
// Everything is typed or imported by the person and stays on this phone. No tax, EPF, SOCSO or EIS rates are built in.
import { toCents } from './bizDocs';
import { DEDUCTION_PRESETS, EMPLOYER_PRESETS, calcSlip, pctError, newLine, newSlip, periodText, shiftMonth, validMonth, type PayLine, type PaySlip } from './paySlip';

export type Staff = {
  id: string; name: string; empId: string; position: string; dept: string; idNo: string; bank: string; bankNo: string; otherNo: string; method: string;
  earnings: PayLine[]; deductions: PayLine[]; employer: PayLine[]; added: number; co?: string;
};
export const MAX_STAFF = 500;
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export function newStaff(): Staff {
  return { id: rid(), name: '', empId: '', position: '', dept: '', idNo: '', bank: '', bankNo: '', otherNo: '', method: 'Bank transfer',
    earnings: [newLine('Basic salary')], deductions: DEDUCTION_PRESETS.map((l) => newLine(l)), employer: EMPLOYER_PRESETS.map((l) => newLine(l)), added: Date.now() };
}
const copyLines = (a: PayLine[]) => a.map((l) => newLine(l.label, l.amount, l.pct || ''));
/** A pay slip for one month, started from what is saved for the person. Not saved until the caller saves it. */
export function slipFromStaff(st: Staff, month: string): PaySlip {
  const b = newSlip();
  return { ...b, month: validMonth(month) ? month : b.month, empName: st.name, empId: st.empId, position: st.position, dept: st.dept, idNo: st.idNo, bank: st.bank, bankNo: st.bankNo, otherNo: st.otherNo, method: st.method || 'Bank transfer',
    earnings: copyLines(st.earnings), deductions: copyLines(st.deductions), employer: copyLines(st.employer) };
}
/** Saves the lines of a slip as the person's usual lines, so the next slips start from them. */
export function staffFromSlip(s: PaySlip): Staff {
  return { ...newStaff(), name: s.empName.trim(), empId: s.empId, position: s.position, dept: s.dept, idNo: s.idNo, bank: s.bank, bankNo: s.bankNo, otherNo: s.otherNo, method: s.method || 'Bank transfer',
    earnings: copyLines(s.earnings), deductions: copyLines(s.deductions), employer: copyLines(s.employer) };
}
/** The same person: same name, and the same employee ID when both have one. */
export function samePerson(a: { name?: string; empName?: string; empId: string }, b: { name?: string; empName?: string; empId: string }): boolean {
  const x = String(a.name ?? a.empName ?? '').trim().toLowerCase(); const y = String(b.name ?? b.empName ?? '').trim().toLowerCase();
  if (!x || x !== y) return false;
  const i = a.empId.trim().toLowerCase(); const j = b.empId.trim().toLowerCase();
  return !i || !j || i === j;
}
export const staffSorted = (a: Staff[]) => [...a].sort((x, y) => x.name.trim().toLowerCase().localeCompare(y.name.trim().toLowerCase()));
export const searchStaff = (a: Staff[], q: string) => { const t = q.trim().toLowerCase(); return t ? a.filter((s) => [s.name, s.empId, s.position, s.dept].join(' ').toLowerCase().includes(t)) : a; };
export function staffIssues(s: Staff): string[] {
  const out: string[] = [];
  if (!s.name.trim()) out.push('Type the employee name.');
  if (s.earnings.reduce((t, l) => t + toCents(l.amount), 0) <= 0) out.push('Type the basic salary or another amount earned.');
  if ([...s.deductions, ...s.employer].some((l) => pctError(l.pct || ''))) out.push('A percent is not valid. Please check it.');
  return out;
}

export type BulkPlan = { make: PaySlip[]; have: Staff[]; fromLast: number };
/**
 * Slips for everyone on the list for one month. People who already have a slip that month are left out.
 * With fromLast, a person who has a slip for the month before gets those amounts (so a changed salary carries on); everyone else starts from their saved lines.
 */
export function bulkPlan(staff: Staff[], slips: PaySlip[], month: string, fromLast: boolean, now = Date.now()): BulkPlan {
  const make: PaySlip[] = []; const have: Staff[] = []; let last = 0; const prev = shiftMonth(month, -1);
  staffSorted(staff).forEach((st, i) => {
    if (!st.name.trim()) return;
    if (slips.some((s) => s.month === month && samePerson(st, s))) { have.push(st); return; }
    let s = slipFromStaff(st, month);
    if (fromLast) { const p = slips.filter((x) => x.month === prev && samePerson(st, x)).sort((a, b) => b.made - a.made)[0]; if (p) { s = { ...s, earnings: copyLines(p.earnings), deductions: copyLines(p.deductions), employer: copyLines(p.employer), notes: '' }; last++; } }
    make.push({ ...s, made: now + i });
  });
  return { make, have, fromLast: last };
}

// ---------- CSV ----------
/** Splits CSV text into rows of cells. Handles quotes, a comma, semicolon or tab between cells, and a byte order mark. */
export function parseCsv(text: string): string[][] {
  const t = String(text || '').replace(/^﻿/, ''); const first = t.split(/\r?\n/).find((l) => l.trim()) || '';
  const count = (c: string) => first.split(c).length - 1; const d = count('\t') > 0 && count('\t') >= count(',') ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}
const COLS: [keyof Staff | 'salary', RegExp][] = [
  ['name', /^(name|nama|employee|employee name|full name|nama pekerja|nama penuh)$/], ['empId', /^(id|emp id|empid|employee id|staff id|staff no|no staff|no pekerja|employee no)$/],
  ['position', /^(position|jawatan|title|job title|designation)$/], ['dept', /^(dept|department|jabatan)$/], ['idNo', /^(ic|ic no|ic number|nric|passport|id no|ic ?\/ ?passport|no kp|no\. kp|kad pengenalan)$/],
  ['bank', /^(bank|bank name|nama bank)$/], ['bankNo', /^(account|account no|account number|bank account|bank account no|acc no|akaun|no akaun|no\. akaun|bank acc|bank a\/c)$/],
  ['salary', /^(salary|basic|basic salary|gaji|gaji pokok|wage|pay)$/],
];
const ORDER: (keyof Staff | 'salary')[] = ['name', 'empId', 'position', 'dept', 'idNo', 'bank', 'bankNo', 'salary'];
export const STAFF_CSV_HEADER = 'Name,Employee ID,Position,Department,IC / Passport,Bank,Account number,Basic salary';
export const STAFF_CSV_EXAMPLE = STAFF_CSV_HEADER + '\nSiti Aminah,E001,Cashier,Sales,900101-01-1234,Maybank,1122334455,2200.00\nAhmad Faiz,E002,Driver,Delivery,950505-10-5678,CIMB,7788990011,2500.00\n';
const money2 = (s: string) => { const c = toCents(String(s || '').replace(/[^0-9.,]/g, '')); return c > 0 ? (c / 100).toFixed(2) : ''; };
export type CsvResult = { staff: Staff[]; skipped: number; noName: boolean };
/** Staff from CSV text. The first row can be a heading row (English or Malay names); with none, the columns are taken in the order of the example file. */
export function parseStaffCsv(text: string): CsvResult {
  const rows = parseCsv(text); if (!rows.length) return { staff: [], skipped: 0, noName: false };
  const head = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, ' ').trim()); const map: Record<string, number> = {};
  head.forEach((h, i) => { COLS.forEach(([k, re]) => { if (map[k] === undefined && re.test(h)) map[k] = i; }); });
  const hasHead = map.name !== undefined; let body = rows;
  if (hasHead) body = rows.slice(1); else { ORDER.forEach((k, i) => { map[k] = i; }); const f = rows[0]; if (f.length < 2 && !f[0]) return { staff: [], skipped: 0, noName: true }; }
  const staff: Staff[] = []; let skipped = 0; const base = Date.now();
  for (const r of body) {
    const g = (k: string) => (map[k] === undefined ? '' : (r[map[k]] || '').trim());
    const name = g('name').slice(0, 60); if (!name) { skipped++; continue; }
    if (staff.length >= MAX_STAFF) { skipped++; continue; }
    const st = newStaff(); st.added = base + staff.length;
    st.name = name; st.empId = g('empId').slice(0, 20); st.position = g('position').slice(0, 40); st.dept = g('dept').slice(0, 40); st.idNo = g('idNo').slice(0, 20); st.bank = g('bank').slice(0, 30); st.bankNo = g('bankNo').replace(/[^0-9A-Za-z -]/g, '').slice(0, 24);
    st.earnings = [newLine('Basic salary', money2(g('salary')))];
    staff.push(st);
  }
  return { staff, skipped, noName: false };
}
/** Adds imported people to the list. People already on it (same name and ID) are left as they are. */
export function mergeStaff(old: Staff[], add: Staff[]): { all: Staff[]; added: number; dup: number; over: number } {
  const all = [...old]; let added = 0, dup = 0, over = 0;
  for (const s of add) { if (all.some((o) => samePerson(o, s))) { dup++; continue; } if (all.length >= MAX_STAFF) { over++; continue; } all.push(s); added++; }
  return { all, added, dup, over };
}

// ---------- Month summary and year to date ----------
export const slipsOfMonth = (slips: PaySlip[], month: string) => slips.filter((s) => s.month === month).sort((a, b) => a.empName.trim().toLowerCase().localeCompare(b.empName.trim().toLowerCase()));
export type SumRow = { slip: PaySlip; gross: number; ded: number; net: number; emp: number };
export function monthSummary(slips: PaySlip[], month: string) {
  const rows: SumRow[] = slipsOfMonth(slips, month).map((slip) => ({ slip, ...calcSlip(slip) }));
  return { rows, count: rows.length, gross: rows.reduce((t, r) => t + r.gross, 0), ded: rows.reduce((t, r) => t + r.ded, 0), net: rows.reduce((t, r) => t + r.net, 0), emp: rows.reduce((t, r) => t + r.emp, 0) };
}
/** Months that have pay slips, newest first. */
export const monthsWithSlips = (slips: PaySlip[]) => Array.from(new Set(slips.map((s) => s.month).filter(validMonth))).sort().reverse();
export type Ytd = { gross: number; ded: number; net: number; count: number; year: string };
/** January up to this slip's month, for the same person, counting each month once (the newest slip if two exist). Only counts slips made in this app. */
export function ytdOf(slips: PaySlip[], s: PaySlip): Ytd {
  const year = s.month.slice(0, 4); const per = new Map<string, PaySlip>();
  slips.filter((x) => x.month.slice(0, 4) === year && x.month <= s.month && samePerson(x, s)).forEach((x) => { const o = per.get(x.month); if (!o || x.made >= o.made) per.set(x.month, x); });
  if (!per.has(s.month)) per.set(s.month, s);
  let gross = 0, ded = 0, net = 0; per.forEach((x, m) => { const t = calcSlip(m === s.month ? s : x); gross += t.gross; ded += t.ded; net += t.net; });
  return { gross, ded, net, count: per.size, year };
}
export const summaryFileName = (month: string, ext: string) => 'Payslip-Summary-' + (validMonth(month) ? month : 'month') + '-my-life-export' + ext;
export const allSlipsFileName = (month: string, ext: string) => 'Payslips-' + (validMonth(month) ? month : 'month') + '-my-life-export' + ext;
export const monthLabel = (m: string) => periodText(m);
