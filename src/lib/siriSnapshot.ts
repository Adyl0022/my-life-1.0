// A short summary of the app, kept online for the owner's Siri Shortcut to read out. Written as plain sentences, because Siri speaks them.
// Only short sentences are kept (no notes, no photos, no account numbers). The app builds it, so it is always the numbers the app itself shows.
// Every topic is a list of short lines, so the Shortcut can show one point per line and Siri can pause between them.
export type Avg = { cups: number; sleep: number; steps: number };
export type SnapIn = {
  unit: string; today: string; // unit = the word for one unit of money ("ringgit"); today = YYYY-MM-DD
  spendToday: number; spendMonth: number; topCat: string; topCatAmt: number; left: number | null; // left = money left this month, null when no income is set
  unpaid: { name: string; day: number; amt: number }[]; // commitments not paid yet this month
  subs: { name: string; days: number; price: number }[]; docs: { title: string; days: number }[]; loans: { who: string; what: string; amount: number; due: string; dir: string }[];
  tasks: { n: string; d: string; s: string }[]; events: { n: string; d: string }[];
  cups: number; cupGoal: number; sleep: number; steps: number; workoutMin: number;
  // Added later. All optional, so a caller that does not know them still works and the matching lines are simply left out.
  spendYest?: number; spendWeek?: number; spendLastWeek?: number; // week = Monday up to today; last week = the same days a week earlier
  yest?: Avg; weekAvg?: Avg; lastWeekAvg?: Avg; // yesterday, and the average of the days that were logged this week and the same days last week
  accounts?: { name: string; bal: number; owe: boolean }[];
  // Today's and tomorrow's prayer times (Syuruk left out). The answer says "next prayer" at the moment Siri is asked, so only the times are kept.
  prayer?: { today: { name: string; time12: string; h: number; m: number }[]; tomorrow: { name: string; time12: string; h: number; m: number }[] };
};
export type PrayerTimes = { date: string; today: { n: string; t: string; m: number }[]; tomorrow: { n: string; t: string; m: number }[] };
export type Snap = { spend: string[]; money: string[]; due: string[]; tasks: string[]; health: string[]; healthShort: string[]; healthDay: string[]; topCat: string[]; week: string[]; healthWeek: string[]; accounts: string[]; prayerTimes?: PrayerTimes };

const r2 = (n: number) => (Math.round(n * 100) / 100).toString();
const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');
const list = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const dayWord = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? plural(-n, 'day') + ' ago' : 'in ' + plural(n, 'day'));
const short = (s: string, n = 30) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const MAX = 5; const MAX_ACC = 8;

const pad = (n: number) => String(n).padStart(2, '0');
export const addDays = (ymd: string, n: number) => { const d = new Date(ymd + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
/** Yesterday, and this week (Monday to today) against the same days last week. days = how many days of the week have passed, today included. */
export function periodsOf(today: string) {
  const dow = new Date(today + 'T12:00:00').getDay(); const days = ((dow + 6) % 7) + 1;
  const thisFrom = addDays(today, -(days - 1)); const lastFrom = addDays(thisFrom, -7);
  return { yest: addDays(today, -1), thisFrom, lastFrom, lastTo: addDays(lastFrom, days - 1), days };
}
/** Adds up spending between two dates (both included). Savings are not spending, the same as everywhere else in the app. */
export function sumSpends(spends: { date?: string; amt?: unknown; cat?: string }[], from: string, to: string): number {
  let t = 0; (spends || []).forEach((x) => { const d = x.date || ''; if (x.cat !== 'Savings' && d >= from && d <= to) t += parseFloat(String(x.amt).replace(',', '.')) || 0; });
  return Math.round(t * 100) / 100;
}
/** More, less or the same, in words. */
const gap = (now: number, before: number, u: string) => { const d = Math.round((now - before) * 100) / 100; return d === 0 ? 'the same' : r2(Math.abs(d)) + ' ' + u + (d > 0 ? ' more' : ' less'); };

export function buildSnapshot(x: SnapIn): Snap {
  const u = x.unit;
  const spend: string[] = [x.spendToday > 0 ? 'You spent ' + r2(x.spendToday) + ' ' + u + ' today and ' + r2(x.spendMonth) + ' ' + u + ' this month.' : x.spendMonth > 0 ? 'You have not spent anything today. This month you spent ' + r2(x.spendMonth) + ' ' + u + '.' : 'You have not logged any spending this month.'];
  if (x.spendYest != null && (x.spendYest > 0 || x.spendToday > 0)) {
    const ys = x.spendYest > 0 ? 'Yesterday you spent ' + r2(x.spendYest) + ' ' + u + '.' : 'Yesterday you did not spend anything.';
    // A day with nothing spent is said as that, not as "300 less", which sounds like a spending amount.
    spend.push(ys + ' ' + (x.spendToday === x.spendYest ? 'Today is the same.' : x.spendToday === 0 ? 'Today you have spent nothing yet.' : 'Today is ' + gap(x.spendToday, x.spendYest, u) + '.'));
  }
  const topCat = x.topCat && x.topCatAmt > 0 ? ['Most of this month went on ' + x.topCat.toLowerCase() + ': ' + r2(x.topCatAmt) + ' ' + u + '.'] : [];
  const money = x.left == null ? [] : [x.left >= 0 ? 'You have about ' + r2(x.left) + ' ' + u + ' left to spend this month.' : 'You are over this month by about ' + r2(-x.left) + ' ' + u + '.'];
  const dd = new Date(x.today + 'T00:00:00'); const dayN = dd.getDate();
  const items: { w: number; t: string }[] = [];
  x.unpaid.forEach((c) => { const n = c.day - dayN; if (n <= 7) items.push({ w: n, t: c.name + ' (' + r2(c.amt) + ' ' + u + ') ' + (n < 0 ? 'was due ' + dayWord(n) : 'is due ' + dayWord(n)) }); });
  x.subs.forEach((s) => { if (s.days <= 7 && s.days >= 0) items.push({ w: s.days, t: s.name + ' renews ' + dayWord(s.days) }); });
  x.docs.forEach((d) => { if (d.days <= 30) items.push({ w: d.days, t: d.title + (d.days < 0 ? ' expired ' + dayWord(d.days) : ' expires ' + dayWord(d.days)) }); });
  x.loans.forEach((l) => { if (l.due && /^\d{4}-\d{2}-\d{2}$/.test(l.due)) { const n = Math.round((new Date(l.due + 'T00:00:00').getTime() - dd.getTime()) / 86400000); if (n <= 7) items.push({ w: n, t: (l.dir === 'out' ? (l.who || 'Someone') + ' owes you ' : 'You owe ' + (l.who || 'someone') + ' ') + (l.amount > 0 ? r2(l.amount) + ' ' + u : l.what) + ', due ' + dayWord(n) }); } });
  items.sort((a, b) => a.w - b.w);
  const due = items.length ? ['Coming up:', ...items.slice(0, MAX).map((i) => i.t + '.'), ...(items.length > MAX ? ['And ' + (items.length - MAX) + ' more.'] : [])] : ['Nothing is due in the next week.'];
  const open = x.tasks.filter((t) => t.s !== 'done'); const late = open.filter((t) => t.d && t.d < x.today); const tod = open.filter((t) => t.d === x.today);
  const ev = x.events.filter((e) => e.d === x.today);
  const tasks: string[] = [];
  tasks.push(tod.length ? 'Today you have ' + plural(tod.length, 'task') + ': ' + list(tod.slice(0, MAX).map((t) => t.n)) + '.' : 'You have no tasks due today.');
  if (late.length) tasks.push(plural(late.length, 'task') + (late.length === 1 ? ' is' : ' are') + ' late: ' + list(late.slice(0, 3).map((t) => t.n)) + '.');
  if (ev.length) tasks.push('Events today: ' + list(ev.slice(0, 3).map((e) => e.n)) + '.');
  const health: string[] = [];
  health.push(x.cups > 0 ? 'You drank ' + plural(x.cups, 'cup') + ' of water today' + (x.cupGoal > 0 ? ' out of ' + x.cupGoal : '') + '.' : 'You have not logged any water today.');
  health.push(x.sleep > 0 ? 'You logged ' + r2(x.sleep) + ' hours of sleep.' : 'No sleep is logged today.');
  if (x.steps > 0) health.push('You walked ' + x.steps + ' steps.');
  if (x.workoutMin > 0) health.push('You moved for ' + plural(x.workoutMin, 'minute') + ' today.');
  // One short line for the everyday summary: only what is logged.
  const bits: string[] = []; if (x.cups > 0) bits.push(plural(x.cups, 'cup') + ' of water'); if (x.sleep > 0) bits.push(r2(x.sleep) + ' hours of sleep'); if (x.steps > 0) bits.push(x.steps + ' steps'); if (x.workoutMin > 0) bits.push(plural(x.workoutMin, 'minute') + ' of movement');
  const healthShort = [bits.length ? 'Health today: ' + list(bits) + '.' : 'Nothing is logged for health today.'];
  // Yesterday, as a short list of what was logged.
  const y = x.yest; const yb: string[] = [];
  if (y) { if (y.cups > 0) yb.push(plural(y.cups, 'cup') + ' of water'); if (y.sleep > 0) yb.push(r2(y.sleep) + ' hours of sleep'); if (y.steps > 0) yb.push(y.steps + ' steps'); }
  const healthDay = y ? [yb.length ? 'Yesterday you had ' + list(yb) + '.' : 'Nothing was logged for health yesterday.'] : [];
  // This week against the same days last week.
  const week: string[] = [];
  if (x.spendWeek != null && x.spendLastWeek != null && (x.spendWeek > 0 || x.spendLastWeek > 0)) week.push('This week you spent ' + r2(x.spendWeek) + ' ' + u + ', against ' + r2(x.spendLastWeek) + ' ' + u + ' on the same days last week. That is ' + (x.spendWeek === x.spendLastWeek ? 'the same.' : gap(x.spendWeek, x.spendLastWeek, u) + '.'));
  const healthWeek: string[] = []; const a = x.weekAvg; const b = x.lastWeekAvg;
  if (a && b) {
    if (a.sleep > 0 || b.sleep > 0) healthWeek.push('Sleep: ' + r2(a.sleep) + ' hours a night this week, ' + r2(b.sleep) + ' last week.');
    if (a.cups > 0 || b.cups > 0) healthWeek.push('Water: ' + r2(a.cups) + ' cups a day this week, ' + r2(b.cups) + ' last week.');
    if (a.steps > 0 || b.steps > 0) healthWeek.push('Steps: ' + Math.round(a.steps) + ' a day this week, ' + Math.round(b.steps) + ' last week.');
  }
  // Balances of each account, said as they are. Cards and loans say how much you owe.
  const ac = (x.accounts || []); const accounts = ac.slice(0, MAX_ACC).map((c) => (c.owe ? short(c.name) + ': you owe ' + r2(Math.abs(c.bal)) + ' ' + u + '.' : short(c.name) + ': ' + r2(c.bal) + ' ' + u + '.'));
  if (ac.length > MAX_ACC) accounts.push('And ' + (ac.length - MAX_ACC) + ' more.');
  const pt = (l: { name: string; time12: string; h: number; m: number }[]) => (l || []).slice(0, 6).map((p) => ({ n: short(p.name, 20), t: short(p.time12, 12), m: p.h * 60 + p.m }));
  const prayerTimes: PrayerTimes | undefined = x.prayer && x.prayer.today.length ? { date: x.today, today: pt(x.prayer.today), tomorrow: pt(x.prayer.tomorrow) } : undefined;
  return { spend, money, due, tasks, health, healthShort, healthDay, topCat, week, healthWeek, accounts, ...(prayerTimes ? { prayerTimes } : {}) };
}
