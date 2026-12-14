// The next date of a task that repeats every month. It keeps its day: a task on the 31st lands on the last day of a shorter
// month (28 Feb), then goes back to the 31st when the month has one. `anchor` is the day of the month the task was first set for.
const pad = (n: number) => String(n).padStart(2, '0');
export function nextMonthly(due: string, anchor?: number): string {
  const y = +due.slice(0, 4), m = +due.slice(5, 7) - 1, d = +due.slice(8, 10);
  const want = anchor && anchor > 0 ? anchor : d;
  const ny = m === 11 ? y + 1 : y, nm = (m + 1) % 12;
  const dim = new Date(ny, nm + 1, 0).getDate();
  return ny + '-' + pad(nm + 1) + '-' + pad(Math.min(want, dim));
}
/** The day a monthly task belongs on: the one kept on the task, or the day of its date. A kept day only counts while the date
 *  still matches it (the 31st shown as 28 Feb); if the person moved the date by hand, the new date's day is used. */
export function anchorOf(x: { due: string; rd?: number }): number {
  const d = +(x.due || '').slice(8, 10) || 1;
  if (!(x.rd && x.rd > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(x.due || '')) return d;
  const dim = new Date(+x.due.slice(0, 4), +x.due.slice(5, 7), 0).getDate();
  return d === Math.min(x.rd, dim) ? x.rd : d;
}
