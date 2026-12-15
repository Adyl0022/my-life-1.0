// Test for "If I slip" > saving (src/lib/slipSave.ts). Run: node scripts/test-slip-save.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const S = require(path.join(__dirname, '..', 'src', 'lib', 'slipSave.ts'));
const F = require(path.join(__dirname, '..', 'src', 'lib', 'forecast.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
ok(near(S.fv(1000, 200, 20, 0.04), F.grow(1000, 200, 20, 0.04)) && near(S.fv(500, 50, 7, 0), 500 + 50 * 84) && S.fv(900, 10, 0, 0.04) === 900, 'same sum as the Later life card');
let c = S.waitCompare(0, 300, 30, 0, 0.04);
ok(near(c.late, c.now) && c.gap === 0 && c.never === 0, 'no wait, no gap');
c = S.waitCompare(0, 300, 30, 10, 0.04);
ok(near(c.late, S.fv(0, 300, 20, 0.04)) && c.late < c.now && near(c.gap, c.now - c.late), 'waiting 10 years leaves 20 years of saving');
c = S.waitCompare(10000, 300, 30, 10, 0.04);
ok(near(c.late, S.fv(S.fv(10000, 0, 10, 0.04), 300, 20, 0.04)) && c.never < c.late, 'money you have keeps growing while you wait');
let prev = -1, mono = true; for (let w = 0; w <= 30; w++) { const g = S.waitCompare(5000, 300, 30, w, 0.04).gap; if (g < prev - 1e-9) mono = false; prev = g; }
ok(mono, 'waiting longer never shrinks the gap');
c = S.waitCompare(2000, 300, 30, 40, 0.04);
ok(near(c.late, c.never) , 'waiting past the end means nothing is added', [c.late, c.never]);
ok(near(S.waitCompare(0, 300, 30, 10, 0).gap, 300 * 120), 'at 0 growth the gap is just the missing deposits');
// catch up
const cu = S.catchUpMonthly(5000, 300, 30, 10, 0.04);
ok(cu > 300 && near(S.fv(S.fv(5000, 0, 10, 0.04), cu, 20, 0.04), S.fv(5000, 300, 30, 0.04), 0.5), 'catch-up amount reaches the same money', cu);
ok(S.catchUpMonthly(5000, 300, 30, 0, 0.04) !== null && near(S.catchUpMonthly(5000, 300, 30, 0, 0.04), 300, 0.01), 'no wait needs the same amount');
ok(S.catchUpMonthly(5000, 300, 30, 30, 0.04) === null && S.catchUpMonthly(5000, 300, 30, 35, 0.04) === null, 'no time left, no catch-up');
// path
const p = S.savePath(1000, 200, 20, 5, 0.04);
ok(p.length === 21 && p[0] === 1000 && near(p[20], S.waitCompare(1000, 200, 20, 5, 0.04).late) && near(S.savePath(1000, 200, 20, 0, 0.04)[20], S.waitCompare(1000, 200, 20, 0, 0.04).now), 'year-by-year path ends at the compare result');
ok(p.every((v, i) => i === 0 || v >= p[i - 1]), 'path never falls');
ok(near(S.lastsMonths(120000, 3000), 40) && S.lastsMonths(100, 0) === 0, 'how long a pile lasts');
console.log('slip save: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
