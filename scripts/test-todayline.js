// Logic tests for the Today timeline in Daily Planner (src/lib/todayLine.ts) with made-up days. Nothing is read from or written to the app.
// Run: node scripts/test-todayline.js
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
require.extensions['.ts'] = (m, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } });
  m._compile(out.outputText, filename);
};
const L = require(path.join(__dirname, '..', 'src', 'lib', 'todayLine.ts'));

let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('FAIL: ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); } };
const H = (h, m = 0) => h * 60 + m;

// 1. Rhythm
{
  let r = L.rhythm([], H(9));
  ok(r.wk0 === H(7) && r.bed === H(23) && r.nowA === H(9), '1a no sleep logged: wake 7 AM, bed 11 PM', r);
  r = L.rhythm([{ wake: '06:30', bed: '22:30' }], H(9));
  ok(r.wk0 === H(6, 30) && r.bed === H(22, 30), '1b wake and bed from today', r);
  r = L.rhythm([{ wake: '13:00' }, { wake: '07:15', bed: '23:00' }], H(8));
  ok(r.wk0 === H(7, 15), '1c a wake time still ahead of the clock is skipped for yesterday', r);
  r = L.rhythm([{ wake: '08:20' }], H(8));
  ok(r.wk0 === H(8, 20), '1d a wake time a few minutes ahead (within 30) is kept', r);
  r = L.rhythm([{ wake: '25:00' }, { wake: '7:5x' }, { wake: '06:00' }], H(9));
  ok(r.wk0 === H(6), '1e broken times are ignored', r);
  r = L.rhythm([{ wake: '13:00', bed: '04:30' }], H(23));
  ok(r.wk0 === H(13) && r.bed === 1440 + H(4, 30) && r.nowA === H(23), '1f shift: bed after midnight, 11 PM stays 11 PM', r);
  r = L.rhythm([{}, { wake: '13:00', bed: '04:30' }], H(1));
  ok(r.nowA === 1440 + H(1), '1g shift: 1 AM still belongs to the day you woke up', r);
  r = L.rhythm([{}, { wake: '13:00', bed: '04:30' }], H(9));
  ok(r.nowA === H(9), '1h shift: 9 AM (after sleeping) is a new day', r);
  r = L.rhythm([{ wake: '07:00', bed: '10:00' }], H(12));
  ok(r.bed === H(23), '1i a bed time that makes no sense (3 hours after waking) falls back to 16 hours', r);
}

// 2. Meal names follow the clock
{
  const cases = [[H(4, 59), 'A light meal'], [H(5), 'Breakfast'], [H(10, 59), 'Breakfast'], [H(11), 'Lunch'], [H(15, 59), 'Lunch'], [H(16), 'Dinner'], [H(21, 59), 'Dinner'], [H(22), 'A light meal'], [1440 + H(8), 'Breakfast'], [-60, 'A light meal']];
  cases.forEach(([m, n]) => ok(L.mealOf(m) === n, '2a ' + m + ' is ' + n, L.mealOf(m)));
  ok(L.meals(H(7)).n1 === 'Breakfast' && L.meals(H(7)).n2 === 'Lunch', '2b wake 7 AM: breakfast then lunch', L.meals(H(7)));
  ok(L.meals(H(5)).n2 === 'A healthy snack', '2c wake 5 AM: second meal at 10 AM is a snack, not a second breakfast', L.meals(H(5)));
  ok(L.meals(H(13)).n1 === 'Lunch' && L.meals(H(13)).n2 === 'Dinner', '2d wake 1 PM: lunch then dinner', L.meals(H(13)));
  ok(L.meals(H(18)).n1 === 'Dinner' && L.meals(H(18)).n2 === 'A light meal', '2e night shift: dinner then a light meal', L.meals(H(18)));
  let bad = 0;
  for (let w = 0; w < 1440; w++) {
    const m = L.meals(w);
    if (m.n1 === m.n2) bad++;
    if (m.n1 !== L.mealOf(w + 75)) bad++;
    const c2 = L.clk(w + 300);
    if (m.n2 === 'Lunch' && (c2 < H(11) || c2 >= H(16))) bad++;
    if (m.n1 === 'Lunch' && (L.clk(w + 75) < H(11) || L.clk(w + 75) >= H(16))) bad++;
    if (!m.s1 || !m.s2 || !m.i1 || !m.i2) bad++;
  }
  ok(bad === 0, '2f every wake minute of the day: no lunch in the morning, no repeated name, text and icon always there', bad);
  ok(L.lightTip(H(7)).name === 'Water and morning light' && L.lightTip(H(13)).name === 'Water and daylight' && L.lightTip(H(19)).name === 'Water and bright light', '2g wake light tip follows the clock');
}

// 3. Choosing tips
const mkTips = (wk0, bed, extra = true) => [
  { id: 'wake', at: wk0 + 15 }, ...(extra ? [{ id: 'top', at: wk0 + 45 }] : []), { id: 'brk', at: wk0 + 75 }, ...(extra ? [{ id: 'lat', at: wk0 + 120 }] : []),
  { id: 'eye', at: wk0 + 180 }, { id: 'lun', at: wk0 + 300 }, { id: 'wlk', at: wk0 + 330 }, ...(extra ? [{ id: 'nap', at: wk0 + 420 }, { id: 'stp', at: wk0 + 600 }] : []),
  { id: 'caf', at: bed - 480 }, { id: 'din', at: bed - 180 }, { id: 'mov', at: wk0 + 240 }, ...(extra ? [{ id: 'wtr', at: wk0 + 360 }] : []), { id: 'exr', at: wk0 + 480 },
  ...(extra ? [{ id: 'wt2', at: wk0 + 660 }, { id: 'spd', at: bed - 240 }, { id: 'wkr', at: bed - 150 }] : []),
  { id: 'pln', at: bed - 90 }, { id: 'wnd', at: bed - 60 }, { id: 'phn', at: bed - 30 }, { id: 'slp', at: bed },
].map((t) => ({ ...t, ic: '•', name: t.id, sub: '' }));
{
  const wk0 = H(7), bed = H(23); const tips = mkTips(wk0, bed);
  const all = L.chooseTips(tips, { wk0, nowA: wk0 - 1, busy: [], hidden: new Set() });
  const f = all.future;
  ok(f.length <= 12 && f.length >= 8, '3a between 8 and 12 tips a day', f.length);
  ok(f.every((t, i) => i === 0 || t.at - f[i - 1].at >= 25), '3b no two tips within 25 minutes', f.map((t) => t.at));
  ok(['wnd', 'phn', 'slp'].every((id) => f.some((t) => t.id === id)), '3c the sleep tips are always kept');
  const per = {}; f.filter((t) => !['wnd', 'phn', 'slp'].includes(t.id)).forEach((t) => { const b = Math.floor((t.at - wk0) / 240); per[b] = (per[b] || 0) + 1; });
  ok(Object.values(per).every((n) => n <= 2), '3d at most two tips in each 4 hour block', per);
  ok(f.some((t) => t.id === 'brk') && f.some((t) => t.id === 'lun'), '3e on a busy day the meal tips are still kept', f.map((t) => t.id));
  const noLate = L.chooseTips(tips.filter((t) => t.id !== 'lat'), { wk0, nowA: wk0 - 1, busy: [], hidden: new Set() }).future;
  ok(noLate.some((t) => t.id === 'top') && noLate.some((t) => t.id === 'brk'), '3e2 with nothing late, "Pick your key task" shows beside breakfast', noLate.map((t) => t.id));
  ok(f.some((t) => t.id === 'nap'), '3f the nap tip shows when it applies', f.map((t) => t.id));
  let steady = true; const n0 = all.future.length + all.passed;
  for (let now = wk0 - 30; now <= bed + 60; now += 7) { const c = L.chooseTips(tips, { wk0, nowA: now, busy: [], hidden: new Set() }); if (c.future.length + c.passed !== n0) steady = false; if (c.future.some((t) => t.at <= now)) steady = false; }
  ok(steady, '3g the day count stays the same all day, and only tips still ahead are shown');
  const b = L.chooseTips(tips, { wk0, nowA: wk0, busy: [H(12, 10)], hidden: new Set() });
  ok(!b.future.some((t) => Math.abs(t.at - H(12, 10)) < 60), '3h no tip within an hour of something planned at 12:10 PM', b.future.map((t) => t.at));
  const hd = L.chooseTips(tips, { wk0, nowA: wk0, busy: [], hidden: new Set(['eye']) });
  ok(!hd.future.some((t) => t.id === 'eye') && hd.passed === 1, '3i a hidden tip is gone and counts as settled', hd.passed);
  const sb = L.chooseTips(tips, { wk0, nowA: wk0, busy: [H(23, 30)], hidden: new Set() });
  ok(sb.future.some((t) => t.id === 'slp') === false, '3j a planned item at bedtime pushes the sleep tip away');
  const lite = L.chooseTips(mkTips(wk0, bed, false), { wk0, nowA: wk0, busy: [], hidden: new Set() });
  ok(lite.future.every((t, i) => i === 0 || t.at - lite.future[i - 1].at >= 25), '3k without the optional tips the rules still hold');
}
{
  // Shift work: woke 1 PM, bed 4:30 AM. At 1 AM tips after midnight are shown on the new day clock.
  const wk0 = H(13), bed = 1440 + H(4, 30); const tips = mkTips(wk0, bed);
  const c = L.chooseTips(tips, { wk0, nowA: 1440 + H(1), busy: [], hidden: new Set() });
  ok(c.future.length > 0 && c.future.every((t) => t.ro === t.at - 1440 && t.ro >= H(1)), '3l shift: after midnight tips use the new day clock', c.future.map((t) => [t.id, t.ro]));
  const e = L.chooseTips(tips, { wk0, nowA: H(22), busy: [], hidden: new Set() });
  const slp = e.future.find((t) => t.id === 'slp');
  ok(slp && L.tipWhen(slp.ro).tomorrow && L.tipWhen(slp.ro).hhmm === '04:30', '3m shift: before midnight the sleep tip reads TOMORROW 4:30 AM', slp && L.tipWhen(slp.ro));
}

// 4. Order of the line
{
  const now = H(9, 10);
  const items = [
    { k: 'untimed', min: undefined }, { k: 'in10', min: now + 10 }, { k: 'late', min: H(8, 30) }, { k: 'in2h', min: now + 120 }, { k: 'tomorrow', min: 1440 + H(4, 30) }, { k: 'untimed2', min: undefined },
  ];
  const o = L.orderLine(items, now).map((x) => x.k);
  ok(JSON.stringify(o) === JSON.stringify(['late', 'in10', 'untimed', 'untimed2', 'in2h', 'tomorrow']), '4a late first, something in 10 minutes before untimed tasks, tomorrow last', o);
  const tie = L.orderLine([{ k: 'a', min: 600 }, { k: 'b', min: 600 }], now).map((x) => x.k);
  ok(tie.join() === 'a,b', '4b same time keeps the original order', tie);
  ok(L.orderLine([], now).length === 0, '4c empty line is fine');
}

// 5. See more
{
  const body = Array.from({ length: 10 }, (_, i) => ({ i, pr: i === 8, tip: i === 9 }));
  const s = L.showFew(body, false, (x) => x.pr, (x) => x.tip).map((x) => x.i);
  ok(s.join() === '0,1,2,3,4,8,9', '5a shows five, plus the next prayer and the nearest tip', s);
  ok(L.showFew(body, true, (x) => x.pr, (x) => x.tip).length === 10, '5b See more shows everything');
  const few = body.slice(0, 4);
  ok(L.showFew(few, false, (x) => x.pr, (x) => x.tip).length === 4, '5c a short list is not cut');
  const early = Array.from({ length: 8 }, (_, i) => ({ i, pr: i === 1, tip: i === 2 }));
  ok(L.showFew(early, false, (x) => x.pr, (x) => x.tip).length === 5, '5d no extra rows when the prayer and tip are already in the first five');
}

// 6. Label above the item happening now
{
  ok(L.nowLabel({ late: true, min: H(8) }, H(9)) === 'LATE', '6a a late item says LATE');
  ok(L.nowLabel({ min: H(9, 10) }, H(9)) === 'NOW', '6b within 20 minutes says NOW');
  ok(L.nowLabel({ min: H(10) }, H(9)) === 'NEXT', '6c later says NEXT');
  ok(L.nowLabel({}, H(9)) === 'NOW', '6d no time says NOW');
}

// 7. Text length: tip names and notes in the planner stay short enough for a phone card
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'planner.tsx'), 'utf8');
  const blk = src.slice(src.indexOf('const tips: Tip[] = ['), src.indexOf('const busy = [...dayEv'));
  const names = [...blk.matchAll(/name: '([^']+)'/g)].map((m) => m[1]);
  const subs = [...blk.matchAll(/sub: '((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]);
  ok(names.length >= 12, '7a tip names found in planner.tsx', names.length);
  ok(names.every((n) => n.length <= 32), '7b every tip name is 32 letters or less', names.filter((n) => n.length > 32));
  ok(subs.every((n) => n.length <= 120), '7c every tip note is 120 letters or less', subs.filter((n) => n.length > 120));
  const libSubs = [L.meals(H(7)).s1, L.meals(H(7)).s2, L.meals(H(5)).s2, L.meals(H(18)).s2, L.lightTip(H(7)).sub, L.lightTip(H(19)).sub];
  ok(libSubs.every((n) => n.length <= 120), '7d meal and light notes are 120 letters or less', libSubs.map((n) => n.length));
}

console.log((fail ? 'FAILED ' : 'All passed: ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
