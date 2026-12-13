// Test for turning and straightening a photo before it is cut. Run: node scripts/test-cropturn.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const T = require(path.join(__dirname, '..', 'src', 'lib', 'cropTurn.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
ok(T.wrapTurn(-90) === 270 && T.wrapTurn(450) === 90 && T.wrapTurn(0) === 0 && T.wrapTurn(-0.04) === 0 && T.wrapTurn(361.5) === 1.5, 'wrapTurn');
let b = T.turnedBox(400, 300, 90); ok(near(b.w, 300) && near(b.h, 400), 'quarter turn swaps the sides', b);
b = T.turnedBox(400, 300, 0); ok(near(b.w, 400) && near(b.h, 300), 'no turn keeps the size', b);
b = T.turnedBox(400, 300, 10); ok(b.w > 400 && b.h > 300, 'a tilt needs a bigger canvas', b);
b = T.turnedBox(400, 300, -10); const b2 = T.turnedBox(400, 300, 10); ok(near(b.w, b2.w) && near(b.h, b2.h), 'left and right tilt need the same canvas');
let s = T.insideSize(400, 300, 0); ok(s.w === 400 && s.h === 300, 'no tilt: all of it fits');
s = T.insideSize(400, 300, 90); ok(s.w === 300 && s.h === 400, 'quarter turn: all of it fits');
// the inside rectangle must really lie inside the turned photo: check its four corners
const inside = (w, h, a) => { const r = T.insideSize(w, h, a); const t = a * Math.PI / 180; const c = Math.cos(t), sn = Math.sin(t); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([sx, sy]) => { const x = sx * r.w / 2, y = sy * r.h / 2; const u = x * c + y * sn, v = -x * sn + y * c; return Math.abs(u) <= w / 2 + 0.01 && Math.abs(v) <= h / 2 + 0.01; }); };
for (const a of [3, 7.5, 15, 30, 44, -5, -20, 60]) for (const [w, h] of [[400, 300], [300, 400], [500, 500], [4000, 3000]]) ok(inside(w, h, a), 'inside rectangle fits ' + w + 'x' + h + ' at ' + a);
let r = T.insideRect(400, 300, 12); ok(r.w > 0 && r.w < 1 && r.h > 0 && r.h < 1 && near(r.x * 2 + r.w, 1, 1e-9) && near(r.y * 2 + r.h, 1, 1e-9), 'inside rectangle is centred', r);
r = T.insideRect(400, 300, 0); ok(r.w === 1 && r.h === 1 && r.x === 0, 'no tilt: whole canvas');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
