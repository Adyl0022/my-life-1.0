import { addItem, removeById, triggerTimes, repeatId, baseId } from './pushQueue';
import { getQueue, setQueue } from './pushSync';
import { webPushOn } from './pushFlag';

// iPhone web version: a stand-in for expo-notifications. A Safari page cannot schedule a reminder on the phone,
// so "schedule" adds the time to the push list (pushSync.ts), a server job sends it when its time comes, and "cancel" removes it.
// Only the calls the app uses are here. Reminders that need the phone itself (sleep, breathing, cycle, health, nudges) are not part of this.
export const canNotify = (): boolean => webPushOn();

export const SchedulableTriggerInputTypes = { DATE: 'date', DAILY: 'daily', WEEKLY: 'weekly', TIME_INTERVAL: 'timeInterval', CALENDAR: 'calendar' } as const;
export const AndroidImportance = { UNKNOWN: 0, NONE: 1, MIN: 2, LOW: 3, DEFAULT: 4, HIGH: 5, MAX: 6 } as const;

export async function scheduleNotificationAsync(req: any): Promise<string> {
  const id = String((req && req.identifier) || 'n-' + Date.now()); const c = (req && req.content) || {};
  let q = getQueue();
  for (const k of Object.keys(q)) if (baseId(k) === id) q = removeById(q, k);
  triggerTimes(req && req.trigger, Date.now()).forEach((at, i) => { q = addItem(q, { id: repeatId(id, i), at, title: String(c.title || ''), body: String(c.body || '') }); });
  setQueue(q); return id;
}
export async function getAllScheduledNotificationsAsync(): Promise<{ identifier: string }[]> {
  const seen = new Set<string>(); const out: { identifier: string }[] = [];
  for (const k of Object.keys(getQueue())) { const b = baseId(k); if (!seen.has(b)) { seen.add(b); out.push({ identifier: b }); } }
  return out;
}
export async function cancelScheduledNotificationAsync(id: string): Promise<void> {
  let q = getQueue(); for (const k of Object.keys(q)) if (baseId(k) === id) q = removeById(q, k);
  setQueue(q);
}
export async function cancelAllScheduledNotificationsAsync(): Promise<void> { setQueue({}); }
export async function getPermissionsAsync(): Promise<any> {
  const p = typeof Notification !== 'undefined' ? Notification.permission : 'denied';
  return { status: p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'undetermined', granted: p === 'granted', canAskAgain: p === 'default' };
}
export async function requestPermissionsAsync(): Promise<any> { return getPermissionsAsync(); }
export async function setNotificationChannelAsync(..._a: any[]): Promise<void> {}
export async function setNotificationCategoryAsync(..._a: any[]): Promise<void> {}
export async function dismissNotificationAsync(..._a: any[]): Promise<void> {}
export function setNotificationHandler(..._a: any[]): void {}
