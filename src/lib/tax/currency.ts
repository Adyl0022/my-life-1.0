// Amounts in another currency. The original amount is never changed: a conversion is kept beside it with the rate, the date and
// where the rate came from. Without a rate the amount is left out of totals and listed as "needs a rate". No rate is ever guessed.
export type Conversion = {
  amount: number; currency: string;
  /** The amount in the reporting currency, or null when it cannot be converted. */
  converted: number | null; reporting: string;
  rate: number | null; rateDate: string; rateSource: string;
  method: 'same' | 'manual' | 'missing';
};

/** Reads the conversion details kept on a record (fx fields fxRate, fxDate, fxSrc). */
export function convert(amount: number, currency: string, reporting: string, fx: Record<string, string | undefined> = {}): Conversion {
  const cur = (currency || reporting || '').toUpperCase();
  if (!cur || cur === reporting) return { amount, currency: reporting, converted: amount, reporting, rate: 1, rateDate: '', rateSource: '', method: 'same' };
  const r = parseFloat(String(fx.fxRate || '').replace(/,/g, ''));
  if (!isFinite(r) || r <= 0) return { amount, currency: cur, converted: null, reporting, rate: null, rateDate: '', rateSource: '', method: 'missing' };
  return { amount, currency: cur, converted: Math.round(amount * r * 100) / 100, reporting, rate: r, rateDate: fx.fxDate || '', rateSource: fx.fxSrc || 'Entered by you', method: 'manual' };
}

/** Adds amounts by currency, so different currencies are never mixed in one number. */
export function byCurrency(items: { amount: number; currency: string }[]): Record<string, number> {
  const o: Record<string, number> = {};
  items.forEach((x) => { o[x.currency] = Math.round(((o[x.currency] || 0) + x.amount) * 100) / 100; });
  return o;
}
