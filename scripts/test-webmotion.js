// Test for the iPhone (web) panel-slide helper. Run: node scripts/test-webmotion.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
const LIB = path.join(__dirname, '..', 'src', 'lib');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const M = require(path.join(LIB, 'webMotionPlan.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };

// movers: only the top of a moving group slides, not every child inside it
const items = [
  { id: 'card', parent: 'root', before: 100, after: 160 },
  { id: 'title', parent: 'card', before: 110, after: 170 },
  { id: 'still', parent: 'root', before: 20, after: 20 },
  { id: 'row', parent: 'root', before: 300, after: 360.4 },
  { id: 'tiny', parent: 'root', before: 400, after: 400.3 },
];
const r = M.movers(items);
ok(r.length === 2 && r.some((x) => x.id === 'card' && x.dy === 60) && r.some((x) => x.id === 'row'), 'only group leaders slide', r);
ok(!r.some((x) => x.id === 'title'), 'child that moves with its parent is skipped');
ok(!r.some((x) => x.id === 'tiny' || x.id === 'still'), 'tiny or zero moves are ignored');
ok(Math.abs(r.find((x) => x.id === 'row').dy - 60.4) < 1e-9, 'dy is after minus before');
ok(M.movers([]).length === 0, 'empty list');

// a child that moves more than its parent still slides by the extra amount
const r2 = M.movers([{ id: 'p', parent: 'root', before: 0, after: 50 }, { id: 'c', parent: 'p', before: 10, after: 90 }]);
ok(r2.length === 2 && r2.find((x) => x.id === 'c').dy === 30, 'extra move inside a moving parent', r2);

// too many movers = a page change, not a small panel: slide nothing
const many = []; for (let i = 0; i < 200; i++) many.push({ id: 'n' + i, parent: 'root', before: i, after: i + 40 });
ok(M.movers(many).length === 0, 'more than the limit means no slide');

// duration is kept in a smooth range
ok(M.pickDuration(undefined) === 320 && M.pickDuration(520) === 520 && M.pickDuration(50) === 160 && M.pickDuration(5000) === 700, 'duration range');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
