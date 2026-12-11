// Tax Records exports: the receipts of one tax year as a CSV file or a PDF list.
// Both list the receipts as the person saved them. They add up no money and say nothing about what counts:
// totals, limits and the claim reports are made in the Tax Centre only. Everything is made on this phone.
import { PDF_CSS, escHtml as esc, deliverPdf, deliver } from './exporter';
import { docYear } from './taxRelief';
import { STATUS_OF, STATUS_LABEL } from './tax/engine';
import { curCode } from './region';
import type { Doc } from './documents';

const amt = (v?: string) => { const n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) ? n : NaN; };
const hasPhoto = (d: Doc) => !!((d.photos && d.photos.length) || d.photo);
const statusOf = (d: Doc) => STATUS_LABEL[STATUS_OF[(d.fx || {}).elig || ''] || 'unreviewed'];
const sortD = (a: Doc, b: Doc) => { const x = (a.fx || {}).pdate || '', y = (b.fx || {}).pdate || ''; return x < y ? -1 : x > y ? 1 : 0; };
const forYear = (receipts: Doc[], year: string) => receipts.filter((d) => docYear(d) === year).sort(sortD);
const group = (d: Doc) => (d.fx || {}).relief || '';

// A text cell that starts with = + - @ would run as a formula in a spreadsheet, so it gets a leading apostrophe.
const q = (v: string | number) => { let s = String(v == null ? '' : v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

/** One header row, one receipt per row, dates as YYYY-MM-DD, the amount as a plain number with two decimals and the currency in its own column. */
export function taxCsvText(receipts: Doc[], year: string): string {
  const rows: (string | number)[][] = [['Tax year', 'Date', 'Shop', 'Receipt number', 'Category', 'Currency', 'Amount', 'Review status', 'Photo or file saved']];
  forYear(receipts, year).forEach((d) => {
    const fx = d.fx || {}; const a = amt(fx.amount);
    rows.push([year, fx.pdate || '', fx.merchant || d.title || '', fx.receiptNo || '', group(d), fx.cur || curCode(), isNaN(a) ? '' : a.toFixed(2), statusOf(d), hasPhoto(d) ? 'Yes' : 'No']);
  });
  return '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n');
}
export async function taxCsv(receipts: Doc[], year: string): Promise<boolean> {
  return deliver('tax-receipts-' + year + '.csv', 'text/csv', taxCsvText(receipts, year));
}

/** A tidy A4 list of the year's receipts for you or your accountant. No totals: the Tax Centre adds up and checks the limits. */
export function taxListHtml(receipts: Doc[], year: string, made: string): string {
  const list = forYear(receipts, year);
  const body = list.map((d) => {
    const fx = d.fx || {}; const a = amt(fx.amount);
    return '<tr><td>' + esc(fx.pdate || '') + '</td><td>' + esc(fx.merchant || d.title || '') + (fx.receiptNo ? '<div class="m">No. ' + esc(fx.receiptNo) + '</div>' : '') + '</td><td>' + esc(group(d)) + '</td><td class="r">'
      + (isNaN(a) ? '' : esc((fx.cur || curCode()) + ' ') + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + '</td><td>' + esc(statusOf(d)) + (hasPhoto(d) ? '' : '<div class="m">No photo saved</div>') + '</td></tr>';
  }).join('');
  const css = 'table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:10px}th{background:#26337a;color:#fff;text-align:left;padding:6px;font-size:11px}td{font-size:12px;padding:6px;border-bottom:1px solid #e3e6f5;vertical-align:top;word-wrap:break-word}td.r{text-align:right;white-space:nowrap}tr{page-break-inside:avoid}.m{color:#667;font-size:10.5px;margin-top:2px}.note{border-left:3px solid #4b3bb8;background:#f3f5fd;padding:8px 10px;margin-top:12px;font-size:11px;line-height:1.5}';
  return '<html><head><meta charset="utf-8"><style>' + PDF_CSS + css + '</style></head><body>'
    + '<div class="ban"><h1>Receipts ' + esc(year) + '</h1><div class="s">As you saved them</div><span class="pill">' + list.length + (list.length === 1 ? ' receipt' : ' receipts') + '</span><span class="pill">Made ' + esc(made) + '</span></div>'
    + (list.length ? '<table><colgroup><col style="width:15%"><col style="width:30%"><col style="width:21%"><col style="width:17%"><col style="width:17%"></colgroup><thead><tr><th>Date</th><th>Shop and receipt number</th><th>Category</th><th class="r" style="text-align:right">Amount</th><th>Review</th></tr></thead><tbody>' + body + '</tbody></table>' : '<p class="m">No receipts saved for this year.</p>')
    + '<div class="note">A personal list made on your phone from what you entered. It does not add up amounts or check limits, and it is not a tax return or tax advice. Totals and limits are in the Tax Centre. Keep the original receipts for as long as your tax office asks.</div>'
    + '</body></html>';
}
export async function taxPdf(receipts: Doc[], year: string, made: string): Promise<boolean> {
  return deliverPdf(taxListHtml(receipts, year, made), 'tax-receipts-' + year + '.pdf');
}
