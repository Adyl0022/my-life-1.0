// More than one company (AI Studio > CREATE): Receipts & Invoices, Pay slip and Company stamp each work for the company chosen at the top.
// Each company has its own details, logo, signature, stamp, numbering, documents, pay slips and staff list. Nothing is shared between companies.
// Everything stays on this phone.
//
// Storage: 'ml_bizcos' holds { cur, list: [{ id, p }] }. Before this existed, the one company lived in 'ml_bizprofile'; it becomes the first company ('main'),
// and the documents, slips and staff made before have no 'co' tag, which also means 'main'. Nothing is rewritten or lost when the app updates.
import { EMPTY_PROFILE, mergeProfile, type BizProfile } from './bizDocs';

export const MAIN = 'main';
export const MAX_COMPANIES = 12;
export type Company = { id: string; p: BizProfile };
export type Cos = { cur: string; list: Company[] };
export const EMPTY_COS: Cos = { cur: MAIN, list: [] };

/** Which company a saved document, pay slip or person belongs to. Anything made before companies existed belongs to the first one. */
export const coOf = (x: { co?: string } | null | undefined): string => (x && typeof x.co === 'string' && x.co ? x.co : MAIN);
export const ofCompany = <T extends { co?: string }>(a: T[], id: string): T[] => a.filter((x) => coOf(x) === id);
export const withoutCompany = <T extends { co?: string }>(a: T[], id: string): T[] => a.filter((x) => coOf(x) !== id);
/** Replaces one company's records with the new list and leaves every other company's records as they are. New records get the company's tag. */
export const putCompany = <T extends { co?: string }>(all: T[], id: string, mine: T[]): T[] => [...mine.map((x) => ({ ...x, co: id })), ...withoutCompany(all, id)];

const idOk = (c: any): c is Company => !!c && typeof c.id === 'string' && !!c.id && !!c.p && typeof c.p === 'object';
/** The companies as saved, or the one company of an older version (kept in 'ml_bizprofile'). Always has at least one company. */
export function materialize(raw: Partial<Cos> | null | undefined, legacy: Partial<BizProfile> | null | undefined): Cos {
  const list = raw && Array.isArray(raw.list) ? raw.list.filter(idOk).map((c) => ({ id: c.id, p: mergeProfile(c.p) })) : [];
  if (!list.length) return { cur: MAIN, list: [{ id: MAIN, p: mergeProfile(legacy) }] };
  const seen = new Set<string>(); const uniq = list.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
  return { cur: uniq.some((c) => c.id === (raw as Cos).cur) ? (raw as Cos).cur : uniq[0].id, list: uniq };
}
export const curOf = (c: Cos) => (c.list.find((x) => x.id === c.cur) || c.list[0]).id;
export const profileOf = (c: Cos, id = curOf(c)) => (c.list.find((x) => x.id === id) || c.list[0]).p;
export const companyName = (p: BizProfile) => p.name.trim() || 'New company';
export const setProfileOf = (c: Cos, id: string, p: BizProfile): Cos => ({ ...c, list: c.list.map((x) => (x.id === id ? { id, p } : x)) });
export const pickCompany = (c: Cos, id: string): Cos => (c.list.some((x) => x.id === id) ? { ...c, cur: id } : c);
const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** A new, empty company, chosen straight away. The currency is copied so the person does not have to type it again. */
export function addCompany(c: Cos): { cos: Cos; id: string } | null {
  if (c.list.length >= MAX_COMPANIES) return null;
  const id = newId(); const cur = profileOf(c).cur;
  return { cos: { cur: id, list: [...c.list, { id, p: { ...mergeProfile(EMPTY_PROFILE), cur } }] }, id };
}
/** Takes one company out. The last company cannot be removed. The company chosen becomes the first one left if it was the removed one. */
export function removeCompany(c: Cos, id: string): Cos {
  if (c.list.length < 2 || !c.list.some((x) => x.id === id)) return c;
  const list = c.list.filter((x) => x.id !== id); return { cur: c.cur === id ? list[0].id : c.cur, list };
}
/** The picture files a company keeps (logo, signature, payment QR), to be deleted from the phone when the company is removed. */
export const filesOf = (p: BizProfile): string[] => [p.logo, p.sign, p.qr].filter((u) => !!u);
/** Does an older single-company profile still hold anything? (It is emptied once the companies are saved.) */
export const hasLegacy = (l: Partial<BizProfile> | null | undefined) => JSON.stringify(mergeProfile(l)) !== JSON.stringify(mergeProfile(null));
