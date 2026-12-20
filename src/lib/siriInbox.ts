// Things said to Siri on the iPhone (through an Apple Shortcut) wait in an inbox online. The web version picks them up when it is open and
// saves each one the same way the app does. This file holds only the checking and the saving rules, so they can be tested without a phone.

export const dayKey = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const SIRI_CATS = ['Food', 'Petrol', 'Bills', 'Shopping', 'Savings', 'Health', 'Other'];
export const SIRI_WORKOUTS = ['Walk', 'Run', 'Gym', 'Cycling', 'Swimming', 'Yoga', 'Other'];
export type SiriRow = { id: number | string; kind: string; payload: any };
export type SiriItem =
  | { kind: 'spend'; ref: string; amt: number; cat: string; name: string; note: string }
  | { kind: 'task'; ref: string; name: string; due: string; prio: 'Medium' | 'High' }
  | { kind: 'note'; ref: string; title: string; text: string }
  | { kind: 'water'; ref: string; cups: number }
  | { kind: 'sleep'; ref: string; hours: number }
  | { kind: 'workout'; ref: string; type: string; minutes: number };

const txt = (v: any, max: number) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\s+/g, ' ').trim().slice(0, max);
// Siri may hand over "12.50", "12,50" or 12.5. Anything else is refused, never guessed.
export function toNum(v: any): number | null {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, '').replace(/^[A-Za-z$€£¥]+/, '');
  if (!/^\d+([.,]\d{1,2})?$/.test(s) && !/^\d+$/.test(s)) return null;
  const n = parseFloat(s.replace(',', '.')); return isFinite(n) ? n : null;
}
const okDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T00:00:00').getTime());
const pick = (list: string[], v: string, d: string) => list.find((c) => c.toLowerCase() === v.toLowerCase()) || d;

/** Turns one inbox row into a clean item, or null when it is not valid. A refused row is dropped, so nothing odd is ever saved. */
export function cleanRow(r: SiriRow): SiriItem | null {
  if (!r || typeof r !== 'object') return null;
  const p = r.payload && typeof r.payload === 'object' ? r.payload : {}; const ref = String(r.id);
  if (r.kind === 'spend') {
    const amt = toNum(p.amt); if (amt == null || amt <= 0 || amt > 1e7) return null;
    const name = txt(p.name, 40) || 'Spend'; return { kind: 'spend', ref, amt: Math.round(amt * 100) / 100, cat: pick(SIRI_CATS, txt(p.cat, 20), 'Other'), name, note: txt(p.note, 120) };
  }
  if (r.kind === 'task') {
    const name = txt(p.name, 120); if (!name) return null;
    const due = txt(p.due, 10); return { kind: 'task', ref, name, due: okDate(due) ? due : '', prio: p.prio === 'High' ? 'High' : 'Medium' };
  }
  if (r.kind === 'note') {
    const title = txt(p.title, 80), text = typeof p.text === 'string' ? p.text.slice(0, 2000) : ''; if (!title && !text.trim()) return null;
    return { kind: 'note', ref, title: title || txt(text, 40), text };
  }
  if (r.kind === 'water') { const c = p.cups == null ? 1 : toNum(p.cups); if (c == null || c < 1 || c > 20 || Math.floor(c) !== c) return null; return { kind: 'water', ref, cups: c }; }
  if (r.kind === 'sleep') { const h = toNum(p.hours); if (h == null || h <= 0 || h > 24) return null; return { kind: 'sleep', ref, hours: Math.round(h * 10) / 10 }; }
  if (r.kind === 'workout') {
    const m = toNum(p.minutes); if (m == null || m < 1 || m > 600 || Math.floor(m) !== m) return null;
    const t = txt(p.type, 24); return { kind: 'workout', ref, type: SIRI_WORKOUTS.find((w) => w.toLowerCase() === t.toLowerCase()) || t || 'Other', minutes: m };
  }
  return null;
}

// Each rule takes the saved value and returns the new one (or the same one when it was already saved). The saved value is never rebuilt, only added to.
export function addSpend(f: any, it: Extract<SiriItem, { kind: 'spend' }>, date: string): any {
  const nid = f.nextId || 1; return { ...f, spends: [{ id: nid, name: it.name, cat: it.cat, amt: it.amt, date, ...(it.note ? { note: it.note } : {}) }, ...(f.spends || [])], nextId: nid + 1 };
}
export function addTask(p: any, it: Extract<SiriItem, { kind: 'task' }>): any {
  const nid = p.nextId || 1; return { ...p, nextId: nid + 1, tasks: [...(p.tasks || []), { id: nid, name: it.name, note: '', prio: it.prio, due: it.due, cat: (p.cats && p.cats[0]) || 'Tasks', status: 'todo' }] };
}
export function addNote(n: any, it: Extract<SiriItem, { kind: 'note' }>, now: number): any {
  const id = n.seq || 1; return { ...n, notes: [{ id, t: it.title, s: it.text, c: 2, pin: false, u: now, r: '' }, ...(n.notes || [])], seq: id + 1 };
}
const BLANK_DAY = { mood: -1, cups: 0, sleep: 0, steps: 0 };
export function addWater(h: any, it: Extract<SiriItem, { kind: 'water' }>, today: string): any {
  const cur = { ...BLANK_DAY, ...((h.days || {})[today] || {}) }; cur.cups = Math.min(40, (cur.cups || 0) + it.cups);
  return { ...h, days: { ...(h.days || {}), [today]: cur } };
}
export function setSleep(h: any, it: Extract<SiriItem, { kind: 'sleep' }>, today: string): any {
  const cur = { ...BLANK_DAY, ...((h.days || {})[today] || {}) }; cur.sleep = it.hours;
  return { ...h, days: { ...(h.days || {}), [today]: cur } };
}
export function addWorkout(h: any, it: Extract<SiriItem, { kind: 'workout' }>, now: Date): any {
  const at = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  return { ...h, wk: [...(h.wk || []), { id: 'siri' + it.ref, d: dayKey(now), at, k: it.type, m: it.minutes }].slice(-400) };
}

// Rows already saved on this phone (kept as a short list), so a row that arrives twice is saved once.
export function seen(done: string[], ref: string): boolean { return done.indexOf(ref) >= 0; }
export function remember(done: string[], ref: string): string[] { return [...done.filter((x) => x !== ref), ref].slice(-300); }
