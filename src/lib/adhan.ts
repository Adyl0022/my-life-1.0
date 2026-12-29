import { Platform, AppState } from 'react-native';
import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { withNavBar } from './permNav';
import { getItem } from './store';

export type Toggles = { ev: boolean; pr: boolean; zk: boolean; qh: boolean; md: boolean };
export const TG_DEFAULT: Toggles = { ev: true, pr: true, zk: true, qh: true, md: true };
export const readToggles = async (): Promise<Toggles> => ({ ...TG_DEFAULT, ...(await getItem<Partial<Toggles>>('ml_toggles', {})) });
// Quiet hours: nothing rings between 12 am and 5 am.
export const inQuiet = (at: Date, tg: Toggles) => !!tg.qh && at.getHours() < 5;

export type Alert = { key: string; name: string; at: Date };
let ready = false;
let handled = false;
// Lets a notification show as a banner while the app is open. Needed by anything that rings right away (budget alerts, test).
export function ensureHandler() {
  if (handled || Platform.OS === 'web') return;
  handled = true;
  try { Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) }); } catch (e) {}
}
// The notification popup never shows over the login screen or on Home by itself. It is allowed once you are signed in AND you have opened a module (or pressed something that needs notifications, which passes force).
let promptsOk = false; let opened = false; const openSubs = new Set<() => void>();
export const allowPermissionPrompts = (v: boolean) => { promptsOk = v; };
export const openPrompts = () => { if (!opened) { opened = true; openSubs.forEach((f) => f()); } };
export function usePromptsOpen(): boolean {
  const [v, setV] = useState(opened);
  useEffect(() => { const f = () => setV(true); openSubs.add(f); if (opened) setV(true); return () => { openSubs.delete(f); }; }, []);
  return v;
}
/** Changes when the day changes, or when notifications or exact timing are allowed, so every reminder is planned again. Checked each time the app comes to the front. */
export function useAlertEpoch(): string {
  const [v, setV] = useState('');
  const open = usePromptsOpen();
  useEffect(() => {
    if (Platform.OS === 'web') return; let on = true;
    const look = async () => { try { const p = await Notifications.getPermissionsAsync(); let x = ''; if (Platform.OS === 'android') { try { x = String(!!(await Notifications.getExactAlarmPermissionsAsync()).granted); } catch (e) { /* older phone */ } } if (on) setV(new Date().toDateString() + '|' + p.status + '|' + x); } catch (e) { /* ignore */ } };
    look(); const late = setTimeout(look, 15000); const s = AppState.addEventListener('change', (a) => { if (a === 'active') look(); });
    return () => { on = false; clearTimeout(late); s.remove(); };
  }, [open]);
  return v;
}
/** A reminder that falls in quiet hours waits until 5 am instead of being lost. */
export const afterQuiet = (at: Date, tg: Toggles) => { if (!inQuiet(at, tg)) return at; const d = new Date(at); d.setHours(5, 0, 0, 0); return d; };
export async function setup(force = false): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (!ready) {
      ensureHandler();
      if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('prayer', { name: 'Prayer times', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250], lightColor: '#6a4df0' });
      ready = true;
    }
    let p = await Notifications.getPermissionsAsync();
    if (p.status !== 'granted' && p.canAskAgain && (promptsOk || force)) p = await withNavBar(() => Notifications.requestPermissionsAsync());
    return p.status === 'granted';
  } catch (e) { return false; }
}
// Replaces every scheduled prayer alert with the given list.
export async function syncPrayerAlerts(list: Alert[], zoneName: string): Promise<void> {
  try {
    if (!(await setup())) return;
    await cancelPrayer();
    const tg = await readToggles(); if (!tg.pr) return;
    const now = Date.now();
    const lead = Number(await getItem<number>('ml_prayer_lead', 0)) || 0;
    const fire = (x: Alert) => new Date(x.at.getTime() - lead * 60000);
    for (const a of list.filter((x) => fire(x).getTime() > now + 5000 && !inQuiet(fire(x), tg)).slice(0, 60)) {
      await Notifications.scheduleNotificationAsync({
        identifier: 'prayer-' + a.key + '-' + a.at.getTime(),
        content: lead ? { title: a.name + ' in ' + lead + ' minutes', body: 'Get ready for ' + a.name + (zoneName ? ' · ' + zoneName : ''), sound: true }
          : { title: a.name + ' prayer time', body: 'It is time for ' + a.name + ' prayer' + (zoneName ? ' · ' + zoneName : ''), sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fire(a), channelId: 'prayer', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) {}
}
async function cancelPrayer() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  // Only the prayer alerts themselves. This used to clear every type it did not know, which silently removed vehicle jobs, papers, subscriptions and others.
  for (const n of all) if (String(n.identifier).startsWith('prayer-')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
}
export async function cancelPrefix(prefix: string) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) if (String(n.identifier).startsWith(prefix)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
}
export async function clearPrayerAlerts() { try { if (Platform.OS !== 'web') await cancelPrayer(); } catch (e) {} }
/** The reminders the phone holds: how many, and the next five that are not prayer times. */
export async function plannedAlerts(): Promise<{ n: number; next: { t: string; at: number }[] } | null> {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync(); const at = (x: any) => { const t = x.trigger || {}; const v = t.value != null ? t.value : t.date; return typeof v === 'number' ? v : v ? new Date(v).getTime() : 0; };
    return { n: all.length, next: all.filter((x) => !String(x.identifier).startsWith('prayer-')).map((x) => ({ t: String((x.content && x.content.title) || ''), at: at(x) })).filter((x) => x.at > Date.now()).sort((a, b) => a.at - b.at).slice(0, 5) };
  } catch (e) { return null; }
}
