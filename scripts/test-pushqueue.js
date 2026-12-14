// Test for the iPhone push queue. Run: node scripts/test-pushqueue.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
const LIB = path.join(__dirname, '..', 'src', 'lib');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const Q = require(path.join(LIB, 'pushQueue.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const NOW = new Date(2026, 11, 15, 10, 0, 0).getTime();
const it = (id, minsAhead, extra) => Object.assign({ id, at: NOW + minsAhead * 60000, title: 'T ' + id, body: 'B ' + id }, extra || {});

// add / remove
let q = {};
q = Q.addItem(q, it('event-1', 30)); q = Q.addItem(q, it('event-2', 60)); q = Q.addItem(q, it('renew-1', 90));
ok(Object.keys(q).length === 3, 'three items added');
ok(Q.addItem(q, it('event-1', 45))['event-1'].at === NOW + 45 * 60000 && Object.keys(Q.addItem(q, it('event-1', 45))).length === 3, 'same id replaces, never doubles');
const r1 = Q.removeByPrefix(q, 'event-'); ok(Object.keys(r1).length === 1 && !!r1['renew-1'], 'remove by prefix keeps the rest');
ok(Object.keys(q).length === 3, 'remove does not change the old queue');
ok(Object.keys(Q.removeById(q, 'renew-1')).length === 2 && Object.keys(Q.removeById(q, 'nope')).length === 3, 'remove by id');
ok(Object.keys(Q.removeByPrefix(q, '')).length === 0, 'empty prefix clears everything');

// prune: past items go, cap keeps the soonest
const old = Q.addItem(Q.addItem({}, it('a', -5)), it('b', 5));
ok(Object.keys(Q.prune(old, NOW)).join() === 'b', 'past items are dropped');
let big = {}; for (let i = 0; i < 450; i++) big = Q.addItem(big, it('x' + i, i + 1));
const pr = Q.prune(big, NOW); ok(Object.keys(pr).length === Q.MAX_QUEUE && !!pr['x0'] && !pr['x' + 449], 'cap keeps the soonest ' + Q.MAX_QUEUE);

// rows for the server: ISO time, sorted, same fields only
const rows = Q.toRows(Q.addItem(Q.addItem({}, it('z', 50)), it('y', 10)), NOW);
ok(rows.length === 2 && rows[0].id === 'y' && rows[1].id === 'z', 'rows sorted by time');
ok(rows[0].at === new Date(NOW + 10 * 60000).toISOString() && Object.keys(rows[0]).sort().join() === 'at,body,id,title', 'rows have id, at, title, body only');
ok(Q.toRows(old, NOW).length === 1, 'rows skip past items');

// text is trimmed to what a notification can show
const long = Q.addItem({}, { id: 'l', at: NOW + 60000, title: 'x'.repeat(300), body: 'y'.repeat(900) });
const lr = Q.toRows(long, NOW)[0]; ok(lr.title.length <= 120 && lr.body.length <= 300, 'long text is cut', [lr.title.length, lr.body.length]);

// same content = same signature (so an unchanged queue is not uploaded again)
const s1 = Q.signature(Q.toRows(q, NOW)), s2 = Q.signature(Q.toRows(Q.addItem({}, it('x', 1)), NOW));
ok(s1 === Q.signature(Q.toRows(JSON.parse(JSON.stringify(q)), NOW)) && s1 !== s2, 'signature is stable and different for different queues');

// repeats: next occurrences of a daily and a weekly alert
const d = Q.nextDaily(NOW, 21, 30, 3); // now is 10:00, so 9:30 pm today, then 2 more days
ok(d.length === 3 && new Date(d[0]).getHours() === 21 && new Date(d[0]).getMinutes() === 30 && new Date(d[0]).getDate() === 15 && new Date(d[2]).getDate() === 17, 'daily: today first, then next days', d.map((x) => new Date(x).toString()));
const d2 = Q.nextDaily(NOW, 8, 0, 2); ok(new Date(d2[0]).getDate() === 16, 'daily: time already passed starts tomorrow');
// 15 Dec 2026 is a Tuesday; expo weekday 1 = Sunday, so the next Sunday is 20 Dec
const w = Q.nextWeekly(NOW, 1, 20, 0, 3);
ok(w.length === 3 && new Date(w[0]).getDay() === 0 && new Date(w[0]).getDate() === 20 && new Date(w[1]).getDate() === 27, 'weekly: next Sunday at 8 pm, then each week', w.map((x) => new Date(x).toString()));
const w2 = Q.nextWeekly(new Date(2026, 11, 20, 21, 0, 0).getTime(), 1, 20, 0, 1); ok(new Date(w2[0]).getDate() === 27, 'weekly: this Sunday 8 pm already passed, so next Sunday');
ok(Q.nextWeekly(NOW, 3, 9, 0, 1).length === 1 && new Date(Q.nextWeekly(NOW, 3, 9, 0, 1)[0]).getDay() === 2, 'weekly: expo weekday 3 is Tuesday');

// the app asks for a trigger in the expo shape: read it
const t = Q.triggerTimes({ type: 'date', date: new Date(NOW + 60000) }, NOW); ok(t.length === 1 && t[0] === NOW + 60000, 'date trigger');
ok(Q.triggerTimes({ type: 'timeInterval', seconds: 3 }, NOW)[0] === NOW + 3000, 'seconds trigger');
ok(Q.triggerTimes({ type: 'daily', hour: 21, minute: 30 }, NOW).length === Q.DAILY_DAYS, 'daily trigger expands');
ok(Q.triggerTimes({ type: 'weekly', weekday: 1, hour: 20, minute: 0 }, NOW).length === Q.WEEKLY_WEEKS, 'weekly trigger expands');
ok(Q.triggerTimes(null, NOW).length === 1 && Q.triggerTimes(null, NOW)[0] === NOW, 'no trigger means now');
ok(Q.triggerTimes({ type: 'date', date: NOW + 5000 }, NOW)[0] === NOW + 5000, 'date given as a number');
// repeating ids must stay unique
ok(Q.repeatId('zikir-1', 0) === 'zikir-1' && Q.repeatId('zikir-1', 2) === 'zikir-1~2', 'repeat ids');
ok(Q.baseId('zikir-1~2') === 'zikir-1' && Q.baseId('zikir-1') === 'zikir-1', 'base id');

console.log('pushqueue: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
