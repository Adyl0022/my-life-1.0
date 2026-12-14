import { Platform } from 'react-native';
import { supabase } from './supabase';
import { setPushFlag, webPushOn } from './pushFlag';
import { resetPushQueue } from './pushSync';

// Used when someone logs out or deletes the account on the iPhone web version: stop every push for this account and this phone.
export async function pushClear(): Promise<void> {
  if (Platform.OS !== 'web' || !webPushOn()) return; // nothing to stop on a phone where it was never turned on
  let endpoint: string | null = null; let sub: any = null;
  try { const reg = await navigator.serviceWorker.getRegistration(); sub = reg && (await reg.pushManager.getSubscription()); endpoint = sub ? sub.endpoint : null; } catch (e) { /* ignore */ }
  try { await supabase.rpc('push_clear', { p_endpoint: endpoint }); } catch (e) { /* ignore */ }
  try { if (sub) await sub.unsubscribe(); } catch (e) { /* ignore */ }
  setPushFlag(false); resetPushQueue();
}
