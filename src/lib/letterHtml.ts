// Draws a letter as HTML for the PDF, in one of two recognised layouts.
//  'my'   : Malaysian surat rasmi (Bahasa Melayu). Sender address top left, line, Rujukan Kami, recipient on the left and Tarikh on the right
//           in line with the last address line, Tuan/Puan, bold capital tajuk, numbered paragraphs, Sekian terima kasih, Yang benar.
//  'intl' : international business letter in English, full block style: every line on the left margin, blank line between paragraphs.
import { BASE, esc } from './bizDocHtml';
import { closing, dateText, formatOf, isAnyone, salutation, subjectOf, textOf, type Letter } from './letter';

export type LetterOpt = { sign?: string; useSign: boolean; signAt?: { x: number; y: number }; signW?: number; stamp?: string; stampAt?: { x: number; y: number }; stampW?: number };
// The stamp sits on the first page, placed from the top left of the A4 sheet (the page margins are taken off).
const signImg = (o: LetterOpt) => { if (!(o.useSign && o.sign && o.signAt)) return ''; const f = (n: number) => Math.round(n * 1000) / 1000; return '<img src="' + o.sign + '" style="position:absolute;left:calc(' + f(o.signAt.x) + ' * 210mm - 14mm);top:calc(' + f(o.signAt.y) + ' * 297mm - 12mm);width:' + f(((o.signW || 22) / 100) * 210) + 'mm;height:auto">'; };
const stampImg = (o: LetterOpt) => {
  if (!o.stamp) return ''; const a = o.stampAt || { x: 0.62, y: 0.42 }; const w = o.stampW || 20; const f = (n: number) => Math.round(n * 1000) / 1000;
  return '<img src="' + o.stamp + '" style="position:absolute;left:calc(' + f(a.x) + ' * 210mm - 14mm);top:calc(' + f(a.y) + ' * 297mm - 12mm);width:' + f((w / 100) * 210) + 'mm;height:auto;opacity:.92">';
};
const nl = (s: string) => esc(s.trim()).replace(/\r?\n/g, '<br>');
const lines = (a: string[]) => a.map((x) => x.trim()).filter(Boolean).map((x) => nl(x)).join('<br>');

export function renderLetter(l: Letter, o: LetterOpt): string {
  const my = formatOf(l.format) === 'my';
  const sign = o.useSign && o.sign && !o.signAt ? '<img src="' + o.sign + '" style="height:56px;max-width:190px;object-fit:contain;display:block">' : '<div style="height:56px"></div>';
  const date = esc(dateText(l.date, my ? 'ms' : 'en'));
  const contact = [l.phone.trim(), l.email.trim()].filter(Boolean).join('  |  ');
  const from = lines([l.address]) + (contact ? (l.address.trim() ? '<br>' : '') + esc(contact) : '');
  const toLines = [l.toName, l.toTitle, l.toOrg, l.toAddr].map((x) => x.trim()).filter(Boolean);
  if (my && isAnyone(l)) toLines.push('Kepada Sesiapa Yang Berkenaan');
  const role = (l.f.myRole || '').trim() ? '<div style="font-size:12px">' + nl(l.f.myRole) + '</div>' : '';
  const idLine = l.idNo.trim() ? '<div style="font-size:12px">' + esc((my ? 'No. K/P atau Pasport: ' : 'IC / Passport No.: ') + l.idNo.trim()) + '</div>' : '';
  const attach = (l.encl.trim() ? '<div style="margin-top:16px;font-size:12px"><b>' + (my ? 'Lampiran:' : 'Enclosure:') + '</b> ' + esc(l.encl.trim()) + '</div>' : '')
    + (l.cc.trim() ? '<div style="margin-top:6px;font-size:12px"><b>' + (my ? 'Salinan kepada:' : 'cc:') + '</b> ' + esc(l.cc.trim()) + '</div>' : '');
  const paras = textOf(l);
  let html: string;
  if (my) {
    const to = toLines.map((x, i) => (i === toLines.length - 1 && toLines.length > 1 ? '<u>' + nl(x) + '</u>' : nl(x))).join('<br>');
    const body = paras.map((p, i) => '<div style="display:flex;gap:10px;margin:0 0 10px"><div style="width:20px;flex:none">' + (i + 1) + '.</div><div style="flex:1;text-align:justify">' + nl(p) + '</div></div>').join('');
    html = '<div style="font-size:12.5px;line-height:17px"><div style="font-weight:700;font-size:13.5px">' + esc(l.name.trim()) + '</div>' + (from ? '<div>' + from + '</div>' : '') + '</div>'
      + '<div style="border-top:1.5px solid #000;margin:8px 0 14px"></div>'
      + (l.ref.trim() ? '<div style="font-size:12.5px;margin-bottom:10px">Rujukan Kami : ' + esc(l.ref.trim()) + '</div>' : '')
      + '<div style="display:flex;justify-content:space-between;align-items:flex-end;font-size:12.5px;line-height:18px"><div>' + (to || '&nbsp;') + '</div><div style="white-space:nowrap;padding-left:14px">Tarikh : ' + date + '</div></div>'
      + '<div style="margin-top:16px;font-size:12.5px">' + esc(salutation(l)) + '</div>'
      + '<div style="margin:12px 0 14px;font-size:12.5px;font-weight:700;text-transform:uppercase">' + esc(subjectOf(l)) + '</div>'
      + '<div style="font-size:12.5px;line-height:19px">' + body + '</div>'
      + '<div style="margin-top:6px;font-size:12.5px">Sekian, terima kasih.</div>'
      + '<div style="margin-top:14px;font-size:12.5px;break-inside:avoid"><div>' + esc(closing(l)) + '</div>' + sign + '<div style="font-weight:700;text-transform:uppercase">' + esc(l.name.trim()) + '</div>' + role + idLine + '</div>'
      + attach;
  } else {
    const body = paras.map((p) => '<p style="margin:0 0 12px;text-align:left">' + nl(p) + '</p>').join('');
    html = '<div style="font-size:12.5px;line-height:18px"><div style="font-weight:700">' + esc(l.name.trim()) + '</div>' + (from ? '<div>' + from + '</div>' : '') + '</div>'
      + '<div style="margin-top:16px;font-size:12.5px">' + date + '</div>'
      + (l.ref.trim() ? '<div style="margin-top:6px;font-size:12.5px">Ref: ' + esc(l.ref.trim()) + '</div>' : '')
      + (toLines.length ? '<div style="margin-top:16px;font-size:12.5px;line-height:18px">' + toLines.map((x) => nl(x)).join('<br>') + '</div>' : '')
      + '<div style="margin-top:16px;font-size:12.5px">' + esc(salutation(l)) + '</div>'
      + '<div style="margin:12px 0 12px;font-size:12.5px;font-weight:700">' + esc(subjectOf(l)) + '</div>'
      + '<div style="font-size:12.5px;line-height:19px">' + body + '</div>'
      + '<div style="margin-top:10px;font-size:12.5px;break-inside:avoid"><div>' + esc(closing(l)) + '</div>' + sign + '<div style="font-weight:700">' + esc(l.name.trim()) + '</div>' + role + idLine + '</div>'
      + attach;
  }
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + 'body{font-family:\'Times New Roman\',Times,Georgia,serif;color:#000}</style></head><body><div style="min-height:262mm;position:relative">' + stampImg(o) + signImg(o) + html + '</div></body></html>';
}
