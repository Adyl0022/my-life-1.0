// Draws a pay slip as HTML for the PDF. Three designs:
//  Classic : plain and formal, two columns for earnings and deductions.
//  Table   : the everyday office pay slip: a framed employee box, one table with Description, Earnings and Deductions columns, then totals and nett pay.
//  Global  : the clean layout used by payroll services: a summary of gross, deductions and net pay first, then the details.
import { BASE, esc, niceDate, freeStamp, putFreeStamp } from './bizDocHtml';
import { stampReady, stampUri } from './stamp';
import { money, type BizProfile } from './bizDocs';
import { calcSlip, designOf, monthEnds, periodText, usedLines, type PaySlip } from './paySlip';
import { monthSummary, ytdOf } from './paySlipStaff';

export type SlipOpt = { stampAt?: { x: number; y: number }; stampW?: number; signAt?: { x: number; y: number }; signW?: number; design: string; accent: string; pics: { logo?: string; sign?: string }; useSign: boolean; useStamp: boolean; ytd?: { gross: number; ded: number; net: number; count: number; year: string } };
const safe = (c: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#4f46e5');
const nl = (s: string) => esc(s).replace(/\r?\n/g, '<br>');
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
const SERIF = "'Times New Roman',Times,Georgia,serif";

export function renderSlip(s: PaySlip, p: BizProfile, o: SlipOpt): string {
  const free = !!(o.useStamp && stampReady(p.stamp) && o.stampAt); const freeSign = !!(o.useSign && o.pics.sign && o.signAt);
  return putFreeStamp(renderSlipBase(s, p, { ...o, stampAt: free ? o.stampAt : undefined, signAt: freeSign ? o.signAt : undefined }), (free ? freeStamp(stampUri(p.stamp!, 240), o.stampAt!, o.stampW || 20) : '') + (freeSign ? freeStamp(o.pics.sign!, o.signAt!, o.signW || 22, 1) : ''));
}
function renderSlipBase(s: PaySlip, p: BizProfile, o: SlipOpt): string {
  const cur = p.cur.trim(); const m = (c: number) => money(c, cur); const t = calcSlip(s); const design = designOf(o.design); const acc = safe(o.accent);
  const earn = usedLines(s.earnings, t.gross, false); const ded = usedLines(s.deductions, t.gross); const emp = usedLines(s.employer, t.gross);
  const logo = o.pics.logo ? '<img src="' + o.pics.logo + '" style="height:44px;width:auto;max-width:120px;object-fit:contain">' : '';
  const mark = (c: string) => logo || '<div style="width:44px;height:44px;border:2px solid ' + c + ';color:' + c + ';display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px">' + esc(initials(p.name)) + '</div>';
  const from = [p.address && nl(p.address), [p.phone && 'Tel: ' + esc(p.phone), p.email && 'Email: ' + esc(p.email)].filter(Boolean).join(' / ')].filter(Boolean).join('<br>');
  const stamp = o.useStamp && !o.stampAt && stampReady(p.stamp) ? '<img src="' + stampUri(p.stamp!, 240) + '" style="position:absolute;right:2px;bottom:4px;width:auto;height:auto;max-width:150px;max-height:88px;opacity:.92">' : '';
  const sign = o.useSign && o.pics.sign && !o.signAt ? '<img src="' + o.pics.sign + '" style="position:absolute;left:6px;bottom:3px;height:50px;max-width:170px;object-fit:contain">' : '';
  const sbox = (ink: string, label: string, inner: string) => '<div style="width:40%;max-width:210px;height:70px;border-bottom:1px solid ' + ink + ';position:relative">' + inner + '<span style="position:absolute;left:0;top:0;font-size:8.5px;color:#7a8196">' + label + '</span></div>';
  const foot = (ink: string) => '<div class="ft"><div style="display:flex;justify-content:space-between;padding-top:14px;break-inside:avoid">' + sbox(ink, 'Employer (sign and stamp)', sign + stamp) + sbox(ink, 'Received by employee (sign, date)', '') + '</div><div style="margin-top:10px;font-size:8px;color:#7a8196">Confidential. For the named employee only.</div></div>';
  const ytdBlk = o.ytd ? '<div style="margin-top:14px;break-inside:avoid"><div class="h">YEAR TO DATE ' + esc(o.ytd.year) + ' (' + o.ytd.count + (o.ytd.count === 1 ? ' PAY SLIP' : ' PAY SLIPS') + ' MADE IN THIS APP)</div><div style="display:flex;gap:10px">' + ([['Gross pay', o.ytd.gross], ['Deductions', o.ytd.ded], ['Net pay', o.ytd.net]] as [string, number][]).map((x) => '<div style="flex:1;padding:6px 10px;border:1px solid #d9dce6;border-radius:8px"><div class="g" style="font-size:8.5px">' + x[0] + '</div><div class="n" style="font-weight:700;margin-top:1px">' + m(x[1]) + '</div></div>').join('') + '</div></div>' : '';
  const notes = s.notes.trim() ? '<div style="margin-top:12px;break-inside:avoid"><div class="h">NOTES</div><div class="g">' + nl(s.notes) + '</div></div>' : '';
  const empBlock = emp.length ? '<div style="margin-top:14px;break-inside:avoid"><div class="h">EMPLOYER CONTRIBUTIONS (NOT TAKEN FROM THE SALARY)</div>' + emp.map((r) => '<div class="k" style="padding:3px 0"><span class="g">' + esc(r.label) + (r.pct ? ' ' + esc(r.pct) + '%' : '') + '</span><span class="n">' + m(r.c) + '</span></div>').join('') + '</div>' : '';
  const wrap = (head: string, inner: string, font?: string) => '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + (font ? 'body{font-family:' + font + ';font-size:11.5px}' : '') + '</style></head><body><div class="pg">' + head + inner + '</div></body></html>';
  const pairs: [string, string][] = [['Employee', '<b>' + esc(s.empName) + '</b>'], ['Employee ID', esc(s.empId)], ['IC / Passport', esc(s.idNo)], ['Position', esc(s.position)], ['Department', esc(s.dept)], ['Other number', esc(s.otherNo)], ['Bank', esc(s.bank)], ['Bank account', esc(s.bankNo)], ['Pay period', esc(periodText(s.month))], ['Pay date', s.payDate ? niceDate(s.payDate) : ''], ['Paid by', esc(s.method)]];
  const rows = (list: [string, string][]) => list.filter((r) => r[1]).map((r) => '<div class="k" style="padding:3px 0"><span class="g">' + r[0] + '</span><span style="text-align:right">' + r[1] + '</span></div>').join('');

  if (design === 'table') {
    const cell = 'padding:9px 14px';
    const info = (l: string, v: string) => (v ? '<div style="display:flex;align-items:flex-start;padding:2px 0"><span style="width:104px;flex-shrink:0">' + l + '</span><span style="width:10px;flex-shrink:0">:</span><span style="flex:1;min-width:0">' + v + '</span></div>' : '');
    const colA = info('NAME', esc(s.empName)) + info('EMP ID', esc(s.empId)) + info('IC / PASSPORT', esc(s.idNo)) + info('POSITION', esc(s.position)) + info('DEPT', esc(s.dept));
    const colB = info('BANK', esc(s.bank)) + info('BANK A/C NO.', esc(s.bankNo)) + info('PAYMENT DATE', s.payDate ? niceDate(s.payDate) : '') + info('PAY BY', esc(s.method)) + info('OTHER NO.', esc(s.otherNo));
    const body = earn.map((r) => '<tr><td style="' + cell + ';padding-top:6px;padding-bottom:6px">' + esc(r.label) + '</td><td class="r n" style="' + cell + ';padding-top:6px;padding-bottom:6px">' + money(r.c, '') + '</td><td style="border-left:1px solid #000"></td></tr>').join('')
      + '<tr><td colspan="2" style="height:14px"></td><td style="border-left:1px solid #000"></td></tr>'
      + ded.map((r) => '<tr><td style="' + cell + ';padding-top:6px;padding-bottom:6px">' + esc(r.label) + (r.pct ? ' <span style="font-size:9px">(' + esc(r.pct) + '%)</span>' : '') + '</td><td></td><td class="r n" style="' + cell + ';padding-top:6px;padding-bottom:6px;border-left:1px solid #000">' + money(r.c, '') + '</td></tr>').join('')
      + '<tr><td colspan="2" style="height:14px"></td><td style="border-left:1px solid #000"></td></tr>';
    return wrap(
      '<div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:12px;align-items:center;min-width:0;padding-right:14px">' + (logo ? logo : '') + '<div><div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;font-weight:800;line-height:19px">' + esc(p.name) + (p.reg ? ' <span style="font-weight:400;font-size:11px">(' + esc(p.reg) + ')</span>' : '') + '</div><div style="margin-top:3px;font-size:10.5px;line-height:14px">' + from + '</div></div></div><div style="white-space:nowrap;font-size:11.5px">Payslip For &nbsp; ' + esc(periodText(s.month)) + '</div></div>',
      '<div style="margin-top:14px;border:1px solid #000;border-radius:12px;padding:14px 16px;display:flex;gap:18px;font-size:11px"><div style="flex:1;min-width:0">' + colA + '</div><div style="flex:1;min-width:0">' + colB + '</div></div>'
      + '<div style="margin-top:14px;border:1px solid #000;border-radius:12px;overflow:hidden"><table style="font-size:11.5px"><tr><td style="' + cell + ';padding-top:12px;padding-bottom:12px;border-bottom:1px solid #000;width:44%">DESCRIPTION</td><td class="r" style="' + cell + ';padding-top:12px;padding-bottom:12px;border-bottom:1px solid #000;width:24%">EARNINGS' + (cur ? ' (' + esc(cur) + ')' : '') + '</td><td class="r" style="' + cell + ';padding-top:12px;padding-bottom:12px;border-bottom:1px solid #000;border-left:1px solid #000;width:32%">DEDUCTIONS' + (cur ? ' (' + esc(cur) + ')' : '') + '</td></tr>'
      + body
      + '<tr><td style="' + cell + ';padding-top:14px;padding-bottom:14px;border-top:1px solid #000">TOTAL EARNINGS</td><td class="r n" style="' + cell + ';border-top:1px solid #000">' + money(t.gross, '') + '</td><td style="border-top:1px solid #000;border-left:1px solid #000;padding:14px"><div class="k" style="white-space:nowrap;font-size:11px"><span>TOTAL DEDUCTIONS</span><span class="n">' + money(t.ded, '') + '</span></div></td></tr></table></div>'
      + '<div style="margin-top:12px;border:1px solid #000;border-radius:12px;padding:14px 18px;display:flex;justify-content:flex-end;gap:36px;font-size:14px"><span>NETT PAY</span><span class="n" style="font-weight:700">' + m(t.net) + '</span></div>'
      + empBlock + ytdBlk + notes + foot('#000'), SERIF);
  }

  if (design === 'global') {
    const ends = monthEnds(s.month); const range = ends ? niceDate(ends.from) + ' – ' + niceDate(ends.to) : periodText(s.month);
    const card = (l: string, v: string, hi: boolean) => '<div style="flex:1;padding:12px 14px;border-radius:12px;' + (hi ? 'background:' + acc + ';color:#fff' : 'background:#f4f5f9') + '"><div style="font-size:8.5px;letter-spacing:.8px;opacity:.8">' + l + '</div><div class="n" style="font-size:17px;font-weight:800;margin-top:3px">' + v + '</div></div>';
    const tbl = (title: string, list: { label: string; c: number; pct?: string }[], tl: string, tc: number) =>
      '<div style="margin-top:16px;break-inside:avoid"><div style="display:flex;justify-content:space-between;padding:0 0 8px;border-bottom:2px solid ' + acc + ';font-size:8.5px;font-weight:700;letter-spacing:.8px;color:' + acc + '"><span>' + title + '</span><span>AMOUNT' + (cur ? ' (' + esc(cur) + ')' : '') + '</span></div>'
      + (list.length ? list.map((r) => '<div class="k" style="padding:9px 0;border-bottom:1px solid #eceef4"><span>' + esc(r.label) + (r.pct ? ' <span class="g" style="font-size:9px">' + esc(r.pct) + '% of earnings</span>' : '') + '</span><span class="n">' + money(r.c, '') + '</span></div>').join('') : '<div class="g" style="padding:9px 0;border-bottom:1px solid #eceef4">None this month</div>')
      + '<div class="k" style="padding:9px 0;font-weight:800;font-size:11.5px"><span>' + tl + '</span><span class="n">' + money(tc, '') + '</span></div></div>';
    return wrap(
      '<div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:12px;align-items:center;min-width:0;padding-right:14px">' + mark(acc) + '<div><div style="font-size:15px;font-weight:800;line-height:18px">' + esc(p.name) + '</div>' + (p.reg ? '<div class="g">' + esc(p.reg) + '</div>' : '') + '</div></div><div style="text-align:right;flex-shrink:0;white-space:nowrap"><div style="font-size:24px;font-weight:300;letter-spacing:.5px;line-height:28px;color:' + acc + '">Payslip</div><div class="g">' + range + '</div></div></div>'
      + (from ? '<div class="g" style="margin-top:8px">' + from + '</div>' : '') + '<div style="height:3px;background:' + acc + ';border-radius:2px;margin-top:14px"></div>',
      '<div style="display:flex;gap:10px;margin-top:16px">' + card('GROSS PAY', m(t.gross), false) + card('TOTAL DEDUCTIONS', m(t.ded), false) + card('NET PAY', m(t.net), true) + '</div>'
      + '<div style="margin-top:14px;padding:12px 16px;border-radius:12px;border:1px solid #e3e5ee"><div class="h" style="margin-bottom:4px">EMPLOYEE</div><div style="columns:2;column-gap:30px">' + rows(pairs) + '</div></div>'
      + tbl('EARNINGS', earn, 'Gross pay', t.gross) + tbl('DEDUCTIONS', ded, 'Total deductions', t.ded)
      + '<div class="k" style="margin-top:12px;padding:12px 14px;border-radius:12px;background:' + acc + '1f;font-size:14px;font-weight:800"><span>Net pay</span><span class="n">' + m(t.net) + '</span></div>'
      + empBlock + ytdBlk + notes + foot(acc));
  }

  const col = (title: string, list: { label: string; c: number; pct?: string }[], total: string, tc: number) =>
    '<div style="flex:1;min-width:0"><div style="border-bottom:1px solid #1b1f2e;padding-bottom:7px;font-size:8.5px;font-weight:700;letter-spacing:.8px">' + title + '</div>'
    + list.map((r) => '<div class="k" style="padding:8px 0;border-bottom:1px solid #eceef4"><span>' + esc(r.label) + (r.pct ? ' <span class="g" style="font-size:8.5px">' + esc(r.pct) + '%</span>' : '') + '</span><span class="n">' + m(r.c) + '</span></div>').join('')
    + '<div class="k" style="padding:9px 0;font-weight:800;font-size:11px"><span>' + total + '</span><span class="n">' + m(tc) + '</span></div></div>';
  return wrap(
    '<div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:12px;align-items:center;min-width:0;padding-right:14px">' + mark('#1b1f2e') + '<div><div style="font-size:15px;font-weight:800;line-height:18px">' + esc(p.name) + '</div>' + (p.reg ? '<div class="g">' + esc(p.reg) + '</div>' : '') + '</div></div><div style="text-align:right;flex-shrink:0"><div style="font-size:21px;font-weight:300;letter-spacing:3px;line-height:25px">PAYSLIP</div><div class="g">' + esc(periodText(s.month)) + '</div></div></div><div style="border-top:1px solid #1b1f2e;margin-top:12px"></div>' + (from ? '<div class="g" style="margin-top:8px">' + from + '</div>' : ''),
    '<div style="margin-top:14px"><div class="h" style="margin-bottom:4px">EMPLOYEE DETAILS</div><div style="columns:2;column-gap:28px">' + rows(pairs) + '</div></div>'
    + '<div style="display:flex;gap:28px;margin-top:18px;align-items:flex-start">' + col('EARNINGS', earn, 'Total earnings', t.gross) + col('DEDUCTIONS', ded, 'Total deductions', t.ded) + '</div>'
    + '<div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:4px;background:#f1f2f7;font-weight:800;font-size:14px"><span>NET PAY</span><span class="n">' + m(t.net) + '</span></div>'
    + empBlock + ytdBlk + notes + foot('#1b1f2e'));
}

/** The options one slip is printed with, taken from what is saved on the slip. */
export function optFor(s: PaySlip, p: BizProfile, pics: { logo?: string; sign?: string }, all: PaySlip[], accents: string[]): SlipOpt {
  return { design: designOf(s.design), accent: s.accent || accents[0], pics, useSign: !!s.useSign && !!pics.sign, useStamp: !!s.useStamp && stampReady(p.stamp), stampAt: s.stampAt, stampW: s.stampW, signAt: s.signAt, signW: s.signW, ytd: s.useYtd ? ytdOf(all, s) : undefined };
}
/** Many slips in one PDF, one slip on each page. */
export function renderSlips(list: PaySlip[], p: BizProfile, optOf: (s: PaySlip) => SlipOpt): string {
  const pages = list.map((s, i) => {
    const o = optOf(s); const full = renderSlip(s, p, { ...o, stampAt: undefined, signAt: undefined }); const m = /<body>([\s\S]*)<\/body>/.exec(full); const inner = m ? m[1] : '';
    const font = designOf(o.design) === 'table' ? 'font-family:' + SERIF + ';font-size:11.5px;' : '';
    return '<div style="' + font + (i < list.length - 1 ? 'break-after:page;page-break-after:always' : '') + '">' + inner + '</div>';
  });
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + '</style></head><body>' + pages.join('') + '</body></html>';
}
/** One page listing every pay slip of a month with the totals, for the accountant. */
export function renderSummary(month: string, list: PaySlip[], p: BizProfile): string {
  const cur = p.cur.trim(); const sum = monthSummary(list, month); const hasEmp = sum.emp > 0;
  const th = (t: string, r = true) => '<td' + (r ? ' class="r"' : '') + ' style="padding:8px 6px;border-bottom:1.5px solid #1b1f2e;font-size:8.5px;font-weight:700;letter-spacing:.7px">' + t + '</td>';
  const rows = sum.rows.map((r, i) => '<tr><td style="padding:7px 6px;border-bottom:1px solid #eceef4;color:#7a8196">' + (i + 1) + '</td><td style="padding:7px 6px;border-bottom:1px solid #eceef4"><b>' + esc(r.slip.empName) + '</b>' + (r.slip.position || r.slip.empId ? '<div class="g" style="font-size:9px">' + esc([r.slip.empId, r.slip.position].filter(Boolean).join('  •  ')) + '</div>' : '') + '</td>'
    + [r.gross, r.ded, r.net].concat(hasEmp ? [r.emp] : []).map((c, k) => '<td class="r n" style="padding:7px 6px;border-bottom:1px solid #eceef4' + (k === 2 ? ';font-weight:700' : '') + '">' + money(c, '') + '</td>').join('') + '</tr>').join('');
  const tot = '<tr><td></td><td style="padding:9px 6px;font-weight:800">TOTAL (' + sum.count + (sum.count === 1 ? ' person' : ' people') + ')</td>' + [sum.gross, sum.ded, sum.net].concat(hasEmp ? [sum.emp] : []).map((c) => '<td class="r n" style="padding:9px 6px;font-weight:800;border-top:1.5px solid #1b1f2e">' + money(c, '') + '</td>').join('') + '</tr>';
  const head = '<tr>' + th('NO.', false) + th('EMPLOYEE', false) + th('GROSS' + (cur ? ' (' + esc(cur) + ')' : '')) + th('DEDUCTIONS') + th('NET PAY') + (hasEmp ? th('EMPLOYER PART') : '') + '</tr>';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + 'thead{display:table-header-group}</style></head><body><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div style="font-size:15px;font-weight:800">' + esc(p.name) + '</div>' + (p.reg ? '<div class="g">' + esc(p.reg) + '</div>' : '') + '</div><div style="text-align:right"><div style="font-size:20px;font-weight:300;letter-spacing:.5px">Payroll summary</div><div class="g">' + esc(periodText(month)) + '</div></div></div><div style="height:2px;background:#1b1f2e;margin:12px 0 10px"></div>'
    + '<table><thead>' + head + '</thead><tbody>' + rows + tot + '</tbody></table>'
    + '<div style="margin-top:16px;font-size:8.5px;color:#7a8196;line-height:13px">Made from the pay slips kept on this phone. Every amount was typed by the person who made the slips. This is a list of those slips, not payroll software, and it works out no tax, EPF, SOCSO or EIS.<br>Confidential.</div></body></html>';
}
