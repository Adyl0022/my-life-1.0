// Tax Centre reports: an annual summary PDF (as HTML for the phone's printer) and CSV files, built from one review.
// Every report carries the country, tax year, rule version, support status and sources, so a figure can be traced back.
// Pure code: the screen hands the result to the phone's share sheet.
import type { Estimate } from './estimate';
import type { Review } from './engine';
import { STATUS_LABEL, ISSUE_LABEL, type Issue } from './engine';
import { SUPPORT_LABEL } from './types';

const esc = (s: unknown) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
// A text cell that starts with = + - @ would run as a formula in a spreadsheet, so it gets a leading apostrophe. Numbers are written as they are.
const q = (v: string | number) => { let s = String(v == null ? '' : v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows: (string | number)[][]) => '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n');
// A non-breaking space keeps the currency and the number on one line.
const fm = (n: number, cur: string) => cur + '\u00a0' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type CsvKind = 'income' | 'receipts' | 'relief' | 'payments' | 'unverified' | 'checklist';
export const CSV_KINDS: { k: CsvKind; l: string }[] = [
  { k: 'income', l: 'Income report' }, { k: 'receipts', l: 'Tax-related expense report' }, { k: 'relief', l: 'Relief / deduction report' },
  { k: 'payments', l: 'Tax payment report' }, { k: 'unverified', l: 'Unverified records report' }, { k: 'checklist', l: 'Supporting documents checklist' },
];

/**
 * One CSV per report kind, made to open cleanly in Excel, Google Sheets and an accountant's software:
 * one header row and nothing above it, one record per row, dates as YYYY-MM-DD, amounts as plain numbers with two decimals
 * (no currency sign, no thousands comma), the currency in its own column, and the country and tax year on every row so
 * files can be joined. The rule version is the last column, so a figure can be traced back.
 */
export function taxCsv(r: Review, kind: CsvKind, profileName: string): string {
  void profileName;
  const R = r.currency; const yes = (b: boolean) => (b ? 'Yes' : 'No');
  const two = (n: number | null) => (n === null ? '' : n.toFixed(2));
  const lead = [r.year.label, r.cc]; const tail = [r.trace.ruleVersion];
  const HEAD = ['Tax year', 'Country'];
  const METHOD: Record<string, string> = { same: 'Same currency', manual: 'Rate you entered', missing: 'Needs a rate' };
  type Cv = { amount: number; currency: string; converted: number | null; rate: number | null; rateDate: string; rateSource: string; method: string } | null;
  const CONV = ['Original amount', 'Original currency', 'Amount in ' + R, 'Exchange rate', 'Rate date', 'Rate source', 'Conversion'];
  const conv = (c: Cv) => (c ? [two(c.amount), c.currency, two(c.converted), c.rate === null || c.method === 'same' ? '' : c.rate, c.rateDate, c.method === 'same' ? '' : c.rateSource, METHOD[c.method] || c.method] : ['', '', '', '', '', '', '']);
  const issues = (l: Issue[]) => l.map((i) => ISSUE_LABEL[i]).join('; ');
  const photo = (l: Issue[]) => yes(!l.includes('no-proof'));
  if (kind === 'income') return csv([[...HEAD, 'Record', 'Date', 'Income type', 'Payer', 'Source country', 'Foreign income', ...CONV, 'Tax withheld in ' + R, 'Photo or file saved', 'Issues', 'Rule version'],
    ...r.income.map((x) => [...lead, x.title, x.date, x.cat, x.payer, x.src, yes(x.foreign), ...conv(x.conv), x.withheld ? two(x.withheld.converted) : '', photo(x.issues), issues(x.issues), ...tail])]);
  if (kind === 'receipts') return csv([[...HEAD, 'Date', 'Shop', 'Receipt number', 'Category', 'Type', 'Status', 'Counted in totals', 'Photo or file saved', ...CONV, 'Issues', 'Rule version'],
    ...r.receipts.map((x) => [...lead, x.date, x.title, x.ref, x.catLabel, x.treatment, STATUS_LABEL[x.status], yes(x.counted), photo(x.issues), ...conv(x.conv), issues(x.issues), ...tail])]);
  if (kind === 'relief') return csv([[...HEAD, 'Category', 'Type', 'Part of', 'Receipts counted', 'Confirmed by you (' + R + ')', 'Counted after limits (' + R + ')', 'Limit (' + R + ')', 'Left (' + R + ')', 'Pending review (' + R + ')', 'Rule version'],
    ...r.lines.map((l) => [...lead, l.label, l.treatment, l.parent || '', l.n, two(l.confirmed), two(l.allowed), l.limit == null ? '' : two(l.limit), l.remaining == null ? '' : two(l.remaining), two(l.pending), ...tail]),
    ...r.groups.map((g) => [...lead, 'Combined limit: ' + g.label, '', '', '', '', two(Math.min(g.used, g.limit)), two(g.limit), two(Math.max(0, g.limit - g.used)), '', ...tail])]);
  if (kind === 'payments') return csv([[...HEAD, 'Record', 'Date', 'Payer', 'Source country', 'Tax paid or withheld (original)', 'Original currency', 'Tax paid or withheld in ' + R, 'Conversion', 'Rule version'],
    ...r.income.filter((x) => x.withheld).map((x) => [...lead, x.title, x.date, x.payer, x.src, two(x.withheld!.amount), x.withheld!.currency, two(x.withheld!.converted), METHOD[x.withheld!.method] || x.withheld!.method, ...tail])]);
  if (kind === 'unverified') return csv([[...HEAD, 'Date', 'Record', 'Category', 'Status', 'Photo or file saved', 'Issues', 'Rule version'],
    ...r.receipts.filter((x) => !x.counted).map((x) => [...lead, x.date, x.title, x.catLabel, STATUS_LABEL[x.status], photo(x.issues), issues(x.issues), ...tail])]);
  return csv([[...HEAD, 'Kind', 'Record', 'Date', 'Photo or file saved', 'What is missing', 'Rule version'],
    ...r.income.map((x) => [...lead, 'Income', x.title, x.date, photo(x.issues), issues(x.issues), ...tail]),
    ...r.receipts.filter((x) => x.status !== 'ineligible').map((x) => [...lead, 'Receipt', x.title, x.date, photo(x.issues), issues(x.issues), ...tail])]);
}

/**
 * Annual tax summary as HTML for the PDF printer. A4 and compact, laid out the way a tax calculation is usually read:
 * the answer first (four figures), then one running calculation, then the reliefs, receipts and income behind it.
 * Amounts are plain numbers with the currency in the column heading. Notes and the disclaimer sit together at the end.
 */
export function taxSummaryHtml(r: Review, o: { profileName: string; residency: string; made: string; retention: string; authority: string; est?: Estimate }): string {
  void o.profileName;
  const C = r.currency; const t = r.totals; const rulesOn = r.support === 'full' || r.support === 'partial';
  const nf = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sec = (h: string, inner: string) => '<h2>' + esc(h) + '</h2>' + inner;
  const empty = '<p class="m">Nothing recorded.</p>';
  const th = (cells: [string, boolean?][]) => '<thead><tr>' + cells.map(([c, right]) => '<th' + (right ? ' class="r"' : '') + '>' + esc(c) + '</th>').join('') + '</tr></thead>';
  const cols = (w: number[]) => '<colgroup>' + w.map((x) => '<col style="width:' + x + '%">').join('') + '</colgroup>';
  const eg = o.est && o.est.ok ? o.est : null;

  // The answer first.
  const kpi = (label: string, value: string, sub = '') => '<td><div class="kl">' + esc(label) + '</div><div class="kv">' + esc(value) + '</div>' + (sub ? '<div class="ks">' + esc(sub) + '</div>' : '') + '</td>';
  const fourth = eg ? kpi(eg.balance >= 0 ? 'Estimated still to pay' : 'Estimated refund', fm(Math.abs(eg.balance), C), 'Estimate, not a tax return') : kpi('Pending your review', fm(t.pending, C), t.awaiting + ' receipt(s)');
  const kpis = '<table class="kpi"><tr>' + kpi('Income', fm(t.income, C), t.incomeUnconverted ? t.incomeUnconverted + ' need a rate' : '') + kpi(rulesOn ? 'Reliefs counted' : 'Claims', rulesOn ? fm(t.relief, C) : 'Not worked out', rulesOn ? 'After limits' : SUPPORT_LABEL[r.support]) + kpi('Tax paid (PCB)', fm(t.withheld, C), 'From income records') + fourth + '</tr></table>';

  // One running calculation. Rows with nothing in them are left out.
  const calc = (l: string, v: string, cls = '') => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(l) + '</td><td class="r">' + esc(v) + '</td></tr>';
  let calcHtml = '';
  if (eg) {
    const only = eg.rebate <= 0 && eg.zakat <= 0;
    const rows = [calc('Income saved', nf(eg.gross)), ...(eg.deductions > 0 ? [calc('Less gifts deducted', '-' + nf(eg.deductions))] : []), ...eg.reliefs.map((x) => calc('Less ' + x.label.charAt(0).toLowerCase() + x.label.slice(1), '-' + nf(x.amount))),
      calc('Chargeable income', nf(eg.chargeable), 'sub'), calc(only ? 'Tax for the year (estimate)' : 'Tax on chargeable income', nf(eg.taxBefore), only ? 'sub' : ''),
      ...(eg.rebate > 0 ? [calc('Less rebate', '-' + nf(eg.rebate))] : []), ...(eg.zakat > 0 ? [calc('Less zakat and other rebates', '-' + nf(eg.zakat))] : []), ...(only ? [] : [calc('Tax for the year (estimate)', nf(eg.taxDue), 'sub')]),
      calc('Less tax already paid (PCB)', '-' + nf(eg.withheld)), calc(eg.balance >= 0 ? 'Estimated tax still to pay' : 'Estimated refund', nf(Math.abs(eg.balance)), 'tot')];
    calcHtml = sec('Tax calculation (estimate, not a tax return)', '<table class="calc">' + cols([72, 28]) + th([['Step'], ['Amount (' + C + ')', true]]) + '<tbody>' + rows.join('') + '</tbody></table>');
  } else {
    const rows = [calc('Total income', nf(t.income)), ...(t.incomeForeign > 0 ? [calc('of which foreign income', nf(t.incomeForeign))] : []), calc('Tax paid or withheld', nf(t.withheld)),
      ...(rulesOn ? [calc('Reliefs after limits', nf(t.relief)), ...(t.deduction > 0 ? [calc('Deductions', nf(t.deduction))] : []), ...(t.rebate > 0 ? [calc('Rebates', nf(t.rebate))] : [])] : [])];
    calcHtml = sec('Summary', '<table class="calc">' + cols([72, 28]) + th([['Item'], ['Amount (' + C + ')', true]]) + '<tbody>' + rows.join('') + '</tbody></table>');
  }

  const attention = [t.awaiting ? t.awaiting + ' receipt(s) not reviewed (' + fm(t.pending, C) + ')' : '', t.missingDocs ? t.missingDocs + ' without a photo or file' : '', t.duplicates ? t.duplicates + ' duplicate(s), counted once' : '', t.incomeUnconverted ? t.incomeUnconverted + ' income record(s) need an exchange rate' : ''].filter(Boolean);
  const attHtml = attention.length ? '<p class="att"><b>Needs you:</b> ' + esc(attention.join(' · ')) + '</p>' : '';

  const lineRows = r.lines.map((l) => '<tr><td>' + (l.parent ? '&nbsp;&nbsp;↳ ' : '') + esc(l.label) + '</td><td class="r">' + nf(l.allowed) + '</td><td class="r">' + (l.limit != null ? nf(l.limit) : '') + '</td><td class="r">' + (l.limit != null ? nf(l.remaining || 0) : '') + '</td><td class="r">' + (l.pending ? nf(l.pending) : '') + '</td></tr>');
  const grpRows = r.groups.map((g) => '<tr><td>' + esc('Combined: ' + g.label) + '</td><td class="r">' + nf(Math.min(g.used, g.limit)) + '</td><td class="r">' + nf(g.limit) + '</td><td class="r">' + nf(Math.max(0, g.limit - g.used)) + '</td><td></td></tr>');
  const reliefHtml = rulesOn ? sec('Reliefs, deductions and rebates', '<table>' + cols([46, 14, 14, 13, 13]) + th([['Category'], ['Counted', true], ['Limit', true], ['Left', true], ['Pending', true]]) + '<tbody>' + [...lineRows, ...grpRows].join('') + '</tbody></table><p class="m">Amounts in ' + esc(C) + '. Counted means receipts you confirmed, after limits.</p>') : '';

  const cnt = r.receipts.filter((x) => x.counted).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const rcptHtml = rulesOn ? sec('Receipts counted', cnt.length ? '<table>' + cols([14, 36, 34, 16]) + th([['Date'], ['Shop and receipt number'], ['Category'], ['Amount (' + C + ')', true]]) + '<tbody>'
    + cnt.map((x) => '<tr><td>' + esc(x.date) + '</td><td>' + esc(x.title) + (x.ref ? '<br><span class="m">No. ' + esc(x.ref) + '</span>' : '') + (x.issues.includes('no-proof') ? ' <span class="m">· no photo</span>' : '') + '</td><td>' + esc(x.catLabel) + '</td><td class="r">' + (x.conv && x.conv.converted !== null ? nf(x.conv.converted) : '-') + '</td></tr>').join('') + '</tbody></table>' : '<p class="m">No confirmed receipts yet.</p>') : '';

  const incRows = r.income.map((x) => '<tr><td>' + esc(x.title + (x.payer && x.title.indexOf(x.payer) < 0 ? ' · ' + x.payer : '')) + '</td><td>' + esc((x.conv && x.conv.method === 'manual' ? x.conv.currency + ' ' + x.conv.amount + ' at ' + x.conv.rate + (x.conv.rateDate ? ' on ' + x.conv.rateDate : '') + '. ' : '') + (x.foreign ? 'Source: ' + x.src + '. ' : '') + x.issues.map((i) => ISSUE_LABEL[i]).join('; ')) + '</td><td class="r">' + (x.conv ? (x.conv.converted !== null ? nf(x.conv.converted) : 'Needs rate') : '-') + '</td></tr>');
  const incHtml = sec('Income', incRows.length ? '<table>' + cols([46, 36, 18]) + th([['Record'], ['Note'], ['Amount (' + C + ')', true]]) + '<tbody>' + incRows.join('') + '</tbody></table>' : empty);

  const unv = r.receipts.filter((x) => !x.counted);
  const unvHtml = unv.length ? sec('Receipts not counted', '<table>' + cols([46, 36, 18]) + th([['Receipt'], ['Why'], ['Amount', true]]) + '<tbody>' + unv.map((x) => '<tr><td>' + esc(x.title + (x.date ? ' · ' + x.date : '')) + '</td><td>' + esc(STATUS_LABEL[x.status] + (x.issues.length ? '. ' + x.issues.map((i) => ISSUE_LABEL[i]).join('; ') : '')) + '</td><td class="r">' + (x.conv ? (x.conv.converted !== null ? nf(x.conv.converted) : x.conv.currency + ' ' + nf(x.conv.amount)) : '-') + '</td></tr>').join('') + '</tbody></table>') : '';

  const notes = [
    'This is a personal record made on your phone from your own entries. It is not a tax return, it is not sent to any tax authority, and it has not been checked by a tax professional. "Confirmed by you" means you checked the receipt yourself, not that the tax authority accepted it.',
    'Tax year ' + r.year.label + ' (' + r.year.start + ' to ' + r.year.end + '). Residency, as you answered: ' + o.residency + '. Tax authority: ' + o.authority + '. ' + SUPPORT_LABEL[r.support] + '. ' + r.year.why,
    ...(eg ? ['Assumed: ' + eg.assumed.join(' '), 'Not included: ' + eg.left.join(' ') + (eg.warnings.length ? ' Warnings: ' + eg.warnings.join(' ') : '')] : []),
    'Keeping records: ' + o.retention,
    'Sources: ' + r.trace.sources.map((s) => s.t + ' (' + s.url + ')').join('; ') + (r.trace.verifiedOn ? '. Rules last checked ' + r.trace.verifiedOn + '.' : ''),
  ];
  const css = '*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}@page{size:A4;margin:12mm}body{font-family:Roboto,Helvetica,Arial,sans-serif;color:#1b2140;font-size:10px;line-height:1.35;font-variant-numeric:tabular-nums}'
    + '.ban{background:linear-gradient(120deg,#26337a,#4b3bb8 60%,#2a8fb0);color:#fff;border-radius:10px;padding:10px 14px}.ban h1{margin:0;font-size:17px}.ban .s{font-size:9.5px;opacity:.9;margin-top:3px}'
    + 'table{width:100%;border-collapse:collapse;table-layout:fixed}.kpi{margin-top:10px;border:1px solid #d5d9ee;border-radius:8px}.kpi td{padding:7px 9px;border-left:1px solid #e3e6f5;vertical-align:top}.kpi td:first-child{border-left:0}'
    + '.kl{color:#667;font-size:9px}.kv{font-size:13.5px;font-weight:700;margin-top:1px}.ks{color:#889;font-size:8.5px;margin-top:1px}'
    + 'h2{font-size:11.5px;color:#26337a;border-bottom:1px solid #c9cfee;padding-bottom:2px;margin:12px 0 4px;page-break-after:avoid}'
    + 'th{background:#eef0fa;color:#26337a;text-align:left;padding:3px 5px;font-size:9px;font-weight:700}td{font-size:10px;padding:3px 5px;border-bottom:1px solid #eceffa;vertical-align:top;word-wrap:break-word}'
    + 'tr{page-break-inside:avoid}.r{text-align:right;white-space:nowrap}.m{color:#778;font-size:9px}p.m{margin:3px 0 0}.att{margin:8px 0 0;padding:5px 8px;background:#fff7e6;border-left:3px solid #e0a030;font-size:9.5px}'
    + '.calc tr.sub td{font-weight:700;border-top:1px solid #c9cfee}.calc tr.tot td{font-weight:700;font-size:11px;background:#eef0fa;border-bottom:0}'
    + '.notes{margin-top:14px;padding-top:6px;border-top:1px solid #c9cfee;color:#667;font-size:8.5px;line-height:1.45}.notes p{margin:0 0 3px}';
  return '<html><head><meta charset="utf-8"><style>' + css + '</style></head><body>'
    + '<div class="ban"><h1>Annual Tax Summary</h1><div class="s">' + esc(r.year.label) + ' · ' + esc(r.cc) + ' · ' + esc(SUPPORT_LABEL[r.support]) + ' · Rules ' + esc(r.trace.ruleVersion) + ' · Prepared ' + esc(o.made) + '</div></div>'
    + kpis + attHtml + calcHtml + reliefHtml + rcptHtml + incHtml + unvHtml
    + '<div class="notes">' + notes.map((n) => '<p>' + esc(n) + '</p>').join('') + '</div>'
    + '</body></html>';
}

/**
 * Audit pack: the receipts the person confirmed, group by group, each with its photo, as one A4 document.
 * `photos` maps a record id to a small picture (a data address). A receipt with no picture is listed at the end as "no proof saved".
 * Only receipts marked "I checked, it qualifies" are listed, the same ones the totals count.
 */
export function taxAuditHtml(r: Review, photos: Record<number, string>, o: { profileName: string; made: string; only?: number[]; part?: { n: number; of: number; from: number; to: number; total: number } }): string {
  const C = r.currency;
  // With rules loaded only confirmed receipts are listed. For a country with records only nothing is checked, so every receipt is listed as saved.
  const rulesOn = r.support === 'full' || r.support === 'partial';
  const all = rulesOn ? r.receipts.filter((x) => x.counted) : r.receipts.filter((x) => !x.issues.includes('duplicate'));
  // A large year is made in parts: `only` holds the receipts of this part.
  const rows = o.only ? all.filter((x) => (o.only as number[]).includes(x.id)) : all;
  const groups: { label: string; items: typeof rows }[] = [];
  rows.forEach((x) => { const label = x.catLabel || (rulesOn ? 'No category' : 'Receipts'); let g = groups.find((y) => y.label === label); if (!g) { g = { label, items: [] }; groups.push(g); } g.items.push(x); });
  const lineOf = (label: string) => r.lines.find((l) => l.label === label);
  const amt = (x: (typeof rows)[number]) => (x.conv ? (x.conv.converted !== null ? fm(x.conv.converted, C) : fm(x.conv.amount, x.conv.currency)) : '-');
  const card = (x: (typeof rows)[number]) => '<div class="c"><div class="p">' + (photos[x.id] ? '<img src="' + photos[x.id] + '">' : '<span>No photo saved</span>') + '</div><div class="t">' + esc(x.title) + '</div><div class="m">' + esc(x.date || 'No date') + ' · <b>' + esc(amt(x)) + '</b></div><div class="m">' + (rulesOn ? 'You checked it' : '') + '</div></div>';
  const css = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:14mm}body{font-family:Roboto,Helvetica,Arial,sans-serif;color:#1b2140;font-size:11px}'
    + '.ban{background:linear-gradient(120deg,#26337a,#4b3bb8 60%,#2a8fb0);color:#fff;border-radius:14px;padding:18px 20px}.ban h1{margin:0 0 4px;font-size:22px}'
    + 'h2{font-size:13.5px;color:#26337a;border-bottom:2px solid #26337a;padding-bottom:4px;margin:16px 0 4px;page-break-after:avoid}.k{color:#667;font-size:10px;margin-bottom:8px;page-break-after:avoid}'
    + '.g{display:flex;flex-wrap:wrap;gap:8px}.c{width:calc(33.3% - 6px);border:1px solid #cdd3ee;border-radius:8px;padding:6px;page-break-inside:avoid}.p{height:130px;background:#eef0fa;border-radius:5px;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#889;font-size:10px}.p img{max-width:100%;max-height:130px}'
    + '.t{font-weight:700;margin-top:5px;word-wrap:break-word}.m{color:#556;font-size:10px;margin-top:2px}.note{border-left:3px solid #4b3bb8;background:#f1f2fb;padding:8px 10px;margin-top:10px;font-size:10px;line-height:1.5}';
  const body = groups.map((g) => { const l = lineOf(g.label); return '<h2>' + esc(g.label) + '</h2><div class="k">' + (l ? 'Counted ' + fm(l.allowed, C) + (l.limit != null ? ' · limit ' + fm(l.limit, C) : '') : g.items.length + ' receipt(s)') + '</div><div class="g">' + g.items.map(card).join('') + '</div>'; }).join('');
  const noProof = rows.filter((x) => !photos[x.id]);
  return '<html><head><meta charset="utf-8"><style>' + css + '</style></head><body>'
    + '<div class="ban"><h1>Audit pack</h1><div>' + esc(r.year.label) + ' · ' + esc(r.cc) + ' · ' + esc(o.profileName) + '</div><div style="font-size:10px;margin-top:4px;opacity:.85">Made on ' + esc(o.made) + ' · ' + rows.length + (rulesOn ? ' receipt(s) you confirmed' : ' receipt(s) as you saved them') + (o.part ? ' · Part ' + o.part.n + ' of ' + o.part.of + ' (receipts ' + o.part.from + ' to ' + o.part.to + ' of ' + o.part.total + ')' : '') + '</div></div>'
    + '<div class="note">A personal record made on your phone from your own entries. It is not a tax return and it has not been checked by a tax professional. ' + (rulesOn ? 'It lists only receipts you marked as qualifying.' : 'My Life has no tax rules loaded for this country, so nothing here is checked or counted.') + ' Keep the original receipts too, for as long as your tax authority asks.</div>'
    + (body || '<p class="k" style="margin-top:14px">No confirmed receipts for this year yet.</p>')
    + (noProof.length ? '<h2>No proof saved</h2><div class="k">These confirmed receipts have no photo or file.</div>' + '<ul>' + noProof.map((x) => '<li>' + esc(x.title + ' · ' + (x.date || 'No date') + ' · ' + amt(x)) + '</li>').join('') + '</ul>' : '')
    + '</body></html>';
}
