// What may be typed into number boxes of AI Studio, and what is wrong with a bank account / IBAN. Kept free of screens so it can be tested.

/** Bank account: letters, digits, spaces and dashes, at most 34 (the longest IBAN). */
export const cleanAccount = (v: string): string => String(v || '').replace(/[^0-9A-Za-z -]/g, '').slice(0, 34);
/** Page number: digits only, up to 9999. */
export const cleanPageNo = (v: string): string => String(v || '').replace(/\D/g, '').slice(0, 4);
/** Millimetres: digits only, up to 999 (the app keeps it between 15 and 120). */
export const cleanMm = (v: string): string => String(v || '').replace(/\D/g, '').slice(0, 3);
/** Page range such as "1-3, 5": digits, comma, dash and space only. */
export const cleanPageRange = (v: string): string => String(v || '').replace(/[^0-9,\- ]/g, '').slice(0, 60);
/** Phone: digits, plus, space, dash and brackets, at most 24. */
export const cleanPhone = (v: string): string => String(v || '').replace(/[^0-9+\-() ]/g, '').slice(0, 24);

// Length of an IBAN by country. Only countries that really use IBAN are listed; a number from any other country is never checked.
const IBAN_LEN: Record<string, number> = {
  AD: 24, AE: 23, AT: 20, BE: 16, BG: 22, BH: 22, BR: 29, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20, EG: 29, ES: 24, FI: 18, FR: 27, GB: 22, GR: 27,
  HR: 21, HU: 28, IE: 22, IL: 23, IS: 26, IT: 27, JO: 30, KW: 30, LB: 28, LT: 20, LU: 20, LV: 21, MT: 31, NL: 18, NO: 15, PK: 24, PL: 28, PT: 25, QA: 29,
  RO: 24, SA: 24, SE: 24, SK: 24, TR: 26, UA: 29,
};
const compact = (v: string) => String(v || '').replace(/[ -]/g, '').toUpperCase();
/** True when the text starts like an IBAN of a country that uses IBAN. */
export const isIban = (v: string): boolean => { const c = compact(v); return /^[A-Z]{2}\d{2}/.test(c) && IBAN_LEN[c.slice(0, 2)] !== undefined; };
const mod97 = (c: string): number => {
  const s = (c.slice(4) + c.slice(0, 4)).replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  let r = 0; for (let i = 0; i < s.length; i += 7) r = parseInt(String(r) + s.slice(i, i + 7), 10) % 97;
  return r;
};
/** '' when fine. An IBAN problem is a warning for the person to check; it does not stop saving. */
export const accountProblem = (v: string): string => {
  const t = String(v || '').trim(); if (!t) return '';
  const c = compact(t);
  if (c.length < 4) return 'Too short. Use at least 4 characters.';
  if (isIban(t)) {
    const cc = c.slice(0, 2); const want = IBAN_LEN[cc];
    if (c.length !== want) return 'An IBAN from ' + cc + ' has ' + want + ' characters, not ' + c.length + '. Please check it.';
    if (!/^[A-Z0-9]+$/.test(c) || mod97(c) !== 1) return 'IBAN check digits do not match. Please check it.';
  }
  return '';
};
