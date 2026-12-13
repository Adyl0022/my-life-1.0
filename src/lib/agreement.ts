// Simple money agreements between two people: an acknowledgment of debt (someone already owes money) or a loan agreement (money is lent now).
// Written from a template in Bahasa Melayu or English. It is a plain template, not legal advice, and it does not quote any law.
// Interest is never added: the template says no interest is charged. Everything stays on the phone.
import { toCents, todayText, validDate } from './bizDocs';
import { dateText } from './letter';

export type AgKind = 'debt' | 'loan';
export type AgFormat = 'my' | 'intl';
export type Party = { name: string; idNo: string; address: string; phone: string };
export type Agreement = {
  id: string; kind: AgKind; format: AgFormat; date: string; place: string; cur: string; amount: string; reason: string;
  a: Party; b: Party; plan: 'lump' | 'monthly'; due: string; first: string; instalment: string; extra: string; wit1: string; wit2: string; made: number;
  /** The person's own wording, one string per numbered paragraph. When set it replaces the written paragraphs. */
  cl?: string[];
};
export const AG_KINDS: { k: AgKind; n: string; sub: string }[] = [
  { k: 'debt', n: 'Acknowledgment of debt', sub: 'Someone already owes money and agrees to pay it back' },
  { k: 'loan', n: 'Loan agreement', sub: 'Money is lent now and the other person agrees to pay it back' },
];
export const AG_FORMATS: { k: AgFormat; n: string }[] = [{ k: 'intl', n: 'English' }, { k: 'my', n: 'Bahasa Melayu' }];
export const kindOfAg = (k: string) => AG_KINDS.find((x) => x.k === k) || AG_KINDS[0];
export const fmtOf = (f: string): AgFormat => (f === 'intl' ? 'intl' : 'my');
const MS = (a: Agreement) => fmtOf(a.format) === 'my';

export const EMPTY_PARTY: Party = { name: '', idNo: '', address: '', phone: '' };
let seq = 0;
export function newAgreement(kind: AgKind, format: AgFormat = 'intl', from?: Partial<Agreement>): Agreement {
  return { id: Date.now() + '-' + (seq++) + Math.random().toString(36).slice(2, 6), kind, format, date: todayText(), place: '', cur: 'RM', amount: '', reason: '', a: { ...EMPTY_PARTY }, b: { ...EMPTY_PARTY }, plan: 'lump', due: '', first: '', instalment: '', extra: '', wit1: '', wit2: '', made: Date.now(), ...(from || {}) };
}
export const copyAg = (a: Agreement): Agreement => ({ ...a, id: Date.now() + '-' + (seq++) + Math.random().toString(36).slice(2, 6), made: Date.now(), a: { ...a.a }, b: { ...a.b }, cl: a.cl ? [...a.cl] : undefined });

const fmtMoney = (cents: number, cur: string) => { const c = cur.trim(); const s = Math.floor(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + String(cents % 100).padStart(2, '0'); return (c ? (/[A-Za-z]$/.test(c) ? c + ' ' : c) : '') + s; };
/** How many instalments, and what the last one is (the balance). 0 when the numbers do not work. */
export function instalments(a: Agreement): { n: number; each: number; last: number } {
  const total = toCents(a.amount); const each = toCents(a.instalment); if (total <= 0 || each <= 0 || each > total) return { n: 0, each, last: 0 };
  const n = Math.ceil(total / each); return { n, each, last: total - each * (n - 1) };
}

export function agIssues(a: Agreement): string[] {
  const o: string[] = []; const total = toCents(a.amount);
  if (!a.a.name.trim()) o.push(a.kind === 'debt' ? 'Type the name of the person who is owed the money.' : 'Type the name of the person who lends the money.');
  if (!a.b.name.trim()) o.push(a.kind === 'debt' ? 'Type the name of the person who owes the money.' : 'Type the name of the person who borrows the money.');
  if (total <= 0) o.push('Type the amount.');
  if (!validDate(a.date)) o.push('Choose the date of the agreement.');
  if (a.plan === 'lump') { if (!validDate(a.due)) o.push('Choose the date the money must be paid back.'); else if (validDate(a.date) && a.due < a.date) o.push('The pay back date is before the date of the agreement.'); }
  else {
    const i = instalments(a);
    if (!validDate(a.first)) o.push('Choose the date of the first payment.');
    if (toCents(a.instalment) <= 0) o.push('Type the amount of each payment.');
    else if (toCents(a.instalment) > total && total > 0) o.push('Each payment cannot be more than the whole amount.');
    else if (i.n > 600) o.push('That is more than 600 payments. Make each payment bigger.');
  }
  return o;
}

const T = {
  ms: {
    debt: { title: 'AKUAN HUTANG', a: 'Pemiutang', b: 'Penghutang', thing: 'Hutang' },
    loan: { title: 'PERJANJIAN PINJAMAN', a: 'Pemberi Pinjaman', b: 'Peminjam', thing: 'Pinjaman' },
  },
  en: {
    debt: { title: 'ACKNOWLEDGMENT OF DEBT', a: 'Creditor', b: 'Debtor', thing: 'Debt' },
    loan: { title: 'LOAN AGREEMENT', a: 'Lender', b: 'Borrower', thing: 'Loan' },
  },
};
export const labels = (a: Agreement) => (T[MS(a) ? 'ms' : 'en'] as any)[a.kind] as { title: string; a: string; b: string; thing: string };

/** The paragraphs as the app writes them from the boxes: who owes what, how it is paid back, what happens if a payment is missed. The person's own extra terms come last. */
export function baseClauses(a: Agreement): string[] {
  const ms = MS(a); const L = labels(a); const cur = a.cur; const total = toCents(a.amount); const amt = fmtMoney(total, cur);
  const why = a.reason.trim(); const out: string[] = []; const d = (iso: string) => dateText(iso, ms ? 'ms' : 'en'); const debt = a.kind === 'debt';
  if (ms) {
    out.push(debt
      ? L.b + ' dengan ini mengakui dan mengesahkan bahawa sejumlah ' + amt + ' kena dibayar dan terhutang olehnya kepada ' + L.a + (why ? ' bagi ' + why : '') + ' ("' + L.thing + '").'
      : L.a + ' meminjamkan, dan ' + L.b + ' mengakui telah menerima, wang sebanyak ' + amt + ' pada tarikh perjanjian ini' + (why ? ' bagi ' + why : '') + ' ("' + L.thing + '").');
    if (a.plan === 'lump') out.push(L.b + ' berjanji akan menjelaskan ' + L.thing + ' sepenuhnya pada atau sebelum ' + d(a.due) + '.');
    else { const i = instalments(a); out.push(L.b + ' berjanji akan membayar ' + L.thing + ' secara ansuran bulanan sebanyak ' + fmtMoney(i.each, cur) + ', bermula pada ' + d(a.first) + ' dan pada tarikh yang sama setiap bulan sehingga ' + L.thing + ' selesai dibayar (' + i.n + ' bayaran' + (i.last !== i.each ? '; bayaran terakhir ialah baki, iaitu ' + fmtMoney(i.last, cur) : '') + ').'); }
    out.push('Tiada faedah dikenakan ke atas ' + L.thing + ' ini.');
    out.push(L.b + ' boleh membayar lebih awal atau lebih banyak pada bila-bila masa. Setiap bayaran hendaklah dicatat secara bertulis dan diakui oleh ' + L.a + '.');
    out.push('Jika sesuatu bayaran tidak dibuat pada tarikh yang ditetapkan, ' + L.a + ' boleh memberi notis bertulis, dan keseluruhan baki yang belum dibayar hendaklah dijelaskan dalam masa 14 hari dari tarikh notis itu.');
    out.push((debt ? 'Akuan' : 'Perjanjian') + ' ini tidak melepaskan ' + L.b + ' daripada ' + L.thing + ' sehingga ia dijelaskan sepenuhnya. Jika ' + L.a + ' menunggu atau memberi lebih masa, ia bukan pengetepian hak ' + L.a + '.');
  } else {
    out.push(debt
      ? 'The ' + L.b + ' acknowledges and confirms that the sum of ' + amt + ' is due and owing by him or her to the ' + L.a + (why ? ' for ' + why : '') + ' (the "' + L.thing + '").'
      : 'The ' + L.a + ' lends, and the ' + L.b + ' confirms that he or she has received, ' + amt + ' on the date of this agreement' + (why ? ' for ' + why : '') + ' (the "' + L.thing + '").');
    if (a.plan === 'lump') out.push('The ' + L.b + ' undertakes to pay the ' + L.thing + ' in full on or before ' + d(a.due) + '.');
    else { const i = instalments(a); out.push('The ' + L.b + ' undertakes to repay the ' + L.thing + ' in monthly instalments of ' + fmtMoney(i.each, cur) + ', starting on ' + d(a.first) + ' and on the same day of each month after that until the ' + L.thing + ' is paid in full (' + i.n + ' payments' + (i.last !== i.each ? '; the last payment is the balance of ' + fmtMoney(i.last, cur) : '') + ').'); }
    out.push('No interest is charged on the ' + L.thing + '.');
    out.push('The ' + L.b + ' may pay earlier or pay more at any time. Each payment shall be recorded in writing and acknowledged by the ' + L.a + '.');
    out.push('If the ' + L.b + ' fails to make a payment on its due date, the ' + L.a + ' may give written notice, and the whole balance then unpaid shall be paid within 14 days of that notice.');
    out.push('This ' + (debt ? 'acknowledgment' : 'agreement') + ' does not release the ' + L.b + ' from the ' + L.thing + ' until it is paid in full. If the ' + L.a + ' waits or allows more time, this is not a waiver of the ' + L.a + "'s rights.");
  }
  a.extra.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).forEach((x) => out.push(x));
  return out;
}
/** The numbered clauses of the page: the person's own wording when they changed it, otherwise the paragraphs written from the boxes. */
export const clausesOf = (a: Agreement): string[] => (a.cl ? a.cl.map((x) => x.trim()).filter(Boolean) : baseClauses(a));

export const clauseHead = (a: Agreement) => (MS(a) ? 'Kedua-dua pihak bersetuju seperti berikut:' : 'The parties agree as follows:');
export const introOf = (a: Agreement): string => {
  const ms = MS(a); const t = dateText(a.date, ms ? 'ms' : 'en'); const pl = a.place.trim();
  return ms ? (a.kind === 'debt' ? 'Akuan ini' : 'Perjanjian ini') + ' dibuat pada ' + t + (pl ? ' di ' + pl : '') + ', antara:' : 'This ' + (a.kind === 'debt' ? 'acknowledgment' : 'agreement') + ' is made on ' + t + (pl ? ' at ' + pl : '') + ', between:';
};
export const closingOf = (a: Agreement) => (MS(a) ? 'Kedua-dua pihak telah membaca dan memahami perjanjian ini, dan menandatanganinya pada tarikh di atas.' : 'Both parties have read and understood this agreement and sign it on the date above.');
export const agFileName = (ext: string) => 'Agreement-my-life-export' + ext;
export const agTitle = (a: Agreement) => labels(a).title;
export const agSearch = (all: Agreement[], q: string) => { const t = q.trim().toLowerCase(); return t ? all.filter((x) => (labels(x).title + ' ' + x.a.name + ' ' + x.b.name + ' ' + x.date).toLowerCase().includes(t)) : all; };
