import { useEffect } from 'react';
import { useLicenseLite } from './license';
import { FREEMIUM, PLAY_TESTING } from './edition';
import { useSubscribed } from './purchase';

// True when the person has the full app: always in the GitHub edition. In the Play edition it is true for early users
// whose account was already activated, for testers while a test build unlocks everything, and for anyone with an active subscription.
let proNow = !FREEMIUM || PLAY_TESTING;
/** The same answer as usePro, for code that is not a component (for example a button handler in a library). It is kept up to date by every screen that calls usePro. */
export const isProNow = () => proNow;
export function usePro(): boolean {
  const l = useLicenseLite();
  const paid = useSubscribed();
  const v = !FREEMIUM || PLAY_TESTING || l.status === 'active' || paid;
  useEffect(() => { proNow = v; }, [v]);
  return v;
}
