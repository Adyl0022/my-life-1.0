// Test for the passport photo maker. Run: node scripts/test-passport.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const P = require(path.join(LIB, 'passportPhoto.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
// sizes
ok(P.PHOTO_SIZES.find((s) => s.k === 'my').w === 35 && P.PHOTO_SIZES.find((s) => s.k === 'my').h === 50, 'Malaysia is 35 x 50');
ok(P.sizeOfKey('us', 0, 0).w === 51 && P.sizeOfKey('custom', 40, 60).h === 60 && P.sizeOfKey('custom', 1, 999).w === 15 && P.sizeOfKey('custom', 1, 999).h === 120 && P.sizeOfKey('custom', NaN, 40).w === 35, 'sizes and custom limits');
ok(P.pxOf(35) === 413 && P.pxOf(50) === 591 && P.mmToPt(210) === 595 && P.mmToPt(297) === 842, 'pixels and points');
// crop
{ const a = 35 / 50;
  let r = P.cropRect(3000, 4000, a, 1, 0.5, 0.5); ok(r.w === 2800 && r.h === 4000 && r.x === 100 && r.y === 0 && Math.abs(r.w / r.h - a) < 0.001, 'portrait photo: full height, centred', r);
  r = P.cropRect(4000, 3000, a, 1, 0.5, 0.5); ok(r.h === 3000 && r.w === 2100 && r.x === 950 && r.y === 0, 'wide photo: full height, middle part', r);
  r = P.cropRect(3000, 4000, a, 2, 0.5, 0.5); ok(r.w === 1400 && r.h === 2000 && r.x === 800 && r.y === 1000, 'zoom 2 shows half', r);
  r = P.cropRect(3000, 4000, a, 2, 0, 0); ok(r.x === 0 && r.y === 0, 'never goes outside the photo (top left)', r);
  r = P.cropRect(3000, 4000, a, 2, 1, 1); ok(r.x + r.w === 3000 && r.y + r.h === 4000, 'never goes outside the photo (bottom right)', r);
  r = P.cropRect(3000, 4000, a, 99, 0.5, 0.5); ok(r.w === Math.round(2800 / 6), 'zoom has a limit', r);
  r = P.cropRect(3000, 4000, a, 0.2, 0.5, 0.5); ok(r.w === 2800, 'zoom cannot go below 1', r);
  const c = P.clampCenter(3000, 4000, a, 2, 0.01, 0.99); ok(c.cx > 0.2 && c.cy < 0.8, 'clampCenter pulls the middle back inside', c);
  const sq = P.cropRect(1000, 1000, 1, 1, 0.5, 0.5); ok(sq.w === 1000 && sq.h === 1000, 'square photo for a square frame'); }
// sheet layout
{ const L4 = P.layoutSheet(P.paperOf('4r'), 35, 50), LA = P.layoutSheet(P.paperOf('a4'), 35, 50);
  ok(L4.pw === 102 && L4.ph === 152 && L4.max === 4 && L4.places.length === 4, '4R holds 4 of 35 x 50', L4);
  ok(LA.max === 5 * 5 && LA.places.length === 25, 'A4 holds 25 of 35 x 50', LA.max);
  const L6 = P.layoutSheet(P.paperOf('4r'), 35, 45); ok(L6.max === 6, '4R holds 6 of 35 x 45', L6.max);
  const two = P.layoutSheet(P.paperOf('4r'), 35, 50, 2); ok(two.places.length === 2 && two.max === 4, 'two copies only');
  ok(P.layoutSheet(P.paperOf('4r'), 35, 50, 99).places.length === 4, 'more copies than fit are cut to what fits');
  const big = P.layoutSheet(P.paperOf('4r'), 50, 70); ok(big.max === 2, '4R holds 2 of 50 x 70', big.max);
  const huge = P.layoutSheet(P.paperOf('4r'), 110, 150); ok(huge.max === 0 && huge.places.length === 0, 'too big for the sheet: none fit');
  const inside = L4.places.every((p) => p.x >= 4 - 0.01 && p.y >= 4 - 0.01 && p.x + 35 <= L4.pw - 4 + 0.01 && p.y + 50 <= L4.ph - 4 + 0.01); ok(inside, 'every copy is inside the sheet with an edge', L4.places);
  const overlap = (a, b) => !(a.x + 35 + 1.99 <= b.x || b.x + 35 + 1.99 <= a.x || a.y + 50 + 1.99 <= b.y || b.y + 50 + 1.99 <= a.y);
  let any = false; for (let i = 0; i < LA.places.length; i++) for (let j = i + 1; j < LA.places.length; j++) if (overlap(LA.places[i], LA.places[j])) any = true; ok(!any, 'copies have a gap and do not touch'); }
// html
{ const L = P.layoutSheet(P.paperOf('4r'), 35, 50, 3); const h = P.renderSheet('data:image/jpeg;base64,/9j/AAAA', 35, 50, L);
  ok((h.match(/<img /g) || []).length === 3 && h.includes('size:102mm 152mm') && h.includes('width:35mm;height:50mm'), 'sheet html has three photos at the exact size');
  ok(!P.renderSheet('x" onerror="y', 35, 50, L).includes('<img') && !P.renderSheet('x" onerror="y', 35, 50, L).includes('onerror'), 'a bad picture address is never printed');
  ok(P.photoFileName('.pdf') === 'Passport-photo-my-life-export.pdf', 'file name'); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);