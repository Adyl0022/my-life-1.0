// Receipts, invoices and quotations (AI Studio > CREATE). Everything stays on this phone: the business details, the numbering and the saved documents.
import type { StampDef } from './stamp';
export type DocKind = 'receipt' | 'invoice' | 'quote';
export const DOC_KINDS: DocKind[] = ['receipt', 'invoice', 'quote'];
export const DOC_META: Record<DocKind, { n: string; plural: string; prefix: string }> = {
  receipt: { n: 'Receipt', plural: 'Receipts', prefix: 'R-' },
  invoice: { n: 'Invoice', plural: 'Invoices', prefix: 'I-' },
  quote: { n: 'Quotation', plural: 'Quotations', prefix: 'Q-' },
};
export type Numbering = { prefix: string; next: string };
export type BizProfile = {
  name: string; reg: string; taxName: string; taxNo: string; address: string; phone: string; email: string; web: string;
  /** What is written before every amount, for example RM, $ or SGD. */
  cur: string;
  logo: string; bank: string; accName: string; accNo: string; qr: string;
  /** A signature drawn once with a finger, kept as a picture on this phone. */
  sign: string;
  /** The company stamp (round or square), drawn from text. Kept on this phone with the rest of the profile. */
  stamp?: StampDef;
  numbers: Record<DocKind, Numbering>;
  terms: Record<DocKind, string>;
};
export const EMPTY_PROFILE: BizProfile = {
  name: '', reg: '', taxName: '', taxNo: '', address: '', phone: '', email: '', web: '', cur: '', logo: '', bank: '', accName: '', accNo: '', qr: '', sign: '',
  numbers: { receipt: { prefix: 'R-', next: '1' }, invoice: { prefix: 'I-', next: '1' }, quote: { prefix: 'Q-', next: '1' } },
  terms: { receipt: 'Thank you for your support.', invoice: 'Payment within 14 days.', quote: 'This quotation is valid for 14 days.' },
};
/** Old or half-filled stores still work: every missing part gets its default. */
export function mergeProfile(p: Partial<BizProfile> | null | undefined): BizProfile {
  const x: any = p && typeof p === 'object' ? p : {};
  const out: any = { ...EMPTY_PROFILE, ...x };
  out.numbers = {} as any; out.terms = { ...EMPTY_PROFILE.terms }; DOC_KINDS.forEach((k) => { out.numbers[k] = { ...EMPTY_PROFILE.numbers[k] }; });
  DOC_KINDS.forEach((k) => {
    if (x.numbers && x.numbers[k]) out.numbers[k] = { prefix: String(x.numbers[k].prefix ?? EMPTY_PROFILE.numbers[k].prefix), next: String(x.numbers[k].next ?? '1') };
    if (x.terms && typeof x.terms[k] === 'string') out.terms[k] = x.terms[k];
  });
  return out as BizProfile;
}
export const cleanPrefix = (s: string) => s.replace(/[^A-Za-z0-9\-_/]/g, '').slice(0, 8);
export const cleanNext = (s: string) => s.replace(/[^0-9]/g, '').slice(0, 7);
/** "I-0007": the prefix and the number with at least four digits. */
export const numberText = (n: Numbering) => cleanPrefix(n.prefix) + String(Math.max(1, parseInt(n.next || '1', 10) || 1)).padStart(4, '0');
export const profileReady = (p: BizProfile) => !!p.name.trim();

// ---------- Documents and totals. All money is whole cents, so totals never drift. ----------
export type DocItem = { id: string; desc: string; qty: string; unit: string; price: string; /** Your own item code, printed under the description. */ code?: string; /** Percent off this item only. */ disc?: string; /** Tax percent for this item only. Empty means the document's tax percent. */ tax?: string };
export type BizDoc = {
  id: string; kind: DocKind; no: string; date: string; due: string;
  custName: string; custAddr: string; custPhone: string; custEmail: string; custTaxNo: string;
  items: DocItem[];
  discMode: 'pct' | 'amt'; disc: string;
  taxRate: string; svcRate: string; round5: boolean; deposit: string;
  pay: string; ref: string; notes: string;
  made: number;
  /** Look chosen on the document screen. */
  design?: 'classic' | 'modern' | 'minimal' | 'slip'; accent?: string; useSign?: boolean; useStamp?: boolean; stampAt?: { x: number; y: number }; stampW?: number; signAt?: { x: number; y: number }; signW?: number;
  /** Invoices only: the customer has paid. */
  paid?: boolean;
  /** Modern look: put the logo on a white tile (for dark logos). */
  logoTile?: boolean;
  /** The customer's order or PO number. */
  po?: string;
  /** Which company made it. Empty means the first company (see bizCos.ts). */
  co?: string;
};
export const newItem = (): DocItem => ({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), desc: '', qty: '1', unit: '', price: '' });
export const todayText = (d: Date = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const addDays = (iso: string, n: number) => { const [y, m, d] = iso.split('-').map(Number); return todayText(new Date(y, (m || 1) - 1, (d || 1) + n)); };
export const validDate = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return false; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]; };
export function newDoc(kind: DocKind, p: BizProfile): BizDoc {
  const t = todayText();
  return { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), kind, no: numberText(p.numbers[kind]), date: t, due: kind === 'receipt' ? '' : addDays(t, 14),
    custName: '', custAddr: '', custPhone: '', custEmail: '', custTaxNo: '', items: [newItem()], discMode: 'pct', disc: '', taxRate: '', svcRate: '', round5: false, deposit: '',
    pay: '', ref: '', notes: '', made: Date.now() };
}
/** "12.5" or "1,250.50" -> 1250 cents; anything that is not a number -> 0. At most two decimals. */
export function toCents(s: string): number {
  const t = String(s || '').replace(/,/g, '').trim(); if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return 0;
  const [a, b = ''] = t.split('.'); return parseInt(a || '0', 10) * 100 + parseInt((b + '00').slice(0, 2), 10) + (b.length > 2 && b.charCodeAt(2) >= 53 ? 1 : 0);
}
/** "2.5" -> 2500 (thousandths), at most three decimals. */
export function toMilli(s: string): number {
  const t = String(s || '').replace(/,/g, '.').trim(); if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return 0;
  const [a, b = ''] = t.split('.'); return parseInt(a || '0', 10) * 1000 + parseInt((b + '000').slice(0, 3), 10);
}
/** "6" or "8.5" -> basis points (600, 850), at most two decimals, 0 to 100 percent. */
export function toBp(s: string): number {
  const t = String(s || '').replace(/,/g, '.').trim(); if (!/^\d*\.?\d*$/.test(t) || t === '' || t === '.') return 0;
  const [a, b = ''] = t.split('.'); return Math.min(10000, parseInt(a || '0', 10) * 100 + parseInt((b + '00').slice(0, 2), 10));
}
export const lineCents = (it: DocItem) => Math.round((toMilli(it.qty) * toCents(it.price)) / 1000);
/** What the customer pays for one item, after the discount on that item. */
export const lineDisc = (it: DocItem) => Math.round((lineCents(it) * toBp(it.disc || '')) / 10000);
export const lineNet = (it: DocItem) => lineCents(it) - lineDisc(it);
export type Totals = { sub: number; itemDisc: number; disc: number; svc: number; tax: number; rounding: number; total: number; deposit: number; balance: number };
export function calcTotals(d: BizDoc): Totals {
  const sub = d.items.reduce((s, it) => s + lineCents(it), 0);
  const itemDisc = d.items.reduce((s, it) => s + lineDisc(it), 0);
  const afterItems = sub - itemDisc;
  const disc = Math.min(afterItems, d.discMode === 'pct' ? Math.round((afterItems * toBp(d.disc)) / 10000) : toCents(d.disc));
  const base = afterItems - disc;
  const svc = Math.round((base * toBp(d.svcRate)) / 10000);
  // Tax: items with their own percent are taxed one by one; all the others together at the document percent.
  const taxable = base + svc; const nets = d.items.map(lineNet); const netSum = nets.reduce((a, b) => a + b, 0);
  let left = taxable; let group = 0; let own = 0;
  d.items.forEach((it, i) => {
    const share = i === d.items.length - 1 ? left : netSum > 0 ? Math.round((nets[i] * taxable) / netSum) : 0; left -= share;
    if ((it.tax || '').trim() !== '') own += Math.round((share * toBp(it.tax || '')) / 10000); else group += share;
  });
  const tax = own + Math.round((group * toBp(d.taxRate)) / 10000);
  const raw = base + svc + tax;
  const total = d.round5 ? Math.round(raw / 5) * 5 : raw;
  const deposit = Math.min(total, toCents(d.deposit));
  return { sub, itemDisc, disc, svc, tax, rounding: total - raw, total, deposit, balance: total - deposit };
}
/** 125050 -> "1,250.50", with the currency written before it. */
export function money(c: number, cur: string): string {
  const neg = c < 0; const a = Math.abs(c); const s = Math.floor(a / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + String(a % 100).padStart(2, '0');
  const p = cur.trim(); return (neg ? '-' : '') + (p ? (/[A-Za-z]$/.test(p) ? p + ' ' : p) : '') + s;
}
/** Lines with nothing typed are left out of the document. */
export const usedItems = (d: BizDoc) => d.items.filter((it) => it.desc.trim() || toCents(it.price) > 0);
export function docIssues(d: BizDoc): string[] {
  const o: string[] = [];
  if (!d.custName.trim()) o.push('Type the customer name.');
  if (!usedItems(d).length) o.push('Add at least one item.');
  if (usedItems(d).some((it) => !it.desc.trim())) o.push('Every item needs a description.');
  if (!validDate(d.date)) o.push('The date must look like 2026-12-31.');
  if (d.due && !validDate(d.due)) o.push('The ' + (d.kind === 'quote' ? 'valid until' : 'due') + ' date must look like 2026-12-31.');
  if (d.due && validDate(d.date) && validDate(d.due) && d.due < d.date) o.push('The ' + (d.kind === 'quote' ? 'valid until' : 'due') + ' date is before the date of the document.');
  if (calcTotals(d).total <= 0) o.push('The total must be more than 0.');
  return o;
}
/** A new document of another type with the same customer and items. It gets its own number and today's date, and the person checks it before saving. */
export function convertDoc(d: BizDoc, kind: DocKind, p: BizProfile): BizDoc {
  const c = newDoc(kind, p);
  return { ...c, custName: d.custName, custAddr: d.custAddr, custPhone: d.custPhone, custEmail: d.custEmail, custTaxNo: d.custTaxNo,
    items: d.items.map((it, i) => ({ ...it, id: c.id + '-' + i })), discMode: d.discMode, disc: d.disc, taxRate: d.taxRate, svcRate: d.svcRate, round5: d.round5,
    po: d.po, deposit: kind === 'receipt' ? '' : d.deposit, ref: kind === 'receipt' ? d.no : '', design: d.design, accent: d.accent, useSign: d.useSign, useStamp: d.useStamp };
}

/** Customers from earlier documents, newest first, once each. Nothing extra is saved for this. */
export function recentCustomers(docs: BizDoc[], max = 6): BizDoc[] {
  const seen = new Set<string>(); const out: BizDoc[] = [];
  [...docs].sort((a, b) => b.made - a.made).forEach((x) => { const k = (x.custName || '').trim().toLowerCase(); if (k && !seen.has(k) && out.length < max) { seen.add(k); out.push(x); } });
  return out;
}

/** Finds documents by number, customer, date or total. Empty search keeps all. */
export function searchDocs(docs: BizDoc[], q: string): BizDoc[] {
  const t = q.trim().toLowerCase(); if (!t) return docs;
  return docs.filter((x) => (x.no + ' ' + x.custName + ' ' + x.date + ' ' + (x.po || '') + ' ' + money(calcTotals(x).total, '')).toLowerCase().indexOf(t) >= 0);
}
