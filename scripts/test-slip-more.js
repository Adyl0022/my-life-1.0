// Test for If I slip > Documents, Record and Faith. Run: node scripts/test-slip-more.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);
const L = (n) => require(path.join(__dirname, '..', 'src', 'lib', n + '.ts'));
const D = L('slipDocs'), R = L('slipRecord'), F = L('slipFaith');
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const P = (title, kind, left, lead = 30) => ({ title, kind, date: 'x', left, lead });
const l = [P('Passport', 'passport', 200, 60), P('Insurance', 'insurance', 10), P('MyKad', 'mykad', 100), P('Old', 'other', -5), P('Far', 'other', 500)];
let e = D.endedBy(l, 30);
ok(e.now.length === 1 && e.soon.length === 1 && e.soon[0].title === 'Insurance' && e.soon[0].over === 20 && e.total === 2, 'ended and ending within 30 days', e);
ok(D.endedBy(l, 0).total === 1 && D.endedBy(l, 150).total === 3 && D.endedBy(l, 400).total === 4, 'more days, more papers');
let prev = -1, mono = true; for (let s = 0; s <= 400; s += 10) { const t = D.endedBy(l, s).total; if (t < prev) mono = false; prev = t; }
ok(mono, 'never fewer papers with more days');
const m = D.endedByMonth(l, 12);
ok(m.length === 13 && m[0] === 1 && m[1] === 2 && m[12] === 4 && m.every((v, i) => i === 0 || v >= m[i - 1]), 'papers ended by month', m);
let ps = D.passportShort(l, 30); ok(ps.length === 1 && ps[0].shortIn === 17 && ps[0].gets && !ps[0].already, 'passport gets under 6 months in 17 days', ps);
ps = D.passportShort(l, 10); ok(!ps[0].gets && !ps[0].already, 'not yet after 10 days');
ps = D.passportShort([P('P', 'passport', 100)], 5); ok(ps[0].already && !ps[0].gets, 'already under 6 months');
ok(D.passportShort([P('P', 'passport', -3)], 5).length === 0, 'an ended passport is not listed here');
const sp = D.startPlan(l, 60);
ok(sp.length === 3 && sp[0].title === 'Insurance' && sp[0].start === -20 && sp[0].late && sp.find((x) => x.title === 'MyKad').late === false, 'start plan', sp.map((x) => [x.title, x.start, x.late]));
// record
const r = [{ name: 'Oil', due: -3 }, { name: 'Chain', due: 10 }, { name: 'Tyre', due: 60 }];
let a = R.lateAfter(r, 30);
ok(a.already === 1 && a.newly === 1 && a.list.length === 2 && a.list[0].over === 33 && a.worst === 33 && a.list[1].over === 20, 'late after 30 days', a);
ok(R.lateAfter(r, 0).list.length === 1 && R.lateAfter([], 30).worst === 0, 'edges');
ok(R.stillAhead(r, 30).length === 1 && R.stillAhead(r, 30)[0].in === 30, 'still ahead');
// faith
let q = F.qadhaSlip(10, 2, 70, 0);
ok(q.daysLeft === 70 && q.weeksFree === 10 && q.need === 1 && q.before && q.fits, 'no delay: 10 fasts in 10 weeks need 1 a week', q);
q = F.qadhaSlip(10, 2, 70, 5);
ok(q.daysLeft === 35 && q.weeksFree === 5 && q.need === 2 && q.before, 'five weeks off: need 2 a week', q);
q = F.qadhaSlip(10, 2, 70, 9);
ok(q.weeksFree === 1 && q.need === 10 && !q.fits && !q.before, 'one week left: 10 fasts do not fit', q);
q = F.qadhaSlip(10, 2, 70, 20);
ok(q.daysLeft === 0 && q.weeksFree === 0 && q.need === 10 && !q.fits, 'past Ramadan');
ok(F.qadhaSlip(0, 2, 70, 3).need === 0 && F.qadhaSlip(0, 2, 70, 3).fits, 'nothing owed');
prev = -1; mono = true; for (let s = 0; s <= 10; s++) { const n = F.qadhaSlip(20, 2, 70, s).need; if (n < prev) mono = false; prev = n; }
ok(mono, 'putting off longer never lowers the need');
console.log('slip more: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
