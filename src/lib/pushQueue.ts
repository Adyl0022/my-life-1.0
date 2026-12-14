// The iPhone version of My Life 1.0 cannot schedule a reminder on the phone, so it keeps a list of "ring at this time" items and sends the list online.
// A small server job sends each push when its time comes. Pure functions only (no app imports): tested by scripts/test-pushqueue.js.

export type QItem = { id: string; at: number; title: string; body: string };
export type Queue = Record<string, QItem>;
export type QRow = { id: string; at: string; title: string; body: string };

export const MAX_QUEUE = 400;
export const DAILY_DAYS = 14;
export const WEEKLY_WEEKS = 4;
const TITLE_MAX = 120, BODY_MAX = 300;

export const addItem = (q: Queue, it: QItem): Queue => ({ ...q, [it.id]: it });
export const removeById = (q: Queue, id: string): Queue => { if (!(id in q)) return q; const n = { ...q }; delete n[id]; return n; };
export const removeByPrefix = (q: Queue, prefix: string): Queue => { const n: Queue = {}; for (const k of Object.keys(q)) if (!k.startsWith(prefix)) n[k] = q[k]; return n; };

// Drops anything already past and keeps only the soonest MAX_QUEUE items.
export function prune(q: Queue, now: number): Queue {
  const keep = Object.values(q).filter((x) => x.at > now).sort((a, b) => a.at - b.at).slice(0, MAX_QUEUE);
  const n: Queue = {}; for (const x of keep) n[x.id] = x; return n;
}
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
export function toRows(q: Queue, now: number): QRow[] {
  return Object.values(prune(q, now)).sort((a, b) => a.at - b.at).map((x) => ({ id: x.id, at: new Date(x.at).toISOString(), title: cut(String(x.title || ''), TITLE_MAX), body: cut(String(x.body || ''), BODY_MAX) }));
}
// Same rows = same text, so an unchanged queue is not sent online again.
export const signature = (rows: QRow[]): string => JSON.stringify(rows);

// Repeating alerts are expanded into their next few times; the list is refreshed every time the app opens.
export function nextDaily(now: number, hour: number, minute: number, count: number): number[] {
  const out: number[] = []; const d = new Date(now); d.setHours(hour, minute, 0, 0);
  if (d.getTime() <= now) d.setDate(d.getDate() + 1);
  for (let i = 0; i < count; i++) { out.push(d.getTime()); d.setDate(d.getDate() + 1); }
  return out;
}
// weekday follows the phone notification rule: 1 is Sunday, 7 is Saturday.
export function nextWeekly(now: number, weekday: number, hour: number, minute: number, count: number): number[] {
  const out: number[] = []; const d = new Date(now); d.setHours(hour, minute, 0, 0);
  const want = ((weekday - 1) % 7 + 7) % 7;
  d.setDate(d.getDate() + ((want - d.getDay() + 7) % 7));
  if (d.getTime() <= now) d.setDate(d.getDate() + 7);
  for (let i = 0; i < count; i++) { out.push(d.getTime()); d.setDate(d.getDate() + 7); }
  return out;
}
export function triggerTimes(trigger: any, now: number): number[] {
  if (!trigger) return [now];
  const t = String(trigger.type || '');
  if (t === 'daily') return nextDaily(now, +trigger.hour || 0, +trigger.minute || 0, DAILY_DAYS);
  if (t === 'weekly') return nextWeekly(now, +trigger.weekday || 1, +trigger.hour || 0, +trigger.minute || 0, WEEKLY_WEEKS);
  if (t === 'timeInterval') return [now + (+trigger.seconds || 0) * 1000];
  const d = trigger.date; const ms = d instanceof Date ? d.getTime() : typeof d === 'number' ? d : Date.parse(String(d));
  return [Number.isFinite(ms) ? ms : now];
}
export const repeatId = (id: string, i: number): string => (i === 0 ? id : id + '~' + i);
export const baseId = (id: string): string => id.replace(/~\d+$/, '');
