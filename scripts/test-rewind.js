// Logic tests for Finance Rewind (src/lib/rewind.ts) with made-up data. Nothing is read from or written to the app.
// Run: node scripts/test-rewind.js
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const Module = require('module');

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req.startsWith('./') && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) {
    const f = path.join(path.dirname(parent.filename), req + '.ts');
    if (fs.existsSync(f)) return f;
  }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } });
  m._compile(out.outputText, filename);
};
const R = require(path.join(__dirname, '..', 'src', 'lib', 'rewind.ts'));

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b });

// ---- month helpers
eq(R.ymShift('2026-11', -1), '2026-10', 'shift back one month');
eq(R.ymShift('2026-01', -1), '2025-12', 'shift back over a year');
eq(R.ymShift('2026-12', 1), '2027-01', 'shift forward over a year');
eq(R.ymShift('2026-03', -14), '2025-01', 'shift back 14 months');
eq(R.monthsBack('2026-11', 3), ['2026-09', '2026-10', '2026-11'], 'three months ending now');

// ---- sample data (all made up)
const inc = { '2026-10': { Salary: 3000, Other: 200 }, '2026-11': { Salary: 3000, Other: 200 } };
const spends = [
  { amt: 430, date: '2026-10-05', cat: 'Food' }, { amt: 330, date: '2026-10-09', cat: 'Bills' },
  { amt: 280, date: '2026-10-12', cat: 'Transport' }, { amt: 140, date: '2026-10-20', cat: 'Other' },
  { amt: 300, date: '2026-10-28', cat: 'Savings' },
  { amt: 520, date: '2026-11-03', cat: 'Food' }, { amt: 410, date: '2026-11-08', cat: 'Bills' },
  { amt: 300, date: '2026-11-11', cat: 'Transport' }, { amt: 220, date: '2026-11-19', cat: 'Other' },
  { amt: 400, date: '2026-11-25', cat: 'Savings' },
];
const accounts = [
  { name: 'Bank', liab: false, start: 3000, since: '2026-01-01', lines: [{ date: '2026-10-10', delta: 800 }, { date: '2026-11-10', delta: 300 }] },
  { name: 'Cash', liab: false, start: 1000, since: '2026-01-01', lines: [{ date: '2026-11-02', delta: 200 }] },
  { name: 'Card', liab: true, start: 0, since: '2026-01-01', lines: [{ date: '2026-11-05', delta: 100 }] },
  { name: 'New wallet', liab: false, start: 50, since: '2026-11-15', lines: [] },
];
const IN = { inc, spends, commitOf: () => 767, commitRowsOf: () => [{ name: 'Motor loan', amt: 467 }, { name: 'Personal loan', amt: 300 }], accounts };

// ---- one month
const m = R.monthFigures(IN, '2026-11');
eq(m.income, 3200, 'income adds every source');
eq(m.spent, 1450, 'spent leaves savings out');
eq(m.savings, 400, 'savings counted apart');
eq(m.commit, 767, 'commitments from the caller');
eq(m.byCat.Food, 520, 'category total');
eq(m.byCat.Savings, undefined, 'savings is not a spending category');
ok(m.has, 'month with data has data');
ok(!R.monthFigures(IN, '2026-02').has, 'empty month has no data');

// ---- accounts at month end
eq(R.accountsAt(IN, '2026-10').total, 3000 + 800 + 1000, 'accounts total at end of October');
eq(R.accountsAt(IN, '2026-11').total, 3000 + 800 + 300 + 1000 + 200 - 100 + 50, 'November counts new wallet and subtracts the card');
eq(R.accountsAt(IN, '2026-10').rows.length, 3, 'October skips an account that did not exist yet');
eq(R.accountsAt(IN, '2026-11').rows.find((r) => r.name === 'Card').amt, -100, 'card shows as money owed');
ok(R.accountsAt({ ...IN, accounts: [] }, '2026-11').total === 0, 'no accounts is 0');

// ---- compare two numbers
eq(R.compare(1450, 1180, 'down'), { diff: 270, pct: 23, better: false }, 'spent went up is worse');
eq(R.compare(3200, 3200, 'up'), { diff: 0, pct: 0, better: null }, 'same is neutral');
eq(R.compare(400, 300, 'up'), { diff: 100, pct: 33, better: true }, 'savings up is better');
eq(R.compare(5, 0, 'up'), { diff: 5, pct: 0, better: true }, 'last month zero gives no percentage');
eq(R.compare(0, 0, 'up').better, null, 'both zero is neutral');
eq(R.compare(-50, 100, 'up').diff, -150, 'negative values work');

// ---- six items
const it = R.rewindItems(IN, '2026-11', '2026-10');
eq(it.map((x) => x.key), ['income', 'spent', 'savings', 'categories', 'commitments', 'accounts'], 'six items in order');
const by = Object.fromEntries(it.map((x) => [x.key, x]));
eq([by.spent.now, by.spent.prev], [1450, 1180], 'spent now and last month');
eq([by.income.now, by.income.prev], [3200, 3200], 'income both months');
eq([by.savings.now, by.savings.prev], [400, 300], 'savings both months');
eq(by.categories.title, 'Food', 'top category named');
eq([by.categories.now, by.categories.prev], [520, 430], 'top category both months');
eq(by.categories.share, 36, 'top category share of spending');
eq(by.spent.share, 45, 'spent share of income');
eq(by.savings.share, 13, 'savings share of income');
eq(by.commitments.share, 24, 'commitments share of income');
eq(by.income.share, null, 'income has no gauge');
eq(by.accounts.share, null, 'accounts has no gauge');
eq(by.spent.good, 'down', 'less spending is good');
eq(by.income.good, 'up', 'more income is good');
eq(by.spent.history.length, 6, 'six months of history');
eq(by.spent.history[5], 1450, 'history ends with this month');
eq(by.spent.history[4], 1180, 'history has last month before it');
eq(by.spent.rows[0], { name: 'Food', now: 520, prev: 430 }, 'rows sorted by this month, biggest first');
ok(by.spent.rows.length <= 5, 'at most five rows');
eq(by.commitments.rows.length, 2, 'commitment rows');
eq(by.accounts.rows.find((r) => r.name === 'Bank'), { name: 'Bank', now: 4100, prev: 3800 }, 'account row both months');

// ---- percent text
eq(R.pctLabel(23), '+23%', 'positive percent has a plus');
eq(R.pctLabel(-5), '-5%', 'negative percent');
eq(R.pctLabel(0), '0%', 'zero percent');
eq(R.pctLabel(7099905), '>999%', 'huge percent is capped');
eq(R.pctLabel(-5000), '<-999%', 'huge drop is capped');

// ---- stats on history
const st = R.historyStats([100, 300, 200, 50, 400, 250]);
eq(st, { avg: 217, hi: 4, lo: 3 }, 'average, highest and lowest month');
eq(R.historyStats([]), { avg: 0, hi: 0, lo: 0 }, 'empty history is safe');

// ---- category rows: more than five categories become "Other"
const many = [];
['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach((c, i) => many.push({ amt: 100 - i * 10, date: '2026-11-04', cat: c }));
const it2 = R.rewindItems({ ...IN, spends: many }, '2026-11', '2026-10');
const sp2 = it2.find((x) => x.key === 'spent');
eq(sp2.rows.length, 5, 'long list is cut to five');
eq(sp2.rows[4].name, 'Other', 'last row groups the rest');
eq(sp2.rows.reduce((a, r) => a + r.now, 0), sp2.now, 'rows still add up to the total');

// ---- full lists and trend
eq(R.categoryRows(IN, '2026-11', '2026-10').map((r) => r.name), ['Food', 'Bills', 'Transport', 'Other'], 'all categories listed');
eq(R.accountRows(IN, '2026-11', '2026-10').length, 4, 'all accounts listed');
const tr = R.trendRows(IN, '2026-11', 6);
eq(tr.length, 6, 'trend has six months');
eq(tr[5].rate, 13, 'savings rate of 400 on 3,200 income');
eq(tr[0].rate, null, 'no income means no savings rate');

// ---- picking months
eq(R.defaultPair('2026-12'), { a: '2026-12', b: '2026-11' }, 'default compares this month with last month');
ok(R.canCompare('2026-11', '2026-10'), 'two different months can be compared');
ok(!R.canCompare('2026-11', '2026-11'), 'same month cannot');

// ---- short amounts for small boxes
eq(R.shortAmount(1250000, 2, 'en-US'), '1.25M', 'million in English');
eq(R.shortAmount(5890, 2, 'en-US'), '5.89K', 'thousand in English');
eq(R.shortAmount(950, 2, 'en-US'), '950', 'small numbers stay whole');
eq(R.shortAmount(-1250000, 2, 'en-US'), '-1.25M', 'negative keeps sign');
ok(typeof R.shortAmount(999999999.99, 2, 'de-DE') === 'string' && R.shortAmount(999999999.99, 2, 'de-DE').length < 12, 'biggest amount stays short in German');
ok(R.shortAmount(1250000, 2, 'xx-INVALID') !== '', 'bad locale falls back');

// ---- fit: full text first, short text only when it does not fit
eq(R.fitAmount(5890, 2, 'en-US', 100), '5,890.00', 'wide room keeps the full amount');
eq(R.fitAmount(999999999.99, 2, 'en-US', 6), '1B', 'narrow room uses the short amount');
ok(R.fitAmount(999999999.99, 2, 'en-US', 40).length <= 40, 'result never longer than the room');

// ---- Future
const fIn = (spends, inc) => ({ inc: inc || { '2026-09': { S: 3000 }, '2026-10': { S: 3000 }, '2026-11': { S: 3000 }, '2026-12': { S: 3000 } }, spends, commitOf: () => 500, commitRowsOf: () => [], accounts: [] });
// Past 3 months: 30 a day of food (every day) and one 300 bill each month.
const histSp = [];
['2026-09', '2026-10', '2026-11'].forEach((ym) => { const n = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(); for (let i = 1; i <= n; i++) histSp.push({ amt: 30, date: ym + '-' + String(i).padStart(2, '0'), cat: 'Food' }); histSp.push({ amt: 300, date: ym + '-15', cat: 'Bills' }); });
// This month so far: day 10, 40 a day (a bit more than usual), no bill yet.
const curSp = []; for (let i = 1; i <= 10; i++) curSp.push({ amt: 40, date: '2026-12-' + String(i).padStart(2, '0'), cat: 'Food' });
const F = R.forecastMonth(fIn([...histSp, ...curSp]), '2026-12', new Date(2026, 11, 10), 2000, 500);
eq(F.day, 10, 'forecast day of month');
eq(F.daysLeft, 21, 'days left in December after today');
eq(F.spentSoFar, 400, 'spent so far');
eq(F.paceNow, 40, 'pace this month');
eq(F.paceHist, 30, 'pace of past months');
eq(F.weightNow, 0.5, 'day 10 gives this month half the weight');
eq(F.pace, 35, 'blended pace');
eq(F.dailyRest, 735, 'rest of the month day to day');
eq(F.billsToCome, 300, 'usual bill still to come');
eq(F.spent, 1435, 'expected spending by month end');
ok(F.low <= F.spent && F.high >= F.spent, 'range holds the guess');
eq(F.left, 3000 - 500 - 1435, 'expected money left');
eq(F.level, 'good', 'enough history gives a good guess');
eq(F.byCat.Bills, 300, 'bills to come land in Bills');
eq(F.byCat.Food, 1135, 'food so far plus the rest');
eq(F.accountsEnd, 2000 - 735 - 300 - 500, 'accounts at month end');
// Last day: nothing left to guess.
const Fe = R.forecastMonth(fIn([...histSp, ...curSp]), '2026-12', new Date(2026, 11, 31), 0, 0);
eq([Fe.daysLeft, Fe.dailyRest, Fe.billsToCome, Fe.spent], [0, 0, 0, 400], 'last day uses only real spending');
const FI = R.futureItems(fIn([...histSp, ...curSp]), F);
eq(FI.map((x) => x.key), ['income', 'spent', 'savings', 'categories', 'commitments', 'accounts'], 'future has the same six panels');
eq(FI[1].now, 1435, 'future spent is the guess');
eq(FI[1].prev, 1200, 'compared with last month (30 days of 30 plus a 300 bill)');
eq(FI[1].history.length, 6, 'future history has six points');
eq(FI[1].history[5], 1435, 'last point is the guess');
// A one-off big buy does not blow up the guess.
const Fb = R.forecastMonth(fIn([...histSp, ...curSp, { amt: 2500, date: '2026-12-03', cat: 'Shopping' }]), '2026-12', new Date(2026, 11, 10), 0, 0);
eq(Fb.pace, 35, 'big one-off left out of the pace');
eq(Fb.spent, 1435 + 2500, 'big one-off still counted once');
// New user, day 2, nothing before: an early guess from this month only.
const Fn = R.forecastMonth(fIn([{ amt: 20, date: '2026-12-01', cat: 'Food' }, { amt: 20, date: '2026-12-02', cat: 'Food' }], { '2026-12': { S: 2000 } }), '2026-12', new Date(2026, 11, 2), 0, 0);
eq(Fn.level, 'early', 'no history at day 2 is an early guess');
eq(Fn.pace, 20, 'early pace from this month only');
// No income saved yet this month: guessed from past months.
const Fi = R.forecastMonth(fIn(histSp, { '2026-10': { S: 2800 }, '2026-11': { S: 3200 } }), '2026-12', new Date(2026, 11, 5), 0, 0);
ok(Fi.incomeGuessed && Fi.income === 3000, 'income guessed from past months');
// February in a leap year.
eq(R.forecastMonth(fIn([]), '2028-02', new Date(2028, 1, 10), 0, 0).dim, 29, 'leap year February has 29 days');

// ---- income names
eq(R.incomeName('salary'), 'Basic salary', 'income key shown with its My Finance name');
eq(R.incomeName('holiday'), 'Public holiday work', 'holiday key shown in full');
eq(R.incomeName('bonus'), 'Bonus', 'unknown key starts with a capital');
const itN = R.rewindItems({ ...IN, inc: { '2026-11': { salary: 3000, overtime: 150 }, '2026-10': { salary: 3000 } } }, '2026-11', '2026-10');
eq(itN[0].rows.map((r) => r.name), ['Basic salary', 'Overtime'], 'income rows use readable names');

// ---- wiring: Assistant, search and the screen route
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
ok(/Open Finance Rewind/.test(rd('src/lib/assistantBrain.ts')) && /Rewind\.dc\.html/.test(rd('src/lib/assistantBrain.ts')), 'Assistant explains Finance Rewind and opens it');
ok(/'Rewind\.dc\.html': '\/rewind'/.test(rd('src/lib/routes.ts')), 'route to the Rewind screen');
ok(/"t": "Finance Rewind"/.test(rd('src/data/searchIndex.ts')), 'Finance Rewind can be found in search');
ok(/Finance Rewind/.test(rd('src/lib/legal.ts')), "What's new mentions Finance Rewind");
ok(!/toLocaleString\('en-MY'/.test(rd('src/app/rewind.tsx') + rd('src/app/finance.tsx')), 'money follows the country, not a fixed format');

// ---- Audit fixes (14 Dec 2026) ----
// 1. Commitment rows add up to the commitments total: subscriptions still to come get their own row.
eq(R.commitRows([{ name: 'Motor loan', amt: 467 }], 15), [{ name: 'Motor loan', amt: 467 }, { name: 'Subscriptions still to come', amt: 15 }], 'subscriptions still to come have their own row');
eq(R.commitRows([{ name: 'Motor loan', amt: 467 }], 0), [{ name: 'Motor loan', amt: 467 }], 'no extra row when nothing is still to come');
const dC = { inc: { '2026-11': { S: 3000 }, '2026-12': { S: 3000 } }, spends: [{ amt: 10, date: '2026-11-02', cat: 'Food' }, { amt: 10, date: '2026-12-02', cat: 'Food' }],
  commitOf: (ym) => 467 + (ym === '2026-12' ? 15 : 0), commitRowsOf: (ym) => R.commitRows([{ name: 'Motor loan', amt: 467 }], ym === '2026-12' ? 15 : 0), accounts: [] };
const cIt = R.rewindItems(dC, '2026-12', '2026-11').find((x) => x.key === 'commitments');
eq(cIt.rows.reduce((a, r) => a + r.now, 0), cIt.now, 'commitment rows add up to the tile');
// 2. A note explains why this month can show subscriptions that past months do not.
ok(/Subscriptions still to come/.test(cIt.note || '') && /Spent/.test(cIt.note || ''), 'commitments note explains subscriptions', cIt.note);
eq(R.rewindItems(dC, '2026-11', '2026-10').find((x) => x.key === 'commitments').note, undefined, 'no note without subscriptions still to come');
// 3. The accounts item says that cards and loans are taken off.
ok(/[Cc]ards/.test(R.rewindItems(dC, '2026-12', '2026-11').find((x) => x.key === 'accounts').note || ''), 'accounts note says cards are taken off');
// 4. When income is guessed and usually goes into an account, it is added to the accounts at the end of the month.
const dI = (linked) => ({ ...fIn([...histSp, { amt: 20, date: '2027-01-01', cat: 'Food' }, { amt: 20, date: '2027-01-02', cat: 'Food' }], { '2026-10': { S: 3000 }, '2026-11': { S: 3000 }, '2026-12': { S: 3000 } }), incLinked: (ym) => linked && ym >= '2026-10' });
const Fl = R.forecastMonth(dI(true), '2027-01', new Date(2027, 0, 3), 1000, 500);
eq(Fl.incomeGuessed, true, 'January income is guessed'); eq(Fl.incomeToCome, 3000, 'guessed income usually paid into an account is still to come');
eq(Fl.accountsEnd, Math.round((1000 + 3000 - Fl.dailyRest - Fl.billsToCome - 500) * 100) / 100, 'accounts at the end add the income still to come');
const Fu = R.forecastMonth(dI(false), '2027-01', new Date(2027, 0, 3), 1000, 500);
eq(Fu.incomeToCome, 0, 'income not linked to an account is not added to accounts'); eq(Fu.accountsEnd, Math.round((1000 - Fu.dailyRest - Fu.billsToCome - 500) * 100) / 100, 'accounts end without unlinked income');
eq(R.forecastMonth(fIn([...histSp, ...curSp]), '2026-12', new Date(2026, 11, 10), 2000, 500).incomeToCome, 0, 'income already saved this month is not added again');
// 5. The screen follows the calendar: it re-reads the date when the app comes back and each minute.
ok(/AppState/.test(rd('src/app/rewind.tsx')) && /setInterval/.test(rd('src/app/rewind.tsx')), 'Rewind re-reads the date when the app comes back');

console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
