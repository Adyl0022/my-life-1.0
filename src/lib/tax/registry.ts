// The list of Country Tax Packs. To add a country: write its pack (with sources) and add it here.
import type { CountryPack } from './types';
import { MY } from './packs/my';
import { US, GB, SG, AU, CA, genericPack } from './packs/others';

export const PACKS: CountryPack[] = [MY, US, GB, SG, AU, CA];
/** The pack for a country. A country without a pack gets the generic one (records only). `name`/`currency` describe it then. */
export const packOf = (cc: string, name = cc, currency = ''): CountryPack => PACKS.find((p) => p.cc === cc) || genericPack(cc, name, currency);

/** Tax year ids to offer: the year that holds today, the 4 before it, and any year the pack has rules for. Newest first. */
export function yearsOf(p: CountryPack, today: string): string[] {
  const now = p.yearOf(today); const out = new Set<string>(p.known);
  if (now) for (let i = 0; i < 5; i++) out.add(String(+now - i));
  return Array.from(out).sort((a, b) => +b - +a);
}
