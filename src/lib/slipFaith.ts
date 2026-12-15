// "If I slip" for qadha fasts (Forecast > If I slip > Faith): how putting qadha off changes what is needed before the next Ramadan.
// Only counts: the qadha you owe and the days to Ramadan, the same numbers as the Qadha card. It gives no religious rulings. Nothing is saved or sent.

export type QSlip = { daysLeft: number; need: number; fits: boolean; before: boolean; weeksFree: number };
/** Fasts a week needed to finish before Ramadan after putting it off `skipWeeks`, and whether `perWeek` still finishes in time. */
export function qadhaSlip(owed: number, perWeek: number, daysTo: number, skipWeeks: number): QSlip {
  const daysLeft = Math.max(0, daysTo - 7 * Math.max(0, skipWeeks));
  const weeksFree = Math.floor(daysLeft / 7);
  if (owed <= 0) return { daysLeft, need: 0, fits: true, before: true, weeksFree };
  const need = weeksFree > 0 ? Math.ceil(owed / weeksFree - 1e-9) : owed;
  const days = perWeek > 0 ? Math.ceil((owed * 7) / perWeek - 1e-9) : Infinity;
  return { daysLeft, need, fits: weeksFree > 0 && need <= 7, before: days <= daysLeft, weeksFree };
}
