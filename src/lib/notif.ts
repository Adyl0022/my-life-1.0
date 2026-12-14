// Phone app: the real notification module. The iPhone web version uses notif.web.ts instead (same names).
export * from 'expo-notifications';
// True when this device can ring a reminder at all. On the phone app it always can.
export const canNotify = (): boolean => true;
