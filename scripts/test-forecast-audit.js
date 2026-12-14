// Checks for the Forecast audit fixes (14 Dec 2026): monthly repeats keep their day, goal pace on the 1st, screens follow the date.
// Run: node scripts/test-forecast-audit.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req.startsWith('./') && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => { const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }); m._compile(out.outputText, filename); };
const lib = (f) => require(path.join(__dirname, '..', 'src', 'lib', f));
const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); } };
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, { got: a, want: b });

// 1. Monthly repeats keep their day: the 31st lands on the last day of a short month, then goes back to the 31st.
const RD = lib('repeatDate.ts');
eq(RD.nextMonthly('2026-12-31', 31), '2027-01-31', '31 Dec -> 31 Jan');
eq(RD.nextMonthly('2027-01-31', 31), '2027-02-28', '31 Jan -> 28 Feb');
eq(RD.nextMonthly('2027-02-28', 31), '2027-03-31', '28 Feb -> back to 31 Mar');
eq(RD.nextMonthly('2027-03-31', 31), '2027-04-30', '31 Mar -> 30 Apr');
eq(RD.nextMonthly('2028-01-30', 30), '2028-02-29', 'leap year: 29 Feb');
eq(RD.nextMonthly('2026-12-15', 15), '2027-01-15', 'mid-month unchanged');
eq(RD.nextMonthly('2026-12-15', undefined), '2027-01-15', 'no anchor uses the day of the date');
eq(RD.anchorOf({ due: '2027-02-28', rd: 31 }), 31, 'anchor kept on the task');
eq(RD.anchorOf({ due: '2027-02-28' }), 28, 'anchor from the due date when none is kept');
eq(RD.anchorOf({ due: '2027-03-15', rd: 31 }), 15, 'a date moved by hand wins over the kept day');
eq(RD.anchorOf({ due: '2027-04-30', rd: 31 }), 31, '30 Apr still matches the 31st');
const T = lib('forecastTasks.ts'); const t = new Date(2026, 11, 14);
eq(T.hitsIn({ name: 'm', due: '2026-12-31', status: 'todo', repeat: 'month' }, 140, t), [17, 48, 76, 107, 137], 'Forecast: 31 Dec, 31 Jan, 28 Feb, 31 Mar, 30 Apr');
eq(T.hitsIn({ name: 'm', due: '2027-02-28', rd: 31, status: 'todo', repeat: 'month' }, 120, t), [76, 107], 'Forecast follows the kept day after February');
ok(/nextMonthly/.test(rd('src/app/planner.tsx')) && /rd:/.test(rd('src/app/planner.tsx')), 'Daily Planner uses the same monthly rule and keeps the day');

// 2. Goal pace: a new month with nothing saved yet is not counted as a month of zero.
const F = lib('forecast.ts');
const lines = [{ date: '2026-10-05', amt: 200, src: 'save' }, { date: '2026-11-05', amt: 200, src: 'save' }, { date: '2026-12-05', amt: 200, src: 'save' }];
eq(F.goalPace(lines, '2026-10-01', new Date(2026, 11, 20)), { pace: 200, months: 3, put: 600 }, 'mid December: 3 months');
eq(F.goalPace(lines, '2026-10-01', new Date(2027, 0, 1)), { pace: 200, months: 3, put: 600 }, '1 January, nothing saved yet: still 200 a month');
eq(F.goalPace([...lines, { date: '2027-01-02', amt: 100, src: 'save' }], '2026-10-01', new Date(2027, 0, 3)), { pace: 175, months: 4, put: 700 }, 'once something is saved in January, January counts');
eq(F.goalPace([], '2027-01-01', new Date(2027, 0, 3)), { pace: 0, months: 1, put: 0 }, 'new goal this month: 1 month, nothing yet');
const P = lib('forecastPlus.ts');
eq(P.paceLast(lines, 3, new Date(2027, 0, 1)), 200, 'recent pace on the 1st skips the empty new month');
eq(P.paceLast(lines, 3, new Date(2026, 11, 20)), 200, 'recent pace mid-month');

// 3. Every Forecast screen re-reads the date (a screen left open over midnight).
const screens = ['forecast', 'forecast-money', 'forecast-health', 'forecast-faith', 'forecast-tasks', 'forecast-record', 'forecast-docs', 'forecast-gentle', 'forecast-date', 'forecast-links'];
screens.forEach((s) => ok(/useToday\(\)/.test(rd('src/app/' + s + '.tsx')), s + ' follows the date'));
ok(/AppState/.test(rd('src/lib/useToday.ts')) && /setInterval/.test(rd('src/lib/useToday.ts')), 'useToday checks each minute and when the app comes back');

// 4. The sleep comment matches the sum.
ok(!/pays some back/.test(rd('src/lib/forecastHealth.ts')), 'sleep debt comment matches the code');

console.log(fail ? 'FAILED ' + fail + ' (passed ' + pass + ')' : 'ok ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
