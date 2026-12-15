// Test for "If I slip" > Tasks (src/lib/slipTasks.ts). Run: node scripts/test-slip-tasks.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const S = require(path.join(__dirname, '..', 'src', 'lib', 'slipTasks.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const T0 = new Date(2026, 11, 15, 12, 0, 0); // 15 Dec 2026
const K = (o) => { const d = new Date(T0); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const open = (name, o, extra) => Object.assign({ name, due: K(o), status: 'open' }, extra || {});
const done = (name, o, doneO) => ({ name, due: K(o), status: 'done', doneAt: K(doneO) });

// base
let b = S.taskBase([open('a', -2), open('b', -5, { prio: 'High' }), done('c', -3, -3), open('d', 2), open('e', 0)], [], T0);
ok(b.late === 2 && b.lateHigh === 1, 'late and high priority now', [b.late, b.lateHigh]);
ok(b.arrive[0] === 1 && b.arrive[2] === 1 && b.arrive[1] === 0, 'due dates ahead', b.arrive.slice(0, 4));
ok(b.any && !S.taskBase([], [], T0).any, 'any tasks');
b = S.taskBase([open('a', -2), open('r', -9, { rest: 1 })], [K(-9)], T0);
ok(b.late === 1, 'a task due on a rest day is not late', b.late);
// usual pace from the last 28 days
const dn = []; for (let i = 1; i <= 14; i++) dn.push(done('t' + i, -i, -i));
b = S.taskBase(dn, [], T0);
ok(b.done28 === 14 && Math.abs(b.usual - 0.5) < 1e-9 && S.usualPace(b) === 0.5, 'usual pace is done in 28 days / 28', [b.done28, b.usual]);
ok(S.usualPace(S.taskBase([done('x', -1, -1), open('y', 3)], [], T0)) === S.taskBase([done('x', -1, -1), open('y', 3)], [], T0).rate, 'under 3 done: just keeping up');
ok(S.taskBase([done('x', -40, -40)], [], T0).done28 === 0, 'old done tasks do not count');
// a repeat falls on many days
b = S.taskBase([open('daily', 0, { repeat: 'day' })], [], T0);
ok(b.arrive.every((x) => x === 1) && Math.abs(b.rate - 1) < 1e-9, 'daily repeat arrives every day', b.arrive.slice(0, 3));

// runs with a plain pile: 5 waiting, nothing arrives
const fake = (o) => Object.assign({ late: 5, lateHigh: 1, arrive: Array(30).fill(0), arriveHigh: Array(30).fill(0), rate: 0, usual: 0, done28: 0, any: true }, o || {});
let r = S.taskRun(fake(), 3, 2);
ok(JSON.stringify(r.path) === JSON.stringify([5, 5, 5, 5, 3, 1, 0]) && r.end === 6 && !r.capped, 'pile stays while skipped, then falls', r.path);
ok(S.daysBack(fake(), 3, 2) === 3, 'three days back at two a day', S.daysBack(fake(), 3, 2));
ok(S.daysBack(fake(), 3, 5) === 1 && S.daysBack(fake(), 3, 1) === 5, 'faster pace is quicker');
// arrivals during the skip add to the pile
const arrive = Array(30).fill(0); arrive[0] = 2; arrive[1] = 1; arrive[2] = 1;
const fb = fake({ arrive, arriveHigh: Array(30).fill(0).map((_, i) => (i === 1 ? 1 : 0)) });
ok(S.afterSkip(fb, 3).waiting === 9 && S.afterSkip(fb, 3).high === 2, 'after 3 days: 5 + 4 arrived', S.afterSkip(fb, 3));
ok(S.afterSkip(fb, 1).waiting === 7 && S.afterSkip(fb, 0).waiting === 5, 'after fewer days');
// more skipped days never leave fewer waiting
let prev = -1, mono = true; for (let s = 0; s <= 14; s++) { const w = S.afterSkip(S.taskBase([open('d', 0, { repeat: 'day' }), open('o', -3)], [], T0), s).waiting; if (w < prev) mono = false; prev = w; }
ok(mono, 'skipping longer never leaves fewer waiting');
// keeping up with arrivals only
const busy = fake({ late: 0, arrive: Array(30).fill(2), rate: 2 });
ok(S.taskRun(busy, 2, 2).path[2] === 4 && S.daysBack(busy, 2, 2) === -1 && S.daysBack(busy, 2, 1) === -1, 'pace equal to arrivals never clears the pile');
ok(S.daysBack(busy, 2, 3) === 4, 'one more than arrives clears 4 over 4 days', S.daysBack(busy, 2, 3));
// edges
ok(S.taskRun(fake({ late: 0 }), 5, 3).end <= 6, 'nothing waiting stays nothing');
ok(S.daysBack(fake({ late: 0 }), 5, 3) === 0, 'no pile means 0 days back');
ok(S.taskRun(fake({ late: 100 }), 2, 0.1).capped, 'a very slow pace is shown as not clearing in time');
console.log('slip tasks: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
