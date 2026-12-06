// Makes the paper behind a signature or stamp see-through, so only the ink is put on the PDF.
// Works on a PNG picture, on this phone, with nothing sent online.
import { unzlibSync, zlibSync } from 'fflate';

const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function b64ToU8(b: string): Uint8Array {
  const c = b.replace(/[^A-Za-z0-9+/]/g, ''); const out = new Uint8Array(Math.floor((c.length * 3) / 4)); let o = 0;
  for (let i = 0; i < c.length; i += 4) { const a = CH.indexOf(c[i]), b1 = CH.indexOf(c[i + 1]), c1 = i + 2 < c.length ? CH.indexOf(c[i + 2]) : 0, d = i + 3 < c.length ? CH.indexOf(c[i + 3]) : 0; const n = (a << 18) | (b1 << 12) | (c1 << 6) | d; if (o < out.length) out[o++] = (n >> 16) & 255; if (o < out.length) out[o++] = (n >> 8) & 255; if (o < out.length) out[o++] = n & 255; }
  return out;
}
export function u8ToB64(u: Uint8Array): string {
  let s = ''; for (let i = 0; i < u.length; i += 3) { const n = (u[i] << 16) | ((u[i + 1] || 0) << 8) | (u[i + 2] || 0); s += CH[(n >> 18) & 63] + CH[(n >> 12) & 63] + (i + 1 < u.length ? CH[(n >> 6) & 63] : '=') + (i + 2 < u.length ? CH[n & 63] : '='); }
  return s;
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (u: Uint8Array): number => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const u32 = (n: number) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

/** Reads an 8-bit PNG (with or without see-through) into plain RGBA. Returns null for kinds it does not know. */
export function decodePng(png: Uint8Array): { w: number; h: number; px: Uint8Array } | null {
  if (png.length < 33 || png[0] !== 137 || png[1] !== 80) return null;
  let p = 8; let w = 0, h = 0, depth = 0, ct = 0, il = 0; const idat: Uint8Array[] = [];
  while (p + 8 <= png.length) {
    const len = ((png[p] << 24) | (png[p + 1] << 16) | (png[p + 2] << 8) | png[p + 3]) >>> 0; const type = String.fromCharCode(png[p + 4], png[p + 5], png[p + 6], png[p + 7]); const d = png.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0; h = ((d[4] << 24) | (d[5] << 16) | (d[6] << 8) | d[7]) >>> 0; depth = d[8]; ct = d[9]; il = d[12]; }
    else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (!w || !h || depth !== 8 || il !== 0 || (ct !== 6 && ct !== 2 && ct !== 0 && ct !== 4) || w * h > 6000000) return null;
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 4 ? 2 : 1; let tot = 0; idat.forEach((x) => { tot += x.length; }); const z = new Uint8Array(tot); let o = 0; idat.forEach((x) => { z.set(x, o); o += x.length; });
  let raw: Uint8Array; try { raw = unzlibSync(z); } catch (e) { return null; }
  const stride = w * bpp; const cur = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const src = y * (stride + 1) + 1; const dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[src + x]; const a = x >= bpp ? cur[dst + x - bpp] : 0; const b = y ? cur[dst - stride + x] : 0; const c = x >= bpp && y ? cur[dst - stride + x - bpp] : 0; let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else if (f === 4) { const pp = a + b - c; const pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      cur[dst + x] = r & 255;
    }
  }
  const px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * bpp; const d = i * 4;
    if (ct === 6) { px[d] = cur[s]; px[d + 1] = cur[s + 1]; px[d + 2] = cur[s + 2]; px[d + 3] = cur[s + 3]; }
    else if (ct === 2) { px[d] = cur[s]; px[d + 1] = cur[s + 1]; px[d + 2] = cur[s + 2]; px[d + 3] = 255; }
    else if (ct === 4) { px[d] = px[d + 1] = px[d + 2] = cur[s]; px[d + 3] = cur[s + 1]; }
    else { px[d] = px[d + 1] = px[d + 2] = cur[s]; px[d + 3] = 255; }
  }
  return { w, h, px };
}

export function encodePng(w: number, h: number, px: Uint8Array): Uint8Array {
  const stride = w * 4; const raw = new Uint8Array(h * (stride + 1));
  for (let y = 0; y < h; y++) { raw[y * (stride + 1)] = 0; raw.set(px.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1); }
  const z = zlibSync(raw, { level: 6 });
  const chunk = (type: string, data: Uint8Array) => { const t = new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)]); const td = new Uint8Array(4 + data.length); td.set(t, 0); td.set(data, 4); const out = new Uint8Array(12 + data.length); out.set(u32(data.length), 0); out.set(td, 4); out.set(u32(crc(td)), 8 + data.length); return out; };
  const ihdr = new Uint8Array(13); ihdr.set(u32(w), 0); ihdr.set(u32(h), 4); ihdr[8] = 8; ihdr[9] = 6;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))];
  let n = 0; parts.forEach((x) => { n += x.length; }); const out = new Uint8Array(n); let o = 0; parts.forEach((x) => { out.set(x, o); o += x.length; }); return out;
}

/** The paper becomes see-through and only the ink stays. The ink keeps its own colour. */
export function inkOnly(w: number, h: number, px: Uint8Array): Uint8Array {
  const out = new Uint8Array(px.length); const lum = new Uint8Array(w * h); const hist = new Uint32Array(256);
  for (let i = 0; i < w * h; i++) { const l = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) | 0; lum[i] = l; if (px[i * 4 + 3] > 200) hist[l]++; }
  let total = 0; for (let i = 0; i < 256; i++) total += hist[i]; let acc = 0, bg = 255; for (let i = 0; i < 256; i++) { acc += hist[i]; if (total && acc >= total * 0.75) { bg = i; break; } }
  bg = Math.max(bg, 120); const span = Math.max(30, bg * 0.5);
  for (let i = 0; i < w * h; i++) {
    const own = px[i * 4 + 3]; let a = (bg - lum[i] - span * 0.12) / span; a = a < 0 ? 0 : a > 1 ? 1 : a; a = a * a * (3 - 2 * a); if (a < 0.08) a = 0;
    // The ink is shown a little darker than the photo, so it is clear on the page.
    const k = 1 - a * 0.25; out[i * 4] = Math.round(px[i * 4] * k); out[i * 4 + 1] = Math.round(px[i * 4 + 1] * k); out[i * 4 + 2] = Math.round(px[i * 4 + 2] * k); out[i * 4 + 3] = Math.round(a * own);
  }
  return out;
}

/** A PNG (base64) in, a PNG (base64) with a see-through background out. If the picture cannot be read, the same picture comes back. */
export function clearBackground(pngB64: string): string {
  try { const d = decodePng(b64ToU8(pngB64)); if (!d) return pngB64; return u8ToB64(encodePng(d.w, d.h, inkOnly(d.w, d.h, d.px))); } catch (e) { return pngB64; }
}
