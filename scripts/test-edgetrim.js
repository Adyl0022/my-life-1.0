// Test for finding a card in a photo and the small PNG reader. Run: node scripts/test-edgetrim.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const zlib = require('zlib');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const E = require(path.join(__dirname, '..', 'src', 'lib', 'edgeTrim.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xffffffff; for (const b of buf) x = t[(x ^ b) & 255] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
// makes a PNG from a function (x, y) -> [r, g, b], with the row filter chosen per row
const png = (w, h, f, ct = 2, level = 6, filters = [0, 1, 2, 3, 4]) => { const ch = ct === 6 ? 4 : 3; const rows = []; const px = []; for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) { const c = f(x, y); r.push(...c, ...(ct === 6 ? [255] : [])); } px.push(r); }
  for (let y = 0; y < h; y++) { const ft = filters[y % filters.length]; const row = [ft]; for (let x = 0; x < w * ch; x++) { const a = x >= ch ? px[y][x - ch] : 0, up = y ? px[y - 1][x] : 0, ul = x >= ch && y ? px[y - 1][x - ch] : 0; let pr = 0; if (ft === 1) pr = a; else if (ft === 2) pr = up; else if (ft === 3) pr = (a + up) >> 1; else if (ft === 4) { const p = a + up - ul, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - ul); pr = pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; } row.push((px[y][x] - pr) & 255); } rows.push(Buffer.from(row)); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ct; return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level })), chunk('IEND', Buffer.alloc(0))]).toString('base64'); };
// the reader gives back exactly the pixels that were drawn, with every row filter and every compression level
const noise = (x, y) => [(x * 37 + y * 11) & 255, (x * 5 + y * 91) & 255, (x ^ y) & 255];
for (const lv of [0, 1, 6, 9]) for (const ct of [2, 6]) { const p = E.readPng(png(40, 30, noise, ct, lv)); let same = !!p && p.w === 40 && p.h === 30 && p.ch === (ct === 6 ? 4 : 3); if (same) for (let y = 0; y < 30 && same; y++) for (let x = 0; x < 40; x++) { const c = noise(x, y), i = (y * 40 + x) * p.ch; if (p.d[i] !== c[0] || p.d[i + 1] !== c[1] || p.d[i + 2] !== c[2]) { same = false; break; } } ok(same, 'png read level ' + lv + ' type ' + ct); }
ok(E.readPng('AAAA') === null && E.readPng(Buffer.from('hello world').toString('base64')) === null, 'not a PNG gives null');
// a dark card on a light table
const table = [200, 195, 185]; const card = (x0, y0, x1, y1) => (x, y) => (x >= x0 && x < x1 && y >= y0 && y < y1 ? [20, 25, 30] : table);
let p = E.readPng(png(96, 72, card(20, 14, 76, 58))); let r = E.findContent(p);
ok(r && Math.abs(r.x - 20 / 96) < 0.03 && Math.abs(r.y - 14 / 72) < 0.03 && Math.abs(r.w - 56 / 96) < 0.04 && Math.abs(r.h - 44 / 72) < 0.04, 'finds a dark card on a table', r);
// a bit of noise on the table does not stretch the box
p = E.readPng(png(96, 72, (x, y) => ((x === 3 && y === 5) || (x === 90 && y === 60) ? [10, 10, 10] : card(20, 14, 76, 58)(x, y)))); r = E.findContent(p); ok(r && r.x > 0.15 && r.w < 0.65, 'stray dots are ignored', r);
// nothing stands out: plain paper
p = E.readPng(png(96, 72, () => table)); ok(E.findContent(p) === null, 'a plain picture has no card');
// the card fills almost the whole picture: no trim
p = E.readPng(png(96, 72, card(1, 1, 95, 71))); r = E.findContent(p); ok(r === null || (r.w > 0.95 && r.h > 0.95), 'a card that fills the picture is not cut smaller', r);
// a light card on a dark table
p = E.readPng(png(96, 72, (x, y) => (x >= 30 && x < 70 && y >= 10 && y < 60 ? [240, 240, 235] : [30, 30, 40]))); r = E.findContent(p); ok(r && Math.abs(r.x - 30 / 96) < 0.03 && Math.abs(r.w - 40 / 96) < 0.04, 'finds a light card on a dark table', r);
// a black card on a dark, patchy carpet (blotches all over, but the card is one solid block)
{ const rnd = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
  const carpet = (x, y) => { const b = Math.floor(x / 4) * 7 + Math.floor(y / 4) * 13; const v = 50 + ((Math.sin(b) * 43758.5453) % 1 + 1) % 1 * 70 + rnd(x, y) * 20; return [v, v - 4, v - 8]; };
  const q = E.readPng(png(72, 96, (x, y) => (x >= 10 && x < 62 && y >= 36 && y < 68 ? [22, 24, 20] : carpet(x, y)))); const f = E.findContent(q);
  ok(f && Math.abs(f.x - 10 / 72) < 0.06 && Math.abs(f.y - 36 / 96) < 0.06 && Math.abs(f.w - 52 / 72) < 0.1 && Math.abs(f.h - 32 / 96) < 0.1, 'finds a black card on a patchy carpet', f); }
// quarter turns of a box
const b = { x: 0.1, y: 0.2, w: 0.5, h: 0.3 }; let t = E.turnRect(b, 1); ok(Math.abs(t.x - 0.5) < 1e-9 && Math.abs(t.y - 0.1) < 1e-9 && Math.abs(t.w - 0.3) < 1e-9 && Math.abs(t.h - 0.5) < 1e-9, 'one quarter turn', t);
t = E.turnRect(b, 4); ok(Math.abs(t.x - b.x) < 1e-9 && Math.abs(t.w - b.w) < 1e-9, 'four quarter turns come back'); t = E.turnRect(b, -1); const t3 = E.turnRect(b, 3); ok(Math.abs(t.x - t3.x) < 1e-9, 'a left turn is three right turns');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
