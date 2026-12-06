import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { setup } from './adhan';
import { cs } from './region';
import type { Bill, AccAvail } from './freeAfter';

const money = (n: number) => n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dn = (d: string) => Number(d.slice(8, 10)) + ' ' + MON[Number(d.slice(5, 7)) - 1];

/** Asks for the permission when the person turns the warning on. Gives back false when notifications are off on the phone. */
export const askShortAlert = async (): Promise<boolean> => (Platform.OS === 'web' ? false : setup(true));

/** One notification for each payment that the money cannot cover, a day before it is due (or the number of days the person chose for debt reminders). Everything is made again every time the figures change, so a warning goes away once there is enough money. */
export async function syncShortAlerts(risky: Bill[], accs: AccAvail[], on: boolean, ahead: number): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of all) if (String(n.identifier).startsWith('short-')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    if (!on || !risky.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('debts', { name: 'Debt reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ffc46b' });
    const now = Date.now();
    for (const b of risky) {
      if (b.overdue) continue; const y = +b.date.slice(0, 4), m = +b.date.slice(5, 7) - 1, d = +b.date.slice(8, 10);
      const at = new Date(y, m, d - Math.max(0, ahead || 0), 9, 0, 0); if (at.getTime() <= now + 5000) continue;
      const a = b.acc != null ? accs.find((x) => x.id === b.acc) : undefined;
      const body = a ? a.name + ' may not have enough for ' + b.name + ' (' + cs() + money(b.amount) + ') due on ' + dn(b.date) + '. Add money before the due date.' : 'Your accounts may not cover ' + b.name + ' (' + cs() + money(b.amount) + ') due on ' + dn(b.date) + '. Add money before the due date.';
      await Notifications.scheduleNotificationAsync({
        identifier: 'short-' + b.kind + '-' + b.name + '-' + b.date,
        content: { title: 'Not enough money for ' + b.name, body, sound: true } as any,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'debts', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* alerts are best effort */ }
}
