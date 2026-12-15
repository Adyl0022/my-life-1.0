// "If I slip" for saving (Forecast > If I slip > Money): what waiting to start saving costs by the age you stop work.
// Plain compound growth added every month, the same sum as the "Money for later life" card (src/lib/forecast.ts grow). Nothing saved or sent.

export const fv = (now: number, monthly: number, years: number, rate: number): number => {
  const n = Math.max(0, Math.round(years * 12)); const r = rate / 12;
  if (n === 0) return now;
  if (Math.abs(r) < 1e-9) return now + monthly * n;
  const f = Math.pow(1 + r, n);
  return now * f + monthly * ((f - 1) / r);
};

/** Money at the end of each year (index 0 is now). For `wait` years only what you have grows, then `monthly` is added. */
export function savePath(have: number, monthly: number, years: number, wait: number, rate: number): number[] {
  const out: number[] = [];
  for (let y = 0; y <= years; y++) out.push(y <= wait ? fv(have, 0, y, rate) : fv(fv(have, 0, wait, rate), monthly, y - wait, rate));
  return out;
}

/** Start now, start after `wait` years, and never add anything (only what you have grows). */
export function waitCompare(have: number, monthly: number, years: number, wait: number, rate: number) {
  const w = Math.min(Math.max(0, wait), Math.max(0, years));
  const now = fv(have, monthly, years, rate);
  const late = fv(fv(have, 0, w, rate), monthly, years - w, rate);
  const never = fv(have, 0, years, rate);
  return { now, late, never, gap: Math.max(0, now - late) };
}

/** The monthly amount that, starting after `wait` years, reaches the same money as starting now. null = no time left to start. */
export function catchUpMonthly(have: number, monthly: number, years: number, wait: number, rate: number): number | null {
  const left = years - wait;
  if (!(left > 0)) return null;
  const target = fv(have, monthly, years, rate);
  const base = fv(fv(have, 0, wait, rate), 0, left, rate);
  const per = fv(0, 1, left, rate);
  return per > 0 ? Math.max(0, (target - base) / per) : null;
}

/** How many months a pile lasts at a monthly cost (both in today's money). */
export const lastsMonths = (amountToday: number, cost: number) => (cost > 0 ? amountToday / cost : 0);
