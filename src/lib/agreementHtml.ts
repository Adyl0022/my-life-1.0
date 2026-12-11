// Draws an agreement as HTML for the PDF: title, the two people, numbered clauses, two signature blocks and two witness lines.
import { BASE, esc } from './bizDocHtml';
import { clauseHead, clausesOf, closingOf, introOf, labels, fmtOf, type Agreement, type Party } from './agreement';

const nl = (s: string) => esc(s.trim()).replace(/\r?\n/g, '<br>');
const partyHtml = (p: Party, role: string, n: number, ms: boolean) => {
  const bits = [p.idNo.trim() ? (ms ? 'No. K/P / Pasport: ' : 'IC / passport no.: ') + nl(p.idNo) : '', p.address.trim() ? (ms ? 'beralamat di ' : 'of ') + nl(p.address) : '', p.phone.trim() ? (ms ? 'No. telefon: ' : 'Phone: ') + nl(p.phone) : ''].filter(Boolean);
  return '<div style="margin:3mm 0 0 0;display:flex"><div style="width:9mm;flex:none">(' + n + ')</div><div style="flex:1;min-width:0"><div><b>' + nl(p.name.toUpperCase()) + '</b>' + (bits.length ? ', ' + bits.join(', ') : '') + ' (' + '"' + '<b>' + esc(role) + '</b>").</div></div></div>';
};
const sigBox = (role: string, name: string, p: Party, ms: boolean) => '<div style="flex:1;padding-right:8mm"><div style="height:20mm"></div><div style="width:58mm;height:0.3mm;background:#000"></div><div style="margin-top:2mm"><b>' + esc(role) + '</b></div><div>' + nl(name.toUpperCase()) + '</div>' + (p.idNo.trim() ? '<div class="g">' + (ms ? 'No. K/P: ' : 'IC no.: ') + nl(p.idNo) + '</div>' : '') + '<div class="g" style="margin-top:1mm">' + (ms ? 'Tarikh: ' : 'Date: ') + '__________________</div></div>';
const witBox = (n: number, name: string, ms: boolean) => '<div style="flex:1;padding-right:8mm"><div style="height:16mm"></div><div style="width:58mm;height:0.3mm;background:#000"></div><div style="margin-top:2mm">' + (ms ? 'Saksi ' : 'Witness ') + n + (name.trim() ? ': ' + nl(name.toUpperCase()) : '') + '</div><div class="g">' + (name.trim() ? (ms ? 'No. K/P: ' : 'IC no.: ') : (ms ? 'Nama / No. K/P: ' : 'Name / IC no.: ')) + '______________' + '</div></div>';

export function renderAgreement(a: Agreement): string {
  const ms = fmtOf(a.format) === 'my'; const L = labels(a); const cl = clausesOf(a);
  const head = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + BASE + '.cl{display:flex;margin-top:3.2mm}.cl>div:first-child{width:9mm;flex-shrink:0}</style></head><body><div style="font-size:12px;line-height:19px;min-height:262mm">';
  return head
    + '<div style="text-align:center;font-size:19px;font-weight:800;letter-spacing:.6px;margin-top:4mm">' + esc(L.title) + '</div>'
    + '<div style="margin-top:8mm">' + esc(introOf(a)) + '</div>'
    + partyHtml(a.a, L.a, 1, ms) + partyHtml(a.b, L.b, 2, ms)
    + '<div style="margin-top:6mm;font-weight:700">' + esc(clauseHead(a)) + '</div>'
    + cl.map((c, i) => '<div class="cl"><div>' + (i + 1) + '.</div><div>' + nl(c) + '</div></div>').join('')
    + '<div style="margin-top:7mm;break-inside:avoid">' + esc(closingOf(a))
    + '<div style="display:flex;margin-top:6mm">' + sigBox(L.a, a.a.name, a.a, ms) + sigBox(L.b, a.b.name, a.b, ms) + '</div>'
    + '<div style="margin-top:8mm;font-weight:700">' + (ms ? 'Disaksikan oleh:' : 'Witnessed by:') + '</div>'
    + '<div style="display:flex;margin-top:2mm">' + witBox(1, a.wit1, ms) + witBox(2, a.wit2, ms) + '</div></div>'
    + '</div></body></html>';
}
