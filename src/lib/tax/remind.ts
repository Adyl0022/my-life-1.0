// When to remind a person to add their tax receipts before their tax year ends. Pure, so it can be tested.
// A year that ends on 31 December keeps the original words and days (1 and 20 December). Other years (e.g. UK 5 April, Australia 30 June)
// are reminded 30 and 11 days before their own last day, so the reminder is never months late or early.
import { packOf } from './registry';

export type YearEndReminder = { id: string; at: Date; title: string; body: string };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function yearEndReminders(cc: string, now: Date): YearEndReminder[] {
  const pack = packOf(cc); const out: YearEndReminder[] = [];
  const today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const cur = +(pack.yearOf(today) || now.getFullYear());
  for (let id = cur - 1; id <= cur + 1; id++) {
    const y = pack.year(String(id)); const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(y.end); if (!m) continue;
    const end = new Date(+m[1], +m[2] - 1, +m[3]);
    const cal = +m[2] === 12 && +m[3] === 31;
    const ys = String(cal ? +m[1] : y.label);
    const mk = (n: number, at: Date, body: string) => { at.setHours(10, 0, 0, 0); if (at.getTime() > now.getTime()) out.push({ id: 'taxrem-' + (cal ? m[1] + '-' + (n === 0 ? 1 : 20) : y.id + '-' + (n === 0 ? 'a' : 'b')), at, title: 'Tax receipts ' + ys, body }); };
    if (cal) {
      mk(0, new Date(+m[1], 11, 1), 'The year is almost over. Add your tax receipts for ' + m[1] + ' in Tax Records, so none is missed.');
      mk(1, new Date(+m[1], 11, 20), 'Last days of ' + m[1] + '. Check your Tax Records: is any receipt still missing?');
    } else {
      const when = end.getDate() + ' ' + MON[end.getMonth()] + ' ' + end.getFullYear();
      const a = new Date(end); a.setDate(a.getDate() - 30); const b = new Date(end); b.setDate(b.getDate() - 11);
      mk(0, a, 'Your tax year ' + y.label + ' ends on ' + when + '. Add your tax receipts in Tax Records, so none is missed.');
      mk(1, b, 'Last days of tax year ' + y.label + ' (ends ' + when + '). Check your Tax Records: is any receipt still missing?');
    }
  }
  return out;
}
