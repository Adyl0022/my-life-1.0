// Tax Centre engine: turns the Tax Records documents of one country and tax year into a review, using that country's pack.
// Pure code (no screens, no storage), so it can be tested. It never changes a record.
//
// Rules that apply in every country:
// - Only receipts the person marked "I checked, it qualifies" are counted in claim totals. Not reviewed and needs-review receipts
//   are shown apart as pending; "does not qualify" receipts are left out.
// - A receipt without amount, date or category is incomplete and never counted.
// - The same receipt saved twice (same shop, date, amount and receipt number) is counted once.
// - Another currency is counted only with a rate the person entered; the original amount is kept.
// - Limits are applied only for a year whose rules were checked (status full or partial with limits). No limit is invented.
import type { CountryPack, TaxCat, TaxYear, Support } from './types';
import { convert, byCurrency, type Conversion } from './currency';
import { MY_LEGACY } from './packs/my';

export type TaxDoc = { id: number; title: string; kind?: string; photo?: string; photos?: string[]; fx?: Record<string, string>; at?: number };
export type RStatus = 'unreviewed' | 'confirmed' | 'ineligible' | 'review';
export const STATUS_OF: Record<string, RStatus> = { '': 'unreviewed', 'Not checked yet': 'unreviewed', 'I checked, it qualifies': 'confirmed', 'I checked, it does not qualify': 'ineligible', 'Needs professional review': 'review' };
export const STATUS_LABEL: Record<RStatus, string> = { unreviewed: 'Not reviewed', confirmed: 'Confirmed by you', ineligible: 'Not eligible', review: 'Needs professional review' };
/** The words saved on the record for each status (kept the same as before, so older records read the same). */
export const STATUS_VALUE: Record<RStatus, string> = { unreviewed: 'Not checked yet', confirmed: 'I checked, it qualifies', ineligible: 'I checked, it does not qualify', review: 'Needs professional review' };

export type Issue = 'no-amount' | 'no-date' | 'no-category' | 'duplicate' | 'needs-rate' | 'no-proof' | 'vague-category' | 'not-in-rules' | 'no-payer';
export const ISSUE_LABEL: Record<Issue, string> = {
  'no-amount': 'No amount', 'no-date': 'No date', 'no-category': 'No category', duplicate: 'Looks like a duplicate', 'needs-rate': 'Another currency, no exchange rate',
  'no-proof': 'No photo or file of the document', 'vague-category': 'Old group name: pick the exact category', 'not-in-rules': 'Category not in this year\'s rules', 'no-payer': 'No payer or employer',
};

export type RRow = {
  id: number; title: string; ref: string; date: string; cat: string; catLabel: string; treatment: TaxCat['treatment'] | ''; status: RStatus;
  conv: Conversion | null; issues: Issue[]; counted: boolean; pending: boolean;
};
export type CatLine = { key: string; label: string; treatment: TaxCat['treatment']; limit?: number; parent?: string; group?: string; confirmed: number; allowed: number; pending: number; remaining?: number; n: number; note?: string };
export type IRow = { id: number; title: string; date: string; cat: string; payer: string; src: string; foreign: boolean; conv: Conversion | null; withheld: Conversion | null; issues: Issue[] };

export type Review = {
  cc: string; currency: string; year: TaxYear; support: Support;
  trace: { cc: string; year: string; ruleVersion: string; verifiedOn: string; sources: { t: string; url: string }[]; status: Support };
  receipts: RRow[]; income: IRow[];
  lines: CatLine[]; groups: { key: string; label: string; limit: number; used: number }[];
  totals: {
    income: number; incomeForeign: number; incomeByCur: Record<string, number>; incomeUnconverted: number; withheld: number;
    relief: number; deduction: number; rebate: number; credit: number; pending: number; ineligible: number;
    awaiting: number; incomplete: number; duplicates: number; needsRate: number; missingDocs: number;
  };
  autoReliefs: TaxCat[]; statusReliefs: TaxCat[];
  hints: string[];
};

/** A real calendar day written YYYY-MM-DD. Anything else counts as no date, so a typo such as 2025-13-45 is never counted. */
const validDay = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
const num = (v?: string) => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : NaN; };
const norm = (s?: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const r2 = (n: number) => Math.round(n * 100) / 100;
const proof = (d: TaxDoc) => !!((d.photos && d.photos.length) || d.photo);

/** Which country a record belongs to. Records saved before the Tax Centre have no country and belong to `legacyCc`. */
export const ccOf = (d: TaxDoc, legacyCc: string) => ((d.fx || {}).taxCc || legacyCc).toUpperCase();
/** The tax year id of a record: the one saved on it, else the year its date falls in for that country. */
export const yearIdOf = (d: TaxDoc, p: CountryPack) => {
  const fx = d.fx || {}; const y = (fx.year || '').trim(); if (/^\d{4}$/.test(y)) return y;
  const by = p.yearOf(fx.pdate || fx.docDate || ''); if (by) return by;
  // No usable date: the record stays in the year it was saved, so it never disappears. It is listed as "No date" until the person adds one.
  return d.at && isFinite(d.at) ? p.yearOf(new Date(d.at).toISOString().slice(0, 10)) : '';
};
/** The category of a receipt: its saved key, or for older Malaysian receipts the category its group name maps to. */
export function catOf(d: TaxDoc, p: CountryPack, cats: TaxCat[]): { key: string; vague: boolean } {
  const fx = d.fx || {};
  if (fx.taxCat) { const t = cats.find((c) => c.key === fx.taxCat || c.label === fx.taxCat); if (t) return { key: t.key, vague: false }; }
  const g = (fx.relief || '').trim(); if (!g) return { key: '', vague: false };
  const byLabel = cats.find((c) => c.label === g); if (byLabel) return { key: byLabel.key, vague: false };
  if (p.cc === 'MY' && MY_LEGACY[g]) return { key: MY_LEGACY[g].key, vague: !!MY_LEGACY[g].vague };
  return { key: '', vague: false };
}

export function review(docs: TaxDoc[], p: CountryPack, yearId: string, legacyCc: string): Review {
  const Y = p.year(yearId); const cats = Y.categories; const cur = p.currency;
  const rulesOn = Y.status === 'full' || Y.status === 'partial';
  const mine = docs.filter((d) => ccOf(d, legacyCc) === p.cc && yearIdOf(d, p) === yearId);
  const isReceipt = (d: TaxDoc) => d.kind === 'Receipt';

  // ----- Receipts -----
  const seen: Record<string, boolean> = {};
  const receipts: RRow[] = mine.filter(isReceipt).map((d) => {
    const fx = d.fx || {}; const issues: Issue[] = [];
    const a = num(fx.amount); const date = fx.pdate || '';
    const c = catOf(d, p, cats); const cat = cats.find((x) => x.key === c.key);
    const status = STATUS_OF[fx.elig || ''] || 'unreviewed';
    if (isNaN(a)) issues.push('no-amount'); if (!validDay(date)) issues.push('no-date');
    if (!c.key) issues.push(fx.relief ? 'not-in-rules' : 'no-category'); if (c.vague) issues.push('vague-category');
    const conv = isNaN(a) ? null : convert(a, fx.cur || cur, cur, fx);
    if (conv && conv.converted === null) issues.push('needs-rate');
    if (!proof(d)) issues.push('no-proof');
    const dk = [norm(fx.merchant || d.title), date, isNaN(a) ? '' : a.toFixed(2), norm(fx.receiptNo)].join('|');
    // A receipt marked not eligible never hides another copy of itself.
    if (status !== 'ineligible' && !isNaN(a) && validDay(date)) { if (seen[dk]) issues.push('duplicate'); else seen[dk] = true; }
    const blocking = issues.some((x) => x === 'no-amount' || x === 'no-date' || x === 'no-category' || x === 'not-in-rules' || x === 'duplicate' || x === 'needs-rate');
    const usable = rulesOn && !!cat && cat.basis === 'receipt' && !blocking;
    return { id: d.id, title: fx.merchant || d.title || 'Receipt', ref: fx.receiptNo || '', date, cat: c.key, catLabel: cat ? cat.label : fx.relief || '', treatment: cat ? cat.treatment : '', status, conv, issues, counted: usable && status === 'confirmed', pending: usable && (status === 'unreviewed' || status === 'review') };
  });

  // ----- Category lines with limits, sub-limits and combined limits -----
  const lineOf: Record<string, CatLine> = {};
  cats.filter((c) => c.basis === 'receipt').forEach((c) => { lineOf[c.key] = { key: c.key, label: c.label, treatment: c.treatment, limit: rulesOn ? c.limit : undefined, parent: c.parent, group: c.group, confirmed: 0, allowed: 0, pending: 0, n: 0, note: c.note }; });
  receipts.forEach((r) => { const l = lineOf[r.cat]; if (!l || !r.conv || r.conv.converted === null) return; if (r.counted) { l.confirmed = r2(l.confirmed + r.conv.converted); l.n++; } else if (r.pending) l.pending = r2(l.pending + r.conv.converted); });
  const cap = (v: number, lim?: number) => (lim != null ? Math.min(v, lim) : v);
  // Subs first, then their parents (a parent's own receipts plus what its subs allow), then groups.
  Object.values(lineOf).filter((l) => l.parent).forEach((l) => { l.allowed = r2(cap(l.confirmed, l.limit)); });
  Object.values(lineOf).filter((l) => !l.parent).forEach((l) => { const subs = Object.values(lineOf).filter((s) => s.parent === l.key).reduce((t, s) => t + s.allowed, 0); l.allowed = r2(cap(l.confirmed + subs, l.limit)); });
  const groups = (rulesOn ? Y.groups : []).map((g) => { const top = Object.values(lineOf).filter((l) => l.group === g.key && !l.parent); const used = r2(top.reduce((t, l) => t + l.allowed, 0)); return { key: g.key, label: g.label, limit: g.limit, used }; });
  // What is left of a limit is also held back by a shared limit and by the parent's limit.
  const left = (l: CatLine): number | undefined => {
    let r = l.limit != null ? Math.max(0, l.limit - l.allowed) : undefined;
    const g = l.group ? groups.find((x) => x.key === l.group) : undefined; if (g) { const gl = Math.max(0, g.limit - g.used); r = r == null ? gl : Math.min(r, gl); }
    const par = l.parent ? lineOf[l.parent] : undefined; if (par && par.limit != null) { const pl = Math.max(0, par.limit - par.allowed); r = r == null ? pl : Math.min(r, pl); }
    return r == null ? undefined : r2(r);
  };
  Object.values(lineOf).forEach((l) => { if (l.limit != null || l.group) l.remaining = left(l); });
  const lines = Object.values(lineOf).filter((l) => l.n > 0 || l.pending > 0 || (!l.parent && Object.values(lineOf).some((s) => s.parent === l.key && (s.n > 0 || s.pending > 0))));
  const sumTop = (t: TaxCat['treatment']) => r2(Object.values(lineOf).filter((l) => !l.parent && l.treatment === t && !l.group).reduce((s, l) => s + l.allowed, 0) + (t === 'relief' ? groups.reduce((s, g) => s + Math.min(g.used, g.limit), 0) : 0));

  // ----- Income records -----
  const income: IRow[] = mine.filter((d) => !isReceipt(d)).map((d) => {
    const fx = d.fx || {}; const issues: Issue[] = [];
    const g = num(fx.gross); const w = num(fx.pcb); const icur = fx.cur || cur; const src = (fx.srcCc || p.cc).toUpperCase();
    if (isNaN(g)) issues.push('no-amount'); if (!fx.payer) issues.push('no-payer'); if (!proof(d)) issues.push('no-proof');
    const conv = isNaN(g) ? null : convert(g, icur, cur, fx); const wc = isNaN(w) ? null : convert(w, icur, cur, fx);
    if (conv && conv.converted === null) issues.push('needs-rate');
    return { id: d.id, title: d.title || d.kind || 'Income record', date: fx.docDate || fx.period || '', cat: (p.incomeCats.find((c) => c.key === fx.incCat || c.label === fx.incCat) || { key: fx.incCat || '' }).key, payer: fx.payer || '', src, foreign: src !== p.cc, conv, withheld: wc, issues };
  });
  const incOk = income.filter((r) => r.conv && r.conv.converted !== null);
  const hints: string[] = [];
  if (p.cc === 'MY' && income.some((r) => r.cat === 'employment') && !mine.some((d) => d.kind === 'EA form' || d.kind === 'EC form')) hints.push('You have employment income but no EA or EC form saved for this year.');
  if (receipts.some((r) => r.issues.includes('vague-category'))) hints.push('Some older receipts use a group name that covers more than one category. Open them and pick the exact category.');
  const gift = lineOf.gift_approved; const incSum = incOk.reduce((t, r) => t + (r.conv!.converted as number), 0);
  if (p.cc === 'MY' && rulesOn && gift && gift.confirmed > 0) hints.push(incSum > 0 && gift.confirmed > incSum * 0.1 ? 'Gifts to approved institutions are limited to 10% of aggregate income. Yours look higher than 10% of the income you recorded, so not all of it may count.' : 'Gifts to approved institutions are limited to 10% of aggregate income. Check this when you file.');
  if (rulesOn && lines.some((l) => !l.parent && l.limit == null && l.confirmed > 0)) hints.push('Limits for some categories this year are not confirmed, so those amounts are shown before any limit.');
  if (Y.status === 'record' || Y.status === 'none') hints.push('Claim totals and limits are not worked out for this country or year. Your records are kept and exported as they are.');

  return {
    cc: p.cc, currency: cur, year: Y, support: Y.status,
    trace: { cc: p.cc, year: Y.label, ruleVersion: Y.ruleVersion, verifiedOn: Y.verifiedOn, sources: Y.sources, status: Y.status },
    receipts, income, lines, groups,
    totals: {
      income: r2(incOk.reduce((t, r) => t + (r.conv!.converted as number), 0)),
      incomeForeign: r2(incOk.filter((r) => r.foreign).reduce((t, r) => t + (r.conv!.converted as number), 0)),
      incomeByCur: byCurrency(income.filter((r) => r.conv).map((r) => ({ amount: r.conv!.amount, currency: r.conv!.currency }))),
      incomeUnconverted: income.filter((r) => r.conv && r.conv.converted === null).length,
      withheld: r2(income.reduce((t, r) => t + (r.withheld && r.withheld.converted !== null ? r.withheld.converted : 0), 0)),
      relief: rulesOn ? sumTop('relief') : 0, deduction: rulesOn ? sumTop('deduction') : 0, rebate: rulesOn ? sumTop('rebate') : 0, credit: rulesOn ? sumTop('credit') : 0,
      pending: r2(receipts.filter((r) => r.pending && r.conv && r.conv.converted !== null).reduce((t, r) => t + (r.conv!.converted as number), 0)),
      ineligible: receipts.filter((r) => r.status === 'ineligible').length,
      awaiting: receipts.filter((r) => r.status === 'unreviewed' || r.status === 'review').length,
      incomplete: receipts.filter((r) => r.issues.some((x) => x === 'no-amount' || x === 'no-date' || x === 'no-category')).length + income.filter((r) => r.issues.includes('no-amount')).length,
      duplicates: receipts.filter((r) => r.issues.includes('duplicate')).length,
      needsRate: receipts.filter((r) => r.issues.includes('needs-rate')).length + income.filter((r) => r.issues.includes('needs-rate')).length,
      missingDocs: receipts.filter((r) => r.issues.includes('no-proof') && r.status !== 'ineligible').length + income.filter((r) => r.issues.includes('no-proof')).length,
    },
    autoReliefs: rulesOn ? cats.filter((c) => c.basis === 'auto') : [],
    statusReliefs: rulesOn ? cats.filter((c) => c.basis === 'status') : [],
    hints,
  };
}
