import AsyncStorage from '@react-native-async-storage/async-storage';
import { seal, open, isSealed } from './secure';

// Where the sign-in (the session) is kept on the phone. It is sealed with the same key as the rest of your data, so the login token is not
// readable as plain text. A session saved as plain text by an older version is read as it is and sealed straight away.
// If the keystore is slow, nothing is deleted and nothing is written as plain text: the app simply waits and tries once more.
const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

export const authStorage = {
  async getItem(k: string): Promise<string | null> {
    const raw = await AsyncStorage.getItem(k);
    if (raw == null) return null;
    if (!isSealed(raw)) { // an older, plain session: seal it now (best effort)
      seal(raw).then((s) => (s !== raw ? AsyncStorage.setItem(k, s) : undefined)).catch(() => {});
      return raw;
    }
    for (let i = 0; i < 2; i++) {
      try { return await open(raw); } catch (e) { if (i === 0) await wait(1500); }
    }
    return null; // not opened now; the saved login stays untouched on the phone
  },
  async setItem(k: string, v: string): Promise<void> {
    try { await AsyncStorage.setItem(k, await seal(v)); } catch (e) { /* the keystore is not ready: the login stays in memory and is saved at the next change */ }
  },
  async removeItem(k: string): Promise<void> {
    await AsyncStorage.removeItem(k);
  },
};
