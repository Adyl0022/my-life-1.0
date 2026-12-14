import { Platform } from 'react-native';
import * as Notifications from './notif';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setup } from './adhan';
import { cs } from './region';
import type { Bill, AccAvail } from './freeAfter';
import { numLoc } from './numLoc';

const money = (n: number) => n.toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dn = (d: string) => Number(d.slice(8, 10)) + ' ' + MON[Number(d.slice(5, 7)) - 1];

/** Asks for the permission when the person turns the warning on. Gives back false when notifications are off on the phone. */
export const askShortAlert = async (): Promise<boolean> => (Notifications.canNotify() ? setup(true) : false);

/** One notification for each payment that the money cannot cover, a day before it is due (or the number of days the person chose for debt reminders). Everything is made again every time the figures change, so a warning goes away once there is enough money. */
export async function syncShortAlerts(risky: Bill[], accs: AccAvail[], on: boolean, ahead: number): Promise<void> {
  if (!Notifications.canNotify()) return;
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of all) if (String(n.identifier).startsWith('short-') && n.identifier !== 'short-test') await Notifications.cancelScheduledNotificationAsync(n.identifier);
    if (!on || !risky.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('debts', { name: 'Debt reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ffc46b' });
    const now = Date.now(); const todayKey = (() => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); })();
    let sent: Record<string, number> = {}; try { const j = JSON.parse((await AsyncStorage.getItem('ml_short_sent')) || '{}'); sent = j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { sent = {}; }
    const keep: Record<string, number> = {};
    for (const b of risky) {
      if (b.overdue) continue; const y = +b.date.slice(0, 4), m = +b.date.slice(5, 7) - 1, d = +b.date.slice(8, 10);
      const id = 'short-' + b.kind + '-' + b.name + '-' + b.date;
      let at = new Date(y, m, d - Math.max(0, ahead || 0), 9, 0, 0);
      if (at.getTime() <= now + 5000) {
        // The day for the warning has already come (for example, the payment is due tomorrow and it is past 9 in the morning): warn once, in a minute, and not again.
        if (b.date < todayKey) continue;
        if (sent[id]) { keep[id] = sent[id]; if (sent[id] <= now + 5000) continue; at = new Date(sent[id]); } else { at = new Date(now + 60000); keep[id] = at.getTime(); }
      }
      const a = b.acc != null ? accs.find((x) => x.id === b.acc) : undefined;
      const body = a ? a.name + ' may not have enough for ' + b.name + ' (' + cs() + money(b.amount) + ') due on ' + dn(b.date) + '. Add money before the due date.' : 'Your accounts may not cover ' + b.name + ' (' + cs() + money(b.amount) + ') due on ' + dn(b.date) + '. Add money before the due date.';
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title: 'Not enough money for ' + b.name, body, sound: true } as any,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'debts', delivery: 'alarmClock' } as any,
      });
    }
    try { await AsyncStorage.setItem('ml_short_sent', JSON.stringify(keep)); } catch (e) { /* not important */ }
  } catch (e) { /* alerts are best effort */ }
}

/** Sends one test notification in a few seconds, so the person can see that the warning really reaches the phone. Gives back false when the phone does not allow notifications. */
export async function testShortAlert(): Promise<boolean> {
  if (!Notifications.canNotify()) return false;
  try {
    if (!(await setup(true))) return false;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('debts', { name: 'Debt reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ffc46b' });
    await Notifications.scheduleNotificationAsync({ identifier: 'short-test', content: { title: 'Test: not enough money warning', body: 'This is how the warning will look. Nothing is wrong with your money.', sound: true } as any, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 5000), channelId: 'debts', delivery: 'alarmClock' } as any });
    return true;
  } catch (e) { return false; }
}
