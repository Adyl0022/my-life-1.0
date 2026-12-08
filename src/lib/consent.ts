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
type Rec = { s: 'granted' | 'declined'; t: number; u: string; v: number; d?: 1 };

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
    await save({ s: 'granted', t: Date.now(), u: uid, v: CONSENT_VERSION });
    import('./sync').then((m) => m.syncNow()).catch(() => {});
    return true;
  }
  await save({ s: 'declined', t: Date.now(), u: uid, v: CONSENT_VERSION, d: 1 });
  await retryCloudDelete();
  return true;
}

export function useConsent(): ConsentState {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return consentState();
}
