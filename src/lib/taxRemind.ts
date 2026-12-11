import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { setup, cancelPrefix } from './adhan';
import { yearEndReminders } from './tax/remind';
import { regionCountry } from './region';

// Two reminders near the end of each year to add tax receipts. Planned on this phone, nothing is sent to a server.
export async function syncTaxReminder(on: boolean, ea = false, file = false): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('taxrem-');
    if (!(on || ea || file) || !(await setup())) return;
    const now = Date.now(); const y0 = new Date().getFullYear();
    // The year-end reminders follow the tax year of the app's country (see tax/remind.ts).
    if (on) for (const r of yearEndReminders(regionCountry().cc, new Date())) {
      await Notifications.scheduleNotificationAsync({ identifier: r.id, content: { title: r.title, body: r.body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at } as any });
    }
    // Malaysia only (the EA form and the 30 April date are Malaysian). Employers give the EA form by the end of February (HASiL). The usual filing date for employment income is 30 April,
    // but HASiL sets the dates each year, so the words say "usually" and point to the yearly schedule.
    if (regionCountry().cc === 'MY') for (const y of [y0, y0 + 1]) {
      const items: [boolean, Date, string, string][] = [
        [ea, new Date(y, 1, 22, 10, 0, 0), 'EA form ' + (y - 1), 'Has your employer given you your EA form for ' + (y - 1) + '? If yes, add it to Tax Records. Employers must give it by the end of February.'],
        [file, new Date(y, 3, 7, 10, 0, 0), 'Tax filing', 'Filing for employment income usually closes on 30 April. Check the HASiL schedule for this year, then use your Tax Records.'],
      ];
      for (const [want, at, title, body] of items) {
        if (!want || at.getTime() <= now) continue;
        await Notifications.scheduleNotificationAsync({ identifier: 'taxrem-' + y + '-' + (title.startsWith('EA') ? 'ea' : 'file'), content: { title, body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at } as any });
      }
    }
  } catch (e) { /* ignore */ }
}
