import { Platform } from 'react-native';

// "Push is on for this phone" lives only on this phone (it is not synced): a different phone has its own permission and its own subscription.
const FLAG = 'ml_webpush';
const ls = (): Storage | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; } };
export function webPushOn(): boolean {
  if (Platform.OS !== 'web') return false;
  try { return ls()?.getItem(FLAG) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted'; } catch (e) { return false; }
}
export function setPushFlag(on: boolean) { try { if (on) ls()?.setItem(FLAG, '1'); else ls()?.removeItem(FLAG); } catch (e) { /* ignore */ } }
