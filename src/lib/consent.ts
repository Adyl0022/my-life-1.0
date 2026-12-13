import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { getSession } from './auth';

// Health and faith records are sensitive personal data. They go to the online account only after the person says yes.
// Notes and the planner are not listed here: they sync as before, and the consent text says so.
export const SENSITIVE_KEYS = ['ml_habit', 'ml_islamic', 'ml_puasa', 'ml_tasbih', 'ml_prayer_alerts', 'ml_prayer_lead', 'ml_read', 'ml_read_z'];
export const isSensitiveKey = (k: string) => SENSITIVE_KEYS.includes(k);

// Raise this number when the consent text changes in a way that needs a new yes.
export const CONSENT_VERSION = 1;

// Kept in its own plain key (not an ml_ key), so the app's encryption pass and the sync lists never touch it.
// It belongs to one account on one phone: another account signing in is asked again.
const KEY = 'consent_sensitive_v1';
export type ConsentState = 'unset' | 'granted' | 'declined';
// d: the online copy still has to be deleted. p: this answer still has to be written to the account (see SERVER_KEY).
type Rec = { s: 'granted' | 'declined'; t: number; u: string; v: number; d?: 1; p?: 1 };
// The answer is also kept as one row of the account's own data, so every phone of the account follows a "no" given on
// another phone, and there is a dated record of what was agreed. It holds only the answer, its time and its version.
export const SERVER_KEY = 'ml_consent';

let rec: Rec | null = null;
const subs = new Set<() => void>();
const ping = () => subs.forEach((f) => f());

export async function loadConsent(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const r = raw ? JSON.parse(raw) : null;
    rec = r && (r.s === 'granted' || r.s === 'declined') && typeof r.u === 'string' ? r : null;
  } catch (e) { rec = null; }
  ping();
}
async function save(r: Rec | null) {
  rec = r;
  try { if (r) await AsyncStorage.setItem(KEY, JSON.stringify(r)); else await AsyncStorage.removeItem(KEY); } catch (e) {}
  ping();
}

// 'unset' until this account has answered the current version of the question. Until then nothing sensitive syncs.
export function consentState(): ConsentState {
  const s = getSession();
  if (!rec || !s || rec.u !== s.user.id || rec.v !== CONSENT_VERSION) return 'unset';
  return rec.s;
}
export const sensitiveSyncAllowed = (): boolean => consentState() === 'granted';
export function consentDate(): number { return consentState() === 'unset' || !rec ? 0 : rec.t; }

// Removes the online copy of the health and faith records. Everything on the phone stays.
async function deleteSensitiveCloud(uid: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('user_data').delete().eq('user_id', uid).in('key', SENSITIVE_KEYS);
    return !error;
  } catch (e) { return false; }
}
// Is there an online copy of the health and faith records right now? true / false, or null when it could not be checked (for example offline).
export async function hasOnlineCopy(): Promise<boolean | null> {
  const s = getSession(); if (!s) return null;
  try {
    const { count, error } = await supabase.from('user_data').select('key', { count: 'exact', head: true }).eq('user_id', s.user.id).in('key', SENSITIVE_KEYS);
    if (error) return null;
    return (count || 0) > 0;
  } catch (e) { return null; }
}
// If the phone was offline when the person said no, the delete is tried again at the next sync.
export async function retryCloudDelete(): Promise<void> {
  const s = getSession();
  if (!s || !rec || rec.u !== s.user.id || rec.s !== 'declined' || !rec.d) return;
  if (await deleteSensitiveCloud(s.user.id)) await save({ ...rec, d: undefined });
}

// Records the answer. 'declined' also deletes the online copy. Returns false only when nobody is signed in.
export async function setConsent(answer: 'granted' | 'declined'): Promise<boolean> {
  const s = getSession(); if (!s) return false;
  const uid = s.user.id;
  if (answer === 'granted') {
    // Before the "yes" is saved: the phone's health and faith records are joined with the online copy at the next sync,
    // never written over it.
    try { await (await import('./sync')).markSensitiveJoin(); } catch (e) { /* ignore */ }
    await save({ s: 'granted', t: Date.now(), u: uid, v: CONSENT_VERSION, p: 1 });
    await sendRecord();
    import('./sync').then((m) => m.syncNow()).catch(() => {});
    return true;
  }
  await save({ s: 'declined', t: Date.now(), u: uid, v: CONSENT_VERSION, d: 1, p: 1 });
  // The "no" goes to the account first, so another phone stops sending before the online copy is deleted.
  await sendRecord();
  await retryCloudDelete();
  return true;
}

// Writes this phone's answer to the account. If the phone is offline, the next sync tries again.
async function sendRecord(): Promise<void> {
  const r = rec; const s = getSession();
  if (!r || !r.p || !s || r.u !== s.user.id) return;
  try {
    const { error } = await supabase.from('user_data').upsert([{ user_id: r.u, key: SERVER_KEY, value: { s: r.s, t: r.t, v: r.v }, updated_at: new Date(r.t).toISOString() }], { onConflict: 'user_id,key' });
    if (!error && rec && rec.t === r.t && rec.u === r.u) await save({ ...rec, p: undefined });
  } catch (e) { /* tried again at the next sync */ }
}

// Called by every sync with the account's saved answer (null when there is none), before any health or faith record
// is sent or loaded. A newer "no" from another phone is followed here too: nothing sensitive is sent or loaded any more,
// and the records stay on this phone. A "yes" from another phone is not taken over: each phone asks for its own yes.
// This phone's answer is written to the account when the account has none, an older one, or it was given offline.
export async function reconcileConsent(uid: string, server: any): Promise<void> {
  const mine = rec && rec.u === uid ? rec : null;
  const sv = server && (server.s === 'granted' || server.s === 'declined') && typeof server.t === 'number' ? server : null;
  if (sv && sv.s === 'declined' && sv.v === CONSENT_VERSION && mine && mine.s === 'granted' && sv.t > mine.t) {
    // d: also delete anything this phone sent in the moment before the "no" reached it.
    await save({ s: 'declined', t: sv.t, u: uid, v: sv.v, d: 1 });
    await retryCloudDelete();
    return;
  }
  if (mine && mine.v === CONSENT_VERSION && !mine.p && (!sv || mine.t > sv.t)) await save({ ...mine, p: 1 });
  await sendRecord();
}

export function useConsent(): ConsentState {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return consentState();
}
