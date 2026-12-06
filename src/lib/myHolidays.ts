// Days off that the person adds themselves (a company or school holiday, a local day off) so they show on the Daily Planner calendar next to the public holidays.
export type MyHol = { id: number; name: string; date: string; yearly: boolean };
export type HolDay = { date: string; name: string; kind: 'national'; mine: true };

/** The person's own holidays that fall between two dates (inclusive). A yearly one comes back in every year from the year it was first set. */
export function holsIn(list: MyHol[], from: string, to: string): HolDay[] {
  const out: HolDay[] = []; const y0 = +from.slice(0, 4), y1 = +to.slice(0, 4);
  for (const h of list || []) {
    if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(h.date)) continue;
    if (h.yearly) { for (let y = Math.max(y0, +h.date.slice(0, 4)); y <= y1; y++) { const dt = y + h.date.slice(4); if (dt >= from && dt <= to) out.push({ date: dt, name: h.name, kind: 'national', mine: true }); } }
    else if (h.date >= from && h.date <= to) out.push({ date: h.date, name: h.name, kind: 'national', mine: true });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
