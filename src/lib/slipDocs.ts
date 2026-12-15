// "If I slip" for papers (Forecast > If I slip > Documents): what happens if you leave your papers and renewals for a while.
// Uses only the end dates you already added in My Documents and Personal Collection. No fees or penalties are guessed. Nothing is saved or sent.

export type Paper = { title: string; kind: string; date: string; left: number; lead: number };
export const PASSPORT_DAYS = 183; // 6 months, the validity many countries ask for after you arrive

/** Papers that have ended, and those that end within `skip` days of doing nothing (soonest first). */
export function endedBy(l: Paper[], skip: number) {
  const now = l.filter((x) => x.left < 0).sort((a, b) => a.left - b.left);
  const soon = l.filter((x) => x.left >= 0 && x.left <= skip).sort((a, b) => a.left - b.left).map((x) => ({ ...x, over: skip - x.left }));
  return { now, soon, total: now.length + soon.length };
}
/** How many papers have ended by the end of each month, if none is renewed (index 0 is now). */
export function endedByMonth(l: Paper[], months = 12): number[] {
  const out: number[] = [];
  for (let m = 0; m <= months; m++) out.push(l.filter((x) => x.left <= Math.round(m * 30.4)).length);
  return out;
}
/** A passport that will not have 6 months left any more after `skip` days. Days until that happens (0 or less = already). */
export function passportShort(l: Paper[], skip: number) {
  return l.filter((x) => x.kind === 'passport' && x.left >= 0).map((x) => ({ title: x.title, shortIn: x.left - PASSPORT_DAYS, gets: x.left - PASSPORT_DAYS <= skip && x.left - PASSPORT_DAYS > 0, already: x.left - PASSPORT_DAYS <= 0 }));
}
/** Papers ending within a year, with the day you should start (end minus the usual time it takes) and whether doing nothing for `skip` days passes that day. */
export function startPlan(l: Paper[], skip: number) {
  return l.filter((x) => x.left >= 0 && x.left <= 365).map((x) => ({ ...x, start: x.left - x.lead, late: x.left - x.lead < skip }))
    .sort((a, b) => a.start - b.start || a.left - b.left);
}
