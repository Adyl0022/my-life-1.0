// TEMPORARY iPhone test: stands in for expo-notifications so the phone's reminder system is never touched.
// Used only when the app is bundled for iOS (see metro.config.js). Remove together with that rule.
const names = (o) => new Proxy(o, { get: (t, k) => (typeof k === 'string' ? (k in t ? t[k] : k) : undefined) });
const none = { status: 'denied', granted: false, canAskAgain: false, expires: 'never' };
const api = {
  __esModule: true,
  SchedulableTriggerInputTypes: names({}),
  AndroidImportance: names({}),
  AndroidNotificationVisibility: names({}),
  getAllScheduledNotificationsAsync: async () => [],
  getPermissionsAsync: async () => none,
  requestPermissionsAsync: async () => none,
  getExactAlarmPermissionsAsync: async () => none,
  requestExactAlarmPermissionsAsync: async () => none,
  useLastNotificationResponse: () => null,
  addNotificationResponseReceivedListener: () => ({ remove() {} }),
  addNotificationReceivedListener: () => ({ remove() {} }),
  setNotificationHandler: () => {},
};
module.exports = new Proxy(api, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && k !== 'then' ? async () => null : undefined) });
