// Logic tests for Gentle Day (src/lib/gentleDay.ts) with made-up data. Run: node scripts/test-gentle.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req.startsWith('./') && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; }
  return origResolve.call(this, req, parent, ...rest);
};
require.extensions['.ts'] = (m, filename) => { const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }); m._compile(out.outputText, filename); };
const G = require(path.join(__dirname, '..', 'src', 'lib', 'gentleDay.ts'));
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); } };
const eq = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, { got: a, want: b });
const base = { today: '2026-12-14', cups: 0, note: false, steps: 0, tasks: [], manual: [], rest: false, mode: 'normal', faithOn: false };

// Steps: no tasks -> body + heart only
let s = G.gentleSteps(base); eq(s.map((x) => x.k), ['body', 'heart'], 'no tasks: body+heart');
ok(s.every((x) => !x.done), 'nothing ticked at start');
// Task step picks High first among tasks due today
const T = (name, due, status, prio) => ({ name, due, status, prio });
s = G.gentleSteps({ ...base, tasks: [T('a', '2026-12-14', 'todo'), T('b', '2026-12-14', 'todo', 'High'), T('c', '2026-12-15', 'todo', 'High')] });
eq(s.map((x) => x.k), ['body', 'task', 'heart'], 'task between');
ok(s[1].sub === 'b', 'high priority task chosen', s[1]);
// Auto ticks
s = G.gentleSteps({ ...base, cups: 1, note: true, tasks: [T('a', '2026-12-14', 'done')] });
ok(s.every((x) => x.done), 'all auto-ticked', s);
// all today tasks done: task still shown as done; undone ones preferred
s = G.gentleSteps({ ...base, tasks: [T('a', '2026-12-14', 'done'), T('z', '2026-12-14', 'todo')] });
ok(s[1].done === false && /z/.test(s[1].sub), 'open task preferred over done one');
// Manual tick
s = G.gentleSteps({ ...base, manual: ['body'] }); ok(s[0].done && s[0].auto === false, 'manual tick');
s = G.gentleSteps({ ...base, cups: 2 }); ok(s[0].done && s[0].auto === true, 'auto flag');
// Modes
s = G.gentleSteps({ ...base, mode: 'light', tasks: [T('a', '2026-12-14', 'todo')] }); eq(s.map((x) => x.k), ['body'], 'light = one step');
s = G.gentleSteps({ ...base, mode: 'more', faithOn: true }); eq(s.map((x) => x.k), ['body', 'heart', 'move', 'faith'], 'more adds move + faith');
s = G.gentleSteps({ ...base, mode: 'more' }); eq(s.map((x) => x.k), ['body', 'heart', 'move'], 'more without faith');
s = G.gentleSteps({ ...base, mode: 'more', steps: 1500 }); ok(s.find((x) => x.k === 'move').done, 'move auto from steps');
// Rest day clears
eq(G.gentleSteps({ ...base, rest: true }), [], 'rest day: no steps');

// Day counts
ok(G.dayCounts({ cups: 1, note: false, doneTasks: 0, manual: 0, rest: false }), 'water counts');
ok(!G.dayCounts({ cups: 0, note: false, doneTasks: 0, manual: 0, rest: false }), 'empty day does not count');
ok(G.dayCounts({ cups: 0, note: false, doneTasks: 0, manual: 0, rest: true }), 'rest day counts');
ok(G.dayCounts({ cups: 0, note: true, doneTasks: 0, manual: 0, rest: false }), 'note counts');
ok(G.dayCounts({ cups: 0, note: false, doneTasks: 1, manual: 0, rest: false }), 'task counts');
ok(G.dayCounts({ cups: 0, note: false, doneTasks: 0, manual: 1, rest: false }), 'manual tick counts');

// Week line
eq(G.weekLine([true, true, true, false, true, false, true]), { counted: 5, days: 7, next: 5, line: 'Keep this up and 5 of the next 7 days will count.' }, 'week line');
eq(G.weekLine([true, true, false]).next, 5, '2 of 3 days carried to 7 = 4.67, rounded 5');
eq(G.weekLine([false, false, false, false, false, false, false]).line, '', 'no line when none counted');
eq(G.weekLine([]).line, '', 'no line when no days');

// Small wins
eq(G.smallWins({ cups: 6, tasksDone: 2, note: true }), ['Water 6 times', '2 tasks finished', '1 line written'], 'wins');
eq(G.smallWins({ cups: 1, tasksDone: 1, note: false }), ['Water 1 time', '1 task finished'], 'singular');
eq(G.smallWins({ cups: 0, tasksDone: 0, note: false }), [], 'no wins');

// Rest run
eq(G.restRun(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14'), 3, 'rest run 3');
eq(G.restRun(['2026-12-12', '2026-12-14'], '2026-12-14'), 1, 'rest run broken');
eq(G.restRun([], '2026-12-14'), 0, 'rest run none');
eq(G.restRun(['2026-12-13'], '2026-12-14'), 0, 'rest run yesterday only');

// Nudge dates: next 7 days at 8:30 PM (20:30), skip rest days and times already passed
const now = new Date(2026, 11, 14, 21, 0, 0);
let d = G.nudgeDates('20:30', ['2026-12-16'], now, 7);
eq(d.map((x) => x.getDate()), [15, 17, 18, 19, 20], 'nudge skips passed today + rest day');
d = G.nudgeDates('22:00', [], now, 3); eq(d.map((x) => x.getDate()), [14, 15, 16], 'nudge today if still ahead');
eq(G.nudgeDates('bad', [], now, 3), [], 'bad time');
eq(G.nudgeDates('', [], now, 3), [], 'empty time');
// 12-hour helper
eq(G.to12h(20, 30), { h: 8, m: 30, ap: 'PM' }, '12h pm'); eq(G.to12h(0, 5), { h: 12, m: 5, ap: 'AM' }, '12h midnight'); eq(G.to12h(12, 0), { h: 12, m: 0, ap: 'PM' }, '12h noon');
eq(G.to24h(8, 30, 'PM'), '20:30', '24h pm'); eq(G.to24h(12, 0, 'AM'), '00:00', '24h midnight'); eq(G.to24h(12, 15, 'PM'), '12:15', '24h noon');
// Rest days and late tasks
const FT = require(path.join(__dirname, '..', 'src', 'lib', 'forecastTasks.ts'));
const t0 = new Date(2026, 11, 14); const lt = [{ name: 'a', due: '2026-12-12', status: 'todo' }, { name: 'b', due: '2026-12-13', status: 'todo' }, { name: 'c', due: '2026-12-10', status: 'done' }];
eq(FT.lateBase(lt, t0).late, 2, 'two late tasks'); eq(FT.lateBase(lt, t0, ['2026-12-13']).late, 1, 'task due on a rest day is not late'); eq(FT.lateBase(lt, t0, ['2026-12-13']).oldest, 2, 'oldest ignores rest-day task');
console.log(fail ? 'FAILED ' + fail + ' (passed ' + pass + ')' : 'ok ' + pass + ' checks passed');
process.exit(fail ? 1 : 0);
