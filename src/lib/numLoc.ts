// How numbers are written on screen (thousands and decimal marks). Malaysia always reads "1,234.56" as it always did,
// every other country follows the phone's language. region.ts sets it whenever the country choice is read.
// This file imports nothing, so plain code and the test scripts can use it safely.
let LOC = 'en-MY';
const device = (): string => { try { return Intl.DateTimeFormat().resolvedOptions().locale || 'en-US'; } catch (e) { return 'en-US'; } };
export const setNumCountry = (cc: string) => { LOC = String(cc || '').toUpperCase() === 'MY' ? 'en-MY' : device(); };
export const numLoc = (): string => LOC;
