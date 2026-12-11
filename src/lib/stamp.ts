// A company stamp drawn as SVG, in the four styles real offices use. The same drawing is shown in the app, printed on documents and shared as a picture.
//  round  : company seal. Name round the top edge, registration number round the bottom, "COMMON SEAL" (or a star) in the centre, double rings.
//  rect   : business stamp. Name, registration number, address and phone in a double frame (the everyday rubber stamp).
//  sign   : signature chop. "For and on behalf of" the company, a free space to sign, then "Authorised signature".
//  status : status stamp. A tilted box with PAID, APPROVED and so on, the company name above and a date line below.
export type StampShape = 'round' | 'rect' | 'sign' | 'status';
export type StampDef = { shape: StampShape; color: string; top: string; mid: string; bottom: string };
export const STAMP_SHAPES: { k: StampShape; n: string }[] = [{ k: 'round', n: 'Seal' }, { k: 'rect', n: 'Business' }, { k: 'sign', n: 'Signature' }, { k: 'status', n: 'Status' }];
export const STAMP_COLORS = ['#1d3fbf', '#c62828', '#1b1f2e', '#6a1b9a', '#1b7a4b'];
export const EMPTY_STAMP: StampDef = { shape: 'round', color: STAMP_COLORS[0], top: '', mid: '', bottom: '' };
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = (c: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : STAMP_COLORS[0]);
const SH: StampShape[] = ['round', 'rect', 'sign', 'status'];
export const stampReady = (d: StampDef | undefined | null): d is StampDef => !!d && !!(d.top.trim() || d.mid.trim() || d.bottom.trim());
export function mergeStamp(d: any): StampDef { const x = d && typeof d === 'object' ? d : {}; return { shape: SH.includes(x.shape) ? x.shape : 'round', color: col(String(x.color || '')), top: String(x.top || '').slice(0, 40), mid: String(x.mid || '').slice(0, 120), bottom: String(x.bottom || '').slice(0, 60) }; }
const fit = (len: number, room: number, max: number, min = 7) => Math.max(min, Math.min(max, room / Math.max(1, len * 0.62)));
/** Font size that keeps the whole line inside `room`, using each letter's own width (capitals, so it never comes out too wide). */
const fitT = (text: string, room: number, max: number, min = 4, ls = 0) => { const a = Array.from(text); const em = a.reduce((n, ch) => n + cw(ch), 0); return Math.max(min, Math.min(max, (room - ls * Math.max(0, a.length - 1)) / Math.max(0.1, em))); };
const lines = (s: string, n: number) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, n);
const FF = 'font-family="Helvetica,Arial,sans-serif"';
const star = (cx: number, cy: number, r: number, c: string) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.4 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); } return '<path d="' + p + 'Z" fill="' + c + '"/>'; };
const rows = (d: StampDef) => { const top = d.top.trim().toUpperCase(); return { top, mid: lines(d.mid, d.shape === 'rect' ? 3 : d.shape === 'round' ? 2 : 1), bot: d.bottom.trim() }; };
// How wide each capital letter is, as part of the font size (Helvetica bold). It is only used to space the letters round the seal.
const CW: Record<string, number> = { A: .72, B: .72, C: .72, D: .72, E: .67, F: .61, G: .78, H: .72, I: .28, J: .56, K: .72, L: .61, M: .83, N: .72, O: .78, P: .67, Q: .78, R: .72, S: .67, T: .61, U: .72, V: .67, W: .94, X: .67, Y: .67, Z: .61, ' ': .28, '-': .33, '.': .28, ',': .28, '/': .28, '(': .33, ')': .33, '&': .72 };
const cw = (ch: string) => CW[ch.toUpperCase()] ?? (/[0-9]/.test(ch) ? 0.56 : 0.62);
/** Text round the edge of the round seal: the top half reads left to right over the top, the bottom half reads left to right along the bottom. */
function arcText(text: string, where: 'top' | 'bottom', c: string): string {
  const chars = Array.from(text); const R = where === 'top' ? 68 : 80; const mid = where === 'top' ? 74 : 74; // letters sit in the band between the two rings
  const room = 146 * Math.PI / 180 * mid;                    // the half circle, leaving space for the two stars at the sides
  const ls = 0.08; const em = chars.reduce((n, ch) => n + cw(ch) + ls, 0) - ls;
  const fs = Math.max(5.5, Math.min(where === 'top' ? 16.5 : 13.5, room / Math.max(0.1, em)));
  const span = (em * fs) / mid;                               // radians used by the whole line
  let acc = 0; let out = '';
  chars.forEach((ch) => {
    const w = (cw(ch) + ls) * fs; const centre = (acc + (cw(ch) * fs) / 2) / mid - span / 2; acc += w; if (ch === ' ') return;
    const deg = (centre * 180) / Math.PI;                    // from the middle of the half, to the right is positive
    const a = where === 'top' ? deg : -deg;
    const y = where === 'top' ? 100 - R : 100 + R;
    out += '<text x="100" y="' + y.toFixed(2) + '" text-anchor="middle" ' + FF + ' font-weight="' + (where === 'top' ? 800 : 700) + '" font-size="' + fs.toFixed(1) + '" fill="' + c + '" transform="rotate(' + a.toFixed(2) + ' 100 100)">' + esc(ch) + '</text>';
  });
  return out;
}
/** The drawing's own width and height (its shape), so a screen or a page can leave the right room for it. */
export function stampDims(d: StampDef): { w: number; h: number } {
  const r = rows(d);
  if (d.shape === 'rect') { const n = (r.top ? 1 : 0); return { w: 260, h: 32 + (r.top ? 30 : 0) + r.mid.length * 21 + (r.bot ? 21 : 0) + (n || r.mid.length || r.bot ? 0 : 40) }; }
  if (d.shape === 'sign') return { w: 260, h: 132 };
  if (d.shape === 'status') return { w: 260, h: 130 };
  return { w: 200, h: 200 };
}
/** SVG text for the stamp with a see-through background. `px` is its width. */
export function stampSvg(d: StampDef, px = 200): string {
  const c = col(d.color); const r = rows(d); const { w, h } = stampDims(d); const head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + px + '" height="' + Math.round((px * h) / w) + '">';
  if (d.shape === 'rect') {
    let y = 14; let t = '';
    if (r.top) { y += 22; t += '<text x="130" y="' + y + '" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fitT(r.top, 226, 21, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>'; y += 8; }
    r.mid.forEach((l) => { y += 21; t += '<text x="130" y="' + (y - 5) + '" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fitT(l, 226, 13.5, 4).toFixed(1) + '" fill="' + c + '">' + esc(l) + '</text>'; });
    if (r.bot) { y += 21; t += '<text x="130" y="' + (y - 5) + '" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fitT(r.bot, 226, 13.5, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.bot) + '</text>'; }
    return head + '<rect x="3" y="3" width="254" height="' + (h - 6) + '" rx="9" fill="none" stroke="' + c + '" stroke-width="3.6"/><rect x="9" y="9" width="242" height="' + (h - 18) + '" rx="5" fill="none" stroke="' + c + '" stroke-width="1.3"/>' + t + '</svg>';
  }
  if (d.shape === 'sign') {
    const lab = (r.bot || 'AUTHORISED SIGNATURE').toUpperCase();
    return head + '<rect x="3" y="3" width="254" height="126" rx="7" fill="none" stroke="' + c + '" stroke-width="2.4"/>'
      + '<text x="130" y="24" text-anchor="middle" ' + FF + ' font-weight="600" font-size="10.5" letter-spacing="1.2" fill="' + c + '">FOR AND ON BEHALF OF</text>'
      + (r.top ? '<text x="130" y="46" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fitT(r.top, 232, 17, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>' : '')
      + (r.mid[0] ? '<text x="130" y="61" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fitT(r.mid[0], 232, 11, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.mid[0]) + '</text>' : '')
      + '<line x1="22" y1="100" x2="238" y2="100" stroke="' + c + '" stroke-width="1.3"/>'
      + '<text x="130" y="117" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fitT(lab, 232, 10.5, 4, 1).toFixed(1) + '" letter-spacing="1" fill="' + c + '">' + esc(lab) + '</text></svg>';
  }
  if (d.shape === 'status') {
    const big = (r.mid[0] || '').toUpperCase();
    return head + '<g transform="rotate(-7 130 65)"><rect x="20" y="20" width="220" height="90" rx="9" fill="none" stroke="' + c + '" stroke-width="4.2"/><rect x="27" y="27" width="206" height="76" rx="5" fill="none" stroke="' + c + '" stroke-width="1.3"/>'
      + (r.top ? '<text x="130" y="44" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fitT(r.top, 190, 11.5, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>' : '')
      + (big ? '<text x="130" y="' + (r.top || r.bot ? 78 : 76) + '" text-anchor="middle" ' + FF + ' font-weight="900" font-size="' + fitT(big, 188, 36, 6, 2).toFixed(1) + '" letter-spacing="2" fill="' + c + '">' + esc(big) + '</text>' : '')
      + (r.bot ? '<text x="130" y="97" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fitT(r.bot, 190, 11.5, 4).toFixed(1) + '" fill="' + c + '">' + esc(r.bot) + '</text>' : '') + '</g></svg>';
  }
  // The words round the edge are placed one letter at a time, each turned to follow the circle and kept in the middle of its half. This does not depend on the
  // viewer supporting text on a path, so the seal looks the same on screen, in the PDF and as a picture.
  const arcTop = r.top ? arcText(r.top, 'top', c) : '';
  const bt = r.bot.toUpperCase(); const arcBot = bt ? arcText(bt, 'bottom', c) : '';
  const sep = star(19, 100, 5.5, c) + star(181, 100, 5.5, c);
  const mids = r.mid.length === 1 && r.mid[0].length > 9 && r.mid[0].includes(' ') ? (() => { const w = r.mid[0].split(' '); const k = Math.ceil(w.length / 2); return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; })() : r.mid;
  const t = mids.length ? mids.map((l, i) => '<text x="100" y="' + (mids.length === 1 ? 106 : 95 + i * 20) + '" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fitT(l.toUpperCase(), 80, mids.length === 1 ? 18 : 17, 4).toFixed(1) + '" fill="' + c + '">' + esc(l.toUpperCase()) + '</text>').join('') : star(100, 101, 26, c);
  return head + '<circle cx="100" cy="100" r="96" fill="none" stroke="' + c + '" stroke-width="4.5"/><circle cx="100" cy="100" r="89" fill="none" stroke="' + c + '" stroke-width="1.4"/><circle cx="100" cy="100" r="55" fill="none" stroke="' + c + '" stroke-width="1.4"/><circle cx="100" cy="100" r="51" fill="none" stroke="' + c + '" stroke-width="3"/>' + arcTop + arcBot + (r.top && bt ? sep : '') + t + '</svg>';
}
export const stampUri = (d: StampDef, px = 200) => 'data:image/svg+xml;utf8,' + encodeURIComponent(stampSvg(d, px));
