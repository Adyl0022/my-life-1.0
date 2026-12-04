import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { setup, cancelPrefix } from './adhan';

// Two reminders near the end of each year to add tax receipts. Planned on this phone, nothing is sent to a server.
export async function syncTaxReminder(on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('taxrem-');
    if (!on || !(await setup())) return;
    const now = Date.now(); const y0 = new Date().getFullYear();
    for (const y of [y0, y0 + 1]) {
      for (const [d, msg] of [[1, 'The year is almost over. Add your tax receipts for ' + y + ' in Tax Records, so none is missed.'], [20, 'Last days of ' + y + '. Check your Tax Records: is any receipt still missing?']] as const) {
        const at = new Date(y, 11, d, 10, 0, 0); if (at.getTime() <= now) continue;
        await Notifications.scheduleNotificationAsync({ identifier: 'taxrem-' + y + '-' + d, content: { title: 'Tax receipts ' + y, body: msg, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at } as any });
      }
    }
  } catch (e) { /* ignore */ }
}
