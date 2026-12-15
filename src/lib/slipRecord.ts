// "If I slip" for your vehicle (Forecast > If I slip > Record): what is due or has ended if you put the upkeep off for a while.
// Takes the days-until-due the Record cards already work out, so the numbers match. No costs are guessed. Nothing is saved or sent.

export type DueItem = { name: string; due: number };
/** Items already due or due within `skip` days, with how many days late they would be after `skip` days. */
export function lateAfter(items: DueItem[], skip: number) {
  const before = items.filter((x) => x.due < 0).sort((a, b) => a.due - b.due).map((x) => ({ ...x, over: skip - x.due }));
  const soon = items.filter((x) => x.due >= 0 && x.due <= skip).sort((a, b) => a.due - b.due).map((x) => ({ ...x, over: skip - x.due }));
  const all = before.concat(soon);
  return { already: before.length, newly: soon.length, list: all, worst: all.length ? Math.max(...all.map((x) => x.over)) : 0 };
}
/** Items due after `skip` days, soonest first, for the way back (each shows how many days from the end of the break). */
export const stillAhead = (items: DueItem[], skip: number) => items.filter((x) => x.due > skip).sort((a, b) => a.due - b.due).map((x) => ({ ...x, in: x.due - skip }));
