// Choice lists for the Tax Records form. Separate from the engine because it reads the app's country setting.
import { regionCountry } from '../region';
import { packOf } from './registry';

const ccNow = (cc: string) => (cc.trim().length === 2 ? cc.trim().toUpperCase() : regionCountry().cc);
/** Exact categories a receipt can belong to for that country and tax year (empty where the year has no checked rules). */
export function taxCatOptions(cc: string, yearId: string): string[] {
  const p = packOf(ccNow(cc)); const y = /^\d{4}$/.test(yearId) ? yearId : p.known[0] || '';
  if (!y) return [];
  return p.year(y).categories.filter((c) => c.basis === 'receipt').map((c) => c.label);
}
export const incomeOptions = (cc: string): string[] => packOf(ccNow(cc)).incomeCats.map((c) => c.label);
