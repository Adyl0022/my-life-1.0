import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { pushClear } from './pushClear';

let cur: Session | null = null;
let ready = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

supabase.auth.getSession().then(({ data }) => { cur = data.session; ready = true; emit(); }).catch(() => { ready = true; emit(); });
supabase.auth.onAuthStateChange((ev, s) => {
  cur = s; ready = true;
  emit();
});

// [session, ready]. "ready" is false only for the first moment while the saved login is read from the phone (works offline).
export function useSession(): [Session | null, boolean] {
  const [, n] = useState(0);
  useEffect(() => { const f = () => n((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return [cur, ready];
}
export const getSession = () => cur;

const clean = (m: string) => {
  const s = (m || '').toLowerCase();
  if (s.includes('invalid login')) return 'Wrong email or password.';
  if (s.includes('not confirmed')) return 'Please confirm your email first.';
  if (s.includes('already registered') || s.includes('already been registered')) return 'This email is already registered. Try signing in.';
  if (s.includes('rate limit') || s.includes('too many') || s.includes('seconds')) return 'Too many tries. Please wait a little and try again.';
  if (s.includes('token') && (s.includes('expired') || s.includes('invalid'))) return 'That code is wrong or has expired.';
  if (s.includes('password') && s.includes('characters')) return 'Password must be at least 8 characters.';
  if (s.includes('same password')) return 'Choose a different password from the old one.';
  if (s.includes('network') || s.includes('fetch')) return 'No internet connection. Please try again.';
  return m || 'Something went wrong. Please try again.';
};
type R = { ok: true; confirm?: boolean } | { ok: false; err: string; unconfirmed?: boolean };
const fail = (e: any): R => ({ ok: false, err: clean(e?.message || ''), unconfirmed: /not confirmed/i.test(e?.message || '') });

export async function signIn(email: string, password: string): Promise<R> {
  try { const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password }); return error ? fail(error) : { ok: true }; } catch (e) { return fail(e); }
}
export async function signUp(name: string, email: string, password: string): Promise<R> {
  try {
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() } } });
    // An email that already has an account looks the same as a new one here, so nobody can use Sign up to find out who has an account.
    if (error && /already (been )?registered/i.test(error.message || '')) return { ok: true, confirm: true };
    if (error) return fail(error);
    // A user that already exists comes back with no identities (Supabase hides this on purpose).
    if (data.user && data.user.identities && data.user.identities.length === 0) return { ok: true, confirm: true };
    return { ok: true, confirm: !data.session };
  } catch (e) { return fail(e); }
}
export async function verifyCode(email: string, token: string, type: 'signup' | 'recovery'): Promise<R> {
  try { const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type }); return error ? fail(error) : { ok: true }; } catch (e) { return fail(e); }
}
export async function resendSignup(email: string): Promise<R> {
  try { const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() }); return error ? fail(error) : { ok: true }; } catch (e) { return fail(e); }
}
export async function sendReset(email: string): Promise<R> {
  try { const { error } = await supabase.auth.resetPasswordForEmail(email.trim()); return error ? fail(error) : { ok: true }; } catch (e) { return fail(e); }
}
export async function setNewPassword(password: string): Promise<R> {
  try { const { error } = await supabase.auth.updateUser({ password }); return error ? fail(error) : { ok: true }; } catch (e) { return fail(e); }
}
// Checks the account password again (used for Forgot PIN). Does not change the current login.
export async function checkPassword(password: string): Promise<boolean> {
  const em = cur?.user?.email; if (!em) return false;
  try { const { error } = await supabase.auth.signInWithPassword({ email: em, password }); return !error; } catch (e) { return false; }
}
export async function signOut() { try { await pushClear(); } catch (e) {} try { await supabase.auth.signOut(); } catch (e) {} cur = null; emit(); }
// Removes every photo and file this account has in Storage (folder "<uid>/" in each bucket), page by page.
// Returns false if any step fails, so the account is not deleted while files are still there.
// Accounts without photo sync simply have nothing to list. `sb` can be swapped in tests.
export const MY_BUCKETS = ['my-photos', 'my-files'];
export async function removeMyFiles(uid: string, sb: any = supabase): Promise<boolean> {
  if (!uid) return false;
  const walk = async (bucket: string, dir: string, depth: number): Promise<boolean> => {
    for (let round = 0; round < 500; round++) {
      const { data, error } = await sb.storage.from(bucket).list(dir, { limit: 100, offset: 0 });
      if (error) return false;
      const items: any[] = data || [];
      if (!items.length) return true;
      const files = items.filter((f) => f.id !== null).map((f) => dir + '/' + f.name);
      const dirs = items.filter((f) => f.id === null).map((f) => dir + '/' + f.name);
      for (const d of dirs) { if (depth >= 3 || !(await walk(bucket, d, depth + 1))) return false; }   // folders go away once empty
      if (files.length) {
        const r = await sb.storage.from(bucket).remove(files);
        if (r.error || !(r.data || []).length) return false;   // nothing removed: stop instead of looping
      }
    }
    return false;   // still not empty after many rounds
  };
  try {
    for (const b of MY_BUCKETS) { if (!(await walk(b, uid, 0))) return false; }
    return true;
  } catch (e) { return false; }
}
export async function deleteAccount(): Promise<R> {
  try {
    const uid = cur?.user?.id || (await supabase.auth.getUser()).data.user?.id || '';
    if (!uid) return { ok: false, err: 'Please sign in again, then try once more.' };
    if (!(await removeMyFiles(uid))) return { ok: false, err: 'Could not remove your synced photos and files. Check your internet and try again.' };
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      // The account stays, but its cloud photos and files are gone: let them upload again on the next sync.
      try { const S = await import('./sync'); await S.forgetPhotoUploads(); const F = await import('./filesSync'); await F.forgetFileUploads(); } catch (e) { /* ignore */ }
      if (/files_left/.test(error.message || '')) return { ok: false, err: 'Some synced photos or files are still on the server. Please try again.' };
      return fail(error);
    }
    await signOut(); return { ok: true };
  } catch (e) { return fail(e); }
}
