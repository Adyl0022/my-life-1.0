import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bootMark, BOOT_ON } from './bootlog';

// iPhone only (every other platform gets the function back unchanged).
// Reminder scheduling is asked for many times in a row while the app starts, because each piece of data that loads asks again.
// On the iPhone every call takes seconds and they all pile up and compete with each other.
let tail: Promise<void> = Promise.resolve();
// iPhone only. Planning a reminder type again with exactly the same data on the same day changes nothing, so it is skipped.
// Each planning call costs the phone's notification system seconds (cancelling 28 reminders took 6.6 s), so repeating them at every start adds up.
let sigs: Record<string, string> | null = null; let sigsLoad: Promise<void> | null = null;
const SIG_KEY = 'mylife-ios-sigs';
const STEP_MS = 20000;
const loadSigs = () => sigsLoad || (sigsLoad = AsyncStorage.getItem(SIG_KEY).then((v) => { try { sigs = v ? JSON.parse(v) : {}; } catch (e) { sigs = {}; } }, () => { sigs = {}; }));
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
// TEMPORARY: skipped calls are counted and reported once every 5 seconds.
let skipN = 0;
if (BOOT_ON) setInterval(() => { if (skipN) { bootMark('skips: ' + skipN + ' /5s'); skipN = 0; } }, 5000);
export function coalesced<F extends (...a: any[]) => any>(f: F, name?: string): F {
  if (Platform.OS !== 'ios') return f;
  let waiting = false; let latest: any[] = [];
  // All reminder functions share one line: one runs at a time. A run that is still waiting for its turn is not repeated; it simply uses the newest data.
  return ((...a: any[]) => {
    latest = a;
    if (waiting) return Promise.resolve();
    waiting = true;
    const p = tail.then(async () => {
      waiting = false;
      try {
        let sig = '';
        if (name) { try { sig = dayKey() + '|' + JSON.stringify(latest); await loadSigs(); if (sigs && sigs[name] === sig) { skipN++; return; } } catch (e) { sig = ''; } }
        // One step that never finishes must not hold back every reminder behind it: after 20 seconds the line moves on (and this one is planned again next time).
        let late = false;
        await Promise.race([Promise.resolve(f(...latest)), new Promise<void>((res) => setTimeout(() => { late = true; res(); }, STEP_MS))]);
        // "Already planned for today" is remembered only when the phone allows notifications (without that nothing could be planned) and the step finished in time.
        let allowed = false; try { allowed = (await Notifications.getPermissionsAsync()).status === 'granted'; } catch (e) { allowed = false; }
        if (name && sig && sigs && allowed && !late) { sigs[name] = sig; AsyncStorage.setItem(SIG_KEY, JSON.stringify(sigs)).catch(() => {}); }
      } catch (e) { /* the same errors the plain call would have swallowed */ }
    });
    tail = p;
    return p;
  }) as F;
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
  flight.set(key, p);
  // A call that never answers must not be shared forever: after 15 seconds new callers start their own.
  setTimeout(() => { if (flight.get(key) === p) flight.delete(key); }, 15000);
  return p;
}
