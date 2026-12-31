import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { FREEMIUM } from './edition';
import { supabase } from './supabase';
import { useSession } from './auth';
import { deviceName } from './deviceName';

// Only the owner's account is an admin. The server checks this on every call, so hiding the screen is just for looks.
export function useIsAdmin(): boolean {
  const [sess] = useSession(); const id = sess?.user?.id || ''; const [ok, setOk] = useState(false);
  useEffect(() => {
    let live = true; setOk(false); if (!id) return;
    supabase.rpc('is_admin').then(({ data }) => { if (live) setOk(data === true); }, () => {});
    return () => { live = false; };
  }, [id]);
  return ok;
}
export async function adminCall<T>(fn: string, args?: Record<string, unknown>): Promise<{ ok: true; data: T } | { ok: false; err: string }> {
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) return { ok: false, err: error.message.includes('admin_locked') ? 'admin_locked' : error.message.includes('not_admin') ? 'This account is not an admin.' : 'Could not load. Check your internet and try again.' };
    return { ok: true, data: data as T };
  } catch { return { ok: false, err: 'No internet connection.' }; }
}

/** Notes this device for the admin account when the app opens, so the Devices card can show it and warn about a new sign-in. Other accounts are not noted. */
export function useDeviceNote() {
  const [sess] = useSession(); const id = sess?.user?.id || '';
  useEffect(() => {
    if (!id) return;
    supabase.rpc('touch_device', { p_name: deviceName() }).then(() => {}, () => {});
  }, [id]);
}

// Which edition of the app this is: the APK from the website or the one from Google Play.
const EDITION: 'apk' | 'play' = FREEMIUM ? 'play' : 'apk';
/** Notes on the account which edition was opened last, so the Admin list can show APK or PLAY. Sent only when it is new or has changed. */
export function useEditionNote() {
  const [sess] = useSession(); const id = sess?.user?.id || ''; const was = (sess?.user?.user_metadata as any)?.app;
  useEffect(() => {
    if (!id || Platform.OS !== 'android' || was === EDITION) return;
    const h = setTimeout(() => { supabase.auth.updateUser({ data: { app: EDITION } }).then(() => {}, () => {}); }, 15000); // after the first sync, and never in the way of signing in
    return () => clearTimeout(h);
  }, [id, was]);
}
