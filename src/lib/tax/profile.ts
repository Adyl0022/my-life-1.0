// Tax profiles: one per country the person files in. Saved on this phone under 'ml_tax_profiles' and kept in the account backup through SYNC_KEYS (no new server table).
// Pure helpers, so they can be tested.
import type { TaxProfile, TaxStore, ResidencyInput, CountryPack } from './types';

export const TAX_KEY = 'ml_tax_profiles';

export function addProfile(s: TaxStore, p: Omit<TaxProfile, 'id' | 'made' | 'res'>, now: number): TaxStore {
  const cc = p.cc.toUpperCase();
  if (s.profiles.some((x) => x.cc === cc)) return { ...s, active: cc };
  const np: TaxProfile = { ...p, cc, id: cc, res: {}, made: now };
  return { ...s, profiles: [...s.profiles, np], active: cc };
}
export function updateProfile(s: TaxStore, id: string, patch: Partial<TaxProfile>): TaxStore {
  return { ...s, profiles: s.profiles.map((x) => (x.id === id ? { ...x, ...patch, id: x.id, cc: x.cc } : x)) };
}
/** Removing a profile only removes its settings. The person's records in Documents stay as they are. */
export function removeProfile(s: TaxStore, id: string): TaxStore {
  const profiles = s.profiles.filter((x) => x.id !== id);
  return { ...s, profiles, active: s.active === id ? (profiles[0] ? profiles[0].id : '') : s.active };
}
export function saveResidency(s: TaxStore, id: string, yearId: string, input: ResidencyInput, pack: CountryPack): TaxStore {
  const out = pack.residency.decide(input);
  return updateProfile(s, id, { res: { ...((s.profiles.find((x) => x.id === id) || ({ res: {} } as TaxProfile)).res), [yearId]: { in: input, out } } });
}
export const activeProfile = (s: TaxStore): TaxProfile | null => s.profiles.find((x) => x.id === s.active) || s.profiles[0] || null;
