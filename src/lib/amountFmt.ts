// Maths of the bank-style money box (AmountField), kept free of screens so it can be tested.
// The value the app stores is always plain text such as "305.20" (a dot, no thousands marks).
// Only the picture on screen follows the phone's language ("1,234.56", "1.234,56", "12,34,567.89").
import { curCode, regionCC } from './region';

// Some currencies have no small coins (yen, won, dong) and some use three decimals (dinar).
const ZERO = ['JPY', 'KRW', 'VND', 'IDR', 'CLP', 'ISK', 'PYG', 'UGX', 'XAF', 'XOF', 'XPF', 'RWF', 'KMF', 'GNF', 'DJF'];
const THREE = ['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'LYD', 'IQD'];
export const MAX_DIGITS = 11; // up to 999,999,999.99

/** Decimals of a currency code ("MYR" 2, "JPY" 0, "KWD" 3). No code means the currency chosen in the app. */
export const decimalsFor = (code?: string): number => {
  const c = String(code == null ? curCodeSafe() : code).trim().toUpperCase();
  return ZERO.includes(c) ? 0 : THREE.includes(c) ? 3 : 2;
};
const curCodeSafe = () => { try { return curCode(); } catch (e) { return 'MYR'; } };

/** Digits typed (any other character is dropped) to the text the app keeps: "30520" with 2 decimals is "305.20". "" stays "". */
export const textFromDigits = (typed: string, dec: number): string => {
  const d = String(typed || '').replace(/\D/g, '').slice(0, MAX_DIGITS);
  if (d === '') return '';
  return (parseInt(d, 10) / Math.pow(10, dec)).toFixed(dec);
};

/** Stored text to whole minor units (cents). Reads "305.20", "12,5" (decimal comma) and older "1,200.50" (comma thousands). Junk and negatives are 0. */
export const minorFromText = (v: string, dec: number): number => {
  let t = String(v || '').trim(); if (!t || /^-/.test(t)) return 0;
  if (t.includes('.')) t = t.replace(/,/g, '');                                 // "1,200.50"
  else if ((t.match(/,/g) || []).length === 1 && /,\d{1,2}$/.test(t)) t = t.replace(',', '.'); // "12,5" is a decimal comma
  else t = t.replace(/,/g, '');                                                  // "1,200" or "1,200,000"
  const f = parseFloat(t);
  return isFinite(f) && f >= 0 ? Math.round(f * Math.pow(10, dec)) : 0;
};

/** The language and region of the phone, for example "de-DE". Falls back to "en-US". */
export const deviceLocale = (): string => {
  try { const l = Intl.DateTimeFormat().resolvedOptions().locale; if (l) return l; } catch (e) { /* fall through */ }
  return 'en-US';
};

/** Malaysia always reads "1,234.56" as it always did, whatever language the phone is in. Every other country follows the phone. */
export const localeFor = (cc?: string): string => (String(cc || '').toUpperCase() === 'MY' ? 'en-MY' : deviceLocale());
const appLocale = () => { try { return localeFor(regionCC()); } catch (e) { return deviceLocale(); } };

/** Minor units as shown on screen, grouped the way the phone's language writes numbers. */
export const formatMinor = (minor: number, dec: number, locale?: string): string => {
  const v = minor / Math.pow(10, dec);
  for (const loc of [locale || appLocale(), 'en-US']) {
    try { return v.toLocaleString(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); } catch (e) { /* try the next */ }
  }
  return v.toFixed(dec);
};
