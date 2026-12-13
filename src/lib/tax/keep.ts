// How long to keep tax records. Malaysia: HASiL says to keep records for 7 years after the end of the year the return form is submitted.
// A tax year is normally filed in the next year, so tax year 2025 is filed in 2026 and kept until 31 December 2033.
// If that filing year is still ahead, the date depends on when the person files, so it is shown with that condition.
export type Keep = { until: string; ifFiledIn: number | null };

/** The last day to keep a record of a Malaysian tax year (YYYY-MM-DD), or null when the year is not a plain year. */
export function keepUntil(taxYear: string, now: Date = new Date()): Keep | null {
  if (!/^\d{4}$/.test(taxYear)) return null;
  const filing = +taxYear + 1;
  return { until: (filing + 7) + '-12-31', ifFiledIn: filing > now.getFullYear() ? filing : null };
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function keepLine(k: Keep): string {
  const [y, m, d] = k.until.split('-').map(Number);
  return 'Keep until ' + d + ' ' + MON[m - 1] + ' ' + y + (k.ifFiledIn ? ' · if you file in ' + k.ifFiledIn : '');
}
