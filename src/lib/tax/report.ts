// Tax Centre reports: an annual summary PDF (as HTML for the phone's printer) and CSV files, built from one review.
// Every report carries the country, tax year, rule version, support status and sources, so a figure can be traced back.
// Pure code: the screen hands the result to the phone's share sheet.
import type { Review } from './engine';
import { STATUS_LABEL, ISSUE_LABEL } from './engine';
import { SUPPORT_LABEL } from './types';

const esc = (s: unknown) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const q = (v: string | number) => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows: (string | number)[][]) => '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n');
// A non-breaking space keeps the currency and the number on one line.
const fm = (n: number, cur: string) => cur + '\u00a0' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type CsvKind = 'income' | 'receipts' | 'relief' | 'payments' | 'unverified' | 'checklist';
export const CSV_KINDS: { k: CsvKind; l: string }[] = [
  { k: 'income', l: 'Income report' }, { k: 'receipts', l: 'Tax-related expense report' }, { k: 'relief', l: 'Relief / deduction report' },
  { k: 'payments', l: 'Tax payment report' }, { k: 'unverified', l: 'Unverified records report' }, { k: 'checklist', l: 'Supporting documents checklist' },
];

/** One CSV per report kind. The first lines say which country, year and rules the file is for. */
export function taxCsv(r: Review, kind: CsvKind, profileName: string): string {
  const head: (string | number)[][] = [['Tax Centre report', CSV_KINDS.find((x) => x.k === kind)!.l], ['Country', r.cc], ['Tax year', r.year.label], ['Rule version', r.trace.ruleVersion], ['Support', SUPPORT_LABEL[r.support]], ['Reporting currency', r.currency], ['Profile', profileName], []];
  const conv = (c: { amount: number; currency: string; converted: number | null; rate: number | null; rateDate: string; rateSource: string; method: string } | null) => (c ? [c.amount, c.currency, c.converted === null ? '' : c.converted, c.rate === null ? '' : c.rate, c.rateDate, c.method === 'same' ? '' : c.rateSource, c.method] : ['', '', '', '', '', '', '']);
  const CONV = ['Original amount', 'Original currency', 'Amount in ' + r.currency, 'Rate', 'Rate date', 'Rate source', 'Conversion'];
  if (kind === 'income') return csv([...head, ['Record', 'Date', 'Income type', 'Payer', 'Source country', 'Foreign', ...CONV, 'Tax withheld (' + r.currency + ')', 'Issues'],
    ...r.income.map((x) => [x.title, x.date, x.cat, x.payer, x.src, x.foreign ? 'Yes' : 'No', ...conv(x.conv), x.withheld && x.withheld.converted !== null ? x.withheld.converted : '', x.issues.map((i) => ISSUE_LABEL[i]).join('; ')])]);
  if (kind === 'receipts') return csv([...head, ['Receipt', 'Date', 'Category', 'Type', 'Status', 'Counted', ...CONV, 'Issues'],
    ...r.receipts.map((x) => [x.title, x.date, x.catLabel, x.treatment, STATUS_LABEL[x.status], x.counted ? 'Yes' : 'No', ...conv(x.conv), x.issues.map((i) => ISSUE_LABEL[i]).join('; ')])]);
  if (kind === 'relief') return csv([...head, ['Category', 'Type', 'Part of', 'Confirmed by you', 'Counted after limits', 'Limit', 'Left', 'Pending review'],
    ...r.lines.map((l) => [l.label, l.treatment, l.parent || '', l.confirmed, l.allowed, l.limit == null ? '' : l.limit, l.remaining == null ? '' : l.remaining, l.pending]),
    ...r.groups.map((g) => ['Combined limit: ' + g.label, '', '', '', Math.min(g.used, g.limit), g.limit, Math.max(0, g.limit - g.used), ''])]);
  if (kind === 'payments') return csv([...head, ['Record', 'Date', 'Payer', 'Source country', 'Tax withheld / paid (original)', 'Currency', 'Tax withheld / paid (' + r.currency + ')', 'Conversion'],
    ...r.income.filter((x) => x.withheld).map((x) => [x.title, x.date, x.payer, x.src, x.withheld!.amount, x.withheld!.currency, x.withheld!.converted === null ? 'Needs rate' : x.withheld!.converted, x.withheld!.method]),
    ['Total', '', '', '', '', '', r.totals.withheld, '']]);
  if (kind === 'unverified') return csv([...head, ['Record', 'Date', 'Category', 'Status', 'Issues'],
    ...r.receipts.filter((x) => !x.counted).map((x) => [x.title, x.date, x.catLabel, STATUS_LABEL[x.status], x.issues.map((i) => ISSUE_LABEL[i]).join('; ')])]);
  return csv([...head, ['Record', 'Kind', 'Date', 'Has a photo or file', 'What is missing'],
    ...r.income.map((x) => [x.title, 'Income', x.date, x.issues.includes('no-proof') ? 'No' : 'Yes', x.issues.map((i) => ISSUE_LABEL[i]).join('; ')]),
    ...r.receipts.filter((x) => x.status !== 'ineligible').map((x) => [x.title, 'Receipt', x.date, x.issues.includes('no-proof') ? 'No' : 'Yes', x.issues.map((i) => ISSUE_LABEL[i]).join('; ')])]);
}

/** Annual tax summary as HTML for the PDF printer. A4, and each table row stays whole. */
export function taxSummaryHtml(r: Review, o: { profileName: string; residency: string; made: string; retention: string; authority: string }): string {
  const C = r.currency; const t = r.totals; const rulesOn = r.support === 'full' || r.support === 'partial';
  const row = (a: string, b: string, c = '') => '<tr><td>' + esc(a) + '</td><td class="r">' + esc(b) + '</td><td>' + esc(c) + '</td></tr>';
  const sec = (h: string, inner: string) => '<h2>' + esc(h) + '</h2>' + inner;
  const tbl = (head: string[], rows: string[]) => (rows.length ? '<table><colgroup><col style="width:35%"><col style="width:27%"><col style="width:38%"></colgroup><thead><tr>' + head.map((h, i) => '<th' + (i === 1 ? ' class="r"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>' : '<p class="m">Nothing recorded.</p>');
  const summary = [
    row('Total income (converted)', fm(t.income, C), t.incomeUnconverted ? t.incomeUnconverted + ' record(s) need an exchange rate and are not included' : ''),
    row('Foreign income (converted)', fm(t.incomeForeign, C), 'Income from a source country other than ' + r.cc),
    row('Tax withheld / paid', fm(t.withheld, C), 'From your income records'),
    ...(rulesOn ? [row('Reliefs (after limits)', fm(t.relief, C), 'Receipts you confirmed only'), row('Deductions', fm(t.deduction, C), ''), row('Rebates', fm(t.rebate, C), '')] : [row('Claims', 'Not worked out', SUPPORT_LABEL[r.support])]),
    row('Pending your review', fm(t.pending, C), t.awaiting + ' receipt(s) not counted until you review them'),
    row('Missing supporting documents', String(t.missingDocs), ''), row('Duplicates found', String(t.duplicates), 'Counted once'),
  ];
  const css = '*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}@page{size:A4;margin:14mm}body{font-family:Roboto,Helvetica,Arial,sans-serif;color:#1b2140;font-size:11px}'
    + '.ban{background:linear-gradient(120deg,#26337a,#4b3bb8 60%,#2a8fb0);color:#fff;border-radius:14px;padding:20px 22px}.ban h1{margin:0 0 6px;font-size:24px}.pill{display:inline-block;background:rgba(255,255,255,.2);border-radius:99px;padding:3px 10px;font-size:10.5px;margin:6px 6px 0 0}'
    + 'h2{font-size:14px;color:#26337a;border-bottom:2px solid #26337a;padding-bottom:4px;margin:18px 0 8px;page-break-after:avoid}table{width:100%;border-collapse:collapse;table-layout:fixed}th{background:#26337a;color:#fff;text-align:left;padding:5px 6px;font-size:10px}'
    + 'td{padding:5px 6px;border-bottom:1px solid #e3e6f5;vertical-align:top;word-wrap:break-word}tr{page-break-inside:avoid}.r{text-align:right;white-space:nowrap}.m{color:#667;font-size:10px;line-height:1.5}.note{border-left:3px solid #4b3bb8;background:#f3f5fd;padding:8px 10px;margin:10px 0;line-height:1.5}';
  const lines = r.lines.map((l) => '<tr><td>' + (l.parent ? '&nbsp;&nbsp;↳ ' : '') + esc(l.label) + '</td><td class="r">' + fm(l.allowed, C) + '</td><td>' + esc((l.limit != null ? 'Limit ' + fm(l.limit, C) + ', left ' + fm(l.remaining || 0, C) : 'No limit shown') + (l.pending ? '. Pending ' + fm(l.pending, C) : '')) + '</td></tr>');
  const grp = r.groups.map((g) => row('Combined: ' + g.label, fm(Math.min(g.used, g.limit), C), 'Limit ' + fm(g.limit, C)));
  const inc = r.income.map((x) => '<tr><td>' + esc(x.title + (x.payer && x.title.indexOf(x.payer) < 0 ? ' · ' + x.payer : '')) + '</td><td class="r">' + (x.conv ? esc(x.conv.converted !== null ? fm(x.conv.converted, C) : 'Needs rate') : '-') + '</td><td>' + esc((x.conv && x.conv.method === 'manual' ? x.conv.currency + ' ' + x.conv.amount + ' at ' + x.conv.rate + (x.conv.rateDate ? ' on ' + x.conv.rateDate : '') + '. ' : '') + (x.foreign ? 'Source: ' + x.src + '. ' : '') + x.issues.map((i) => ISSUE_LABEL[i]).join('; ')) + '</td></tr>');
  const unv = r.receipts.filter((x) => !x.counted).map((x) => '<tr><td>' + esc(x.title + (x.date ? ' · ' + x.date : '')) + '</td><td class="r">' + (x.conv ? esc(x.conv.converted !== null ? fm(x.conv.converted, C) : x.conv.currency + ' ' + x.conv.amount) : '-') + '</td><td>' + esc(STATUS_LABEL[x.status] + (x.issues.length ? '. ' + x.issues.map((i) => ISSUE_LABEL[i]).join('; ') : '')) + '</td></tr>');
  return '<html><head><meta charset="utf-8"><style>' + css + '</style></head><body>'
    + '<div class="ban"><h1>Annual Tax Summary</h1><div>' + esc(r.year.label) + ' · ' + esc(r.cc) + '</div><span class="pill">' + esc(SUPPORT_LABEL[r.support]) + '</span><span class="pill">Rules ' + esc(r.trace.ruleVersion) + '</span><span class="pill">Prepared ' + esc(o.made) + '</span></div>'
    + '<div class="note">A personal record made on your phone from your own entries. It is not a tax return, it is not sent to any tax authority, and it has not been checked by a tax professional. "Confirmed by you" means you checked the receipt yourself, not that the tax authority accepted it.</div>'
    + sec('Profile', '<table><colgroup><col style="width:30%"><col style="width:70%"></colgroup><tbody>' + [['Prepared for', o.profileName], ['Tax year', r.year.label + ' (' + r.year.start + ' to ' + r.year.end + ')'], ['Residency (your answers)', o.residency], ['Tax authority', o.authority], ['Support status', SUPPORT_LABEL[r.support] + '. ' + r.year.why]].map(([a, b]) => '<tr><td>' + esc(a) + '</td><td>' + esc(b) + '</td></tr>').join('') + '</tbody></table>')
    + sec('Summary', tbl(['Item', 'Amount', 'Note'], summary))
    + (rulesOn ? sec('Reliefs, deductions and rebates', tbl(['Category', 'Counted', 'Limit and pending'], [...lines, ...grp])) : '')
    + sec('Income', tbl(['Record', 'Amount', 'Detail'], inc))
    + sec('Records not counted', tbl(['Record', 'Amount', 'Why'], unv))
    + sec('Sources and record keeping', '<p class="m">' + r.trace.sources.map((s) => esc(s.t) + ': ' + esc(s.url)).join('<br>') + (r.trace.verifiedOn ? '<br>Rules last checked: ' + esc(r.trace.verifiedOn) : '') + '<br>Keeping records: ' + esc(o.retention) + '</p>')
    + '</body></html>';
}
