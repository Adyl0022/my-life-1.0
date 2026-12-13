import { Platform } from 'react-native';
import { scanPhoto, guessType, readText, validDate, ymd, typeOf } from './documents';
import { catKeyOf, findCat, type Cat } from './docCats';
import type { Doc } from './documents';

// AI Studio, part 1. Everything here runs on the phone with plain rules. Nothing is sent anywhere.
// The words come from the phone's own reader (Google ML Kit), and every suggestion waits for the person to confirm it.

export type PageText = { text: string; state: 'ok' | 'little' | 'none' | 'off' };
/** Reads the words on each page, one page at a time, so the screen never freezes. `stop()` lets the person cancel between pages. */
export const SCRIPTS: { k: string; name: string }[] = [
  { k: 'auto', name: 'Auto' }, { k: 'Latin', name: 'Latin letters' }, { k: 'Chinese', name: 'Chinese' }, { k: 'Japanese', name: 'Japanese' }, { k: 'Korean', name: 'Korean' }, { k: 'Devanagari', name: 'Hindi' }, { k: 'hand', name: 'Handwriting' },
];
const solid = (t: string | null) => (t ? t.replace(/\s+/g, '').length : 0);
/** Reads one picture. With 'auto' it reads Latin letters first and, when that finds almost nothing, tries the other writing the phone can read and keeps the longest result. */
async function readOne(uri: string, script: string): Promise<string | null> {
  if (script === 'hand') {
    // Handwriting: the picture is enlarged first, which helps the reader a little. It is a best effort and often wrong.
    try { const M = await import('expo-image-manipulator'); const ref = await M.ImageManipulator.manipulate(uri).resize({ width: 2400 }).renderAsync(); const o = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.95 }); const t = await scanPhoto(o.uri, 'Latin'); if (t != null) return t; } catch (e) { /* fall back to the normal reader */ }
    return scanPhoto(uri, 'Latin');
  }
  if (script !== 'auto') return scanPhoto(uri, script);
  let best = await scanPhoto(uri, 'Latin'); if (best == null || solid(best) >= 15) return best;
  for (const sc of ['Chinese', 'Japanese', 'Korean', 'Devanagari']) { const t = await scanPhoto(uri, sc); if (solid(t) > solid(best)) best = t; }
  return best;
}
export async function readPages(uris: string[], onPage: (i: number) => void, stop: () => boolean, script = 'auto'): Promise<PageText[]> {
  const out: PageText[] = [];
  for (let i = 0; i < uris.length; i++) {
    if (stop()) break;
    onPage(i);
    const t = Platform.OS === 'web' ? null : await readOne(uris[i], script);
    if (t == null) out.push({ text: '', state: 'off' });
    else { const n = t.replace(/\s+/g, '').length; out.push({ text: t, state: n === 0 ? 'none' : n < 15 ? 'little' : 'ok' }); }
  }
  return out;
}

export type DateHit = { date: string; label: 'Expiry' | 'Issued' | 'Birth' | 'Date'; line: string };
const MON: Record<string, number> = { ENE: 1, JANV: 1, FEV: 2, FÉV: 2, MRZ: 3, AVR: 4, ABR: 4, JUIN: 6, JUIL: 7, AGO: 8, AGU: 8, AOU: 8, AOÛ: 8, DIC: 12, DEZ: 12, DES: 12, DÉC: 12, JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, MEI: 5, JUN: 6, JUL: 7, AUG: 8, OGOS: 8, SEP: 9, SEPT: 9, OCT: 10, OKT: 10, NOV: 11, DEC: 12, DIS: 12 };
const mk = (y: number, m: number, d: number) => { if (y < 100) y += 2000; const s = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return validDate(s) ? s : ''; };
const kindOfDate = (before: string): DateHit['label'] => {
  if (/EXPIR|VALID|TAMAT|SEHINGGA|UNTIL|LUPUT|GOOD THRU|THRU|RENEW|DUE|VENC|G[UÜ]LTIG|SCAD|FIN DE VALIDEZ|BERLAKU/.test(before)) return 'Expiry';
  if (/ISSUE|DIKELUAR|TARIKH KELUAR|FROM|DARI|EXPEDI|D[EÉ]LIVR|AUSGESTELLT/.test(before)) return 'Issued';
  if (/BIRTH|BORN|LAHIR|DOB/.test(before)) return 'Birth';
  return 'Date';
};
/** Every date written in the text, with the line it came from, so the person can see where it was found. */
export function datesIn(text: string): DateHit[] {
  const T = text.toUpperCase(); const hits: DateHit[] = []; const seen = new Set<string>(); let m: RegExpExecArray | null;
  const add = (s: string, idx: number) => {
    if (!s) return; const a = T.lastIndexOf('\n', idx) + 1; let b = T.indexOf('\n', idx); if (b < 0) b = T.length;
    const key = s + '@' + a; if (seen.has(key)) return; seen.add(key);
    hits.push({ date: s, label: kindOfDate(T.slice(Math.max(a, idx - 30), idx)), line: text.slice(a, b).trim().slice(0, 70) });
  };
  const r1 = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/g; while ((m = r1.exec(T))) add(mk(+m[3], +m[2], +m[1]) || mk(+m[3], +m[1], +m[2]), m.index);
  const r2 = /\b(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})\b/g; while ((m = r2.exec(T))) add(mk(+m[1], +m[2], +m[3]), m.index);
  const r3 = /\b(\d{1,2})\s*(JANV?|ENE|FEB|FEV|FÉV|MAR|MRZ|MÄR|APR|AVR|ABR|MAY|MEI|MAI|JUIN|JUIL|JUN|JUL|AUG|AGO|AGU|AOU|AOÛ|OGOS|SEPT?|OCT|OKT|NOV|DEC|DÉC|DEZ|DIC|DES|DIS)[A-ZÀ-Ü]*\.?,?\s*(\d{4})\b/g; while ((m = r3.exec(T))) add(mk(+m[3], MON[m[2]], +m[1]), m.index);
  const r4 = /\b(0[1-9]|1[0-2])\s*\/\s*(\d{2})\b/g; while ((m = r4.exec(T))) { const before = T[m.index - 1] || ' ', after = T[m.index + m[0].length] || ' '; if (/[\d\/.\-]/.test(before) || /[\d\/]/.test(after)) continue; const y = 2000 + +m[2]; add(ymd(new Date(y, +m[1], 0)), m.index); }
  return hits;
}

const CAT_WORDS: Record<string, RegExp> = {
  idcard: /NATIONAL ID|IDENTITY CARD|IDENTIFICATION CARD|RESIDENT CARD|CARTE D'IDENTIT|DOCUMENTO NACIONAL|PERSONALAUSWEIS|\bAADHAAR\b|\bNRIC\b|EMIRATES ID|\bKTP\b/,
  driving: /LESEN MEMANDU|DRIVING LICEN[CS]E|DRIVER'?S? LICEN[CS]E|PERMIS DE CONDUIRE|LICENCIA DE CONDUCIR|F[UÜ]HRERSCHEIN|\bSIM\b KENDARAAN|\bCDL\b|\bJPJ\b/,
  birth: /SIJIL KELAHIRAN|BIRTH CERTIFICATE|SIJIL NIKAH|MARRIAGE (CERTIFICATE|LICEN[CS]E)|ACTE DE NAISSANCE|ACTA DE NACIMIENTO|GEBURTSURKUNDE|AKTA KELAHIRAN|\bJPN\b/,
  visa: /\bVISA\b|IMIGRESEN|IMMIGRATION|WORK PERMIT|RESIDENCE PERMIT|GREEN CARD|WORK AUTHORI[SZ]ATION|\bI-94\b|\bBRP\b|PAS LAWATAN|TITRE DE S[EÉ]JOUR|AUFENTHALTSTITEL/,
  tax: /\bLHDN\b|INCOME TAX|TAX RETURN|CUKAI PENDAPATAN|BORANG BE|BORANG EA|\bEA FORM\b|\bCP58\b|ZAKAT|TAX RELIEF|FORM 1040|\bW-?2\b|\b1099\b|\bHMRC\b|\bP60\b|\bP45\b|SELF ASSESSMENT|\bIRS\b|NOTICE OF ASSESSMENT|\bVAT\b|\bGST\b|IMP[OÕ]T|STEUER|DECLARACI[OÓ]N DE LA RENTA|\bNPWP\b|\bSPT\b/,
  insurance: /INSURANCE|INSURANS|TAKAFUL|POLICY NO|POLICY NUMBER|POLISI|PREMIUM|COVERAGE|INSURED|ASSURANCE|SEGURO|VERSICHERUNG|ASURANSI/,
  property: /GERAN|TITLE DEED|DEED OF|SALE AND PURCHASE|\bS&P\b|QUIT RENT|CUKAI TANAH|CUKAI PINTU|ASSESSMENT TAX|STRATA|MORTGAGE|LEASE AGREEMENT|PROPERTY TAX|COUNCIL TAX|ESCRITURA|GRUNDBUCH|SERTIFIKAT TANAH/,
  medical: /HOSPITAL|KLINIK|CLINIC|DISCHARGE (?:SUMMARY|LETTER|NOTE|CERTIFICATE)|PRESCRIPTION|VACCIN|IMMUNI[SZ]ATION|MEDICAL|PATIENT|DIAGNOSIS|M[EÉ]DICO|ARZT|RUMAH SAKIT/,
  employment: /PAY ?SLIP|PAY STUB|SALARY SLIP|SLIP GAJI|OFFER LETTER|SURAT TAWARAN|EMPLOYMENT (CONTRACT|LETTER)|OFFER OF EMPLOYMENT|\bEPF\b|\bKWSP\b|\bSOCSO\b|\bPERKESO\b|\bPAYE\b|BULLETIN DE PAIE|N[OÓ]MINA|GEHALTSABRECHNUNG|SLIP GAJI/,
  education: /TRANSCRIPT|TRANSKRIP|UNIVERSIT|COLLEGE|\bSIJIL\b|CERTIFICATE OF|DIPLOMA|\bDEGREE\b|BACHELOR|\bSPM\b|\bSTPM\b|\bGCSE\b|\bA-LEVEL\b|IJAZAH/,
  financial: /BANK STATEMENT|STATEMENT OF ACCOUNT|PENYATA|ACCOUNT NO|ACCOUNT NUMBER|NO\.? AKAUN|\bIBAN\b|\bSWIFT\b|SORT CODE|ROUTING NUMBER|LOAN|PINJAMAN|CREDIT CARD STATEMENT|MAYBANK|CIMB|PUBLIC BANK|RHB|HONG LEONG/,
  address: /UTILITY BILL|\bTNB\b|\bSYABAS\b|AIR SELANGOR|TELEKOM|\bUNIFI\b|BIL ELEKTRIK|ELECTRICITY|GAS BILL|WATER BILL|BROADBAND|INTERNET BILL|PROOF OF ADDRESS|\bPLN\b|FACTURE|FACTURA|RECHNUNG/,
  legal: /AGREEMENT|CONTRACT|PERJANJIAN|AFFIDAVIT|AKUAN BERKANUN|POWER OF ATTORNEY|LAST WILL|\bWASIAT\b|NOTARI[SZ]ED|\bDEED\b|CONTRAT|CONTRATO|VERTRAG/,
  warranty: /WARRANTY|WARANTI|GUARANTEE|GARANTIE|GARANT[IÍ]A|PROOF OF PURCHASE|RECEIPT|RESIT|INVOICE/,
  members: /MEMBERSHIP|MEMBER NO|LOYALTY|AHLI|REWARDS/,
};
/** A second try at telling what a paper is, from its words, when the first guess found nothing. Returns the category and how many of its words matched. */
export function kindByWords(text: string): { key: string; n: number } | null {
  const T = text.toUpperCase(); let best: { key: string; n: number } | null = null;
  // A tax paper also lists EPF, SOCSO and PCB, which are pay words. Its own name decides, not the count of pay words.
  if (/BORANG\s+(EA|BE|EC)\b|\bC\.?P\.?\s?8A\b|\bEA FORM\b|\bCP58\b|\bFORM 1040\b|\bP60\b/.test(T)) return { key: 'tax', n: 99 };
  // A bill from a utility company also has an account number, so the bank words would win. The bill's own name decides.
  if (/\bBIL\s+(ELEKTRIK|AIR|GAS|TELEFON|INTERNET)|UTILITY BILL|TENAGA NASIONAL|\bTNB\b|SYABAS|AIR SELANGOR/.test(T)) return { key: 'address', n: 99 };
  Object.keys(CAT_WORDS).forEach((k) => { const m = T.match(new RegExp(CAT_WORDS[k].source, 'g')); const n = m ? new Set(m).size : 0; if (n && (!best || n > best.n)) best = { key: k, n }; });
  return best;
}

export type Suggest = { catKey: string; why: string; sure: boolean; title: string; number: string; dates: DateHit[]; expiry: string };
/** Suggests a category, a title, a number and an end date from the words. It only suggests; nothing is saved until the person confirms it. */
export function suggestFrom(text: string, cats: Cat[]): Suggest | null {
  const t = text.trim(); if (!t) return null;
  const g = guessType(t); const gk = g ? catKeyOf({ type: g.type } as Doc) : ''; let catKey = gk && cats.some((c) => c.key === gk) ? gk : '';
  const kw = !g ? kindByWords(t) : null; if (!catKey && kw && cats.some((c) => c.key === kw.key)) catKey = kw.key;
  const type = g ? g.type : 'other'; const cat = catKey ? findCat(cats, catKey) : null;
  const r = g ? readText(type, t) : null; const dates = datesIn(t);
  const wantsExp = !cat || cat.exp.mode !== 'none';
  const near = dates.filter((d) => d.label === 'Expiry'); const expiry = wantsExp ? (r && r.expiry) || (near.length ? near.map((d) => d.date).sort().pop() || '' : '') : '';
  const nm = r && r.name ? r.name.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, x, y) => x + y.toLowerCase()) : '';
  const title = nm ? (g ? typeOf(type).label + ' · ' + nm : nm) : '';
  return { catKey, sure: !!(g && g.sure && r && r.sure), why: g ? 'Looks like ' + (cat ? cat.name : typeOf(type).label) + (g.sure ? '' : ', but this is only a guess') : kw && catKey ? 'Its words point to ' + findCat(cats, catKey).name + ', but this is only a guess' : '', title, number: (r && r.number) || '', dates, expiry };
}

// ---------------------------------------------------------------------------------------------
// AI Studio, part 2. Still plain rules on the phone: searching the saved words, key details,
// asking a paper a question (it finds and quotes the matching lines), comparing two papers and
// finding a table. None of it is a chat AI, and the screens say so.
// ---------------------------------------------------------------------------------------------
const STOP = new Set(('the and for are was were with that this from have has had you your what when where which who whom how why does did can could will would shall should about into onto than then them they their there here been being its not but any all our out per via of in on at to is it be as by or an a ' +
  'yang dan untuk dengan ini itu dari ada adalah apa bila mana siapa macam mana berapa kah tak tidak pada akan atau juga satu saya aku kita kami awak anda dalam oleh kepada tentang ' +
  'perlu boleh mesti patut adakah kenapa mengapa bagaimana tolong sila dokumen kertas document paper please tell show give need must').split(' '));
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const terms = (q: string) => Array.from(new Set(norm(q).replace(/[^a-z0-9À-ɏ ]/g, ' ').split(' ').filter((w) => w.length >= 2 && !STOP.has(w)).map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w))));

/** A short piece of the text around the first match, or '' when the words are not there. */
export function snippetFor(text: string, q: string): string {
  const t = norm(q); if (!t || !text) return '';
  const low = text.toLowerCase(); let i = low.indexOf(t);
  if (i < 0) { const ts = terms(q); for (const w of ts) { i = low.indexOf(w); if (i >= 0) break; } }
  if (i < 0) return '';
  const a = Math.max(0, i - 36), b = Math.min(text.length, i + t.length + 56);
  return (a > 0 ? '…' : '') + text.slice(a, b).replace(/\s+/g, ' ').trim() + (b < text.length ? '…' : '');
}

export type Passage = { text: string; hits: number };
// Words that mean the same thing in Bahasa Malaysia and English, so a question in one finds the other.
const SYN: string[][] = [
  ['sewa', 'rent', 'rental', 'tenancy', 'tenant', 'penyewa'], ['tamat', 'expiry', 'expire', 'expires', 'expired', 'end', 'ends', 'luput', 'valid', 'until', 'sehingga'],
  ['bayar', 'bayaran', 'payment', 'pay', 'paid', 'dibayar'], ['deposit', 'cagaran', 'jaminan', 'security'], ['alamat', 'address'], ['nama', 'name'],
  ['harga', 'price', 'cost', 'amount', 'jumlah', 'total', 'sum'], ['tarikh', 'date'], ['nombor', 'number', 'no', 'num'], ['bulan', 'month', 'monthly', 'bulanan'],
  ['tahun', 'year', 'yearly', 'annual', 'tahunan'], ['mula', 'start', 'begin', 'commence', 'bermula'], ['pemilik', 'owner', 'landlord', 'tuan'], ['telefon', 'phone', 'tel', 'hubungi', 'contact'],
  ['polisi', 'policy', 'insurans', 'insurance', 'takaful'], ['waranti', 'warranty', 'jaminan', 'guarantee'], ['lesen', 'licence', 'license'], ['gaji', 'salary', 'wage', 'pay'],
];
const synOf = (w: string): string[] => { let g = SYN.find((x) => x.includes(w)); if (!g) { const b = w.replace(/^(se|di|ber|mem|men|me|ter|per)/, ''); if (b.length >= 3 && b !== w) g = SYN.find((x) => x.includes(b)); } return g || [w]; };
const wordsOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]/g, ' ').split(/\s+/).filter(Boolean);
// A word cut down to its root (Bahasa Malaysia prefixes and endings, English endings), so "dilantik" finds "pelantikan" and "paying" finds "paid".
const stems = (w: string): string[] => { let x = w; if (x.length < 5) return [x]; x = x.replace(/^(meny|meng|mem|men|me|peny|peng|pem|pen|pe|ber|ter|per|di|ke|se)(?=[a-z]{4})/, ''); const out = [x]; for (const suf of ['kannya', 'annya', 'kan', 'an', 'nya', 'lah', 'kah', 'ing', 'ed', 'es', 's', 'i']) if (x.endsWith(suf) && x.length - suf.length >= 4) out.push(x.slice(0, -suf.length)); return out; };
const same = (tok: string, m: string) => tok === m || (m.length >= 3 && tok.startsWith(m) && tok.length <= m.length + 4) || (m.length >= 4 && tok.length >= 4 && m.startsWith(tok)) || (m.length >= 5 && tok.length >= 5 && stems(tok).some((x) => stems(m).includes(x)));
/** Finds the lines of a paper that best match a question (BM25 ranking, with Bahasa Malaysia and English words treated as the same).
 *  It only quotes what is written, and returns nothing when the words are not there. */
export function askText(text: string, q: string, top = 3): Passage[] {
  const ts = terms(q); if (!ts.length || !text.trim()) return [];
  const groups = ts.map(synOf);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const wins = lines.map((l, i) => l + (lines[i + 1] && l.length < 40 ? ' ' + lines[i + 1] : ''));
  const toks = wins.map(wordsOf); const N = wins.length; const avg = toks.reduce((a, t) => a + t.length, 0) / Math.max(1, N);
  const df = groups.map((g) => toks.filter((t) => t.some((w) => g.some((m) => same(w, m)))).length);
  const out: (Passage & { score: number })[] = [];
  wins.forEach((w, i) => {
    let score = 0, hits = 0;
    groups.forEach((g, gi) => {
      const tf = toks[i].filter((x) => g.some((m) => same(x, m))).length; if (!tf) return; hits++;
      const idf = Math.log(1 + (N - df[gi] + 0.5) / (df[gi] + 0.5)); score += idf * ((tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (toks[i].length / (avg || 1)))));
    });
    if (hits) out.push({ text: w, hits, score });
  });
  const need = groups.length >= 3 ? 2 : 1;
  return out.filter((p) => p.hits >= need).sort((a, b) => (b.hits - a.hits) || (b.score - a.score)).filter((p, i, arr) => arr.findIndex((x) => x.text === p.text) === i).slice(0, top).map((p) => ({ text: p.text, hits: p.hits }));
}

export type FindLine = { no: number; text: string; count: number; marks: [number, number][] };
export type FindAll = { words: { w: string; len: number; count: number }[]; total: number; lines: FindLine[] };
/** Every place the words of a question appear in a paper: how many times, on which line (blank lines are not counted), and where, so the screen can highlight them. */
export function findAll(text: string, q: string): FindAll {
  const ts = terms(q); const groups = ts.map(synOf); const words = ts.map((w) => ({ w, len: w.length, count: 0 })); const lines: FindLine[] = []; let total = 0;
  if (!ts.length || !text.trim()) return { words, total, lines };
  let no = 0;
  text.split(/\r?\n/).forEach((raw) => {
    if (!raw.trim()) return; no++;
    const marks: [number, number][] = []; const re = /[A-Za-z0-9\u00c0-\u024f]+/g; let m: RegExpExecArray | null;
    while ((m = re.exec(raw))) { const tok = m[0].toLowerCase(); const gi = groups.findIndex((g) => g.some((x) => same(tok, x))); if (gi >= 0) { marks.push([m.index, m.index + m[0].length]); words[gi].count++; total++; } }
    if (marks.length) lines.push({ no, text: raw.replace(/\s+$/, ''), count: marks.length, marks });
  });
  return { words, total, lines };
}

/** The whole phrase (words next to each other, in order), not each word on its own. Line numbers count the lines that are not blank, the same as findAll. */
export function findPhrase(text: string, phrase: string): FindAll {
  const norm1 = (x: string) => x.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').trim();
  const p = ' ' + norm1(phrase) + ' '; const lines: FindLine[] = []; let total = 0; let no = 0;
  if (p.trim().length < 2 || !text.trim()) return { words: [], total, lines };
  text.split(/\r?\n/).forEach((raw) => {
    if (!raw.trim()) return; no++; const ln = ' ' + norm1(raw) + ' '; let n = 0; let at = ln.indexOf(p);
    while (at >= 0) { n++; at = ln.indexOf(p, at + p.length - 1); }
    if (n) { total += n; lines.push({ no, text: raw.replace(/\s+$/, ''), count: n, marks: [] }); }
  });
  return { words: [], total, lines };
}
/** The page (counted from 1) of a paper that holds a passage, when the paper keeps its pages apart with a form feed. 0 when the paper has one page or the place is not found. */
export function pageOfSnippet(raw: string, snippet: string): number {
  if (raw.indexOf('\f') < 0) return 0;
  const squash = (x: string) => x.replace(/\s+/g, ' ').trim().toLowerCase();
  const key = squash(snippet.replace(/…$/, '')).slice(0, 48); if (key.length < 8) return 0;
  const pages = raw.split('\f'); for (let i = 0; i < pages.length; i++) if (squash(pages[i]).indexOf(key) >= 0) return i + 1;
  return 0;
}
/** The number of pages a paper keeps apart (1 when it does not). */
export const pagesIn = (raw: string): number => raw.split('\f').filter((x) => x.trim()).length || 1;

// ---- Reading a long paper: lines that were wrapped by the page are joined back into paragraphs, and headings are told apart from sentences ----
const endsSentence = (x: string) => /[.!?:;]["')\]]?$/.test(x);
/** A heading: a short line in capitals, or a short numbered line without a full stop at the end. */
export function isHeading(l: string): boolean {
  const x = l.trim(); if (x.length < 4 || x.length > 90) return false;
  const letters = (x.match(/[A-Za-zÀ-ɏ]/g) || []).length; if (letters < 3) return false;
  if (/^[•\-*–]\s/.test(x) || /[.!?,;]$/.test(x)) return false;
  if (!/[a-zß-ÿ]/.test(x) && /[A-Z]{3}/.test(x)) return true; // CAPITALS
  if (/^(\d{1,2}(\.\d{1,2}){1,2}\.?|\d{1,2}[.)]|[A-Z][.)])\s+[A-ZÀ-Þ]/.test(x) && x.length <= 70 && x.split(/\s+/).length <= 9 && !/[\[\]]|:$|,.*,|https?:/.test(x)) return true; // 1. Purpose
  if (/^(bab|chapter|seksyen|section|bahagian|part|lampiran|appendix)\s+\w+/i.test(x) && x.length <= 70) return true;
  return false;
}
/** The text with page-wrapped lines joined into paragraphs (one paragraph per line). Short lines, headings and list items are left alone. */
export function unwrap(text: string): string {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.replace(/\s+/g, ' ').trim();
    if (!l) { if (out.length && out[out.length - 1] !== '') out.push(''); continue; }
    const prev = out.length ? out[out.length - 1] : '';
    const bullet = /^([•\-*–]|\d{1,2}[.)]\s|[A-Za-z][.)]\s)/.test(l);
    if (prev && prev.length >= 55 && !endsSentence(prev) && !isHeading(prev) && !isHeading(l) && !bullet) out[out.length - 1] = prev + ' ' + l; else out.push(l);
  }
  return out.join('\n').trim();
}
/** Some PDFs give one word per line. When nearly every line is one or two words, the lines are joined back (blank lines are kept). */
export function reflow(text: string): string {
  const ls = text.split(/\r?\n/).filter((x) => x.trim()); if (ls.length < 30) return text;
  const short = ls.filter((x) => x.trim().split(/\s+/).length <= 2).length;
  if (short / ls.length < 0.7) return text;
  return text.split(/\n{2,}/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).join('\n\n');
}
// ---- Words that were read badly (a scan whose built-in text layer is wrong, or a picture of a slide) are told apart from real words ----
const trimTok = (w: string) => w.replace(/^[("'“‘\[]+|[.,;:!?)"'”’\]%]+$/g, '');
/** true: looks like a real word, false: looks misread, null: a number, a mark or something that is not judged. */
function tokenOk(w0: string): boolean | null {
  const w = trimTok(w0); if (!/[A-Za-zÀ-ɏ]/.test(w)) return null;
  if (/@|https?:|www\./i.test(w) || /^([A-Za-z]\.){2,}$/.test(w)) return null;
  if (/\d/.test(w)) return /^\d+(st|nd|rd|th)$/i.test(w) || w.length <= 3 ? null : false;
  if (!/^[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’-]*$/.test(w)) return false;
  if (w.length >= 4 && !/[aeiouyàáâãäåèéêëìíîïòóôõöùúûü]/i.test(w)) return false;
  if (/[bcdfghjklmnpqrstvwxz]{5,}/i.test(w)) return false;
  return true;
}
/** 0 to 1: the share of words that look real. Short texts with fewer than three judged words count as fine. */
export function textQuality(t: string): number {
  let ok = 0, bad = 0; for (const w of t.split(/\s+/)) { if (!w) continue; const r = tokenOk(w); if (r === true) ok++; else if (r === false) bad++; }
  return ok + bad < 3 ? 1 : ok / (ok + bad);
}
/** A line made of misread letters (symbols inside words, or mostly words that do not look real). */
export function noisyLine(l: string): boolean {
  const x = l.trim(); if (!x) return false;
  if (/[{}$^~\\<>]/.test(x) || /[A-Za-zÀ-ɏ]\*[A-Za-zÀ-ɏ]/.test(x)) return true;
  const toks = x.split(/\s+/).filter((w) => tokenOk(w) !== null); if (toks.length >= 3) return textQuality(x) < 0.6;
  return toks.length > 0 && toks.every((w) => tokenOk(w) === false);
}
/** The text without the lines that were misread, so a summary is not built from rubbish. Blank lines are kept. */
export const denoise = (text: string): string => text.split(/\r?\n/).filter((l) => !noisyLine(l)).join('\n');

/** Slides and short notes: headings written in capitals with a few short lines under each. Returns the outline, or an empty list when the paper is not like that. */
export function slideOutline(text: string, max = 10): { head: string; points: string[] }[] {
  const ls = text.split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x && !noisyLine(x));
  const isCaps = (x: string) => x.length >= 5 && x.length <= 70 && (x.match(/[A-Za-zÀ-ɏ]/g) || []).length >= 4 && !/[a-zß-ÿ]/.test(x) && !/^\d+$/.test(x) && !/^(page|halaman)\b/i.test(x);
  const heads = ls.filter(isCaps); if (new Set(heads.map((h) => h.replace(/[^A-Z]/g, ''))).size < 4) return [];
  const avg = ls.reduce((a, l) => a + l.length, 0) / Math.max(1, ls.length); if (avg > 60) return [];
  const out: { head: string; points: string[] }[] = []; let cur: { head: string; points: string[] } | null = null;
  for (const l of ls) {
    if (isCaps(l)) { const k = l.replace(/[^A-Z]/g, ''); const same = out.find((o) => o.head.replace(/[^A-Z]/g, '') === k); if (same) { cur = same; continue; } cur = { head: l.replace(/^[•\-*–·.\s]+/, '').replace(/\s*\?$/, ''), points: [] }; out.push(cur); continue; }
    if (cur && cur.points.length < 2 && l.length >= 12 && /[a-z]{3}/.test(l) && !/^\d+$/.test(l)) cur.points.push(l.replace(/^[•\-*–·.]\s*/, '').replace(/[.;,]$/, '').slice(0, 90));
  }
  return out.filter((o) => o.points.length || out.length <= max).slice(0, max);
}
/** The headings of a paper, in order (the title lines at the very top are left out). */
export function headingsOf(text: string, max = 14): string[] {
  const out: string[] = []; const ls = text.split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  ls.forEach((l, i) => { if (i < 3 || !isHeading(l) || out.includes(l) || /^\d+$/.test(l) || /^(page|halaman|muka surat)\b/i.test(l)) return; out.push(l); });
  return out.slice(0, max);
}
/** Cuts a paragraph into sentences at a full stop, ? or ! followed by a space and a capital letter or a number (so 1.0 and Bil. 2 stay whole). */
export function sentencesOf(par: string): string[] {
  const out: string[] = []; let start = 0; const re = /[.!?]+["')\]]?\s+(?=[A-Z0-9"'(\[À-Þ])/g; let m: RegExpExecArray | null;
  while ((m = re.exec(par))) {
    const before = par.slice(start, m.index + 1); const last = (before.match(/(\S+)\.$/) || [])[1] || '';
    if (/^(Bil|No|Dr|Mr|Mrs|Ms|Prof|Tn|Pn|Hj|Dato|Datuk|St|Jln|Kg|Sdn|Bhd|vs|etc|e\.g|i\.e)$/i.test(last)) continue;
    out.push(par.slice(start, m.index + m[0].length).trim()); start = m.index + m[0].length;
  }
  if (start < par.length) out.push(par.slice(start).trim());
  return out.filter((x) => x.length >= 12);
}
/** A few short passages that show what a long paper is about: the first sentences after each heading, or evenly spread paragraphs when there are no headings. */
export function leadsOf(text: string, max = 12, each = 230): { head: string; text: string }[] {
  const u = unwrap(text).split('\n'); const out: { head: string; text: string }[] = [];
  const hd = u.map((l, i) => (isHeading(l) && i >= 3 ? i : -1)).filter((i) => i >= 0);
  if (hd.length >= 2) {
    hd.forEach((i, hi) => {
      if (out.length >= max) return; const stop = hd[hi + 1] !== undefined ? hd[hi + 1] : u.length; let par = '';
      // the first real paragraph under the heading (rows of a table and other short lines are passed over)
      for (let j = i + 1; j < stop; j++) { const x = u[j]; if (x && x.length >= 50 && (endsSentence(x) || x.length >= 90)) { par = x; break; } }
      if (!par) return;
      const ss = sentencesOf(par); let t = ''; for (const x of ss) { if ((t + ' ' + x).length > each) break; t = (t + ' ' + x).trim(); if (t.length > each * 0.5) break; }
      out.push({ head: u[i], text: t || par.slice(0, each) });
    });
    return out;
  }
  const pars = u.filter((l) => l.length >= 50 && !isHeading(l)); if (!pars.length) return [];
  const n = Math.min(max, pars.length);
  for (let k = 0; k < n; k++) { const par = pars[Math.floor((k * pars.length) / n)]; const ss = sentencesOf(par); out.push({ head: '', text: (ss[0] || par).slice(0, each) }); }
  return out;
}

/** The paper as short passages (one per line, about 300 letters at most), so a question can point to the right place in a long paper. */
export function passagesText(text: string): string {
  const out: string[] = [];
  for (const par of unwrap(text).split('\n')) {
    if (par.length <= 300) { out.push(par); continue; }
    let cur = ''; for (const x of sentencesOf(par)) { if (cur && (cur + ' ' + x).length > 300) { out.push(cur); cur = x; } else cur = (cur ? cur + ' ' : '') + x; } if (cur) out.push(cur);
  }
  return out.join('\n');
}
/** The main sentences of a paper, picked by simple scoring (how often its words repeat, where the line sits, whether it holds a date or an amount).
 *  A long paper is covered from start to end: the best sentence is taken from each part. Every sentence is copied exactly as written, so nothing can be made up. */
export function summarize(text: string, n = 4): string[] {
  const sents = unwrap(text).split(/\n/).filter((l) => l && !isHeading(l)).reduce((a: string[], l) => a.concat(sentencesOf(l)), []).map((x) => x.trim()).filter((x) => x.length >= 12 && /[A-Za-zÀ-ɏ]{3}/.test(x) && (x.match(/\|/g) || []).length < 2 && !/^(page|halaman)\s+\d/i.test(x) && (/[.!?]["')\]]?$/.test(x) || x.length >= 70));
  if (!sents.length) return [];
  const freq: Record<string, number> = {}; sents.forEach((x) => new Set(wordsOf(x)).forEach((w) => { if (w.length > 2 && !STOP.has(w)) freq[w] = (freq[w] || 0) + 1; }));
  const KEY = /agreement|perjanjian|total|jumlah|amount|rent|sewa|expiry|expire|valid|tamat|luput|deposit|policy|polisi|warranty|waranti|certificate|sijil|licence|lesen|due|bayar|payment|laporan|report|kesimpulan|conclusion|cadangan|recommend|penting|important|risiko|risk|objektif|objective|tujuan|purpose|ringkasan|summary|dapatan|finding/i;
  const scored = sents.map((x, i) => { const ws = Array.from(new Set(wordsOf(x))).filter((w) => w.length > 2 && !STOP.has(w)); const base = ws.reduce((a, w) => a + (freq[w] > 1 ? Math.min(freq[w], 6) : 0.3), 0) / Math.sqrt(Math.max(4, ws.length));
    return { x, i, sc: base + (i < 3 ? 0.9 - i * 0.25 : 0) + (/\d/.test(x) && /(RM|\$|\d{1,2}[\/.\-]\d{1,2}|\b20\d\d\b)/i.test(x) ? 1.3 : 0) + (KEY.test(x) ? 0.8 : 0) + (x.length > 60 ? 0.4 : 0) }; });
  let pick: typeof scored;
  if (sents.length > n * 3) {
    pick = []; const per = sents.length / n;
    for (let b = 0; b < n; b++) { const part = scored.filter((s) => s.i >= b * per && s.i < (b + 1) * per).sort((p, q) => q.sc - p.sc)[0]; if (part) pick.push(part); }
  } else pick = scored.slice().sort((a, b) => b.sc - a.sc).slice(0, n);
  return pick.sort((a, b) => a.i - b.i).map((s) => (s.x.length > 220 ? s.x.slice(0, 217) + '…' : s.x));
}
/** One line built from the details found in the words: what it is, when it ends, the amounts and who to contact. */
export function overviewLine(catName: string, text: string): string {
  const d = keyDetails(text); const first = (l: string) => d.filter((x) => x.label === l).map((x) => x.value);
  const end = first('Expiry date')[0]; const amt = first('Amount').slice(0, 3); const mail = first('Email')[0];
  return [catName, end ? 'ends ' + end : '', amt.length ? amt.join(', ') : '', mail || ''].filter(Boolean).join(' · ');
}
/** Numbers, amounts and dates that appear in `made` but not in `source`. Used to warn when an AI-written text holds a figure the paper does not have. */
export function unsupported(made: string, source: string): string[] {
  const src = source.replace(/[\s,]/g, '').toLowerCase(); const out: string[] = [];
  (made.match(/[^\d\s]{0,3}\s?\d[\d,./-]*\d|\b\d{3,}\b/gi) || []).forEach((m) => { const k = m.replace(/[\s,]/g, '').toLowerCase().replace(/^[^\d]+/, '').replace(/[^\d.\/-]+$/, ''); if (k.length >= 3 && !src.includes(k) && !out.includes(m.trim())) out.push(m.trim()); });
  return out.slice(0, 6);
}
/** The language of a text: English or Bahasa Malaysia from common words, or a language from its writing system. */
export function detectLang(text: string): string {
  const sl = /[\u3040-\u30FF]/.test(text) ? 'ja' : /[\uAC00-\uD7AF]/.test(text) ? 'ko' : /[\u4E00-\u9FFF]/.test(text) ? 'zh' : /[\u0E00-\u0E7F]/.test(text) ? 'th' : /[\u0600-\u06FF]/.test(text) ? 'ar' : /[\u0900-\u097F]/.test(text) ? 'hi' : /[\u0400-\u04FF]/.test(text) ? 'ru' : '';
  if (sl) return sl;
  const w = wordsOf(text); const ms = w.filter((x) => ['yang', 'dan', 'untuk', 'dengan', 'adalah', 'tarikh', 'bayaran', 'perjanjian', 'sewa', 'tidak', 'pada', 'dari', 'kepada', 'oleh', 'saya', 'awak', 'tak', 'boleh', 'apa', 'bila', 'berapa', 'siapa', 'tolong', 'ini', 'itu', 'nak', 'kesihatan', 'ringkaskan', 'terangkan'].includes(x)).length;
  const en = w.filter((x) => ['the', 'and', 'for', 'with', 'is', 'are', 'of', 'to', 'date', 'payment', 'agreement', 'this', 'that', 'from', 'by'].includes(x)).length;
  return ms > en ? 'ms' : 'en';
}

export type Detail = { label: string; value: string };
/** The key details found in a paper by simple rules (dates, amounts, emails, phone numbers). This is not generated writing. */
export function keyDetails(text: string): Detail[] {
  const out: Detail[] = []; if (!text.trim()) return out;
  const seen = new Set<string>();
  datesIn(text).forEach((d) => { const k = d.date + d.label; if (!seen.has(k)) { seen.add(k); out.push({ label: d.label === 'Date' ? 'Date' : d.label + ' date', value: d.date }); } });
  const CUR = /\b(RM|MYR|USD|SGD|GBP|EUR|JPY|INR|CNY|RMB|AUD|CAD|NZD|IDR|THB|PHP|VND|KRW|SAR|AED|HKD)\b|(Rp|[$£€¥₹₩฿₫₱])/i;
  const numOf = (v: string) => { const m = v.match(/\d[\d,]*(?:\.\d+)?/); return m ? Number(m[0].replace(/,/g, '')) : NaN; };
  const asPlain = (n: string) => (/\.\d{1,2}$/.test(n) ? n : n);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean); const totals: { cur: string; num: string; n: number }[] = [];
  const KEY = /\b(grand\s*total|net\s*total|total\s*(?:payable|amount|due|paid)?|amount\s*(?:due|payable)|balance\s*due|payable|jumlah(?:\s*bayaran)?|bayaran)\b/i;
  const ONLY = /^(?:(?:RM|MYR|USD|SGD|GBP|EUR|Rp|[$£€¥₹])\s?)?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)$/i;
  const docCur = (text.match(CUR) || [''])[0].toUpperCase();
  lines.forEach((l, i) => {
    if (!KEY.test(l)) return; const km = l.match(KEY)!; let cur = (l.match(CUR) || [''])[0].toUpperCase(); let num = '';
    const rest = l.slice((km.index || 0) + km[0].length); const same = rest.match(/(?:RM|MYR|USD|SGD|GBP|EUR|Rp|[$£€¥₹])?\s?\d{1,3}(?:,\d{3})*\.\d{2}|(?:RM|MYR|USD|SGD|GBP|EUR|Rp|[$£€¥₹])\s?\d[\d,]*/i);
    if (same) { num = (same[0].match(/\d[\d,]*(?:\.\d+)?/) || [''])[0]; const c2 = (same[0].match(CUR) || [''])[0]; if (c2) cur = c2.toUpperCase(); }
    else for (let k = 1; k <= 2 && i + k < lines.length && !num; k++) { const m = lines[i + k].match(ONLY); if (m) { num = m[1]; const c2 = (lines[i + k].match(CUR) || [''])[0]; if (c2) cur = c2.toUpperCase(); } }
    if (num && !isNaN(numOf(num)) && numOf(num) > 0 && !totals.some((t) => t.n === numOf(num))) totals.push({ cur: cur || docCur, num, n: numOf(num) });
  });
  totals.slice(0, 2).forEach((t, i) => out.push({ label: i === 0 ? 'Total' : 'Amount', value: (t.cur ? t.cur + ' ' : '') + t.num }));
  const raw = text.match(/(?:RM|MYR|USD|US\$|SGD|S\$|GBP|EUR|JPY|INR|CNY|RMB|AUD|CAD|NZD|IDR|THB|PHP|VND|KRW|SAR|AED|HKD|Rp|[$£€¥₹₩฿₫₱])\s?\d[\d.,]*|\d[\d.,]*\s?(?:RM|MYR|USD|US\$|SGD|S\$|GBP|EUR|JPY|INR|CNY|RMB|AUD|CAD|NZD|IDR|THB|PHP|VND|KRW|SAR|AED|HKD)\b/gi) || [];
  const hasDec = raw.some((x) => /\.\d{2}\b/.test(x)) || totals.length > 0;
  const money = raw.filter((x) => { const bare = !/[.,]\d/.test(x); const sym = /^(?:[$£€¥₹₩฿₫₱])/.test(x); if (hasDec && bare && sym) return false; const n = numOf(x); return !totals.some((t) => t.n === n); });
  Array.from(new Set(money.map((x) => x.replace(/\s+/g, ' ').replace(/[.,]$/, '')))).slice(0, totals.length ? 4 : 6).forEach((m) => out.push({ label: 'Amount', value: m }));
  const mail = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []; Array.from(new Set(mail)).slice(0, 3).forEach((m) => out.push({ label: 'Email', value: m }));
  const tel = text.match(/\+\d{1,3}[\s-]?\(?\d{1,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b|(?:\+?60|0)1\d[-\s]?\d{3,4}[-\s]?\d{4}\b|\b0[3-9][-\s]?\d{3,4}[-\s]?\d{4}\b/g) || []; Array.from(new Set(tel.map((x) => x.trim()))).slice(0, 3).forEach((m) => out.push({ label: 'Phone', value: m }));
  out.push({ label: 'Words', value: String(text.split(/\s+/).filter(Boolean).length) });
  return out;
}

export type Diff = { same: number; onlyA: string[]; onlyB: string[]; pct: number };
/** Compares the words of two papers line by line. */
export function diffText(a: string, b: string): Diff {
  const la = a.split(/\r?\n/).map((l) => l.trim()).filter(Boolean), lb = b.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sb = new Set(lb.map(norm)), sa = new Set(la.map(norm));
  const onlyA = la.filter((l) => !sb.has(norm(l))), onlyB = lb.filter((l) => !sa.has(norm(l)));
  const same = la.length - onlyA.length; const tot = la.length + lb.length - same;
  return { same, onlyA, onlyB, pct: tot ? Math.round((same / tot) * 100) : 0 };
}

// ---- Tables ----
export type Box = { text: string; left: number; top: number; width: number; height: number };
/** The words on a photo with their place on the page, read on the phone. Returns null when it cannot (web, or the reader is missing). */
export async function scanBoxes(uri: string, script = 'Latin'): Promise<Box[] | null> {
  if (Platform.OS === 'web') return null;
  try {
    const M: any = await import('@react-native-ml-kit/text-recognition'); const r = await (M.default || M).recognize(uri, script === 'auto' || script === 'hand' ? 'Latin' : script); const out: Box[] = [];
    (r.blocks || []).forEach((bl: any) => (bl.lines || []).forEach((ln: any) => (ln.elements && ln.elements.length ? ln.elements : [ln]).forEach((el: any) => { const f = el.frame; if (f && el.text) out.push({ text: String(el.text), left: f.left, top: f.top, width: f.width, height: f.height }); })));
    return out;
  } catch (e) { return null; }
}
/** Lays the words out in rows and columns by where they sit on the page. It is a best guess, so the person must check it. */
export function tableFrom(boxes: Box[]): string[][] | null {
  if (boxes.length < 6) return null;
  const hs = boxes.map((b) => b.height).sort((a, b) => a - b); const mh = hs[Math.floor(hs.length / 2)] || 10;
  const sorted = [...boxes].sort((a, b) => a.top + a.height / 2 - (b.top + b.height / 2));
  const rows: Box[][] = [];
  sorted.forEach((b) => { const cy = b.top + b.height / 2; const r = rows.find((x) => Math.abs(x.reduce((s, y) => s + y.top + y.height / 2, 0) / x.length - cy) < mh * 0.6); if (r) r.push(b); else rows.push([b]); });
  const cells = rows.map((r) => { const s = [...r].sort((a, b) => a.left - b.left); const out: { t: string; left: number }[] = [];
    s.forEach((b, i) => { const prev = s[i - 1]; if (prev && b.left - (prev.left + prev.width) < mh * 1.4) out[out.length - 1].t += ' ' + b.text; else out.push({ t: b.text, left: b.left }); }); return out; });
  const multi = cells.filter((c) => c.length >= 2); if (multi.length < 2 || multi.length < cells.length * 0.4) return null;
  const lefts = cells.flat().map((c) => c.left).sort((a, b) => a - b); const anchors: number[] = [];
  lefts.forEach((l) => { const a = anchors[anchors.length - 1]; if (a == null || l - a > mh * 2.5) anchors.push(l); });
  if (anchors.length < 2 || anchors.length > 12) return null;
  const col = (l: number) => { let k = 0, d = 1e9; anchors.forEach((a, i) => { const dd = Math.abs(a - l); if (dd < d) { d = dd; k = i; } }); return k; };
  return cells.map((r) => { const row = anchors.map(() => ''); r.forEach((c) => { const k = col(c.left); row[k] = row[k] ? row[k] + ' ' + c.t : c.t; }); return row; });
}
export const toCsv = (rows: string[][]) => rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\n');

/** Which words on a picture look private: numbers, e-mail addresses, web links and long codes. A guess, so the person chooses in the end. */
export function sensitiveBoxes(boxes: Box[]): number[] {
  const hit = boxes.map((b) => { const t = b.text; const digits = (t.match(/\d/g) || []).length; const letters = (t.match(/[A-Za-z]/g) || []).length;
    return digits >= 4 || /@/.test(t) || /^(https?:|www\.)/i.test(t) || (t.length >= 8 && digits >= 2 && letters >= 2); });
  const out = new Set<number>(); boxes.forEach((b, i) => { if (hit[i]) out.add(i); });
  // numbers are often split in parts, so a small number next to a private one on the same line is hidden too
  boxes.forEach((b, i) => { if (hit[i] || !/\d/.test(b.text)) return; const cy = b.top + b.height / 2;
    const near = boxes.some((o, j) => j !== i && hit[j] && Math.abs(o.top + o.height / 2 - cy) < b.height * 0.6 && (Math.abs(o.left - (b.left + b.width)) < b.height * 1.6 || Math.abs(b.left - (o.left + o.width)) < b.height * 1.6)); if (near) out.add(i); });
  return Array.from(out).sort((a, b) => a - b);
}
