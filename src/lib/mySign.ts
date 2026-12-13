// One signature for the whole app: drawn once, used on receipts, invoices, pay slips, letters and PDFs.
// Before this, the signature was kept in three places (each company, Letters, and not at all for PDF Tools). The first signature found is adopted
// as the shared one and the old copies are left where they are (nothing is deleted when it is adopted). Phone only, like the rest of Create.
import { useEffect } from 'react';
import { useStored } from './store';
import { useCompany } from './useCompany';
import { dropScanFiles } from './photo';

import { pickSign, type MySign } from './signPick';
export type { MySign };

export function useMySign(): { sign: string; ready: boolean; set: (uri: string) => void } {
  const [st, setSt, ok] = useStored<MySign>('ml_mysign', {}); const [, , cos] = useCompany(); const [lme] = useStored<{ sign?: string }>('ml_letterme', {});
  const legacy = [cos.profileOf(cos.id).sign, ...cos.list.map((c) => cos.profileOf(c.id).sign), lme && typeof lme === 'object' ? lme.sign || '' : ''].filter((u): u is string => !!u);
  const sign = pickSign(st, legacy);
  // Adopt the first old signature as the shared one, so it does not change later when a company is removed.
  useEffect(() => { if (ok && cos.ready && (!st || (!st.uri && !st.cleared)) && legacy[0]) setSt({ uri: legacy[0] }); }, [ok, cos.ready, legacy[0], st && st.uri, st && st.cleared]);
  /** An empty address removes the signature everywhere and deletes its picture files. */
  const set = (uri: string) => {
    if (!ok) return;
    if (uri) { setSt({ uri }); return; }
    const files = Array.from(new Set([st && st.uri ? st.uri : '', ...legacy].filter((u) => !!u))); setSt({ uri: '', cleared: true }); if (files.length) dropScanFiles(files);
  };
  return { sign, ready: ok && cos.ready, set };
}
