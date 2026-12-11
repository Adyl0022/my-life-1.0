// QR code maker with no outside library. Byte mode, error correction level M, versions 1 to 15 (up to 412 bytes of text).
const EC: number[][] = [[10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37], [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42]];
const ALIGN: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
const REM = [0, 7, 7, 7, 7, 7, 0, 0, 0, 0, 0, 0, 0, 3, 3];
export const QR_MAX_BYTES = 412;

export function utf8(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
const mul = (a: number, b: number) => { let r = 0; while (b) { if (b & 1) r ^= a; a <<= 1; if (a & 256) a ^= 0x11d; b >>= 1; } return r; };
function rsDiv(deg: number): number[] { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
function rsRem(data: number[], div: number[]): number[] { const r = new Array(div.length).fill(0); for (const b of data) { const f = b ^ (r.shift() as number); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; }
const dataWords = (v: number) => { const e = EC[v - 1]; return e[1] * e[2] + e[3] * e[4]; };

/** Dark squares of the code (true = dark) for the given text, or null if it is empty or too long. */
export function qrMatrix(text: string): boolean[][] | null {
  const bytes = utf8(text); if (!bytes.length || bytes.length > QR_MAX_BYTES) return null;
  let v = 1; while (v <= 15 && 4 + (v < 10 ? 8 : 16) + 8 * bytes.length > dataWords(v) * 8) v++;
  if (v > 15) return null;
  const cap = dataWords(v) * 8; const bits: number[] = [];
  const put = (val: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
  for (let p = 236; bits.length < cap; p ^= 236 ^ 17) put(p, 8);
  const cw: number[] = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const e = EC[v - 1]; const blocks: number[][] = []; let k = 0;
  for (let i = 0; i < e[1] + e[3]; i++) { const n = i < e[1] ? e[2] : e[4]; blocks.push(cw.slice(k, k + n)); k += n; }
  const div = rsDiv(e[0]); const ecs = blocks.map((b) => rsRem(b, div)); const all: number[] = [];
  for (let i = 0; i < Math.max(e[2], e[4]); i++) blocks.forEach((b) => { if (i < b.length) all.push(b[i]); });
  for (let i = 0; i < e[0]; i++) ecs.forEach((b) => all.push(b[i]));
  const size = 17 + 4 * v; const m: boolean[][] = []; const fn: boolean[][] = [];
  for (let i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
  const set = (x: number, y: number, d: boolean) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = d; fn[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx: number, cy: number) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const al = ALIGN[v - 1];
  al.forEach((cy, i) => al.forEach((cx, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const drawFormat = (mask: number) => {
    const data = mask; let rem = data; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bs = ((data << 10) | rem) ^ 0x5412; const bit = (i: number) => ((bs >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, true);
  };
  drawFormat(0);
  if (v >= 7) { let rem = v; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25); const bs = (v << 12) | rem; for (let i = 0; i < 18; i++) { const b = ((bs >>> i) & 1) !== 0; const a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, b); set(c, a, b); } }
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j; const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert; if (!fn[y][x] && i < all.length * 8) { m[y][x] = ((all[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0; i++; } } }
  const masks = [(x: number, y: number) => (x + y) % 2 === 0, (_x: number, y: number) => y % 2 === 0, (x: number) => x % 3 === 0, (x: number, y: number) => (x + y) % 3 === 0, (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0, (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const apply = (mk: number) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && masks[mk](x, y)) m[y][x] = !m[y][x]; };
  let best = 0, bestP = Infinity;
  for (let mk = 0; mk < 8; mk++) { apply(mk); drawFormat(mk); const p = penalty(m); if (p < bestP) { bestP = p; best = mk; } apply(mk); }
  apply(best); drawFormat(best);
  return m;
}
function penalty(m: boolean[][]): number {
  const n = m.length; let p = 0;
  const line = (get: (i: number) => boolean) => {
    let run = 1; for (let i = 1; i < n; i++) { if (get(i) === get(i - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
    for (let i = 0; i + 11 <= n; i++) { const w = []; for (let k = 0; k < 11; k++) w.push(get(i + k) ? 1 : 0); const s = w.join(''); if (s === '10111010000' || s === '00001011101') p += 40; }
  };
  for (let a = 0; a < n; a++) { line((i) => m[a][i]); line((i) => m[i][a]); }
  let dark = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) dark++; if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3; }
  p += (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10; return p;
}
/** One SVG path for every dark square, with a quiet border of 4 squares around it. */
export function qrPath(m: boolean[][]): { d: string; size: number } {
  let d = ''; const q = 4; for (let y = 0; y < m.length; y++) for (let x = 0; x < m.length; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
  return { d, size: m.length + 2 * q };
}
