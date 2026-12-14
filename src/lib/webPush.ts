import { Platform } from 'react-native';
import { supabase } from './supabase';
import { VAPID_PUBLIC } from './webPushKey';
import { webPushOn, setPushFlag } from './pushFlag';
import { pushFlushNow } from './pushSync';
import { pushClear } from './pushClear';

// Turning reminders on for the iPhone web version (Safari). iPhone only allows this for a web app that was added to the Home Screen
// and opened from its icon, and only after the person taps a button.
// Only the owner's account can use this for now (photoSyncOn is the same owner check the photo sync uses), so for everyone else the card stays hidden ('phone').
export type PushState = 'phone' | 'unsupported' | 'install' | 'signin' | 'off' | 'denied' | 'on';

export function isStandalone(): boolean {
  try { return (typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && (navigator as any).standalone === true); } catch (e) { return false; }
}
export function pushState(signedIn: boolean, owner: boolean): PushState {
  if (Platform.OS !== 'web' || !owner) return 'phone';
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof Notification === 'undefined' || !('PushManager' in window)) return isStandalone() ? 'unsupported' : 'install';
  if (!isStandalone()) return 'install';
  if (!signedIn) return 'signin';
  if (Notification.permission === 'denied') return 'denied';
  return webPushOn() ? 'on' : 'off';
}
const keyBytes = (s: string): Uint8Array => { const p = '='.repeat((4 - (s.length % 4)) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

// Must be called straight from a button tap.
export async function enablePush(): Promise<{ ok: boolean; msg: string }> {
  try {
    if (Platform.OS !== 'web') return { ok: false, msg: 'Reminders on the phone app need no setup.' };
    if (!isStandalone()) return { ok: false, msg: 'Open My Life 1.0 from its Home Screen icon first.' };
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return { ok: false, msg: 'Notifications are blocked. Allow them in Settings, Notifications, My Life 1.0.' };
    const reg: any = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 8000))]);
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) as any }));
    const j: any = sub.toJSON();
    if (!j.endpoint || !j.keys || !j.keys.p256dh || !j.keys.auth) return { ok: false, msg: 'This phone could not start notifications.' };
    const { error } = await supabase.rpc('push_save_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (error) return { ok: false, msg: 'Could not turn notifications on. Check your internet and try again.' };
    setPushFlag(true); pushFlushNow();
    return { ok: true, msg: 'Notifications are on.' };
  } catch (e) { return { ok: false, msg: 'Could not turn notifications on. Try again.' }; }
}
export async function disablePush(): Promise<void> { await pushClear(); }
