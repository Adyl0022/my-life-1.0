// A QR code placed on a page ready to print or share: a poster, a framed card or just the code with a line under it.
// Drawn as HTML (the app turns it into a PDF and a picture on the phone). Nothing is saved or sent anywhere.
// Design rules followed (from common QR printing advice): dark code on a plain white square, a clear margin of 4 squares around it
// (the code's own white border), a short line telling people what to do ("Scan me"), the code large enough to scan from a distance.
import { qrMatrix, qrPath } from './qr';

export type QrDesign = 'poster' | 'card' | 'simple';
export const QR_DESIGNS: { k: QrDesign; n: string; sub: string }[] = [
  { k: 'poster', n: 'Poster', sub: 'Big title, big code' },
  { k: 'card', n: 'Card', sub: 'Framed, half page' },
  { k: 'simple', n: 'Simple', sub: 'Just the code' },
];
export const QR_ACCENTS = ['#4f46e5', '#0f9d8a', '#e0662b', '#c2185b', '#1f6feb', '#2f2f3a'];
export const QR_CODE_COLORS = ['#111111', '#1d3fbf', '#1b7a4b', '#6a1b9a'];
export const QR_SIZES: { w: number; n: string }[] = [{ w: 28, n: 'Small' }, { w: 40, n: 'Medium' }, { w: 55, n: 'Large' }];

export type QrCard = { design: QrDesign; title: string; line: string; cta: string; note: string; accent: string; code: string; size: number };
export const EMPTY_CARD: QrCard = { design: 'poster', title: '', line: '', cta: 'Scan me', note: '', accent: QR_ACCENTS[0], code: QR_CODE_COLORS[0], size: 40 };

export const esc = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nl = (s: string) => esc(s).replace(/\r?\n/g, '<br>');
const safe = (c: string, d: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : d);
export const sizeOf = (w: number) => (QR_SIZES.some((x) => x.w === w) ? w : 40);

/** The code itself as an SVG (white square, quiet border included), width in mm. Empty when the text is empty or too long. */
export function qrSvg(text: string, color: string, mm: number): string {
  const m = text ? qrMatrix(text) : null; if (!m) return '';
  const p = qrPath(m);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + p.size + ' ' + p.size + '" width="' + mm + 'mm" height="' + mm + 'mm" shape-rendering="crispEdges" style="display:block;background:#fff"><rect width="' + p.size + '" height="' + p.size + '" fill="#fff"/><path d="' + p.d + '" fill="' + safe(color, '#111111') + '"/></svg>';
}

const CSS = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}body{font-family:Helvetica,Arial,sans-serif;color:#1b1f2e}.pg{width:210mm;height:296mm;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center}';

/** The whole page. `text` is what the code holds. */
export function renderQrCard(c: QrCard, text: string): string {
  const acc = safe(c.accent, QR_ACCENTS[0]); const mm = sizeOf(c.size); const title = c.title.trim(); const line = c.line.trim(); const cta = c.cta.trim(); const note = c.note.trim();
  const head = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + CSS + '</style></head><body><div class="pg">';
  const pill = (big: boolean) => (cta ? '<div style="margin-top:' + (big ? 9 : 5) + 'mm;background:' + acc + ';color:#fff;font-weight:800;font-size:' + (big ? 26 : 17) + 'px;padding:' + (big ? '3.2mm 10mm' : '2.2mm 7mm') + ';border-radius:99px;text-align:center">' + nl(cta) + '</div>' : '');
  const foot = (top: string) => (note ? '<div style="' + top + 'font-size:13px;line-height:19px;color:#4a5068;text-align:center;max-width:150mm;padding:0 10mm">' + nl(note) + '</div>' : '');
  // A long title, line or note takes room, so the code and the gaps get a little smaller and nothing runs off the page.
  const crowd = (title.length > 40 ? 1 : 0) + (title.length > 70 ? 1 : 0) + (line.length > 80 ? 1 : 0) + (note.length > 60 ? 1 : 0);
  const tpx = title.length > 70 ? 32 : title.length > 40 ? 38 : 46;
  let body = '';
  if (c.design === 'poster') {
    const big = mm * 1.9; // the poster code is drawn larger than the card one
    body = '<div style="width:100%;height:14mm;background:' + acc + '"></div>'
      + (title ? '<div style="margin-top:' + (crowd ? 12 : 20) + 'mm;padding:0 16mm;font-size:' + tpx + 'px;line-height:' + (tpx + 6) + 'px;font-weight:900;color:' + acc + ';text-align:center">' + nl(title) + '</div>' : '<div style="margin-top:30mm"></div>')
      + (line ? '<div style="margin-top:6mm;padding:0 20mm;font-size:19px;line-height:27px;color:#3a4056;text-align:center">' + nl(line) + '</div>' : '')
      + '<div style="margin-top:' + (title || line ? (crowd ? 9 : 16) : 6) + 'mm;border:2.4mm solid ' + acc + ';border-radius:8mm;padding:3mm;background:#fff">' + qrSvg(text, c.code, Math.min(130 - crowd * 14, Math.round(big + 36 - crowd * 10))) + '</div>'
      + pill(true) + foot('margin-top:' + (crowd ? 7 : 12) + 'mm;');
  } else if (c.design === 'card') {
    body = '<div style="margin-top:18mm;width:150mm;border:1.2mm solid ' + acc + ';border-radius:10mm;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-bottom:10mm">'
      + '<div style="width:100%;height:12mm;background:' + acc + '"></div>'
      + (title ? '<div style="margin-top:9mm;padding:0 10mm;font-size:30px;line-height:35px;font-weight:900;color:' + acc + ';text-align:center">' + nl(title) + '</div>' : '')
      + (line ? '<div style="margin-top:4mm;padding:0 12mm;font-size:15px;line-height:22px;color:#3a4056;text-align:center">' + nl(line) + '</div>' : '')
      + '<div style="margin-top:' + (title || line ? 8 : 12) + 'mm">' + qrSvg(text, c.code, Math.min(115, Math.round(mm * 1.5 + 30))) + '</div>'
      + pill(false) + foot('margin-top:7mm;') + '</div>';
  } else {
    body = '<div style="margin-top:22mm;display:flex;flex-direction:column;align-items:center">'
      + (title ? '<div style="margin-bottom:6mm;font-size:24px;line-height:30px;font-weight:800;color:#1b1f2e;text-align:center;max-width:150mm">' + nl(title) + '</div>' : '')
      + qrSvg(text, c.code, mm + 24)
      + (cta ? '<div style="margin-top:5mm;font-size:20px;font-weight:800;color:' + acc + ';text-align:center">' + nl(cta) + '</div>' : '')
      + (line ? '<div style="margin-top:3mm;font-size:14px;line-height:20px;color:#3a4056;text-align:center;max-width:150mm">' + nl(line) + '</div>' : '')
      + foot('margin-top:5mm;') + '</div>';
  }
  return head + body + '</div></body></html>';
}

/** Words that tell the person what is wrong before they print it. Empty means fine. */
export function qrIssues(text: string, c: QrCard): string[] {
  const out: string[] = [];
  if (!text) out.push('Fill in the code first.');
  else if (!qrMatrix(text)) out.push('This is too long for one QR code. Make it shorter.');
  if (c.title.length > 80) out.push('The title is long. A short title is easier to read from far.');
  return out;
}

/** The file name, named after the module. */
export const qrFileName = (ext: string) => 'QR-code-my-life-export' + ext;
