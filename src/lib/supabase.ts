import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';

// Production. Public values: the publishable key is safe inside the app because every table is protected by row level security.
const PROD_URL = 'https://azaomuekgxquxbvsvtvx.supabase.co';
const PROD_KEY = 'sb_publishable_UDEGQLhgmkdCO8XuAercfA_uZvJcJc_';

// Staging, for test builds only. It is used only when EXPO_PUBLIC_SUPABASE_TARGET is exactly "staging" at build time.
// Its URL and key come from environment variables, never from this file. If anything is missing or wrong, the app stops
// with a clear error instead of quietly using production. Any other target value also stops the app.
function isPublicKey(k: string): boolean {
  if (k.startsWith('sb_publishable_')) return true;
  if (k.startsWith('sb_secret_')) return false;
  const parts = k.split('.');   // older JWT keys: only the "anon" role is allowed, never "service_role"
  if (parts.length !== 3) return false;
  try { const b = parts[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(b + '==='.slice((b.length + 3) % 4))).role === 'anon'; } catch (e) { return false; }
}
function pick(): { target: 'production' | 'staging'; url: string; key: string } {
  const target = (process.env.EXPO_PUBLIC_SUPABASE_TARGET || '').trim();
  if (target === '' || target === 'production') return { target: 'production', url: PROD_URL, key: PROD_KEY };
  const stop = (why: string) => new Error('Supabase staging setup: ' + why + ' The app did not connect to production.');
  if (target !== 'staging') throw stop('EXPO_PUBLIC_SUPABASE_TARGET must be "staging" or empty, not "' + target + '".');
  const url = (process.env.EXPO_PUBLIC_STAGING_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.EXPO_PUBLIC_STAGING_SUPABASE_KEY || '').trim();
  if (!url || !key) throw stop('set both EXPO_PUBLIC_STAGING_SUPABASE_URL and EXPO_PUBLIC_STAGING_SUPABASE_KEY.');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) throw stop('the URL must look like https://<project>.supabase.co.');
  if (url === PROD_URL || key === PROD_KEY) throw stop('the URL or key belongs to the production project.');
  if (!isPublicKey(key)) throw stop('use the publishable (anon) key. Secret and service role keys must never be in the app.');
  return { target: 'staging', url, key };
}
const ACTIVE = pick();
export const SUPABASE_TARGET = ACTIVE.target;
export const SUPABASE_URL = ACTIVE.url;
export const SUPABASE_KEY = ACTIVE.key;
if (SUPABASE_TARGET === 'staging') console.warn('[My Life] Using Supabase STAGING: ' + SUPABASE_URL);

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh();
  });
}
