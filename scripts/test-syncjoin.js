// Logic tests for joining health and faith records after "Allow sync" (src/lib/syncJoin.ts). Made-up data only.
// Run: node scripts/test-syncjoin.js
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } });
  m._compile(out.outputText, filename);
};
const J = require(path.join(__dirname, '..', 'src', 'lib', 'syncJoin.ts'));
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x) : '')); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const day = (o) => ({ mood: -1, cups: 0, sleep: 0, steps: 0, ...o });

// 1. What happened on 12 Dec: a full online history, and a phone that only counted today's steps before "Allow sync".
{
  const days = {}; for (let d = 1; d <= 30; d++) days['2026-11-' + String(d).padStart(2, '0')] = day({ steps: 6000 + d, cups: 6, sleep: 5.5, mood: 4 });
  const remote = { goal: 8000, days, kg: [{ d: '2026-11-02', v: 70 }], habits: [{ id: 'h1', n: 'Read', dw: [], c: '#fff', s: 'x', dn: ['2026-11-03'] }], auto: true };
  const local = { goal: 8000, days: { '2026-12-12': day({ steps: 1234 }) }, kg: [] };
  const j = J.joinSensitive('ml_habit', remote, local);
  ok(Object.keys(j.days).length === 31, '1 all 30 online days kept plus today', Object.keys(j.days).length);
  ok(j.days['2026-11-15'].steps === 6015 && j.days['2026-11-15'].mood === 4, '1 online day unchanged');
  ok(j.days['2026-12-12'].steps === 1234, '1 phone-only day kept');
  ok(j.habits.length === 1 && j.kg.length === 1 && j.auto === true, '1 habits, weight and settings from online kept');
}
// 2. Same day on both: higher steps and glasses, online mood wins, empty online fields filled from the phone.
{
  const r = { goal: 8000, days: { a: day({ steps: 3000, cups: 2, mood: 3, sleep: 0 }) } };
  const l = { goal: 9000, days: { a: day({ steps: 5000, cups: 1, mood: 1, sleep: 7, note: 'x' }) } };
  const j = J.joinHabit(r, l);
  ok(j.days.a.steps === 5000 && j.days.a.cups === 2, '2 counters keep the higher number', j.days.a);
  ok(j.days.a.mood === 3, '2 online mood wins');
  ok(j.days.a.sleep === 7 && j.days.a.note === 'x', '2 empty online fields filled from phone');
  ok(j.goal === 8000, '2 online setting wins');
}
// 3. Habits ticked on both sides keep every ticked day; phone-only habit kept.
{
  const r = { days: {}, habits: [{ id: 'h', dn: ['d1', 'd2'] }] };
  const l = { days: {}, habits: [{ id: 'h', dn: ['d2', 'd3'] }, { id: 'n', dn: [] }] };
  const j = J.joinHabit(r, l);
  ok(eq(j.habits[0].dn, ['d1', 'd2', 'd3']) && j.habits.length === 2, '3 habit ticks joined', j.habits);
}
// 4. Weight by day, workouts by id, heart deletions respected.
{
  const r = { days: {}, kg: [{ d: '2026-11-01', v: 70 }], wk: [{ id: 'w1' }], heart: [{ id: 'a', bpm: 60 }, { id: 'b', bpm: 70 }], hrDel: ['b'] };
  const l = { days: {}, kg: [{ d: '2026-11-01', v: 99 }, { d: '2026-12-01', v: 71 }], wk: [{ id: 'w1' }, { id: 'w2' }], heart: [{ id: 'b', bpm: 70 }, { id: 'c', bpm: 80 }], hrDel: [] };
  const j = J.joinHabit(r, l);
  ok(j.kg.length === 2 && j.kg[0].v === 70 && j.kg[1].d === '2026-12-01', '4 weight joined by day, online wins', j.kg);
  ok(j.wk.length === 2, '4 workouts joined by id');
  ok(eq(j.heart.map((x) => x.id), ['a', 'c']), '4 deleted heart reading stays deleted', j.heart);
}
// 5. One side missing.
{
  const r = { days: { a: day({ steps: 1 }) } };
  ok(eq(J.joinSensitive('ml_habit', r, null), r), '5 no phone copy: online copy');
  ok(eq(J.joinSensitive('ml_habit', null, r), r), '5 no online copy: phone copy');
  ok(eq(J.joinSensitive('ml_islamic', { a: 1 }, undefined), { a: 1 }), '5 generic no phone copy');
}
// 6. Joining identical copies changes nothing (so nothing is sent back).
{
  const r = { goal: 8000, days: { a: day({ steps: 10, rl: [{ k: 'b', s: 60, at: '10:00' }] }) }, habits: [{ id: 'h', dn: ['x'] }], kg: [{ d: 'a', v: 1 }], heart: [], hrDel: [] };
  ok(eq(J.joinHabit(r, JSON.parse(JSON.stringify(r))), r), '6 identical copies unchanged', J.joinHabit(r, r));
  const g = { days: { '2026-11-01': { done: true } }, list: [1, 2], name: 'x' };
  ok(eq(J.joinGeneric(g, JSON.parse(JSON.stringify(g))), g), '6 generic identical unchanged');
}
// 7. Other health and faith records: online wins, phone-only entries kept.
{
  const r = { days: { a: { n: 1 } }, total: 5, list: [{ id: 1, v: 'r' }] };
  const l = { days: { a: { n: 9 }, b: { n: 2 } }, total: 7, extra: true, list: [{ id: 1, v: 'l' }, { id: 2, v: 'l2' }] };
  const j = J.joinGeneric(r, l);
  ok(j.days.a.n === 1 && j.days.b.n === 2, '7 entries joined, online wins', j.days);
  ok(j.total === 5 && j.extra === true, '7 online value wins, phone-only field kept');
  ok(j.list.length === 2 && j.list[0].v === 'r', '7 list joined by id', j.list);
}
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
