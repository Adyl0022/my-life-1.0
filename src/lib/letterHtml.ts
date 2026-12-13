// Draws a letter as HTML for the PDF, in one of two recognised layouts.
//  'my'   : Malaysian surat rasmi (Bahasa Melayu). Sender address top left, line, Rujukan Kami, recipient on the left and Tarikh on the right
//           in line with the last address line, Tuan/Puan, bold capital tajuk, numbered paragraphs, Sekian terima kasih, Yang benar.
//  'intl' : international business letter in English, full block style: every line on the left margin, blank line between paragraphs.
import { BASE, esc } from './bizDocHtml';
import { closing, dateText, formatOf, isAnyone, layoutOf, salutation, subjectOf, textOf, type Letter } from './letter';

export type LetterOpt = { sign?: string; useSign: boolean; signAt?: { x: number; y: number }; signW?: number; stamp?: string; stampAt?: { x: number; y: number }; stampW?: number };
// The stamp sits on the first page, placed from the top left of the A4 sheet (the page margins are taken off).
const signImg = (o: LetterOpt) => { if (!(o.useSign && o.sign && o.signAt)) return ''; const f = (n: number) => Math.round(n * 1000) / 1000; return '<img src="' + o.sign + '" style="position:absolute;left:calc(' + f(o.signAt.x) + ' * 210mm - 25.4mm);top:calc(' + f(o.signAt.y) + ' * 297mm - 25.4mm);width:' + f(((o.signW || 22) / 100) * 210) + 'mm;height:auto">'; };
const stampImg = (o: LetterOpt) => {
  if (!o.stamp) return ''; const a = o.stampAt || { x: 0.62, y: 0.42 }; const w = o.stampW || 20; const f = (n: number) => Math.round(n * 1000) / 1000;
  return '<img src="' + o.stamp + '" style="position:absolute;left:calc(' + f(a.x) + ' * 210mm - 25.4mm);top:calc(' + f(a.y) + ' * 297mm - 25.4mm);width:' + f((w / 100) * 210) + 'mm;height:auto;opacity:.92">';
};
const nl = (s: string) => esc(s.trim()).replace(/\r?\n/g, '<br>');
const lines = (a: string[]) => a.map((x) => x.trim()).filter(Boolean).map((x) => nl(x)).join('<br>');

type Parts = { from: string; date: string; toLines: string[]; sign: string; role: string; idLine: string; attach: string; paras: string[] };
/** Block and Semi-block, in either language. Block keeps every line on the left. Semi-block puts the sender, the date and the closing on the right half and indents each paragraph. */
function plainLetter(l: Letter, o: LetterOpt, my: boolean, semi: boolean, p: Parts): string {
  const right = semi ? 'margin-left:50%;' : '';
  // Bahasa Melayu Semi-block is the usual surat rasmi: only the sender and the date sit on the right; the rest, including the closing, is on the left.
  const mySemi = my && semi; const endRight = mySemi ? '' : right;
  const body = p.paras.map((t) => '<p style="margin:0 0 15px;' + (mySemi ? 'text-align:justify' : semi ? 'text-align:justify;text-indent:12mm' : 'text-align:left') + '">' + nl(t) + '</p>').join('');
  const sender = '<div style="font-size:16px;line-height:23px;' + right + '"><div style="font-weight:700">' + esc(l.name.trim()) + '</div>' + (p.from ? '<div>' + p.from + '</div>' : '') + '</div>';
  return sender
    + '<div style="margin-top:22px;font-size:16px;' + right + '">' + (my ? 'Tarikh : ' : '') + p.date + '</div>'
    + (l.ref.trim() ? '<div style="margin-top:8px;font-size:16px">' + (my ? 'Rujukan Kami : ' : 'Ref: ') + esc(l.ref.trim()) + '</div>' : '')
    + (p.toLines.length ? '<div style="margin-top:22px;font-size:16px;line-height:23px">' + p.toLines.map((x) => nl(x)).join('<br>') + '</div>' : '')
    + '<div style="margin-top:22px;font-size:16px">' + esc(salutation(l)) + '</div>'
    + '<div style="margin:16px 0 16px;font-size:16px;font-weight:700' + (my ? ';text-transform:uppercase' : '') + (mySemi ? ';text-decoration:underline' : '') + '">' + esc(subjectOf(l)) + '</div>'
    + '<div style="font-size:16px;line-height:24px">' + body + '</div>'
    + (my ? '<div style="margin-top:8px;font-size:16px">Sekian, terima kasih.</div>' : '')
    + '<div style="margin-top:' + (my ? 14 : 24) + 'px;font-size:16px;line-height:22px;break-inside:avoid;' + endRight + '"><div>' + esc(closing(l)) + '</div>' + p.sign + '<div style="font-weight:700' + (my ? ';text-transform:uppercase' : '') + '">' + esc(l.name.trim()) + '</div>' + p.role + p.idLine + '</div>'
    + p.attach;
}

export function renderLetter(l: Letter, o: LetterOpt): string {
  const my = formatOf(l.format) === 'my';
  // When the person uses their own signature, a short line sits under it (about 55 mm, never the whole width). Without a signature there is just room to sign by hand.
  const signLine = (inner: string) => '<div style="width:55mm;border-bottom:1px solid #000;margin-bottom:4px">' + inner + '</div>';
  const sign = o.useSign && o.sign ? signLine(o.signAt ? '<div style="height:60px"></div>' : '<img src="' + o.sign + '" style="height:60px;max-width:190px;object-fit:contain;display:block">') : '<div style="height:60px"></div>';
  const date = esc(dateText(l.date, my ? 'ms' : 'en'));
  const contact = [l.phone.trim(), l.email.trim()].filter(Boolean).join('  |  ');
  const from = lines([l.address]) + (contact ? (l.address.trim() ? '<br>' : '') + esc(contact) : '');
  const toLines = [l.toName, l.toTitle, l.toOrg, l.toAddr].map((x) => x.trim()).filter(Boolean);
  if (my && isAnyone(l)) toLines.push('Kepada Sesiapa Yang Berkenaan');
  const role = (l.f.myRole || '').trim() ? '<div style="font-size:15px;line-height:21px">' + nl(l.f.myRole) + '</div>' : '';
  const idLine = l.idNo.trim() ? '<div style="font-size:15px;line-height:21px;margin-top:2px">' + esc((my ? 'No. K/P atau Pasport: ' : 'IC / Passport No.: ') + l.idNo.trim()) + '</div>' : '';
  const attach = (l.encl.trim() ? '<div style="margin-top:22px;font-size:15px"><b>' + (my ? 'Lampiran:' : 'Enclosure:') + '</b> ' + esc(l.encl.trim()) + '</div>' : '')
    + (l.cc.trim() ? '<div style="margin-top:8px;font-size:15px"><b>' + (my ? 'Salinan kepada:' : 'cc:') + '</b> ' + esc(l.cc.trim()) + '</div>' : '');
  const paras = textOf(l);
  const lay = layoutOf(l.layout); let html: string;
  if (lay === 'std') {
    const to = toLines.map((x, i) => (i === toLines.length - 1 && toLines.length > 1 ? '<u>' + nl(x) + '</u>' : nl(x))).join('<br>');
    const body = paras.map((p, i) => '<div style="display:flex;gap:10px;margin:0 0 14px"><div style="width:20px;flex:none">' + (i + 1) + '.</div><div style="flex:1;text-align:justify">' + nl(p) + '</div></div>').join('');
    html = '<div style="font-size:16px;line-height:22px"><div style="font-weight:700;font-size:17px">' + esc(l.name.trim()) + '</div>' + (from ? '<div>' + from + '</div>' : '') + '</div>'
      + '<div style="border-top:1.5px solid #000;margin:10px 0 20px"></div>'
      + (l.ref.trim() ? '<div style="font-size:16px;margin-bottom:14px">' + (my ? 'Rujukan Kami : ' : 'Our ref: ') + esc(l.ref.trim()) + '</div>' : '')
      + '<div style="display:flex;justify-content:space-between;align-items:flex-end;font-size:16px;line-height:23px"><div>' + (to || '&nbsp;') + '</div><div style="white-space:nowrap;padding-left:14px">' + (my ? 'Tarikh : ' : 'Date: ') + date + '</div></div>'
      + '<div style="margin-top:22px;font-size:16px">' + esc(salutation(l)) + '</div>'
      + '<div style="margin:16px 0 18px;font-size:16px;font-weight:700;text-transform:uppercase;text-decoration:underline">' + esc(subjectOf(l)) + '</div>'
      + '<div style="font-size:16px;line-height:24px">' + body + '</div>'
      + (my ? '<div style="margin-top:8px;font-size:16px">Sekian, terima kasih.</div>' : '')
      + '<div style="margin-top:' + (my ? 20 : 24) + 'px;font-size:16px;line-height:22px;break-inside:avoid"><div>' + esc(closing(l)) + '</div>' + sign + '<div style="font-weight:700;text-transform:uppercase">' + esc(l.name.trim()) + '</div>' + role + idLine + '</div>'
      + attach;
  } else {
    html = plainLetter(l, o, my, lay === 'semi', { from, date, toLines, sign, role, idLine, attach, paras });
  }
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + '@page{size:A4;margin:25.4mm}@media screen{body{padding:25.4mm}}body{line-height:23px;font-family:\'Times New Roman\',Times,Georgia,serif;color:#000}</style></head><body><div style="min-height:244mm;position:relative">' + stampImg(o) + signImg(o) + html + '</div></body></html>';
}
