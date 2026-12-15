// Test for "If I slip" > Health (src/lib/slipHealth.ts). Run: node scripts/test-slip-health.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const S = require(path.join(__dirname, '..', 'src', 'lib', 'slipHealth.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;

// sleep: 6 hours short of the 7 hour target each night adds 1
ok(near(S.sleepAfter(2, 3, 6), 5) && near(S.sleepAfter(2, 3, 7), 2) && near(S.sleepAfter(2, 3, 8), 2) && near(S.sleepAfter(0, 5, 4), 15), 'hours short after the short nights');
let r = S.sleepRun(2, 8, 3, 5, 0); // slept 5 for 3 nights: 2 + 2*3 = 8, then 8h a night = 1 spare
ok(near(r.path[3], 8) && near(r.path[4], 7) && r.path[r.end] === 2 && !r.capped && r.end === 9, 'path up, then back down by the spare hour', r.path);
ok(S.nightsBack(2, 8, 3, 5, 0) === 6 && S.nightsBack(2, 8, 3, 5, 1) === 3 && S.nightsBack(2, 8, 3, 5, 2) === 2, 'more rest, fewer nights back', [S.nightsBack(2, 8, 3, 5, 0), S.nightsBack(2, 8, 3, 5, 1), S.nightsBack(2, 8, 3, 5, 2)]);
ok(S.nightsBack(2, 7, 3, 5, 0) === -1, 'sleeping exactly the target never pays it back');
ok(S.nightsBack(2, 6, 3, 5, 0) === -1 && S.nightsBack(2, 6, 3, 5, 2) === 6, 'usual below target needs extra sleep');
ok(S.nightsBack(0, 7.5, 4, 7, 0) === 0 && S.nightsBack(3, 8, 2, 7, 0) === 0, 'no short nights means nothing to pay back');
ok(S.sleepRun(2, 8, 3, 5, 0).capped === false && S.sleepRun(2, 7, 3, 5, 0).capped, 'never paid back is shown as capped');
let prev = -1, mono = true; for (let n = 0; n <= 14; n++) { const v = S.nightsBack(1, 8, n, 5, 0); if (v >= 0 && v < prev) mono = false; if (v >= 0) prev = v; }
ok(mono, 'more short nights never take fewer nights to pay back');
ok(S.sleepRun(0, 8, 0, 6, 0).end <= 1, 'nothing skipped, nothing owed');

// steps
r = S.stepsRun(8000, 3, 2000, 10000);
ok(near(r.path[1], 8000 - 6000 / 7, 0.5) && r.path[3] < r.path[1], 'the average falls while walking little', r.path.slice(0, 4));
ok(r.path[r.end] >= 8000 - 0.5 && !r.capped, 'and comes back with more steps', [r.end, r.path[r.end]]);
ok(S.stepsDaysBack(8000, 3, 2000, 10000) >= 1 && S.stepsDaysBack(8000, 3, 2000, 8000) === 7, 'walking as before: the last low day leaves the 7-day window 7 days later', S.stepsDaysBack(8000, 3, 2000, 8000));
ok(S.stepsDaysBack(8000, 3, 2000, 14000) < S.stepsDaysBack(8000, 3, 2000, 10000), 'more steps get back sooner');
ok(S.stepsDaysBack(8000, 3, 8000, 8000) === 0 && S.stepsDaysBack(8000, 2, 9000, 9000) === 0, 'no drop means nothing to get back');
prev = -1; mono = true; for (let n = 1; n <= 10; n++) { const v = S.stepsDaysBack(8000, n, 2000, 12000); if (v >= 0 && v < prev) mono = false; if (v >= 0) prev = v; }
ok(mono, 'more low days never take fewer days to get back');
ok(S.stepsRun(8000, 7, 0, 9000).path[7] < 1, 'a full week at zero steps empties the average');
console.log('slip health: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
