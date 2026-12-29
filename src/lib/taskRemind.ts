// Task reminders: "None", "At the time", or a time before it: "m:30" (minutes), "h:2" (hours), "d:1" (days). Older saved values like "1 hour before" still work.
export const remParse = (r?: string): { min: number; day: number; nine?: boolean } | null => {
  if (!r || r === 'None') return null;
  if (r === 'On the day') return { min: 0, day: 0, nine: true };
  if (r === '1 week before') return { min: 0, day: 7 };
  if (r === 'At the time') return { min: 0, day: 0 };
  if (r === '10 minutes before') return { min: 10, day: 0 };
  if (r === '1 hour before') return { min: 60, day: 0 };
  if (r === '1 day before') return { min: 0, day: 1 };
  const m = /^([mhd]):(\d+)$/.exec(r); if (!m) return null;
  const n = +m[2];
  return m[1] === 'm' ? { min: n, day: 0 } : m[1] === 'h' ? { min: n * 60, day: 0 } : { min: 0, day: n };
};
export const remText = (r?: string) => {
  const p = remParse(r); if (!p) return 'None';
  if (p.nine) return 'On the day';
  if (p.day > 0) return p.day === 1 ? '1 day before' : p.day === 7 ? '1 week before' : p.day + ' days before';
  if (p.min === 0) return 'At the time';
  if (p.min % 60 === 0) { const h = p.min / 60; return h === 1 ? '1 hour before' : h + ' hours before'; }
  return p.min === 1 ? '1 minute before' : p.min + ' minutes before';
};
// A task with a date reminds at its time (9 am when it has none) unless None was chosen. Tasks that tick themselves, such as water or steps, stay quiet.
export const taskRem = (x: { due?: string; remind?: string; auto?: string }): string => x.remind || (x.due && !x.auto ? 'At the time' : 'None');
