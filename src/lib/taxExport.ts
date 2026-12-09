// Export one tax year of Tax Records receipts as a PDF (with totals per relief group) or a CSV file.
// Everything is made on this phone. It is a record for you, not tax advice.
import { Platform } from 'react-native';
import { PDF_CSS, pdfFooter, escHtml as esc, deliverPdf, deliver, fileStamp } from './exporter';
import { summarise, docYear, normGroup, isMy } from './taxRelief';
import { curCode, cs } from './region';
import type { Doc } from './documents';

async function photoSrc(u: string): Promise<string> {
  if (!u) return '';
  if (u.indexOf('data:') === 0 || Platform.OS === 'web') return u;
  try { const FS: any = await import('expo-file-system/legacy'); const b = await FS.readAsStringAsync(u, { encoding: FS.EncodingType.Base64 }); return 'data:image/jpeg;base64,' + b; } catch (e) { return ''; }
}
const money = (n: number) => cs() + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pics = (d: Doc): string[] => (d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : []);
const amt = (v?: string) => { const n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) ? n : NaN; };
// Why a receipt is not counted in the totals, or '' when it is counted.
function why(d: Doc): string {
  const fx = d.fx || {};
  if (fx.elig === 'I checked, it does not qualify') return 'Marked as not qualifying';
  if (isNaN(amt(fx.amount))) return 'No amount';
  if (fx.cur && fx.cur !== curCode()) return 'Another currency (' + fx.cur + ')';
  if (!normGroup(fx.relief || '')) return 'No relief group';
  if (fx.elig === 'Needs professional review') return 'Needs professional review';
  if (fx.elig !== 'I checked, it qualifies') return 'Not reviewed yet';
  return '';
}
const sortD = (a: Doc, b: Doc) => ((a.fx || {}).pdate || '') < ((b.fx || {}).pdate || '') ? -1 : 1;

export async function taxPdf(receipts: Doc[], year: string, limits: Record<string, number>, withPhotos: boolean, name?: string): Promise<boolean> {
  const list = receipts.filter((d) => docYear(d) === year).sort(sortD);
  const sum = summarise(receipts, year, limits);
  const counted = list.filter((d) => !why(d)); const left = list.filter((d) => why(d));
  let sumRows = '';
  sum.lines.forEach((l) => {
    const has = l.limit != null && l.limit > 0; const over = has && l.total > (l.limit as number);
    sumRows += '<tr><td>' + esc(l.k) + '</td><td class="r">' + l.n + '</td><td class="r">' + money(l.total) + '</td><td class="r">' + (has ? money(l.limit as number) : 'No limit') + '</td><td class="r"' + (over ? ' style="color:#c0314f;font-weight:700"' : '') + '>' + (has ? (over ? 'Over by ' + money(l.total - (l.limit as number)) : money((l.limit as number) - l.total)) : '') + '</td></tr>';
  });
  const row = (d: Doc, reason?: string) => { const fx = d.fx || {}; const a = amt(fx.amount); return '<tr><td>' + esc(fx.pdate || '') + '</td><td>' + esc(fx.merchant || d.title || '') + (fx.receiptNo ? '<div class="m">No. ' + esc(fx.receiptNo) + '</div>' : '') + '</td><td>' + esc(normGroup(fx.relief || '')) + '</td><td class="r">' + (isNaN(a) ? '' : esc((fx.cur || curCode()) + ' ') + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + '</td>' + (reason != null ? '<td>' + esc(reason) + '</td>' : '') + '</tr>'; };
  let imgs = ''; let n = 0;
  if (withPhotos) {
    const cards: string[] = [];
    for (const d of list) { if (n >= 40) break; const s = await photoSrc(pics(d)[0] || ''); if (!s) continue; n++; const fx = d.fx || {}; cards.push('<div style="display:inline-block;width:31%;margin:0 1% 12px 0;vertical-align:top;page-break-inside:avoid"><img src="' + s + '" style="width:100%;height:190px;object-fit:cover;border-radius:8px"/><div class="m">' + esc((fx.pdate || '') + ' ' + (fx.merchant || d.title || '')) + '</div></div>'); }
    if (cards.length) imgs = '<div class="sec">Receipt photos (' + cards.length + ')</div>' + cards.join('') + (list.length > 40 ? '<div class="m">Only the first 40 photos are shown.</div>' : '');
  }
  const TH = 'style="text-align:left;font-size:11px;color:#5a6290;border-bottom:1px solid #d5d9ee;padding:6px 4px"';
  const css = 'table{width:100%;border-collapse:collapse;margin-top:6px}td{font-size:12px;padding:6px 4px;border-bottom:1px solid #e6e9f6;vertical-align:top}td.r{text-align:right;white-space:nowrap}tr{page-break-inside:avoid}';
  const html = '<html><head><meta charset="utf-8"><style>' + PDF_CSS + css + '</style></head><body><div class="ban"><h1>Tax receipts ' + esc(year) + '</h1><div class="s">Totals by relief group</div><span class="pill">' + counted.length + ' counted</span></div>'
    + '<div class="sec">Totals</div>' + (sumRows ? '<table><tr><th ' + TH + '>Group</th><th ' + TH + '>Receipts</th><th ' + TH + '>Total</th><th ' + TH + '>Limit</th><th ' + TH + '>Left</th></tr>' + sumRows + '<tr><td><b>All groups</b></td><td class="r"><b>' + sum.counted + '</b></td><td class="r"><b>' + money(sum.total) + '</b></td><td></td><td></td></tr></table>' : '<div class="m">No counted receipt in ' + esc(year) + '.</div>')
    + (counted.length ? '<div class="sec">Receipts counted</div><table><tr><th ' + TH + '>Date</th><th ' + TH + '>Shop</th><th ' + TH + '>Group</th><th ' + TH + '>Amount</th></tr>' + counted.map((d) => row(d)).join('') + '</table>' : '')
    + (left.length ? '<div class="sec">Receipts not counted</div><table><tr><th ' + TH + '>Date</th><th ' + TH + '>Shop</th><th ' + TH + '>Group</th><th ' + TH + '>Amount</th><th ' + TH + '>Why</th></tr>' + left.map((d) => row(d, why(d))).join('') + '</table>' : '')
    + imgs
    + '<div class="m" style="margin-top:14px">Limits are the standard ones for the 2025 tax year unless you changed them. Check the rules of your tax office for the year. This is a record for you, not tax advice.</div>' + pdfFooter(name) + '</body></html>';
  return deliverPdf(html, 'Tax-my-life-export-' + fileStamp() + '.pdf');
}

const q = (v: string | number) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export async function taxCsv(receipts: Doc[], year: string): Promise<boolean> {
  const list = receipts.filter((d) => docYear(d) === year).sort(sortD);
  const rows: (string | number)[][] = [['Date', 'Shop', 'Receipt number', 'Relief group', 'Currency', 'Amount', 'Checked', 'Counted', 'Why not counted']];
  list.forEach((d) => { const fx = d.fx || {}; const w = why(d); rows.push([fx.pdate || '', fx.merchant || d.title || '', fx.receiptNo || '', normGroup(fx.relief || ''), fx.cur || curCode(), isNaN(amt(fx.amount)) ? '' : amt(fx.amount), fx.elig || '', w ? 'No' : 'Yes', w]); });
  return deliver('Tax-my-life-export-' + fileStamp() + '.csv', 'text/csv', '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n'));
}
