// A short summary of the app, kept online for the owner's Siri Shortcut to read out. Written as plain sentences, because Siri speaks them.
// Only short sentences are kept (no notes, no photos, no account numbers). The app builds it, so it is always the numbers the app itself shows.
export type SnapIn = {
  unit: string; today: string; // unit = the word for one unit of money ("ringgit"); today = YYYY-MM-DD
  spendToday: number; spendMonth: number; topCat: string; topCatAmt: number; left: number | null; // left = money left this month, null when no income is set
  unpaid: { name: string; day: number; amt: number }[]; // commitments not paid yet this month
  subs: { name: string; days: number; price: number }[]; docs: { title: string; days: number }[]; loans: { who: string; what: string; amount: number; due: string; dir: string }[];
  tasks: { n: string; d: string; s: string }[]; events: { n: string; d: string }[];
  cups: number; cupGoal: number; sleep: number; steps: number; workoutMin: number;
};
const r2 = (n: number) => (Math.round(n * 100) / 100).toString();
const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');
const list = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const dayWord = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 0 ? plural(-n, 'day') + ' ago' : 'in ' + plural(n, 'day'));
const MAX = 5;

export function buildSnapshot(x: SnapIn): { spend: string; money: string; due: string; tasks: string; health: string } {
  const u = x.unit;
  const spend = x.spendToday > 0 ? 'You spent ' + r2(x.spendToday) + ' ' + u + ' today and ' + r2(x.spendMonth) + ' ' + u + ' this month.' + (x.topCat && x.topCatAmt > 0 ? ' Most of it went on ' + x.topCat.toLowerCase() + '.' : '') : x.spendMonth > 0 ? 'You have not spent anything today. This month you spent ' + r2(x.spendMonth) + ' ' + u + '.' : 'You have not logged any spending this month.';
  const money = x.left == null ? '' : x.left >= 0 ? 'You have about ' + r2(x.left) + ' ' + u + ' left to spend this month.' : 'You are over this month by about ' + r2(-x.left) + ' ' + u + '.';
  const dd = new Date(x.today + 'T00:00:00'); const dayN = dd.getDate();
  const items: { w: number; t: string }[] = [];
  x.unpaid.forEach((c) => { const n = c.day - dayN; if (n <= 7) items.push({ w: n, t: c.name + ' (' + r2(c.amt) + ' ' + u + ') ' + (n < 0 ? 'was due ' + dayWord(n) : 'is due ' + dayWord(n)) }); });
  x.subs.forEach((s) => { if (s.days <= 7 && s.days >= 0) items.push({ w: s.days, t: s.name + ' renews ' + dayWord(s.days) }); });
  x.docs.forEach((d) => { if (d.days <= 30) items.push({ w: d.days, t: d.title + (d.days < 0 ? ' expired ' + dayWord(d.days) : ' expires ' + dayWord(d.days)) }); });
  x.loans.forEach((l) => { if (l.due && /^\d{4}-\d{2}-\d{2}$/.test(l.due)) { const n = Math.round((new Date(l.due + 'T00:00:00').getTime() - dd.getTime()) / 86400000); if (n <= 7) items.push({ w: n, t: (l.dir === 'out' ? (l.who || 'Someone') + ' owes you ' : 'You owe ' + (l.who || 'someone') + ' ') + (l.amount > 0 ? r2(l.amount) + ' ' + u : l.what) + ', due ' + dayWord(n) }); } });
  items.sort((a, b) => a.w - b.w);
  const due = items.length ? 'Coming up: ' + list(items.slice(0, MAX).map((i) => i.t)) + '.' + (items.length > MAX ? ' And ' + (items.length - MAX) + ' more.' : '') : 'Nothing is due in the next week.';
  const open = x.tasks.filter((t) => t.s !== 'done'); const late = open.filter((t) => t.d && t.d < x.today); const tod = open.filter((t) => t.d === x.today);
  const ev = x.events.filter((e) => e.d === x.today);
  const tp: string[] = [];
  tp.push(tod.length ? 'Today you have ' + plural(tod.length, 'task') + ': ' + list(tod.slice(0, MAX).map((t) => t.n)) + '.' : 'You have no tasks due today.');
  if (late.length) tp.push(plural(late.length, 'task') + (late.length === 1 ? ' is' : ' are') + ' late: ' + list(late.slice(0, 3).map((t) => t.n)) + '.');
  if (ev.length) tp.push('Events today: ' + list(ev.slice(0, 3).map((e) => e.n)) + '.');
  const hp: string[] = [];
  hp.push(x.cups > 0 ? 'You drank ' + plural(x.cups, 'cup') + ' of water today' + (x.cupGoal > 0 ? ' out of ' + x.cupGoal : '') + '.' : 'You have not logged any water today.');
  hp.push(x.sleep > 0 ? 'You logged ' + r2(x.sleep) + ' hours of sleep.' : 'No sleep is logged today.');
  if (x.steps > 0) hp.push('You walked ' + x.steps + ' steps.');
  if (x.workoutMin > 0) hp.push('You moved for ' + plural(x.workoutMin, 'minute') + ' today.');
  return { spend, money, due, tasks: tp.join(' '), health: hp.join(' ') };
}
