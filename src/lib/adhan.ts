import { Platform } from 'react-native';
import { bootMark } from './bootlog';
import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { withNavBar } from './permNav';
import { getItem } from './store';
import { shared } from './coalesce';

export type Toggles = { ev: boolean; pr: boolean; zk: boolean; qh: boolean; md: boolean };
export const TG_DEFAULT: Toggles = { ev: true, pr: true, zk: true, qh: true, md: true };
export const readToggles = async (): Promise<Toggles> => ({ ...TG_DEFAULT, ...(await getItem<Partial<Toggles>>('ml_toggles', {})) });
// Quiet hours: nothing rings between 12 am and 5 am.
export const inQuiet = (at: Date, tg: Toggles) => !!tg.qh && at.getHours() < 5;
const OWN = ['debt-', 'event-', 'ptask-', 'zikir-', 'backup-', 'fam-', 'note-', 'renew-', 'week-', 'med-', 'rlx-', 'cyc-'];

// iPhone only: the phone keeps at most 64 planned reminders for the whole app (the newest win), so each type plans only the soonest few there.
export const iosCap = (all: number, ios: number) => (Platform.OS === 'ios' ? ios : all);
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
    for (const a of list.filter((x) => fire(x).getTime() > now + 5000 && !inQuiet(fire(x), tg)).slice(0, iosCap(60, 20))) {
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
  // iPhone: only the prayer alerts themselves (the broad clean-up here also removed other reminder types that are not planned again until their data changes).
  for (const n of all) if (Platform.OS === 'ios' ? String(n.identifier).startsWith('prayer-') : !OWN.some((p) => String(n.identifier).startsWith(p))) await Notifications.cancelScheduledNotificationAsync(n.identifier);
}
export async function cancelPrefix(prefix: string) {
  const t0 = Date.now();
  // iPhone only: many reminder types ask for the full list at start-up; they share one list for 2 seconds (cancelling one that is already gone is harmless).
  const all = await shared('sched-list', () => Notifications.getAllScheduledNotificationsAsync(), 2000);
  const t1 = Date.now(); let c = 0;
  for (const n of all) if (String(n.identifier).startsWith(prefix)) { c++; await Notifications.cancelScheduledNotificationAsync(n.identifier); }
  const t2 = Date.now();
  if (t2 - t0 > 300) bootMark('cancel ' + prefix + ' list ' + all.length + ' in ' + (t1 - t0) + 'ms, cancel ' + c + ' in ' + (t2 - t1) + 'ms');
}
export async function clearPrayerAlerts() { try { if (Platform.OS !== 'web') await cancelPrayer(); } catch (e) {} }
