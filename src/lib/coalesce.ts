import { Platform } from 'react-native';

// iPhone only (every other platform gets the function back unchanged).
// Reminder scheduling is asked for many times in a row while the app starts, because each piece of data that loads asks again.
// On the iPhone every call takes seconds and they all pile up. This lets one run at a time, and keeps only the newest request that arrived meanwhile,
// so the reminders still end up set from the latest data, with far less work.
export function coalesced<F extends (...a: any[]) => any>(f: F): F {
  if (Platform.OS !== 'ios') return f;
  let running = false; let pending: any[] | null = null;
  const run = async (a: any[]): Promise<void> => {
    running = true;
    try { await f(...a); } catch (e) { /* the same errors the plain call would have swallowed */ }
    running = false;
    if (pending) { const p = pending; pending = null; run(p); }
  };
  return ((...a: any[]) => { if (running) { pending = a; return Promise.resolve(); } return run(a); }) as F;
}

// iPhone only. Many screens ask for the same thing at the same moment (for example the phone's position, ten times over).
// This makes them share one answer: calls with the same key wait for the one already running, and a good answer can be reused for a short time.
const flight = new Map<string, Promise<any>>();
const kept = new Map<string, { t: number; v: any }>();
export function shared<T>(key: string, fn: () => Promise<T>, ttlMs = 0): Promise<T> {
  if (Platform.OS !== 'ios') return fn();
  const k = kept.get(key); if (k && Date.now() - k.t < ttlMs) return Promise.resolve(k.v as T);
  const f = flight.get(key); if (f) return f as Promise<T>;
  const p = fn().then((v) => { flight.delete(key); if (ttlMs) kept.set(key, { t: Date.now(), v }); return v; }, (e) => { flight.delete(key); throw e; });
  flight.set(key, p); return p;
}
