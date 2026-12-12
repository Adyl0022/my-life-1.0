// The company chosen in Receipts & Invoices, Pay slip and Company stamp. Works like useStored for the profile: [profile, save, api].
import { useEffect } from 'react';
import { useStored } from './store';
import { EMPTY_PROFILE, type BizProfile } from './bizDocs';
import { EMPTY_COS, addCompany, companyName, curOf, hasLegacy, materialize, pickCompany, profileOf, removeCompany, setProfileOf, type Cos } from './bizCos';

export type CoApi = {
  id: string; name: string; list: { id: string; name: string }[];
  pick: (id: string) => void; add: () => string; remove: (id: string) => void; profileOf: (id: string) => BizProfile; ready: boolean;
};
export function useCompany(): [BizProfile, (p: BizProfile) => void, CoApi] {
  const [raw, setRaw, okA] = useStored<Cos>('ml_bizcos', EMPTY_COS);
  const [legacy, setLegacy, okB] = useStored<BizProfile>('ml_bizprofile', EMPTY_PROFILE);
  const cos = materialize(raw, legacy); const id = curOf(cos); const p = profileOf(cos, id); const ready = okA && okB;
  // Once the companies are saved, the old single profile is emptied so a removed detail does not stay behind in a second place.
  useEffect(() => { if (ready && raw && Array.isArray(raw.list) && raw.list.length && hasLegacy(legacy)) setLegacy(EMPTY_PROFILE); }, [ready, raw, legacy]);
  const save = (next: Cos) => { if (ready) setRaw(next); };
  const api: CoApi = {
    id, name: companyName(p), list: cos.list.map((c) => ({ id: c.id, name: companyName(c.p) })), ready,
    pick: (x) => save(pickCompany(cos, x)),
    add: () => { const r = addCompany(cos); if (!r) return ''; save(r.cos); return r.id; },
    remove: (x) => save(removeCompany(cos, x)),
    profileOf: (x) => profileOf(cos, x),
  };
  return [p, (np) => save(setProfileOf(cos, id, np)), api];
}
