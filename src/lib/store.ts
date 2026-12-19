import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, ToastAndroid } from 'react-native';
import { seal, open, isSealed } from './secure';
import { bootMark } from './bootlog';

export const DEFAULT_NAME = '';
const listeners = new Set<() => void>();
// TEMPORARY iPhone diagnostics: how many screens listen, how many reads and writes happen each 5 seconds.
let nRead = 0, nWrite = 0;
if (Platform.OS === 'ios') setInterval(() => { if (nRead || nWrite) { bootMark('store: listeners ' + listeners.size + ', reads ' + nRead + ', writes ' + nWrite + ' /5s'); nRead = 0; nWrite = 0; } }, 5000);
// The last value each key was read as (its saved text and the parsed value), kept in memory so a screen opens with its data already
// drawn instead of an empty state that then jumps. Every write path below drops the copy first, a read that overlaps a write is never kept,
// and a screen still checks the saved text in the background and redraws only if it changed. Every write to these keys goes through
// this file (setItem, applyRemote, clearMine, notifyStored); a new direct AsyncStorage write to a screen's key must call notifyStored().
// The copy keeps the opened JSON text, not the parsed object: each screen parses its own fresh object (so one screen changing it cannot
// change another's), and a key with nothing saved keeps no value, so each screen falls back to its own default (screens use different defaults).
type Mem = { r: string | null; t: string | null };
const mem = new Map<string, Mem>();
const busy = new Map<string, number>(); // writes in progress per key
let epoch = 0; const gen = new Map<string, number>(); // bumped on every write, so an older read cannot fill the copy afterwards
const stamp = (k: string) => epoch + ':' + (gen.get(k) || 0);
const drop = (k: string) => { mem.delete(k); gen.set(k, (gen.get(k) || 0) + 1); };
const dropAll = () => { mem.clear(); epoch++; };
const keep = (k: string, st: string, r: string | null, t: string | null) => { if (!busy.get(k) && stamp(k) === st) mem.set(k, { r, t }); };
const fromCopy = <T,>(c: Mem, d: T): T => { if (c.t == null) return d; try { return JSON.parse(c.t) as T; } catch (e) { return d; } };
const begin = (k: string) => { busy.set(k, (busy.get(k) || 0) + 1); drop(k); };
const end = (k: string) => { const n = (busy.get(k) || 1) - 1; if (n > 0) busy.set(k, n); else busy.delete(k); drop(k); };
// When the app comes back to the front, read everything again, so a read that failed while the phone was asleep is repaired.
AppState.addEventListener('change', (st) => { if (st === 'active') listeners.forEach((f) => f()); });
export async function getItem<T>(k: string, d: T): Promise<T> {
  try { const r = await AsyncStorage.getItem(k); return r == null ? d : (JSON.parse(await open(r)) as T); } catch (e) { return d; }
}
// Like getItem, but returns null when the saved value could not be read (for example the phone keystore is slow right after the app wakes),
// so the caller can stop instead of saving over good data with an empty default. It tries a few times before giving up.
export async function getItemStrict<T>(k: string, d: T, tries = 3): Promise<T | null> {
  for (let i = 0; i < tries; i++) {
    try { const r = await AsyncStorage.getItem(k); return r == null ? d : (JSON.parse(await open(r)) as T); } catch (e) {}
    if (i < tries - 1) await new Promise((res) => setTimeout(res, 1000));
  }
  return null;
}
// Tells every screen that reads saved values to read again (used by code that writes with AsyncStorage directly).
export function notifyStored() { dropAll(); listeners.forEach((f) => f()); }
// A value is never saved as plain text. When the phone keystore cannot give the key right now, the newest value of each key waits here and is
// saved again a few seconds later (and when the app comes back to the front), so a slow keystore does not lose an edit.
const waiting = new Map<string, string>(); const fromCloud = new Set<string>(); let retryT: ReturnType<typeof setTimeout> | null = null; let retryN = 0; let toldAt = 0;
async function writeNow(k: string, json: string, remote = false): Promise<boolean> {
  waiting.set(k, json); if (remote) fromCloud.add(k); else fromCloud.delete(k);
  try { await AsyncStorage.setItem(k, await seal(json)); if (waiting.get(k) === json) waiting.delete(k); return true; } catch (e) { return false; }
}
function retryLater() {
  if (retryT || !waiting.size || retryN >= 12) return;
  retryT = setTimeout(async () => {
    retryT = null; retryN++; let any = false;
    for (const [k, json] of [...waiting]) {
      const remote = fromCloud.has(k); begin(k); const ok = await writeNow(k, json, remote); end(k);
      if (ok) { any = true; if (!remote) import('./sync').then((m) => m.markDirty(k)).catch(() => {}); } // the edit was kept: tell the cloud sync now that it is really saved
    }
    if (any) { retryN = 0; listeners.forEach((f) => f()); }
    retryLater();
  }, 5000);
}
AppState.addEventListener('change', (st) => { if (st === 'active' && waiting.size) { retryN = 0; if (retryT) { clearTimeout(retryT); retryT = null; } retryLater(); } });
function saveFailed() {
  retryLater();
  if (Platform.OS === 'android' && Date.now() - toldAt > 30000) { toldAt = Date.now(); ToastAndroid.show('Your phone is slow to unlock the safe. Your change is kept and will be saved in a moment.', ToastAndroid.LONG); }
}
export async function setItem(k: string, v: unknown) {
  nWrite++; begin(k);
  if (!(await writeNow(k, JSON.stringify(v)))) saveFailed();
  end(k);
  listeners.forEach((f) => f());
  import('./sync').then((m) => m.markDirty(k)).catch(() => {});
  if (k === 'ml_finance' || k === 'ml_debts') import('./budgetAlert').then((m) => m.checkBudget()).catch(() => {});
}
// Writes a value that came from the cloud: saved like normal but not marked as a local edit.
export async function applyRemote(k: string, v: unknown) {
  nWrite++; begin(k);
  if (!(await writeNow(k, JSON.stringify(v), true))) saveFailed();
  end(k);
  listeners.forEach((f) => f());
}
// Raw readable JSON text of a saved key (used by Export).
export async function getText(k: string): Promise<string | null> {
  try { const r = await AsyncStorage.getItem(k); return r == null ? null : await open(r); } catch (e) { return null; }
}
// Small bookkeeping values that other parts of the app read and write as plain text (sync state, account check, announcements, usage).
// They must never be encrypted: the code that reads them compares the plain text. Encrypting the saved account id made the app
// believe a different person had signed in, and it then cleared the phone's data and loaded the cloud copy again.
const PLAIN_KEYS = ['ml_sync_meta', 'ml_sync_uid', 'ml_license_cache', 'ml_ann_seen', 'ml_ann_gone', 'ml_modules', 'ml_hours'];
const isPlainKey = (k: string) => PLAIN_KEYS.includes(k) || k.startsWith('ml_pt_') || k.startsWith('ml_usage') || k.startsWith('ml_famrows_') || k === 'ml_family_cache';
// Reads one of those plain values. If an older version encrypted it by mistake, it is decrypted and saved back as plain text.
// Throws when it is encrypted and cannot be opened right now, so the caller can wait instead of guessing.
export async function readPlain(k: string): Promise<string | null> {
  const r = await AsyncStorage.getItem(k);
  if (r == null || !isSealed(r)) return r;
  const t = await open(r);
  try { await AsyncStorage.setItem(k, t); } catch (e) {}
  return t;
}
// Pass at start: encrypts user data that was saved as plain text before encryption existed (or while the keystore was not ready).
export async function encryptExisting() {
  try {
    const ks = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('ml_') && !isPlainKey(k));
    for (const k of PLAIN_KEYS) { try { await readPlain(k); } catch (e) {} }
    for (const k of ks) {
      const r = await AsyncStorage.getItem(k);
      if (r != null && !isSealed(r)) { try { const e = await seal(r); if (e !== r) await AsyncStorage.setItem(k, e); } catch (e) { /* keystore not ready: it is tried again at the next start */ } }
    }
  } catch (e) {}
}
// Personal files kept on the phone (photos of documents and receipts, scans, saved files). Quran Audio and the Hafazan model are shared
// downloads with nothing personal in them, so they stay and do not need to be downloaded again.
const MY_DIRS = ['docs/', 'receipts/', 'scans/', 'files/'];
// Per-phone answers that belong to the person who used the app (sync consent, Read with AI and medical paper notices).
const MY_NOTES = ['consent_sensitive_v1', 'ai_read_notice_v1', 'med_doc_notice_v1'];
export async function clearMine(keepName: boolean) {
  waiting.clear(); fromCloud.clear(); // a change still waiting for the keystore must not come back after the wipe
  try {
    const ks = (await AsyncStorage.getAllKeys()).filter((k) => (k.startsWith('ml_') && !(keepName && k === 'ml_name')) || (!keepName && MY_NOTES.includes(k)));
    await AsyncStorage.multiRemove(ks);
  } catch (e) {}
  if (Platform.OS !== 'web') {
    try {
      const FS: any = await import('expo-file-system/legacy'); const root = FS.documentDirectory || '';
      if (root) for (const d of MY_DIRS) { try { await FS.deleteAsync(root + d, { idempotent: true }); } catch (e) { /* not there */ } }
    } catch (e) {}
  }
  dropAll();
  try { await (await import('./sync')).forgetSyncState(); } catch (e) {}
  listeners.forEach((f) => f());
}
// Returns [value, save, ok, shown]: ok = the saved value has been read; shown = the value on screen is real data (read now, or the copy from the last read).
export function useStored<T>(k: string, d: T): [T, (v: T) => void, boolean, boolean] {
  // With a copy from an earlier read, the screen starts with the real data and counts as read, so it draws once and does not jump.
  const [c0] = useState(() => mem.get(k));
  const [v, setV] = useState<T>(() => (c0 ? fromCopy(c0, d) : d)); const [ok, setOk] = useState(!!c0);
  const ready = useRef(!!c0); const bad = useRef(false); // true while the saved value could not be read: edits are not saved then, so they cannot erase it
  useEffect(() => {
    let alive = true; let last: string | null | undefined = c0 ? c0.r : undefined; let retries = 0; // last saved text we showed; undefined = nothing shown yet
    // Every write in the app re-reads every screen's data. Only update the screen when this key's saved text really changed, so the first sync after install does not make everything re-render and blink.
    const load = () => { nRead++; const st = stamp(k); return AsyncStorage.getItem(k).then(async (r) => {
      if (!alive || r === last) return;
      let x: T = d, good = true, t: string | null = null;
      try { if (r != null) { t = await open(r); x = JSON.parse(t) as T; } } catch (e) { good = false; }
      if (!alive) return;
      if (good) keep(k, st, r, t);
      // A read that failed must not blank a screen that already shows the real data.
      last = good ? r : undefined; if (good || !ready.current) setV(x); setOk(true);
      bad.current = !good; if (good) ready.current = true;
      if (!good && retries++ < 4) setTimeout(() => { if (alive) load(); }, 1500);
      if (good) retries = 0;
    }).catch(() => { if (alive) { last = undefined; setOk(true); bad.current = true; if (retries++ < 4) setTimeout(() => { if (alive) load(); }, 1500); } }); };
    load(); listeners.add(load);
    return () => { alive = false; listeners.delete(load); };
  }, [k]);
  // Saving before the saved data has been read would write over it, so wait and say so instead of failing silently.
  return [v, (x: T) => { if (bad.current || !ready.current) { if (Platform.OS === 'android') ToastAndroid.show('Your data is still loading. Please try again in a moment.', ToastAndroid.SHORT); return; } setV(x); setItem(k, x); }, ok, ok];
}
// Reads every saved screen value once, a little at a time, shortly after the app opens, so even the first visit to a module draws its data at once.
// Small bookkeeping keys and very large values are skipped; a value that cannot be opened right now is simply left for the screen to read.
let warming = false;
export async function warmStore() {
  if (warming) return; warming = true;
  try {
    const ks = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('ml_') && !isPlainKey(k) && !mem.has(k));
    bootMark('warm keys ' + ks.length);
    let n = 0;
    for (const k of ks) {
      const st = stamp(k);
      const s0 = Date.now();
      let len = 0;
      try {
        const r = await AsyncStorage.getItem(k);
        len = r ? r.length : 0;
        if (r != null && r.length < 300000) { const t = await open(r); JSON.parse(t); keep(k, st, r, t); }
      } catch (e) {}
      n++;
      const dt = Date.now() - s0;
      if (dt > 150) bootMark('warm ' + k.slice(3, 16) + ' ' + Math.round(len / 1000) + 'KB ' + dt + 'ms (' + n + '/' + ks.length + ')');
      await new Promise((res) => setTimeout(res, 0)); // let the screen breathe between keys
    }
  } catch (e) {}
  warming = false;
}
export const useName = () => { const [n] = useStored<string>('ml_name', DEFAULT_NAME); return n; };
