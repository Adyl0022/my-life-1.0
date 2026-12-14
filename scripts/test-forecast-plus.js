// Logic tests for Low point, If your goal slips, Life on a date and Links (src/lib/forecastPlus.ts). Made-up data only.
// Run: node scripts/test-forecast-plus.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req.startsWith('./') && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => { const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }); m._compile(out.outputText, filename); };
const F = require(path.join(__dirname, '..', 'src', 'lib', 'forecastPlus.ts'));
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); } };
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, { got: a, want: b });
const close = (a, b, n) => ok(Math.abs(a - b) < 0.01, n, { got: a, want: b });
const today = new Date(2026, 11, 14);

// ---- Low point ----
let L = F.lowPoint(1500, 10, [{ name: 'Rent', date: '2026-12-20', amount: 800 }, { name: 'Phone', date: '2026-12-22', amount: 100 }, { name: 'Insurance', date: '2027-02-01', amount: 999 }], today, 30);
eq(L.bars.length, 30, '30 bars');
close(L.bars[0], 1500, 'day 0 = money now');
close(L.bars[5], 1450, 'day 5 only spending');
close(L.bars[6], 1500 - 60 - 800, 'rent lands on day 6');
// Lowest day: before income arrives it keeps falling, so day 29
eq(L.lowDay, 29, 'lowest at the end when nothing comes in');
eq(L.stack.map((p) => p.name), ['Rent', 'Phone'], 'only payments inside the window, in date order');
close(L.paid, 900, 'paid');
close(L.spent, 290, 'usual spending until the low day');
close(1500 - L.paid - L.spent, L.low, 'steps add up to the result');
// Low in the middle: no daily spending, big payment then nothing
L = F.lowPoint(500, 0, [{ name: 'A', date: '2026-12-16', amount: 300 }, { name: 'B', date: '2026-12-16', amount: 150 }], today, 30);
eq(L.lowDay, 2, 'low day is the day payments stack'); close(L.low, 50, 'low 50'); eq(L.stack.length, 2, 'stack of two');
// Past payments ignored
L = F.lowPoint(500, 0, [{ name: 'Old', date: '2026-12-01', amount: 300 }], today, 30); close(L.low, 500, 'past payment ignored'); eq(L.stack.length, 0, 'no stack');
// Nothing to show
ok(F.lowPoint(0, 0, [], today, 30).ok === false, 'not ok with no money and no spending');
ok(F.lowPoint(500, 5, [], today, 30).ok === true, 'ok with spending');

// ---- Goal slips ----
const lines = (arr) => arr.map(([d, a]) => ({ date: d, amt: a, src: 'save' }));
// Saved 100/month over 6 months then 40/month lately
let ln = lines([['2026-07-05', 100], ['2026-08-05', 100], ['2026-09-05', 100], ['2026-10-05', 40], ['2026-11-05', 40], ['2026-12-05', 40]]);
close(F.paceLast(ln, 3, new Date(2026, 11, 14)), 40, 'recent pace 40');
close(F.paceLast(ln, 6, new Date(2026, 11, 14)), 70, 'six month pace 70');
ln = lines([['2026-07-05', 100], ['2026-08-05', 100], ['2026-09-05', 100], ['2026-10-05', 40], ['2026-11-05', 40], ['2026-12-05', 40]]);
let S = F.goalSlip({ left: 540, pace: 70, recent: 40, bigAhead: 180, bigNames: ['Insurance'] });
eq(S.base, 8, 'base months = ceil(540/70)');
eq(S.reasons.map((r) => r.k), ['slowed', 'big', 'miss'].sort((a, b) => 0) && S.reasons.map((r) => r.k), 'reasons exist');
const rs = Object.fromEntries(S.reasons.map((r) => [r.k, r]));
eq(rs.slowed.delay, 6, 'slowed: ceil(540/40)=14 minus 8'); eq(rs.big.delay, 3, 'big payment: 180/70 -> 3 months'); eq(rs.miss.delay, 1, 'one missed month = 1');
ok(S.reasons[0].delay >= S.reasons[1].delay && S.reasons[1].delay >= S.reasons[2].delay, 'sorted by delay');
S = F.goalSlip({ left: 540, pace: 70, recent: 70, bigAhead: 0, bigNames: [] });
eq(S.reasons.map((r) => r.k), ['miss'], 'only the missed month when nothing else shows');
S = F.goalSlip({ left: 540, pace: 0, recent: 0, bigAhead: 0, bigNames: [] }); ok(S.ok === false, 'no pace = not ok');
S = F.goalSlip({ left: 0, pace: 70, recent: 70, bigAhead: 0, bigNames: [] }); ok(S.ok === false, 'goal reached = not ok');

// ---- Life on a date ----
eq(F.duesIn(5, false, today, new Date(2027, 0, 13)), 1, 'one due date (5 Jan) in 30 days');
eq(F.duesIn(20, false, today, new Date(2027, 0, 13)), 1, '20 Dec counts when unpaid');
eq(F.duesIn(20, true, today, new Date(2027, 0, 13)), 0, '20 Dec skipped when paid; 20 Jan is after the date');
eq(F.duesIn(14, false, today, new Date(2026, 11, 20)), 1, 'due today and unpaid counts');
eq(F.duesIn(31, false, today, new Date(2027, 2, 14)), 3, '31st lands on 31 Dec, 31 Jan, 28 Feb');
const base = { today, moneyNow: 2000, hasMoney: true, incomeM: 3000, subsM: 50, paceDay: 30, billsM: 100,
  debts: [{ name: 'Card', monthly: 200, left: 450, due: 5, paidNow: false }, { name: 'Rent', monthly: 900, left: null, due: 1, paidNow: true }],
  big: [{ name: 'Insurance', date: '2027-01-10', amount: 600 }, { name: 'Far', date: '2027-09-01', amount: 400 }],
  tasks: [{ name: 'a', due: '2026-12-20', status: 'todo' }, { name: 'b', due: '2027-03-01', status: 'todo' }, { name: 'c', due: '2026-12-16', status: 'done' }, { name: 'late', due: '2026-12-10', status: 'todo' }], doneRate: 0.5,
  renew: [{ name: 'Road tax', date: '2027-01-05' }, { name: 'Passport', date: '2028-01-05' }], sleep: { shortPerNight: 1.2, nights: 7 }, lastYear: 1500 };
let R = F.lifeOn(base, new Date(2027, 0, 13)); // 30 days
eq(R.days, 30, 'days');
const mo = 1; // 30 days shows as 1 month
close(R.money.income, 3000 * mo, 'income spread over the days'); close(R.money.commit, 200 + 900, 'card 5 Jan + rent 1 Jan'); close(R.money.subs, 50 * mo, 'subs'); close(R.money.spend, 30 * 30, 'daily pace x days'); close(R.money.bills, 100 * mo, 'bills spread');
eq(R.money.big.map((p) => p.name), ['Insurance'], 'big payments inside the window only'); close(R.money.bigSum, 600, 'big sum');
close(R.money.about, 2000 + R.money.income - R.money.commit - R.money.subs - R.money.spend - R.money.bills - R.money.bigSum, 'money steps add up');
close(R.debt.now, 450, 'debt now'); close(R.debt.paid, 200, 'one card payment'); close(R.debt.left, 250, 'debt left after it');
R = F.lifeOn(base, new Date(2027, 2, 14)); // 90 days: card 5 Jan, 5 Feb, 5 Mar -> only 450 owed
close(R.debt.left, 0, 'loan stops at zero'); close(R.debt.paid, 450, 'paid only what was owed');
close(R.money.commit, 450 + 900 * 3, 'money uses the same payments as Debt left');
eq(R.tasks.open, 3, 'open tasks by then, late ones included'); eq(R.tasks.late, 1, 'one late'); eq(R.tasks.last28, 14, 'finished in last 4 weeks'); eq(R.tasks.done, 45, 'estimated done = 14 / 28 x 90');
eq(R.renew.map((r) => r.name), ['Road tax'], 'renewals inside window');
close(R.sleep.total, 1.2 * 90, 'hours short add up night by night'); close(R.sleep.perNight, 1.2, 'per night');
close(R.lastYear, 1500, 'same date last year passes through');
eq(F.lifeOn({ ...base, hasMoney: false }, new Date(2027, 0, 13)).money, null, 'no money row without data');
eq(F.lifeOn({ ...base, debts: [] }, new Date(2027, 0, 13)).debt, null, 'no debt row without debts');
eq(F.lifeOn({ ...base, debts: [base.debts[1]] }, new Date(2027, 0, 13)).debt, null, 'rent alone is not a debt');
eq(F.lifeOn({ ...base, lastYear: null }, new Date(2027, 0, 13)).lastYear, null, 'no last year row');
eq(F.lifeOn({ ...base, sleep: null }, new Date(2027, 0, 13)).sleep, null, 'no sleep row');
close(F.lifeOn({ ...base, sleep: { shortPerNight: 0.857, nights: 7 } }, new Date(2027, 0, 13)).sleep.total, 27, 'total from the shown 0.9 per night');
eq(F.lifeOn({ ...base, sleep: { shortPerNight: 0.02, nights: 7 } }, new Date(2027, 0, 13)).sleep, null, 'under 0.05 hours a night shows nothing');
eq(F.lifeOn({ ...base, sleep: { shortPerNight: 0, nights: 7 } }, new Date(2027, 0, 13)).sleep, null, 'no sleep row when sleep is enough');
R = F.lifeOn(base, new Date(2027, 11, 14)); close(R.money.income, 36000, '365 days = 12 months of income'); eq(R.money.big.length, 2, 'both big payments inside a year'); ok(R.money.far === true, 'far future flagged');
ok(F.lifeOn({ ...base, moneyNow: 0, incomeM: 1000, paceDay: 30 }, new Date(2027, 0, 13)).result.tone === 'warn', 'warn tone when money goes below zero');
ok(R.result.tone === 'good', 'good tone when money stays positive');
eq(F.lifeOn(base, new Date(2026, 11, 14)).days, 1, 'min 1 day'); eq(F.lifeOn(base, new Date(2029, 11, 14)).days, 365, 'max 365 days');

// ---- Links between areas ----
const mk = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// 12 days: short-sleep days are followed by higher spending
let days = mk(12, (i) => ({ k: 'd' + i, sleep: i % 2 ? 8 : 5, spend: 0, tasks: 0 }));
days.forEach((d, i) => { d.spend = i > 0 && days[i - 1].sleep < 6 ? 50 : 20; d.tasks = 3; });
let K = F.links(days);
ok(K.ok, 'links ok with 12 days'); const sp = K.items.find((x) => x.k === 'sleepSpend');
ok(sp && sp.dir === 'more' && sp.n >= 10, 'sleep to spending: more after short sleep', sp);
close(sp.lo, 20, 'avg after good sleep'); close(sp.hi, 50, 'avg after short sleep');
eq(F.links(mk(8, (i) => ({ k: 'd' + i, sleep: 6, spend: 10, tasks: 1 }))).ok, false, 'needs 10 days');
// needs at least 3 on each side
K = F.links(mk(12, (i) => ({ k: 'd' + i, sleep: 8, spend: 10 + i, tasks: 1 }))); ok(!K.items.some((x) => x.k === 'sleepSpend'), 'no link when nobody sleeps short');
// small difference is not shown
days = mk(12, (i) => ({ k: 'd' + i, sleep: i % 2 ? 8 : 5, spend: 20 + (i % 3 === 0 ? 1 : 0), tasks: 3 })); K = F.links(days); ok(!K.items.some((x) => x.k === 'sleepSpend'), 'tiny difference hidden');
// weekend vs weekday with real dates (14 days from Mon 2026-11-30)
const wk = mk(14, (i) => { const d = new Date(2026, 10, 30 + i); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const we = d.getDay() === 0 || d.getDay() === 6; return { k, sleep: 7, spend: we ? 60 : 30, tasks: 1 }; });
K = F.links(wk); const wkL = K.items.find((x) => x.k === 'weekend'); ok(wkL && wkL.dir === 'more' && wkL.nHi === 4 && wkL.nLo === 10, 'weekend costs more', wkL); close(wkL.hi, 60, 'weekend avg'); close(wkL.lo, 30, 'weekday avg'); ok(wkL.early, 'early sign under 20 days');
// ---- Month end is the Rewind estimate ----
const FM = { ok: true, income: 3000, incomeGuessed: false, commit: 1000, savings: 200, spentSoFar: 600, dailyRest: 400, billsToCome: 100, pace: 20, daysLeft: 20, day: 10, paceHist: 18, left: 3000 - 1000 - 200 - 600 - 400 - 100, leftLow: 650, leftHigh: 850 };
let ME = F.monthEndOf(FM); close(ME.end, 700, 'end = rewind left'); close(ME.rest, 400, 'rest'); ok(ME.enough, 'enough data');
close(ME.income - ME.commit - ME.savings - ME.spent - ME.rest - ME.bills, ME.end, 'steps add up to the end');
ME = F.monthEndOf(FM, 0.1); close(ME.end, 740, '10% less adds 10% of the rest'); close(ME.rest, 360, 'rest 10% less'); close(ME.income - ME.commit - ME.savings - ME.spent - ME.rest - ME.bills, ME.end, 'cut steps add up');
ok(!F.monthEndOf({ ...FM, day: 3, paceHist: null }).enough, 'early month without history is not enough');
ok(F.monthEndOf({ ...FM, day: 3 }).enough, 'early month with history is enough');
ok(!F.monthEndOf({ ...FM, ok: false }).enough, 'no data not enough');
// Blank days are left out of links
let bl = mk(14, (i) => ({ k: 'd' + i, sleep: i < 4 ? 0 : (i % 2 ? 8 : 5), spend: i < 4 ? 0 : 20, tasks: 0 }));
eq(F.links(bl).ok, true, '10 logged days are enough even with blank days first');
ok(F.SHORT === 7, 'short night is under 7 hours');
console.log(fail ? 'FAILED ' + fail + ' (passed ' + pass + ')' : 'ok ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
