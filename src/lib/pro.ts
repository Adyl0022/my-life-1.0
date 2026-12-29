import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLicenseLite } from './license';
import { FREEMIUM, PLAY_TESTING } from './edition';
import { useSubscribed, useBillingAnswered } from './purchase';
import { useSession } from './auth';
import { readPlain } from './store';

// True when the person has the full app: always in the GitHub edition. In the Play edition it is true for early users
// whose account was already activated, for testers while a test build unlocks everything, and for anyone with an active subscription.
let proNow = !FREEMIUM || PLAY_TESTING;
/** The same answer as usePro, for code that is not a component (for example a button handler in a library). It is kept up to date by every screen that calls usePro. */
export const isProNow = () => proNow;

// After the app was closed for a long time, asking the server and Google Play takes a few seconds. Until they answer, the account that had the
// full app last time keeps it, so a paying person never sees the subscribe page flash by. The real answer always wins as soon as it is there.
const KEY = 'ml_pro_seen'; const WAIT = 12000;
let seen: string | null = null; let loaded = !FREEMIUM; let late = false; let started = false;
const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
if (FREEMIUM) readPlain(KEY).then((v) => { seen = v || ''; }).catch(() => { seen = ''; }).then(() => { loaded = true; tell(); });
const remember = (uid: string) => { if (seen === uid) return; seen = uid; AsyncStorage.setItem(KEY, uid).catch(() => {}); };

/** 'yes' full app, 'no' free, 'wait' still being checked and nothing is known about this account yet. */
export function useProState(): 'yes' | 'no' | 'wait' {
  const l = useLicenseLite(); const paid = useSubscribed(); const billed = useBillingAnswered(); const [sess, ready] = useSession(); const [, n] = useState(0);
  useEffect(() => {
    const f = () => n((x) => x + 1); subs.add(f);
    if (!started && FREEMIUM) { started = true; setTimeout(() => { late = true; tell(); }, WAIT); }
    return () => { subs.delete(f); };
  }, []);
  const uid = sess?.user?.id || '';
  const sure = !FREEMIUM || PLAY_TESTING || l.status === 'active' || paid;
  const checking = !sure && !late && (!ready || !loaded || (!!uid && (l.status === 'unknown' || !billed)));
  const v = sure ? 'yes' : !checking ? 'no' : uid && loaded && seen === uid ? 'yes' : 'wait';
  useEffect(() => {
    proNow = v === 'yes'; if (!FREEMIUM || PLAY_TESTING || !uid) return;
    // Forgotten only when both really answered no, not because the phone was offline or slow.
    if (sure) remember(uid); else if (!checking && l.status === 'locked' && billed && seen === uid) remember('');
  }, [v, sure, checking, uid, l.status, billed]);
  return v;
}
export function usePro(): boolean { return useProState() === 'yes'; }
