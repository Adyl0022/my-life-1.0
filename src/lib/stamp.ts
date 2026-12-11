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
const lines = (s: string, n: number) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, n);
const FF = 'font-family="Helvetica,Arial,sans-serif"';
const star = (cx: number, cy: number, r: number, c: string) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.4 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); } return '<path d="' + p + 'Z" fill="' + c + '"/>'; };
const rows = (d: StampDef) => { const top = d.top.trim().toUpperCase(); return { top, mid: lines(d.mid, d.shape === 'rect' ? 3 : d.shape === 'round' ? 2 : 1), bot: d.bottom.trim() }; };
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
    if (r.top) { y += 22; t += '<text x="130" y="' + y + '" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fit(r.top.length, 226, 21, 9).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>'; y += 8; }
    r.mid.forEach((l) => { y += 21; t += '<text x="130" y="' + (y - 5) + '" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fit(l.length, 226, 13.5, 7.5).toFixed(1) + '" fill="' + c + '">' + esc(l) + '</text>'; });
    if (r.bot) { y += 21; t += '<text x="130" y="' + (y - 5) + '" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fit(r.bot.length, 226, 13.5, 7.5).toFixed(1) + '" fill="' + c + '">' + esc(r.bot) + '</text>'; }
    return head + '<rect x="3" y="3" width="254" height="' + (h - 6) + '" rx="9" fill="none" stroke="' + c + '" stroke-width="3.6"/><rect x="9" y="9" width="242" height="' + (h - 18) + '" rx="5" fill="none" stroke="' + c + '" stroke-width="1.3"/>' + t + '</svg>';
  }
  if (d.shape === 'sign') {
    const lab = (r.bot || 'AUTHORISED SIGNATURE').toUpperCase();
    return head + '<rect x="3" y="3" width="254" height="126" rx="7" fill="none" stroke="' + c + '" stroke-width="2.4"/>'
      + '<text x="130" y="24" text-anchor="middle" ' + FF + ' font-weight="600" font-size="10.5" letter-spacing="1.2" fill="' + c + '">FOR AND ON BEHALF OF</text>'
      + (r.top ? '<text x="130" y="46" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fit(r.top.length, 232, 17, 8).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>' : '')
      + (r.mid[0] ? '<text x="130" y="61" text-anchor="middle" ' + FF + ' font-weight="600" font-size="' + fit(r.mid[0].length, 232, 11, 7).toFixed(1) + '" fill="' + c + '">' + esc(r.mid[0]) + '</text>' : '')
      + '<line x1="22" y1="100" x2="238" y2="100" stroke="' + c + '" stroke-width="1.3"/>'
      + '<text x="130" y="117" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fit(lab.length, 232, 10.5, 7).toFixed(1) + '" letter-spacing="1" fill="' + c + '">' + esc(lab) + '</text></svg>';
  }
  if (d.shape === 'status') {
    const big = (r.mid[0] || '').toUpperCase();
    return head + '<g transform="rotate(-7 130 65)"><rect x="20" y="20" width="220" height="90" rx="9" fill="none" stroke="' + c + '" stroke-width="4.2"/><rect x="27" y="27" width="206" height="76" rx="5" fill="none" stroke="' + c + '" stroke-width="1.3"/>'
      + (r.top ? '<text x="130" y="44" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fit(r.top.length, 190, 11.5, 7).toFixed(1) + '" fill="' + c + '">' + esc(r.top) + '</text>' : '')
      + (big ? '<text x="130" y="' + (r.top || r.bot ? 78 : 76) + '" text-anchor="middle" ' + FF + ' font-weight="900" font-size="' + fit(big.length, 188, 36, 14).toFixed(1) + '" letter-spacing="2" fill="' + c + '">' + esc(big) + '</text>' : '')
      + (r.bot ? '<text x="130" y="97" text-anchor="middle" ' + FF + ' font-weight="700" font-size="' + fit(r.bot.length, 190, 11.5, 7).toFixed(1) + '" fill="' + c + '">' + esc(r.bot) + '</text>' : '') + '</g></svg>';
  }
  const arcTop = r.top ? '<path id="st" d="M 30 100 A 70 70 0 0 1 170 100" fill="none"/><text ' + FF + ' font-weight="800" font-size="' + fit(r.top.length, 190, 16.5).toFixed(1) + '" fill="' + c + '" letter-spacing="1"><textPath href="#st" startOffset="50%" text-anchor="middle">' + esc(r.top) + '</textPath></text>' : '';
  const bt = r.bot.toUpperCase(); const arcBot = bt ? '<path id="sb" d="M 22 100 A 78 78 0 0 0 178 100" fill="none"/><text ' + FF + ' font-weight="700" font-size="' + fit(bt.length, 205, 13.5).toFixed(1) + '" fill="' + c + '" letter-spacing="1"><textPath href="#sb" startOffset="50%" text-anchor="middle">' + esc(bt) + '</textPath></text>' : '';
  const sep = star(19, 100, 5.5, c) + star(181, 100, 5.5, c);
  const mids = r.mid.length === 1 && r.mid[0].length > 9 && r.mid[0].includes(' ') ? (() => { const w = r.mid[0].split(' '); const k = Math.ceil(w.length / 2); return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; })() : r.mid;
  const t = mids.length ? mids.map((l, i) => '<text x="100" y="' + (mids.length === 1 ? 106 : 95 + i * 20) + '" text-anchor="middle" ' + FF + ' font-weight="800" font-size="' + fit(l.length, 84, mids.length === 1 ? 18 : 17, 8).toFixed(1) + '" fill="' + c + '">' + esc(l.toUpperCase()) + '</text>').join('') : star(100, 101, 26, c);
  return head + '<circle cx="100" cy="100" r="96" fill="none" stroke="' + c + '" stroke-width="4.5"/><circle cx="100" cy="100" r="89" fill="none" stroke="' + c + '" stroke-width="1.4"/><circle cx="100" cy="100" r="55" fill="none" stroke="' + c + '" stroke-width="1.4"/><circle cx="100" cy="100" r="51" fill="none" stroke="' + c + '" stroke-width="3"/>' + arcTop + arcBot + (r.top && bt ? sep : '') + t + '</svg>';
}
export const stampUri = (d: StampDef, px = 200) => 'data:image/svg+xml;utf8,' + encodeURIComponent(stampSvg(d, px));
