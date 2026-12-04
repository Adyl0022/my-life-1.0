import { useEffect, useState } from 'react';

// A soft, rounded font for the Getting Started pages. It is loaded when the app starts, long before those pages open.
export const SOFT_BOLD = 'NunitoExtraBold';
export const SOFT_MED = 'NunitoMedium';
let ready = false; const subs = new Set<() => void>();
try {
  require('expo-font').loadAsync({ [SOFT_BOLD]: require('../../assets/fonts/Nunito_800ExtraBold.ttf'), [SOFT_MED]: require('../../assets/fonts/Nunito_500Medium.ttf') })
    .then(() => { ready = true; subs.forEach((f) => f()); }).catch(() => {});
} catch (e) { /* the normal font is used */ }

/** True once the soft font can be used. Until then (or if it cannot load) the normal font shows. */
export function useSoftFont(): boolean {
  const [ok, set] = useState(ready);
  useEffect(() => { if (ready) { set(true); return; } const f = () => set(true); subs.add(f); return () => { subs.delete(f); }; }, []);
  return ok;
}
