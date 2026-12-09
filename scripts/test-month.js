// Logic tests for "Your month" (src/lib/monthSummary.ts) with made-up data. Nothing is read from or written to the app.
// Run: node scripts/test-month.js
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const Module = require('module');

// Load the pure TypeScript files directly (type-only imports are dropped).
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
const M = require(path.join(__dirname, '..', 'src', 'lib', 'monthSummary.ts'));

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); } };
const rm = (n) => 'RM' + (Math.round(n * 100) / 100).toFixed(2);
const pad = (n) => String(n).padStart(2, '0');
const k = (y, m0, d) => y + '-' + pad(m0 + 1) + '-' + pad(d);
const ON = { habit: true, finance: true, planner: true, islamic: true, record: true, documents: true };
const base = (today, over = {}) => ({
  hd: { goal: 8000, days: {}, habits: [], wk: [] }, fin: { inc: {}, spends: [] }, pl: { tasks: [], events: [] }, rec: { data: {} },
  debts: { debts: [], nextId: 1, notify: true, ahead: 1 }, puasa: { days: {} }, sav: { goals: [] }, cg: 8, goal: 8000, rm, today, on: { ...ON },
  acc: { accs: [], moves: [], nextId: 1 }, feeds: {}, docs: { docs: [] }, col: { items: [], loans: [] }, subs: { subs: [] }, notes: { notes: [] }, ...over,
});
const DEC9 = new Date(2026, 11, 9, 15, 0, 0); // Wed 9 Dec 2026
const OLD_KEYS = ['ym', 'label', 'name', 'partial', 'daysIn', 'upto', 'logged', 'hasData', 'score', 'headline', 'story', 'daily', 'stats', 'sections', 'wins', 'improve', 'advice', 'focus', 'prevScore', 'prevName', 'tiles', 'best', 'worst', 'weeks', 'cats', 'awards', 'trend', 'money', 'goalCheck', 'patterns', 'budgets', 'debtList', 'savings', 'position'];

// 1. No data at all
{
  const s = M.buildMonth(base(DEC9), 2026, 10);
  ok(s.hasData === false && s.score === null, '1 empty month has no data and no score', { hasData: s.hasData, score: s.score });
  ok(OLD_KEYS.every((x) => x in s), '1 every field the PDF reads is still there', OLD_KEYS.filter((x) => !(x in s)));
}

// 2. A full month (November) with enough health, money and planner data
const full = () => {
  const i = base(DEC9);
  for (let d = 1; d <= 20; d++) i.hd.days[k(2026, 10, d)] = { mood: 3, cups: 8, sleep: 7.5, steps: 9000 };
  i.fin.inc['2026-11'] = { Salary: 4000 };
  for (let d = 1; d <= 20; d++) i.fin.spends.push({ id: d, amt: 50, date: k(2026, 10, d), cat: 'Food', name: 'Lunch' });
  for (let n = 0; n < 6; n++) i.pl.tasks.push({ name: 'T' + n, due: k(2026, 10, n + 2), status: n < 5 ? 'done' : 'open' });
  i.docs.docs = [{ expiry: '2030-01-01' }, { expiry: '2031-01-01' }, { expiry: '2032-01-01' }];
  return i;
};
{
  const s = M.buildMonth(full(), 2026, 10);
  const keys = s.parts.map((p) => p.k).sort().join(',');
  ok(s.score !== null, '2 full month gets a score', s.scoreNote);
  ok(keys === 'health,money,tasks', '2 score is made of health, money and planner', keys);
  ok(!s.parts.some((p) => p.k === 'documents'), '2 documents are not part of the score');
  ok(s.sections.some((x) => x.k === 'documents'), '2 documents still have their own section');
  ok(s.parts.every((p) => typeof p.basis === 'string' && p.basis.length > 0), '2 every part says what it is based on');
  ok(s.logged === 20, '2 logged days = 20', s.logged);
  ok(s.money && s.money.spent === 1000 && s.money.kept === 3000, '2 money: spent 1000, left 3000', s.money);
  const avgOfParts = Math.round(s.parts.reduce((a, p) => a + p.v, 0) / s.parts.length);
  ok(avgOfParts === s.score, '2 the score is the plain average of its parts', { avgOfParts, score: s.score });
  ok(s.weeks.length === 5 && s.weeks[4].l === 'Days 29-30' && s.weeks[4].n === 2, '2 November has 4 weeks and a 2-day block', s.weeks.map((w) => w.l + '/' + w.n));
  ok(s.cmpLabel === 'October', '2 a full month compares with the whole month before', s.cmpLabel);
}

// 3. Steps counted by the phone only: not "logged", and missing water and sleep are not zeros
{
  const i = base(DEC9);
  for (let d = 1; d <= 12; d++) i.hd.days[k(2026, 10, d)] = { mood: -1, cups: 0, sleep: 0, steps: 8000, hc: 8000 };
  const s = M.buildMonth(i, 2026, 10);
  ok(s.logged === 0, '3 phone-counted steps are not logged days', s.logged);
  ok(s.stepDays === 12, '3 steps counted on 12 days', s.stepDays);
  ok(s.daily[0] === 100, '3 a day with only steps at goal scores 100, not 33', s.daily[0]);
  ok(s.best === null, '3 best day needs two measures, so none here', s.best);
}

// 4. Too little data: no score
{
  const i = base(DEC9);
  for (let d = 1; d <= 3; d++) i.hd.days[k(2026, 10, d)] = { mood: 3, cups: 8, sleep: 8, steps: 9000 };
  i.pl.tasks.push({ name: 'One', due: k(2026, 10, 3), status: 'done' });
  const s = M.buildMonth(i, 2026, 10);
  ok(s.hasData && s.score === null, '4 three days and one task give no score', { score: s.score, parts: s.parts });
  ok(/Not enough data/.test(s.scoreNote), '4 the note says why there is no score', s.scoreNote);
  ok(!s.wins.some((w) => /kept using My Life/.test(w)), '4 no filler praise');
}

// 5. No-spend days only when spending was recorded on enough days
{
  const i = base(DEC9);
  i.fin.spends.push({ id: 1, amt: 30, date: k(2026, 10, 4), cat: 'Food' }, { id: 2, amt: 30, date: k(2026, 10, 9), cat: 'Food' });
  const s = M.buildMonth(i, 2026, 10);
  const money = s.sections.find((x) => x.k === 'money');
  ok(!money.rows.some((r) => /no spending/i.test(r.l)), '5 two spending days: no "no spending" row', money.rows.map((r) => r.l));
  ok(!s.awards.some((a) => /No-spend/.test(a.t)) && !s.wins.some((w) => /no spending/i.test(w)), '5 no award or win for no-spend days');
  const i2 = base(DEC9);
  for (let d = 1; d <= 15; d++) i2.fin.spends.push({ id: d, amt: 20, date: k(2026, 10, d * 2), cat: 'Food' });
  const s2 = M.buildMonth(i2, 2026, 10);
  const row = s2.sections.find((x) => x.k === 'money').rows.find((r) => r.l === 'Days with no spending recorded');
  ok(row && row.v === '15', '5 spending on 15 days: 15 days with no spending recorded', row);
}

// 6. A bill typed in Spending and paid in Commitments is counted once
{
  const i = full();
  i.debts.debts.push({ id: 1, name: 'TNB', bal: 0, monthly: 120, due: 10, since: '2026-01', paid: { '2026-11': 120 }, remind: false, fixed: true });
  i.fin.spends.push({ id: 99, amt: 120, date: k(2026, 10, 10), cat: 'Bills', name: 'TNB' });
  const s = M.buildMonth(i, 2026, 10);
  ok(s.money.spent === 1000 && s.money.bills === 120, '6 the TNB bill is counted once, as a bill', s.money);
  ok(s.notes.some((n) => /counted once/i.test(n)), '6 a note explains it');
}

// 7. Paid and unpaid bills are separate
{
  const i = full();
  i.debts.debts.push({ id: 1, name: 'Water', bal: 0, monthly: 40, due: 5, since: '2026-01', paid: { '2026-11': 40 }, remind: false, fixed: true });
  i.debts.debts.push({ id: 2, name: 'Phone', bal: 0, monthly: 80, due: 12, since: '2026-01', paid: {}, remind: false, fixed: true });
  const s = M.buildMonth(i, 2026, 10);
  const rows = s.sections.find((x) => x.k === 'money').rows;
  ok(s.money.bills === 40 && s.money.due === 80, '7 paid 40 and not paid 80', s.money);
  ok(rows.some((r) => r.l === 'Bills not marked paid' && /80/.test(r.v)), '7 unpaid row shows 80', rows.map((r) => r.l + ' ' + r.v));
  ok(s.money.kept === 4000 - 1000 - 40, '7 left over only subtracts bills paid', s.money.kept);
}

// 8. Net position does not add savings goals on top of accounts, and is the last row
{
  const i = full();
  i.acc = { accs: [{ id: 1, name: 'Bank', g: 'bank', start: 1000, since: '2026-01-01' }], moves: [], nextId: 2 };
  i.sav = { goals: [{ id: 1, name: 'Trip', target: 2000, start: 500, made: '2026-06-01' }] };
  const s = M.buildMonth(i, 2026, 10);
  const rows = s.position.rows;
  ok(rows[rows.length - 1].l === 'Net position' && rows[rows.length - 1].now === 1000, '8 net position is 1000, not 1500', rows);
  ok(rows.some((r) => /not added/.test(r.l)), '8 the savings row says it is not added');
}

// 9. Running month (today 9 Dec): fair comparison, money not scored yet, spending goal from pace
{
  const i = base(DEC9);
  for (let d = 1; d <= 9; d++) { i.hd.days[k(2026, 11, d)] = { mood: 3, cups: 8, sleep: 7, steps: 8000 }; i.fin.spends.push({ id: d, amt: 100, date: k(2026, 11, d), cat: 'Food' }); }
  i.fin.inc['2026-12'] = { Salary: 4000 };
  for (let d = 1; d <= 30; d++) i.fin.spends.push({ id: 100 + d, amt: 100, date: k(2026, 10, d), cat: 'Food' });
  for (let n = 0; n < 6; n++) i.pl.tasks.push({ name: 'T' + n, due: k(2026, 11, n + 1), status: 'done' });
  const s = M.buildMonth(i, 2026, 11);
  ok(s.partial && s.upto === 9, '9 December is partial up to day 9', { partial: s.partial, upto: s.upto });
  ok(s.cmpLabel === '1-9 November', '9 compared with 1-9 November', s.cmpLabel);
  const spentRow = s.sections.find((x) => x.k === 'money').rows.find((r) => r.l === 'Spent');
  ok(spentRow.d === 0 || spentRow.d === null || spentRow.d === undefined, '9 900 vs 900 over the same days: no change', spentRow);
  ok(!s.parts.some((p) => p.k === 'money'), '9 money is not scored while the month runs');
  const g = s.focus.find((f) => /Keep spending under/.test(f));
  const n = g ? +g.replace(/[^0-9.]/g, '').replace(/\.$/, '') : 0;
  ok(n > 2500, '9 spending goal comes from the pace, not 900 x 0.95', g);
}

// 10. Habit module turned off: nothing about logging habits
{
  const i = full(); i.on.habit = false;
  const s = M.buildMonth(i, 2026, 10);
  const all = [...s.wins, ...s.improve, ...s.advice, ...s.focus].join(' ');
  ok(!/logged on|Log your day/i.test(all), '10 no logging lines when Habit & Health is off', all);
  ok(!s.coverage.some((c) => /Habit/.test(c.l)), '10 coverage leaves Habit & Health out');
  ok(!s.parts.some((p) => p.k === 'health' || p.k === 'habits'), '10 health is not scored');
}

// 11. Day strip: a day with only spending is not given a made-up value
{
  const i = base(DEC9);
  i.fin.spends.push({ id: 1, amt: 30, date: k(2026, 10, 4), cat: 'Food' });
  const s = M.buildMonth(i, 2026, 10);
  ok(s.daily[3] === -1 && s.spendOnly.indexOf(4) >= 0, '11 spending-only day is -1 in daily and listed in spendOnly', { v: s.daily[3], so: s.spendOnly });
  ok(!s.daily.some((v) => v === 45), '11 no fake 45 values');
}

// 12. Vehicle distance starts from the last reading before the month
{
  const i = base(DEC9);
  i.rec.data = { bike: { readings: [{ date: '2026-10-28', odo: 10000 }, { date: '2026-11-20', odo: 10600 }] } };
  const s = M.buildMonth(i, 2026, 10);
  const v = s.sections.find((x) => x.k === 'vehicle');
  ok(v && v.rows[0].v === '600 km', '12 one reading in the month still gives 600 km', v && v.rows);
}

// 13. Mood shows the most common rating, not a rounded average
{
  const i = base(DEC9);
  const moods = [4, 4, 4, 0, 0, 3, 4, 4];
  moods.forEach((m, n) => { i.hd.days[k(2026, 10, n + 1)] = { mood: m, cups: 0, sleep: 0, steps: 0 }; });
  const s = M.buildMonth(i, 2026, 10);
  const row = s.sections.find((x) => x.k === 'health').rows.find((r) => r.l === 'Most common mood');
  ok(row && /^Great/.test(row.v), '13 most common mood is Great', row);
}


// 14. A month with no data sets no goals for the next one
{
  const s = M.buildMonth(full(), 2026, 10); // October is empty
  ok(s.goalCheck === null, '14 no goals carried over from an empty October', s.goalCheck);
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
