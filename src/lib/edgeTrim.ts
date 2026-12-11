// Finds the card or paper in a photo, so the cut can start right on its edges and no table or wall is left around it.
// The photo is made very small and read as a PNG with a tiny reader written here (no extra library). Everything happens on the phone.
import type { Rect } from './cropFree';

// ---- a small PNG reader: inflate (zlib) + the PNG row filters. Only what a phone's small PNG needs: 8 bit, grey / RGB / RGBA, not interlaced. ----
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
type Huff = { count: number[]; symbol: number[] };
function huff(lengths: number[]): Huff { const count = new Array(16).fill(0); for (const l of lengths) count[l]++; count[0] = 0; const offs = [0, 0]; for (let i = 1; i < 15; i++) offs[i + 1] = offs[i] + count[i]; const symbol = new Array(lengths.length).fill(0); lengths.forEach((l, s) => { if (l) symbol[offs[l]++] = s; }); return { count, symbol }; }
export function inflate(src: Uint8Array, start = 0): Uint8Array {
  let pos = start, bit = 0, cur = 0; const out: number[] = [];
  const bits = (n: number) => { let v = 0; for (let i = 0; i < n; i++) { if (!bit) { cur = src[pos++]; bit = 8; } v |= (cur & 1) << i; cur >>= 1; bit--; } return v; };
  const decode = (h: Huff) => { let code = 0, first = 0, index = 0; for (let len = 1; len < 16; len++) { code |= bits(1); const c = h.count[len]; if (code - c < first) return h.symbol[index + (code - first)]; index += c; first += c; first <<= 1; code <<= 1; } throw new Error('bad code'); };
  const fl = new Array(288).fill(8); for (let i = 144; i < 256; i++) fl[i] = 9; for (let i = 256; i < 280; i++) fl[i] = 7; const FL = huff(fl), FD = huff(new Array(30).fill(5));
  let last = 0;
  do {
    last = bits(1); const type = bits(2);
    if (type === 0) { bit = 0; const len = src[pos] | (src[pos + 1] << 8); pos += 4; for (let i = 0; i < len; i++) out.push(src[pos++]); continue; }
    let L: Huff, D: Huff;
    if (type === 1) { L = FL; D = FD; } else if (type === 2) {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4; const ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]; const cl = new Array(19).fill(0); for (let i = 0; i < nc; i++) cl[ord[i]] = bits(3);
      const CL = huff(cl); const lens: number[] = [];
      while (lens.length < nl + nd) { const s = decode(CL); if (s < 16) lens.push(s); else { let rep = 0, v = 0; if (s === 16) { v = lens[lens.length - 1]; rep = 3 + bits(2); } else if (s === 17) rep = 3 + bits(3); else rep = 11 + bits(7); while (rep--) lens.push(v); } }
      L = huff(lens.slice(0, nl)); D = huff(lens.slice(nl));
    } else throw new Error('bad block');
    for (;;) {
      const s = decode(L); if (s < 256) out.push(s); else if (s === 256) break; else { const k = s - 257; const len = LB[k] + bits(LX[k]); const ds = decode(D); const dist = DB[ds] + bits(DX[ds]); for (let i = 0; i < len; i++) out.push(out[out.length - dist]); }
    }
  } while (!last);
  return Uint8Array.from(out);
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function fromB64(s: string): Uint8Array { const t = s.replace(/[^A-Za-z0-9+/]/g, ''); const out = new Uint8Array(Math.floor((t.length * 3) / 4)); let o = 0, acc = 0, n = 0; for (let i = 0; i < t.length; i++) { acc = (acc << 6) | B64.indexOf(t[i]); n += 6; if (n >= 8) { n -= 8; out[o++] = (acc >> n) & 255; } } return out.subarray(0, o); }
export type Pixels = { w: number; h: number; ch: number; d: Uint8Array };
/** Reads the pixels of a small PNG given as base64. Returns null when it is not a plain 8 bit PNG. */
export function readPng(b64: string): Pixels | null {
  try {
    const b = fromB64(b64);
    if (b[0] !== 0x89 || b[1] !== 0x50) return null; let p = 8, w = 0, h = 0, depth = 0, ct = 0, il = 0; const idat: Uint8Array[] = [];
    while (p + 8 <= b.length) { const len = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; const t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]); const d = b.subarray(p + 8, p + 8 + len);
      if (t === 'IHDR') { w = ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0; h = ((d[4] << 24) | (d[5] << 16) | (d[6] << 8) | d[7]) >>> 0; depth = d[8]; ct = d[9]; il = d[12]; } else if (t === 'IDAT') idat.push(d); else if (t === 'IEND') break; p += 12 + len; }
    const ch = ct === 6 ? 4 : ct === 2 ? 3 : ct === 0 ? 1 : 0; if (!ch || depth !== 8 || il !== 0 || !w || !h || w * h > 4e6) return null;
    let n = 0; idat.forEach((x) => { n += x.length; }); const z = new Uint8Array(n); let o = 0; idat.forEach((x) => { z.set(x, o); o += x.length; });
    const raw = inflate(z, 2); const stride = w * ch; const out = new Uint8Array(w * h * ch);
    for (let y = 0; y < h; y++) {
      const f = raw[y * (stride + 1)]; const row = y * (stride + 1) + 1; const dst = y * stride;
      for (let x = 0; x < stride; x++) {
        const a = x >= ch ? out[dst + x - ch] : 0, up = y ? out[dst - stride + x] : 0, ul = x >= ch && y ? out[dst - stride + x - ch] : 0; let v = raw[row + x];
        if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const pp = a + up - ul, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - ul); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; }
        out[dst + x] = v & 255;
      }
    }
    return { w, h, ch, d: out };
  } catch (e) { return null; }
}

// ---- finding the card ----
const lum = (p: Pixels, i: number) => (p.ch >= 3 ? 0.3 * p.d[i * p.ch] + 0.59 * p.d[i * p.ch + 1] + 0.11 * p.d[i * p.ch + 2] : p.d[i]);
/** The part of the picture that is different from what surrounds it (the card on a table), as shares of the picture, or null when nothing clear stands out. */
export function findContent(p: Pixels): Rect | null {
  const { w, h } = p; if (w < 8 || h < 8) return null;
  // The background is what the outer ring looks like (the middle value of its colours).
  const ring: number[][] = [[], [], []]; const add = (x: number, y: number) => { const i = (y * w + x) * p.ch; for (let c = 0; c < 3; c++) ring[c].push(p.d[i + (p.ch >= 3 ? c : 0)]); };
  const m = Math.max(1, Math.floor(Math.min(w, h) * 0.04)); for (let x = 0; x < w; x++) for (let k = 0; k < m; k++) { add(x, k); add(x, h - 1 - k); } for (let y = m; y < h - m; y++) for (let k = 0; k < m; k++) { add(k, y); add(w - 1 - k, y); }
  const med = ring.map((a) => { a.sort((x, y) => x - y); return a[a.length >> 1]; });
  const diff = new Uint8Array(w * h); let total = 0;
  for (let i = 0; i < w * h; i++) { const o = i * p.ch; const dr = p.d[o] - med[0], dg = p.ch >= 3 ? p.d[o + 1] - med[1] : dr, db = p.ch >= 3 ? p.d[o + 2] - med[2] : dr; if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) > 70) { diff[i] = 1; total++; } }
  if (total < w * h * 0.05 || total > w * h * 0.97) return null;
  // The card is the rectangle that holds the most "different" pixels and the fewest ordinary ones. A patterned table or carpet has dark and light
  // blotches all over, but they are scattered, so a box around them scores badly; the solid card scores best. (Biggest-sum box, found column pair by column pair.)
  const NEG = 1.1; let best = 0, bx0 = -1, bx1 = -1, by0 = -1, by1 = -1; const col = new Float64Array(h);
  for (let x0 = 0; x0 < w; x0++) {
    col.fill(0);
    for (let x1 = x0; x1 < w; x1++) {
      for (let y = 0; y < h; y++) col[y] += diff[y * w + x1] ? 1 : -NEG;
      let cur = 0, cs = 0; for (let y = 0; y < h; y++) { if (cur <= 0) { cur = col[y]; cs = y; } else cur += col[y]; if (cur > best) { best = cur; bx0 = x0; bx1 = x1; by0 = cs; by1 = y; } }
    }
  }
  if (bx0 < 0) return null;
  const r = { x: bx0 / w, y: by0 / h, w: (bx1 + 1 - bx0) / w, h: (by1 + 1 - by0) / h };
  if (r.w * r.h < 0.12 || r.w * r.h > 0.97) return null; if (r.w < 0.15 || r.h < 0.15) return null;
  let inside = 0; for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (diff[y * w + x]) inside++;
  if (inside < (bx1 + 1 - bx0) * (by1 + 1 - by0) * 0.55) return null; // a real card fills most of its box; a scatter of dark patches does not
  return r;
}
/** Looks for the card in a photo on the phone. Returns the box as shares of the photo, or null when none stands out clearly. */
export async function autoTrim(uri: string, w: number, h: number): Promise<Rect | null> {
  try {
    const M = await import('expo-image-manipulator'); const ctx = M.ImageManipulator.manipulate(uri); const small = w >= h ? ctx.resize({ width: 96 }) : ctx.resize({ height: 96 });
    const out: any = await (await small.renderAsync()).saveAsync({ format: M.SaveFormat.PNG, base64: true }); if (!out || !out.base64) return null;
    const px = readPng(out.base64); if (!px) return null; const r = findContent(px); if (!r) return null;
    const pad = 0.004; const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad); return { x, y, w: Math.min(1 - x, r.w + 2 * pad), h: Math.min(1 - y, r.h + 2 * pad) };
  } catch (e) { return null; }
}
/** A box on a photo that has been turned by q quarter turns clockwise (0 to 3), as shares of the turned photo. */
export function turnRect(r: Rect, q: number): Rect { let a = r; for (let i = 0; i < ((q % 4) + 4) % 4; i++) a = { x: 1 - a.y - a.h, y: a.x, w: a.h, h: a.w }; return a; }
