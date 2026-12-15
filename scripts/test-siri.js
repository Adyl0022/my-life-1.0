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
// snapshot lines (each topic is a list of short lines)
const N = require(path.join(__dirname, '..', 'src', 'lib', 'siriSnapshot.ts'));
const base = { unit: 'ringgit', today: '2026-12-15', spendToday: 0, spendMonth: 0, topCat: '', topCatAmt: 0, left: null, unpaid: [], subs: [], docs: [], loans: [], tasks: [], events: [], cups: 0, cupGoal: 8, sleep: 0, steps: 0, workoutMin: 0 };
const J = (a) => JSON.stringify(a);
let q = N.buildSnapshot(base);
ok(J(q.spend) === J(['You have not logged any spending this month.']) && q.money.length === 0 && J(q.due) === J(['Nothing is due in the next week.']) && J(q.tasks) === J(['You have no tasks due today.']) && /not logged any water/.test(q.health[0]) && J(q.healthShort) === J(['Nothing is logged for health today.']), 'empty app says so', q);
ok(q.healthDay.length === 0 && q.week.length === 0 && q.healthWeek.length === 0 && q.accounts.length === 0 && q.topCat.length === 0, 'new topics are empty when the app gives nothing');
q = N.buildSnapshot({ ...base, spendToday: 12.5, spendMonth: 340.456, topCat: 'Food', topCatAmt: 100, left: 800, cups: 3, sleep: 6.5, steps: 4000, workoutMin: 30 });
ok(J(q.spend) === J(['You spent 12.5 ringgit today and 340.46 ringgit this month.']) && J(q.money) === J(['You have about 800 ringgit left to spend this month.']) && J(q.topCat) === J(['Most of this month went on food: 100 ringgit.']), 'spend, money and top category lines', q);
ok(J(q.health) === J(['You drank 3 cups of water today out of 8.', 'You logged 6.5 hours of sleep.', 'You walked 4000 steps.', 'You moved for 30 minutes today.']), 'health lines', q.health);
ok(J(q.healthShort) === J(['Health today: 3 cups of water, 6.5 hours of sleep, 4000 steps and 30 minutes of movement.']), 'short health is one line', q.healthShort);
ok(N.buildSnapshot({ ...base, left: -20 }).money[0] === 'You are over this month by about 20 ringgit.', 'over budget wording');
q = N.buildSnapshot({ ...base, unpaid: [{ name: 'Car loan', day: 17, amt: 500 }, { name: 'Rent', day: 28, amt: 900 }, { name: 'Phone', day: 14, amt: 60 }], subs: [{ name: 'Netflix', days: 1, price: 45 }, { name: 'Gym', days: 12, price: 80 }], docs: [{ title: 'Passport', days: 20 }, { title: 'Licence', days: 90 }] });
ok(J(q.due) === J(['Coming up:', 'Phone (60 ringgit) was due 1 day ago.', 'Netflix renews tomorrow.', 'Car loan (500 ringgit) is due in 2 days.', 'Passport expires in 20 days.']), 'due lines sorted, far items left out', q.due);
q = N.buildSnapshot({ ...base, unpaid: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ name: 'Bill ' + n, day: 15 + (n % 3), amt: n })) });
ok(q.due.length === 7 && q.due[0] === 'Coming up:' && q.due[6] === 'And 2 more.', 'only five due items, the rest counted', q.due);
q = N.buildSnapshot({ ...base, tasks: [{ n: 'Call bank', d: '2026-12-15', s: 'todo' }, { n: 'Old thing', d: '2026-12-10', s: 'todo' }, { n: 'Done thing', d: '2026-12-15', s: 'done' }], events: [{ n: 'Dentist', d: '2026-12-15' }] });
ok(J(q.tasks) === J(['Today you have 1 task: Call bank.', '1 task is late: Old thing.', 'Events today: Dentist.']), 'task lines', q.tasks);
ok(J(N.buildSnapshot({ ...base, loans: [{ who: 'Ali', what: 'cash', amount: 50, due: '2026-12-16', dir: 'out' }] }).due) === J(['Coming up:', 'Ali owes you 50 ringgit, due tomorrow.']), 'loan line');
// yesterday, week, accounts
q = N.buildSnapshot({ ...base, spendToday: 12, spendMonth: 100, spendYest: 20 });
ok(q.spend[1] === 'Yesterday you spent 20 ringgit. Today is 8 ringgit less.', 'yesterday is compared', q.spend);
q = N.buildSnapshot({ ...base, spendToday: 30, spendMonth: 100, spendYest: 20 }); ok(q.spend[1] === 'Yesterday you spent 20 ringgit. Today is 10 ringgit more.', 'more than yesterday');
q = N.buildSnapshot({ ...base, spendToday: 20, spendMonth: 100, spendYest: 20 }); ok(q.spend[1] === 'Yesterday you spent 20 ringgit. Today is the same.', 'same as yesterday');
ok(N.buildSnapshot({ ...base, spendYest: 0 }).spend.length === 1, 'no yesterday line when nothing was spent either day');
q = N.buildSnapshot({ ...base, spendToday: 0, spendMonth: 100, spendYest: 300.1 }); ok(q.spend[1] === 'Yesterday you spent 300.1 ringgit. Today you have spent nothing yet.', 'empty today is said as nothing spent yet', q.spend);
q = N.buildSnapshot({ ...base, spendToday: 15, spendMonth: 100, spendYest: 0 }); ok(q.spend[1] === 'Yesterday you did not spend anything. Today is 15 ringgit more.', 'empty yesterday is said as nothing spent', q.spend);
q = N.buildSnapshot({ ...base, spendWeek: 150, spendLastWeek: 200, weekAvg: { cups: 5, sleep: 6.5, steps: 4000 }, lastWeekAvg: { cups: 6, sleep: 7, steps: 5200 }, yest: { cups: 6, sleep: 7, steps: 5000 } });
ok(q.week[0] === 'This week you spent 150 ringgit, against 200 ringgit on the same days last week. That is 50 ringgit less.', 'week spending', q.week);
ok(J(q.healthWeek) === J(['Sleep: 6.5 hours a night this week, 7 last week.', 'Water: 5 cups a day this week, 6 last week.', 'Steps: 4000 a day this week, 5200 last week.']), 'week health', q.healthWeek);
ok(J(q.healthDay) === J(['Yesterday you had 6 cups of water, 7 hours of sleep and 5000 steps.']), 'yesterday health', q.healthDay);
ok(J(N.buildSnapshot({ ...base, yest: { cups: 0, sleep: 0, steps: 0 } }).healthDay) === J(['Nothing was logged for health yesterday.']), 'nothing logged yesterday');
q = N.buildSnapshot({ ...base, accounts: [{ name: 'Maybank', bal: 1200.5, owe: false }, { name: 'Card', bal: -300, owe: true }] });
ok(J(q.accounts) === J(['Maybank: 1200.5 ringgit.', 'Card: you owe 300 ringgit.']), 'account lines', q.accounts);
q = N.buildSnapshot({ ...base, accounts: Array.from({ length: 11 }, (_, i) => ({ name: 'Acc ' + i, bal: i, owe: false })) });
ok(q.accounts.length === 9 && q.accounts[8] === 'And 3 more.', 'only eight accounts, the rest counted', q.accounts);
// dates and sums
ok(J(N.periodsOf('2026-12-15')) === J({ yest: '2026-12-14', thisFrom: '2026-12-14', lastFrom: '2026-12-07', lastTo: '2026-12-08', days: 2 }), 'Tuesday: two days of the week, same two days last week', N.periodsOf('2026-12-15'));
ok(N.periodsOf('2026-12-14').days === 1 && N.periodsOf('2026-12-20').days === 7 && N.periodsOf('2026-12-20').thisFrom === '2026-12-14', 'Monday is day one, Sunday is day seven');
ok(N.periodsOf('2027-01-01').yest === '2026-12-31', 'yesterday crosses the year');
const spl = [{ date: '2026-12-14', amt: 20, cat: 'Food' }, { date: '2026-12-15', amt: '12,5', cat: 'Food' }, { date: '2026-12-15', amt: 99, cat: 'Savings' }, { date: '2026-12-08', amt: 5, cat: 'Other' }, { date: '2026-12-01', amt: 7, cat: 'Other' }];
ok(N.sumSpends(spl, '2026-12-14', '2026-12-15') === 32.5 && N.sumSpends(spl, '2026-12-14', '2026-12-14') === 20 && N.sumSpends(spl, '2026-12-07', '2026-12-08') === 5 && N.sumSpends([], 'a', 'b') === 0, 'spending sums skip savings and other dates');
// prayer times: only the times are kept; "next prayer" is worked out when Siri is asked
const PT = (l) => l.map(([name, h, m]) => ({ name, h, m, time12: ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm') }));
q = N.buildSnapshot({ ...base, prayer: { today: PT([['Subuh', 5, 50], ['Zohor', 13, 15]]), tomorrow: PT([['Subuh', 5, 51]]) } });
ok(J(q.prayerTimes) === J({ date: '2026-12-15', today: [{ n: 'Subuh', t: '5:50 am', m: 350 }, { n: 'Zohor', t: '1:15 pm', m: 795 }], tomorrow: [{ n: 'Subuh', t: '5:51 am', m: 351 }] }), 'prayer times kept as short entries', q.prayerTimes);
ok(N.buildSnapshot(base).prayerTimes === undefined && N.buildSnapshot({ ...base, prayer: { today: [], tomorrow: [] } }).prayerTimes === undefined, 'no prayer times, no prayer entry');
// the biggest summary still fits the 6000 characters the database allows
const big = N.buildSnapshot({ ...base, spendToday: 123456.78, spendMonth: 987654.32, topCat: 'Entertainment and subscriptions', topCatAmt: 99999.99, left: 123456.78, spendYest: 55555.55, spendWeek: 77777.77, spendLastWeek: 88888.88,
  unpaid: Array.from({ length: 12 }, (_, i) => ({ name: 'A very long commitment name number ' + i, day: 15 + (i % 3), amt: 123456.78 })), subs: Array.from({ length: 10 }, (_, i) => ({ name: 'Subscription with a long name ' + i, days: i % 7, price: 99 })), docs: [], loans: [],
  tasks: Array.from({ length: 12 }, (_, i) => ({ n: 'A fairly long task name that goes on ' + i, d: i < 6 ? '2026-12-15' : '2026-12-01', s: 'todo' })), events: Array.from({ length: 6 }, (_, i) => ({ n: 'Event with a long name ' + i, d: '2026-12-15' })),
  cups: 12, cupGoal: 12, sleep: 8.5, steps: 25000, workoutMin: 90, yest: { cups: 12, sleep: 8.5, steps: 25000 }, weekAvg: { cups: 12.5, sleep: 8.25, steps: 25000.5 }, lastWeekAvg: { cups: 11.5, sleep: 7.75, steps: 21000.5 },
  accounts: Array.from({ length: 20 }, (_, i) => ({ name: 'An account with a rather long name ' + i, bal: 1234567.89, owe: i % 3 === 0 })),
  prayer: { today: PT([['Subuh', 5, 50], ['Zohor', 13, 15], ['Asar', 16, 30], ['Maghrib', 19, 10], ['Isyak', 20, 20]]), tomorrow: PT([['Subuh', 5, 51], ['Zohor', 13, 15], ['Asar', 16, 30], ['Maghrib', 19, 10], ['Isyak', 20, 20]]) } });
ok(JSON.stringify(big).length < 6000, 'the biggest summary fits the 6000 character limit', JSON.stringify(big).length);
console.log(fail ? fail + ' FAILED' : 'siri inbox + summary: all ' + pass + ' checks passed'); process.exit(fail ? 1 : 0);
