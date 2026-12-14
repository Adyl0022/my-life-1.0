// Test for the shrink-to-fit helper used by the web version. Run: node scripts/test-fittext.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const F = require(path.join(__dirname, '..', 'src', 'lib', 'fitText.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
ok(F.fitScale(100, 80, 0.5) === 1, 'fits: no change');
ok(F.fitScale(100, 100, 0.5) === 1, 'exactly fits: no change');
ok(F.fitScale(80, 100, 0.5) === 0.79, 'a little too wide shrinks to fit with a small margin', F.fitScale(80, 100, 0.5));
ok(F.fitScale(40, 100, 0.5) === 0.5, 'never below the minimum');
ok(F.fitScale(40, 100, undefined) === 0.5, 'default minimum is half');
ok(F.fitScale(0, 100, 0.5) === 1, 'no width yet: leave alone');
ok(F.fitScale(100, 0, 0.5) === 1, 'no text: leave alone');
ok(F.fitScale(80, 100, 1.4) === 1, 'minimum above 1 is treated as 1 (never grows)');
ok(F.fitScale(NaN, 100, 0.5) === 1, 'bad numbers: leave alone');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
