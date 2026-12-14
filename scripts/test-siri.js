// Test for the Siri inbox rules (src/lib/siriInbox.ts). Run: node scripts/test-siri.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, f);

const S = require(path.join(__dirname, '..', 'src', 'lib', 'siriInbox.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const C = (kind, payload, id = 1) => S.cleanRow({ id, kind, payload });
// numbers
ok(S.toNum('12.50') === 12.5 && S.toNum('12,5') === 12.5 && S.toNum(7) === 7 && S.toNum('RM 8') === 8 && S.toNum('$3.20') === 3.2, 'numbers from Siri');
ok(S.toNum('abc') === null && S.toNum('1.234') === null && S.toNum('') === null && S.toNum(NaN) === null && S.toNum({}) === null, 'bad numbers refused');
// spend
let s = C('spend', { amt: '12,50', cat: 'food', name: ' Nasi   lemak ' });
ok(s && s.amt === 12.5 && s.cat === 'Food' && s.name === 'Nasi lemak', 'spend cleaned', s);
ok(C('spend', { amt: 0 }) === null && C('spend', { amt: -4 }) === null && C('spend', { amt: 'x' }) === null && C('spend', { amt: 2e7 }) === null, 'bad spend refused');
ok(C('spend', { amt: 5, cat: 'Zzz' }).cat === 'Other' && C('spend', { amt: 5 }).name === 'Spend', 'unknown category goes to Other');
// task
let t = C('task', { name: 'Call the bank', due: '2026-12-20', prio: 'High' });
ok(t && t.due === '2026-12-20' && t.prio === 'High', 'task cleaned', t);
ok(C('task', { name: '' }) === null && C('task', { name: 'x', due: '20-12-2026' }).due === '' && C('task', { name: 'x', due: '2026-13-45' }).due === '', 'task name needed, bad date dropped');
ok(C('task', { name: 'x', prio: 'Low' }).prio === 'Medium', 'task priority defaults');
// note / water / sleep / workout
ok(C('note', { title: '', text: '  ' }) === null && C('note', { text: 'Buy milk and eggs' }).title === 'Buy milk and eggs', 'note');
ok(C('water', {}).cups === 1 && C('water', { cups: 2 }).cups === 2 && C('water', { cups: 0 }) === null && C('water', { cups: 2.5 }) === null && C('water', { cups: 99 }) === null, 'water');
ok(C('sleep', { hours: '6.5' }).hours === 6.5 && C('sleep', { hours: 25 }) === null && C('sleep', { hours: 0 }) === null, 'sleep');
ok(C('workout', { type: 'run', minutes: 30 }).type === 'Run' && C('workout', { type: 'Badminton', minutes: 45 }).type === 'Badminton' && C('workout', { minutes: 700 }) === null && C('workout', { minutes: 0 }) === null, 'workout');
ok(C('hack', {}) === null && S.cleanRow(null) === null && C('spend', null) === null, 'unknown kinds refused');
// saving rules only add
const fin = { inc: { a: 1 }, spends: [{ id: 1 }], nextId: 2, cnt: { x: 1 } };
const f2 = S.addSpend(fin, s, '2026-12-15');
ok(f2.spends.length === 2 && f2.spends[0].id === 2 && f2.nextId === 3 && f2.spends[0].date === '2026-12-15' && f2.cnt === fin.cnt && f2.inc === fin.inc && fin.spends.length === 1, 'spend added, rest untouched');
const p2 = S.addTask({ tasks: [], cats: ['Work'], nextId: 4, events: [1] }, t);
ok(p2.tasks.length === 1 && p2.tasks[0].id === 4 && p2.tasks[0].cat === 'Work' && p2.tasks[0].status === 'todo' && p2.nextId === 5 && p2.events.length === 1, 'task added', p2);
const n2 = S.addNote({ notes: [{ id: 1 }], seq: 2 }, C('note', { title: 'Idea', text: 'abc' }), 99);
ok(n2.notes.length === 2 && n2.notes[0].id === 2 && n2.notes[0].t === 'Idea' && n2.notes[0].s === 'abc' && n2.seq === 3, 'note added');
let h = S.addWater({ days: {} }, C('water', { cups: 2 }), '2026-12-15'); h = S.addWater(h, C('water', {}), '2026-12-15');
ok(h.days['2026-12-15'].cups === 3 && h.days['2026-12-15'].mood === -1, 'water adds up');
h = S.setSleep(h, C('sleep', { hours: 7 }), '2026-12-15'); ok(h.days['2026-12-15'].sleep === 7 && h.days['2026-12-15'].cups === 3, 'sleep keeps the rest of the day');
const w = S.addWorkout({ wk: [] }, C('workout', { type: 'run', minutes: 20 }, 55), new Date(2026, 11, 15, 9, 5));
ok(w.wk.length === 1 && w.wk[0].k === 'Run' && w.wk[0].m === 20 && w.wk[0].at === '09:05' && w.wk[0].d === '2026-12-15', 'workout added', w.wk);
// seen
let d = []; d = S.remember(d, '1'); ok(S.seen(d, '1') && !S.seen(d, '2'), 'seen'); for (let i = 0; i < 400; i++) d = S.remember(d, 'r' + i); ok(d.length === 300 && S.seen(d, 'r399') && !S.seen(d, 'r0'), 'seen list capped');
// snapshot sentences
const N = require(path.join(__dirname, '..', 'src', 'lib', 'siriSnapshot.ts'));
const base = { unit: 'ringgit', today: '2026-12-15', spendToday: 0, spendMonth: 0, topCat: '', topCatAmt: 0, left: null, unpaid: [], subs: [], docs: [], loans: [], tasks: [], events: [], cups: 0, cupGoal: 8, sleep: 0, steps: 0, workoutMin: 0 };
let q = N.buildSnapshot(base);
ok(q.spend === 'You have not logged any spending this month.' && q.money === '' && q.due === 'Nothing is due in the next week.' && q.tasks === 'You have no tasks due today.' && /not logged any water/.test(q.health), 'empty app says so', q);
q = N.buildSnapshot({ ...base, spendToday: 12.5, spendMonth: 340.456, topCat: 'Food', topCatAmt: 100, left: 800, cups: 3, sleep: 6.5, steps: 4000, workoutMin: 30 });
ok(q.spend === 'You spent 12.5 ringgit today and 340.46 ringgit this month. Most of it went on food.' && q.money === 'You have about 800 ringgit left to spend this month.', 'spend and money sentences', q);
ok(q.health === 'You drank 3 cups of water today out of 8. You logged 6.5 hours of sleep. You walked 4000 steps. You moved for 30 minutes today.', 'health sentences', q.health);
ok(N.buildSnapshot({ ...base, left: -20 }).money === 'You are over this month by about 20 ringgit.', 'over budget wording');
q = N.buildSnapshot({ ...base, unpaid: [{ name: 'Car loan', day: 17, amt: 500 }, { name: 'Rent', day: 28, amt: 900 }, { name: 'Phone', day: 14, amt: 60 }], subs: [{ name: 'Netflix', days: 1, price: 45 }, { name: 'Gym', days: 12, price: 80 }], docs: [{ title: 'Passport', days: 20 }, { title: 'Licence', days: 90 }] });
ok(q.due === 'Coming up: Phone (60 ringgit) was due 1 day ago, Netflix renews tomorrow, Car loan (500 ringgit) is due in 2 days and Passport expires in 20 days.', 'due sentence sorted, far items left out', q.due);
q = N.buildSnapshot({ ...base, tasks: [{ n: 'Call bank', d: '2026-12-15', s: 'todo' }, { n: 'Old thing', d: '2026-12-10', s: 'todo' }, { n: 'Done thing', d: '2026-12-15', s: 'done' }], events: [{ n: 'Dentist', d: '2026-12-15' }] });
ok(q.tasks === 'Today you have 1 task: Call bank. 1 task is late: Old thing. Events today: Dentist.', 'tasks sentence', q.tasks);
ok(N.buildSnapshot({ ...base, loans: [{ who: 'Ali', what: 'cash', amount: 50, due: '2026-12-16', dir: 'out' }] }).due === 'Coming up: Ali owes you 50 ringgit, due tomorrow.', 'loan sentence');
console.log(fail ? fail + ' FAILED' : 'siri inbox + summary: all ' + pass + ' checks passed'); process.exit(fail ? 1 : 0);
