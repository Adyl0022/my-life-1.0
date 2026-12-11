// Draws a receipt, invoice or quotation as HTML. The app turns it into a PDF (and a picture) on the phone.
// Anything left empty is not printed. Pictures arrive already as data addresses so the PDF can always show them.
import { stampReady, stampUri } from './stamp';
import { DOC_META, calcTotals, lineCents, lineNet, lineDisc, money, usedItems, toMilli, type BizDoc, type BizProfile } from './bizDocs';

export type Design = 'classic' | 'modern' | 'minimal' | 'slip';
export const DESIGNS: { k: Design; n: string; sub: string }[] = [
  { k: 'classic', n: 'Classic', sub: 'Plain and formal' },
  { k: 'modern', n: 'Modern', sub: 'Colour header' },
  { k: 'minimal', n: 'Minimal', sub: 'Clean and quiet' },
  { k: 'slip', n: 'Slip', sub: 'Small receipt' },
];
export const ACCENTS = ['#4f46e5', '#0f9d8a', '#e0662b', '#c2185b', '#1f6feb', '#2f2f3a'];
export type Pics = { logo?: string; qr?: string; sign?: string };
export type RenderOpt = { design: Design; accent: string; pics: Pics; notEInvoice: boolean; useSign: boolean; logoTile?: boolean };

export const esc = (s: any) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nl = (s: string) => esc(s).replace(/\r?\n/g, '<br>');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const niceDate = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + ' ' + m[1] : esc(iso); };
const safeColor = (c: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#4f46e5');
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
export const qtyText = (q: string) => { const m = toMilli(q); return String(m / 1000).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); };

export function titleOf(d: BizDoc, p: BizProfile): string {
  if (d.kind === 'receipt') return 'RECEIPT';
  if (d.kind === 'quote') return 'QUOTATION';
  return p.taxNo.trim() && calcTotals(d).tax > 0 ? 'TAX INVOICE' : 'INVOICE';
}
const pre = (p: BizProfile) => p.cur.trim() || '';

function parts(d: BizDoc, p: BizProfile, o: RenderOpt) {
  const t = calcTotals(d); const cur = pre(p); const tn = p.taxName.trim() || 'Tax'; const items = usedItems(d); const m = (c: number) => money(c, cur);
  const from = [p.address && nl(p.address), p.phone && esc(p.phone), p.email && esc(p.email), p.web && esc(p.web)].filter(Boolean).join('<br>');
  const ids = [p.reg && esc(p.reg), p.taxNo && esc((p.taxName.trim() || 'Tax') + ' ' + p.taxNo)].filter(Boolean).join(' · ');
  const to = [d.custAddr && nl(d.custAddr), d.custPhone && esc(d.custPhone), d.custEmail && esc(d.custEmail), d.custTaxNo && esc(tn + ' ' + d.custTaxNo)].filter(Boolean).join('<br>');
  const meta: [string, string][] = [['Number', esc(d.no)], ['Date', niceDate(d.date)]];
  if (d.kind !== 'receipt' && d.due) meta.push([d.kind === 'quote' ? 'Valid until' : 'Due', niceDate(d.due)]);
  if ((d.po || '').trim()) meta.push(['Order no', esc(d.po)]);
  if (d.kind === 'receipt' && d.pay.trim()) meta.push(['Paid by', esc(d.pay)]);
  if (d.kind === 'receipt' && d.ref.trim()) meta.push(['Reference', esc(d.ref)]);
  const rows: [string, string][] = [['Subtotal', m(t.sub)]];
  if (t.itemDisc > 0) rows.push(['Item discounts', '-' + m(t.itemDisc)]);
  if (t.disc > 0) rows.push(['Discount', '-' + m(t.disc)]);
  if (t.svc > 0) rows.push(['Service charge', m(t.svc)]);
  if (t.tax > 0) rows.push([tn, m(t.tax)]);
  if (t.rounding !== 0) rows.push(['Rounding', m(t.rounding)]);
  const note = (d.notes.trim() || p.terms[d.kind] || '').trim();
  const showPay = d.kind !== 'receipt' && !!(p.bank.trim() || p.accName.trim() || p.accNo.trim() || o.pics.qr);
  const payLines = [p.bank.trim() && esc(p.bank), p.accName.trim() && esc(p.accName), p.accNo.trim() && '<b>' + esc(p.accNo) + '</b>', d.kind === 'invoice' && '<span class="g">Reference ' + esc(d.no) + '</span>'].filter(Boolean).join('<br>');
  const owed = d.kind === 'invoice' && d.paid ? null : d.kind === 'invoice' ? (t.deposit > 0 ? ['Balance due', m(t.balance)] : ['Amount due', m(t.total)]) : d.kind === 'quote' ? (t.deposit > 0 ? ['Deposit to pay', m(t.deposit)] : null) : null;
  return { t, items, from, ids, to, meta, rows, note, showPay, payLines, owed, m, cur, tn };
}

const pct = (v: string) => String(parseFloat(String(v).replace(',', '.')) || 0).replace(/\.0+$/, '') + '%';
/** Small grey line under an item: its code, its own discount and its own tax percent. */
const lineNote = (it: any, tn: string) => [(it.code || '').trim() && esc(it.code), toMilli(it.disc || '') > 0 && 'Discount ' + pct(it.disc), (it.tax || '').trim() !== '' && esc(tn) + ' ' + pct(it.tax)].filter(Boolean).join(' \u00b7 ');
const itemRows = (d: BizDoc, m: (c: number) => string, cell: string, tn: string) => usedItems(d).map((it) => {
  const q = qtyText(it.qty) + (it.unit.trim() ? ' ' + esc(it.unit.trim()) : '');
  return '<tr><td style="' + cell + '">' + esc(it.desc) + (lineNote(it, tn) ? '<br><span class="g" style="font-size:9px">' + lineNote(it, tn) + '</span>' : '') + '</td><td class="r" style="' + cell + '">' + q + '</td><td class="r n" style="' + cell + '">' + m(Math.round((lineCents(it) * 1000) / (toMilli(it.qty) || 1000))) + '</td><td class="r n" style="' + cell + '">' + m(lineNet(it)) + '</td></tr>';
}).join('');

function signBlocks(d: BizDoc, p: BizProfile, o: RenderOpt, line: string, label: string) {
  const mine = o.useSign && o.pics.sign && !d.signAt ? '<img src="' + o.pics.sign + '" style="position:absolute;left:6px;bottom:3px;height:50px;max-width:170px;object-fit:contain">' : '';
  const st = d.useStamp && !d.stampAt && stampReady(p.stamp) ? '<img src="' + stampUri(p.stamp!, 240) + '" style="position:absolute;right:2px;bottom:4px;width:auto;height:auto;max-width:150px;max-height:88px;opacity:.92">' : '';
  const a = '<div style="width:46%;height:62px;border-bottom:1px solid ' + line + ';position:relative">' + mine + st + '<span style="position:absolute;left:0;top:0;font-size:8.5px;color:' + label + '">Authorised by (sign and stamp)</span></div>';
  const second = d.kind === 'receipt' ? '' : '<div style="width:46%;height:62px;border-bottom:1px solid ' + line + ';position:relative"><span style="position:absolute;left:0;top:0;font-size:8.5px;color:' + label + '">' + (d.kind === 'quote' ? 'Accepted by (name, sign, date)' : 'Received by (name, sign, date)') + '</span></div>';
  return '<div style="display:flex;justify-content:' + (second ? 'space-between' : 'flex-start') + ';padding-top:14px;break-inside:avoid">' + a + second + '</div>';
}
const eNote = (o: RenderOpt, c: string) => (o.notEInvoice ? '<div style="margin-top:8px;font-size:8px;color:' + c + '">This is not an e-Invoice (MyInvois).</div>' : '');
export const BASE = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:12mm 14mm}html,body{margin:0;padding:0;background:#fff}@media screen{body{padding:12mm 14mm}}body{font-family:Helvetica,Arial,sans-serif;color:#1b1f2e;font-size:10.5px;line-height:15px}table{width:100%;border-collapse:collapse}.g{color:#7a8196}.n{font-variant-numeric:tabular-nums}.r{text-align:right}.k{display:flex;justify-content:space-between;gap:12px}.k>span:first-child{flex-shrink:0}.k>span:last-child{min-width:0;text-align:right;overflow-wrap:anywhere}.h{font-size:8.5px;letter-spacing:.9px;color:#7a8196;font-weight:700;margin-bottom:4px}tr{break-inside:avoid}.pg{display:flex;flex-direction:column;min-height:262mm}.ft{margin-top:auto}';

/** A stamp put anywhere on the first page: at is the top left corner as a share of the A4 sheet, w is its width in percent of the sheet. The page margins are taken off. */
export const freeStamp = (uri: string, at: { x: number; y: number }, wPct: number, opacity = 0.92) => { const f = (n: number) => Math.round(n * 1000) / 1000; return '<img src="' + uri + '" style="position:absolute;left:calc(' + f(at.x) + ' * 210mm - 14mm);top:calc(' + f(at.y) + ' * 297mm - 12mm);width:' + f((wPct / 100) * 210) + 'mm;height:auto;opacity:' + opacity + '">'; };
export const putFreeStamp = (html: string, img: string) => (img ? html.replace('<body>', '<body style="position:relative">' + img) : html);
export function renderDoc(d: BizDoc, p: BizProfile, o: RenderOpt): string {
  const free = !!(d.useStamp && stampReady(p.stamp) && d.stampAt && o.design !== 'slip'); const freeSign = !!(o.useSign && o.pics.sign && d.signAt && o.design !== 'slip');
  return putFreeStamp(renderDocBase({ ...d, stampAt: free ? d.stampAt : undefined, signAt: freeSign ? d.signAt : undefined }, p, o), (free ? freeStamp(stampUri(p.stamp!, 240), d.stampAt!, d.stampW || 20) : '') + (freeSign ? freeStamp(o.pics.sign!, d.signAt!, d.signW || 22, 1) : ''));
}
function renderDocBase(d: BizDoc, p: BizProfile, o: RenderOpt): string {
  const x = parts(d, p, o); const acc = safeColor(o.accent); const title = titleOf(d, p);
  const logo = o.pics.logo ? '<img src="' + o.pics.logo + '" style="height:46px;width:auto;max-width:130px;object-fit:contain">' : '';
  const head = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE;
  if (o.design === 'slip') return slip(d, p, o, x, head);
  const totalsBox = (bg: string, bd: string, big: string) => '<div style="display:flex;justify-content:flex-end;margin-top:12px"><div style="width:230px;line-height:17px">' + x.rows.map((r) => '<div class="k"><span class="g">' + esc(r[0]) + '</span><span class="n">' + r[1] + '</span></div>').join('')
    + '<div class="k" style="margin-top:5px;padding-top:7px;border-top:1px solid ' + bd + ';font-weight:700;font-size:12px"><span>Total</span><span class="n">' + x.m(x.t.total) + '</span></div>'
    + (x.t.deposit > 0 ? '<div class="k"><span class="g">Deposit paid</span><span class="n">-' + x.m(x.t.deposit) + '</span></div>' : '')
    + (x.owed ? '<div class="k" style="margin-top:7px;padding:9px ' + (bg === 'transparent' ? '0' : '11px') + ';background:' + bg + ';border-radius:' + big + ';font-size:13px;font-weight:800"><span>' + x.owed[0] + '</span><span class="n">' + x.owed[1] + '</span></div>' : '') + '</div></div>';
  const paid = d.kind === 'receipt' || (d.kind === 'invoice' && d.paid) ? '<div style="display:inline-block;margin-top:10px;border:2px solid #1a8f5a;color:#1a8f5a;font-weight:800;letter-spacing:2px;padding:3px 12px;border-radius:6px;transform:rotate(-4deg);font-size:15px">PAID</div>' : '';
  const qr = o.pics.qr && d.kind !== 'receipt' ? '<img src="' + o.pics.qr + '" style="width:76px;height:76px;object-fit:contain;background:#fff">' : '';
  const payBlock = (card: boolean) => (x.showPay ? '<div style="display:flex;gap:16px;align-items:center;margin-top:12px;break-inside:avoid;' + (card ? 'padding:11px 13px;border-radius:12px;background:#f4f3fb;' : '') + '"><div style="flex:1"><div class="h">PAY TO</div>' + x.payLines + '</div>' + qr + '</div>' : '');
  const noteBlock = x.note ? '<div style="margin-top:12px;break-inside:avoid"><div class="h">NOTES</div><div class="g">' + nl(x.note) + '</div></div>' : '';
  const toBlock = '<div><div class="h">' + (d.kind === 'quote' ? 'QUOTE FOR' : d.kind === 'receipt' ? 'RECEIVED FROM' : 'BILL TO') + '</div><b>' + esc(d.custName) + '</b>' + (x.to ? '<br><span class="g">' + x.to + '</span>' : '') + '</div>';
  const fromBlock = x.from ? '<div><div class="h">FROM</div><span class="g">' + x.from + '</span></div>' : '';
  const metaBlock = '<div style="min-width:130px;max-width:200px">' + x.meta.map((r) => '<div class="k"><span class="g">' + r[0] + '</span><span>' + r[1] + '</span></div>').join('') + '</div>';

  if (o.design === 'classic') {
    const cell = 'padding:7px 0;border-bottom:1px solid #eceef4';
    return head + '</style></head><body><div class="pg">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:12px;align-items:center;min-width:0;padding-right:14px">'
      + (logo || '<div style="width:44px;height:44px;border:2px solid #1b1f2e;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px">' + esc(initials(p.name)) + '</div>')
      + '<div><div style="font-size:15px;font-weight:800;line-height:18px">' + esc(p.name) + '</div>' + (x.ids ? '<div class="g">' + x.ids + '</div>' : '') + '</div></div>'
      + '<div style="text-align:right"><div style="font-size:21px;font-weight:300;letter-spacing:3px;line-height:25px">' + title + '</div><div class="g">' + esc(d.no) + '</div></div></div>'
      + '<div style="border-top:1px solid #1b1f2e;margin-top:12px"></div>'
      + '<div style="display:flex;gap:26px;margin-top:12px"><div style="flex:1.2">' + toBlock + '</div><div style="flex:1">' + fromBlock + '</div>' + metaBlock + '</div>'
      + '<table style="margin-top:14px"><tr class="g" style="font-weight:700;font-size:8.5px;letter-spacing:.6px"><td style="padding-bottom:7px;border-bottom:1px solid #1b1f2e;width:48%">DESCRIPTION</td><td class="r" style="border-bottom:1px solid #1b1f2e">QTY</td><td class="r" style="border-bottom:1px solid #1b1f2e">PRICE</td><td class="r" style="border-bottom:1px solid #1b1f2e">AMOUNT</td></tr>' + itemRows(d, x.m, cell, x.tn) + '</table>'
      + totalsBox('#f1f2f7', '#1b1f2e', '4px') + (paid ? '<div style="text-align:right">' + paid + '</div>' : '') + payBlock(false) + noteBlock
      + '<div class="ft">' + signBlocks(d, p, o, '#1b1f2e', '#7a8196') + eNote(o, '#7a8196') + '</div></div></body></html>';
  }
  if (o.design === 'modern') {
    const cell = 'padding:9px 10px;border-bottom:1px solid #ecebf5';
    return head + '</style></head><body><div class="pg">'
      + '<div style="background:linear-gradient(120deg,' + acc + ',' + acc + 'cc);color:#fff;border-radius:14px;padding:18px 20px;display:flex;justify-content:space-between;align-items:center"><div style="display:flex;gap:12px;align-items:center;min-width:0;padding-right:14px">'
      + (logo ? (o.logoTile ? '<div style="background:#fff;border-radius:10px;padding:4px 6px">' + logo + '</div>' : logo) : '<div style="width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px">' + esc(initials(p.name)) + '</div>')
      + '<div><div style="font-size:16px;font-weight:800;line-height:19px">' + esc(p.name) + '</div>' + (x.ids ? '<div style="opacity:.85;font-size:9px">' + x.ids + '</div>' : '') + '</div></div>'
      + '<div style="text-align:right"><div style="font-size:19px;font-weight:800;letter-spacing:1.5px">' + title + '</div><div style="opacity:.9">' + esc(d.no) + '</div></div></div>'
      + '<div style="display:flex;gap:24px;margin-top:16px"><div style="flex:1.2">' + toBlock + '</div><div style="flex:1">' + fromBlock + '</div>' + metaBlock + '</div>'
      + '<table style="margin-top:16px"><tr style="font-weight:700;font-size:8.5px;letter-spacing:.6px;color:#fff"><td style="padding:8px 10px;background:' + acc + ';border-radius:8px 0 0 8px;width:48%">DESCRIPTION</td><td class="r" style="padding:8px 10px;background:' + acc + '">QTY</td><td class="r" style="padding:8px 10px;background:' + acc + '">PRICE</td><td class="r" style="padding:8px 10px;background:' + acc + ';border-radius:0 8px 8px 0">AMOUNT</td></tr>' + itemRows(d, x.m, cell, x.tn) + '</table>'
      + totalsBox(acc + '1f', acc + '55', '10px') + (paid ? '<div style="text-align:right">' + paid + '</div>' : '') + payBlock(true) + noteBlock
      + '<div class="ft">' + signBlocks(d, p, o, acc, '#7a8196') + eNote(o, '#7a8196') + '</div></div></body></html>';
  }
  // minimal: Swiss layout with three text sizes
  const cell = 'padding:8px 0;border-bottom:1px solid #e6e7ee';
  return head + 'body{font-size:10.5px}</style></head><body><div class="pg" style="padding-top:6mm">'
    + '<div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:10px;align-items:center;min-width:0;padding-right:16px">' + logo + '<div style="font-size:13px;font-weight:700">' + esc(p.name) + '</div></div><div style="font-size:26px;font-weight:300;letter-spacing:-.5px;line-height:28px;white-space:nowrap;flex-shrink:0">' + title.charAt(0) + title.slice(1).toLowerCase() + '</div></div>'
    + '<div style="display:flex;gap:30px;margin-top:30px"><div style="flex:1.1">' + toBlock + '</div><div style="flex:1">' + fromBlock + '</div>' + metaBlock + '</div>'
    + (x.ids ? '<div class="g" style="margin-top:10px">' + x.ids + '</div>' : '')
    + '<table style="margin-top:26px"><tr class="g" style="font-size:9px"><td style="padding-bottom:6px;border-bottom:1px solid #1b1f2e;width:50%">Description</td><td class="r" style="border-bottom:1px solid #1b1f2e">Qty</td><td class="r" style="border-bottom:1px solid #1b1f2e">Price</td><td class="r" style="border-bottom:1px solid #1b1f2e">Amount</td></tr>' + itemRows(d, x.m, cell, x.tn) + '</table>'
    + totalsBox('transparent', '#1b1f2e', '0') + (paid ? '<div style="text-align:right">' + paid + '</div>' : '') + payBlock(false) + noteBlock
    + '<div class="ft">' + signBlocks(d, p, o, '#1b1f2e', '#7a8196') + eNote(o, '#7a8196') + '</div></div></body></html>';
}

function slip(d: BizDoc, p: BizProfile, o: RenderOpt, x: ReturnType<typeof parts>, head: string): string {
  const dash = '<div style="border-top:1px dashed #555;margin:7px 0"></div>';
  const lines = usedItems(d).map((it) => '<div style="margin-top:4px"><div>' + esc(it.desc) + (lineNote(it, x.tn) ? ' <span class="g">(' + lineNote(it, x.tn) + ')</span>' : '') + '</div><div class="k g"><span>' + qtyText(it.qty) + (it.unit.trim() ? ' ' + esc(it.unit.trim()) : '') + ' x ' + x.m(Math.round((lineCents(it) * 1000) / (toMilli(it.qty) || 1000))) + '</span><span class="n" style="color:#111">' + x.m(lineNet(it)) + '</span></div></div>').join('');
  return head.replace('@page{size:A4;margin:12mm 14mm}', '@page{margin:0}') + 'body{width:80mm;padding:5mm 4mm;font-size:10px;line-height:13px}</style></head><body>'
    + '<div style="text-align:center">' + (o.pics.logo ? '<img src="' + o.pics.logo + '" style="height:40px;width:auto;max-width:150px;object-fit:contain"><br>' : '') + '<b style="font-size:13px">' + esc(p.name) + '</b>' + (x.from ? '<div class="g">' + x.from + '</div>' : '') + (x.ids ? '<div class="g">' + x.ids + '</div>' : '') + '</div>'
    + dash + '<div style="text-align:center;font-weight:800;letter-spacing:2px">' + titleOf(d, p) + '</div>'
    + '<div class="k"><span class="g">No</span><span>' + esc(d.no) + '</span></div><div class="k"><span class="g">Date</span><span>' + niceDate(d.date) + '</span></div>'
    + (d.custName.trim() ? '<div class="k"><span class="g">Customer</span><span>' + esc(d.custName) + '</span></div>' : '')
    + (d.kind === 'receipt' && d.pay.trim() ? '<div class="k"><span class="g">Paid by</span><span>' + esc(d.pay) + '</span></div>' : '')
    + (d.kind === 'receipt' && d.ref.trim() ? '<div class="k"><span class="g">Ref</span><span>' + esc(d.ref) + '</span></div>' : '')
    + dash + lines + dash
    + x.rows.map((r) => '<div class="k"><span class="g">' + esc(r[0]) + '</span><span class="n">' + r[1] + '</span></div>').join('')
    + '<div class="k" style="font-size:13px;font-weight:800;margin-top:4px"><span>Total</span><span class="n">' + x.m(x.t.total) + '</span></div>'
    + ((d.kind === 'receipt' || (d.kind === 'invoice' && d.paid)) ? '<div style="text-align:center;margin-top:8px;font-weight:800;letter-spacing:2px;color:#1a8f5a">PAID</div>' : '')
    + (x.note ? dash + '<div class="g" style="text-align:center">' + nl(x.note) + '</div>' : '')
    + (o.notEInvoice ? '<div style="margin-top:6px;text-align:center;font-size:7.5px;color:#7a8196">This is not an e-Invoice (MyInvois).</div>' : '') + '</body></html>';
}
/** Height of the small receipt in points, so the PDF is as long as the receipt and no longer. */
export function slipHeight(d: BizDoc, p: BizProfile): number {
  // The PDF is as tall as the receipt. Every line that may wrap is counted by its length (about 46 letters fit across), so a long name does not push the end onto a second page.
  const w = (t: string, cpl = 46) => String(t || '').split(/\r?\n/).reduce((n, l) => n + Math.max(1, Math.ceil(l.trim().length / cpl)), 0);
  let px = 86 + (p.logo ? 46 : 0) + w(p.name, 30) * 16;
  px += [p.address, p.phone, p.email, p.web].reduce((n, t) => n + (t ? w(t) * 13 : 0), 0) + (p.reg || p.taxNo ? w([p.reg, p.taxNo && (p.taxName || 'Tax') + ' ' + p.taxNo].filter(Boolean).join(' \u00b7 ')) * 13 : 0);
  px += 8 * 15 + 13 * 3 + (d.custName.trim() ? w(d.custName, 28) * 13 : 0) + (d.kind === 'receipt' ? (d.pay.trim() ? w(d.pay, 28) * 13 : 0) + (d.ref.trim() ? w(d.ref, 28) * 13 : 0) : 0);
  usedItems(d).forEach((it) => { px += 4 + w(it.desc + ' (' + (it.code || '') + ' ' + (it.disc ? 'Discount 10%' : '') + ')', 44) * 13 + 13; });
  px += 6 * 13 + 30 + (d.kind === 'receipt' || (d.kind === 'invoice' && d.paid) ? 24 : 0) + (d.notes.trim() || p.terms[d.kind] ? 24 + w(d.notes.trim() || p.terms[d.kind], 44) * 13 : 0) + 22;
  return Math.round(px * 0.75) + 30;
}
export const PAPER = { a4: { width: 595, height: 842 }, slipWidth: 227 };
export { DOC_META };
