import { Platform } from 'react-native';
import { scanPhoto, guessType, readText, validDate, ymd, typeOf } from './documents';
import { catKeyOf, findCat, type Cat } from './docCats';
import type { Doc } from './documents';

// AI Studio, part 1. Everything here runs on the phone with plain rules. Nothing is sent anywhere.
// The words come from the phone's own reader (Google ML Kit), and every suggestion waits for the person to confirm it.

export type PageText = { text: string; state: 'ok' | 'little' | 'none' | 'off' };
/** Reads the words on each page, one page at a time, so the screen never freezes. `stop()` lets the person cancel between pages. */
export async function readPages(uris: string[], onPage: (i: number) => void, stop: () => boolean): Promise<PageText[]> {
  const out: PageText[] = [];
  for (let i = 0; i < uris.length; i++) {
    if (stop()) break;
    onPage(i);
    const t = Platform.OS === 'web' ? null : await scanPhoto(uris[i]);
    if (t == null) out.push({ text: '', state: 'off' });
    else { const n = t.replace(/\s+/g, '').length; out.push({ text: t, state: n === 0 ? 'none' : n < 15 ? 'little' : 'ok' }); }
  }
  return out;
}

export type DateHit = { date: string; label: 'Expiry' | 'Issued' | 'Birth' | 'Date'; line: string };
const MON: Record<string, number> = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, MEI: 5, JUN: 6, JUL: 7, AUG: 8, OGOS: 8, SEP: 9, SEPT: 9, OCT: 10, OKT: 10, NOV: 11, DEC: 12, DIS: 12 };
const mk = (y: number, m: number, d: number) => { if (y < 100) y += 2000; const s = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return validDate(s) ? s : ''; };
const kindOfDate = (before: string): DateHit['label'] => {
  if (/EXP|VALID|TAMAT|SEHINGGA|UNTIL|LUPUT|GOOD THRU|THRU|RENEW|DUE/.test(before)) return 'Expiry';
  if (/ISSUE|DIKELUAR|TARIKH KELUAR|FROM|DARI/.test(before)) return 'Issued';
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
  const r1 = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/g; while ((m = r1.exec(T))) add(mk(+m[3], +m[2], +m[1]), m.index);
  const r2 = /\b(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})\b/g; while ((m = r2.exec(T))) add(mk(+m[1], +m[2], +m[3]), m.index);
  const r3 = /\b(\d{1,2})\s*(JAN|FEB|MAR|APR|MAY|MEI|JUN|JUL|AUG|OGOS|SEPT?|OCT|OKT|NOV|DEC|DIS)[A-Z]*\.?,?\s*(\d{4})\b/g; while ((m = r3.exec(T))) add(mk(+m[3], MON[m[2]], +m[1]), m.index);
  const r4 = /\b(0[1-9]|1[0-2])\s*\/\s*(\d{2})\b/g; while ((m = r4.exec(T))) { const before = T[m.index - 1] || ' ', after = T[m.index + m[0].length] || ' '; if (/[\d\/.\-]/.test(before) || /[\d\/]/.test(after)) continue; const y = 2000 + +m[2]; add(ymd(new Date(y, +m[1], 0)), m.index); }
  return hits;
}

export type Suggest = { catKey: string; why: string; sure: boolean; title: string; number: string; dates: DateHit[]; expiry: string };
/** Suggests a category, a title, a number and an end date from the words. It only suggests; nothing is saved until the person confirms it. */
export function suggestFrom(text: string, cats: Cat[]): Suggest | null {
  const t = text.trim(); if (!t) return null;
  const g = guessType(t); const gk = g ? catKeyOf({ type: g.type } as Doc) : ''; const catKey = gk && cats.some((c) => c.key === gk) ? gk : '';
  const type = g ? g.type : 'other'; const cat = catKey ? findCat(cats, catKey) : null;
  const r = g ? readText(type, t) : null; const dates = datesIn(t);
  const wantsExp = !cat || cat.exp.mode !== 'none';
  const near = dates.filter((d) => d.label === 'Expiry'); const expiry = wantsExp ? (r && r.expiry) || (near.length ? near.map((d) => d.date).sort().pop() || '' : '') : '';
  const nm = r && r.name ? r.name.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, x, y) => x + y.toLowerCase()) : '';
  const title = nm ? (g ? typeOf(type).label + ' · ' + nm : nm) : '';
  return { catKey, sure: !!(g && g.sure && r && r.sure), why: g ? 'Looks like ' + (cat ? cat.name : typeOf(type).label) + (g.sure ? '' : ', but this is only a guess') : '', title, number: (r && r.number) || '', dates, expiry };
}

// ---------------------------------------------------------------------------------------------
// AI Studio, part 2. Still plain rules on the phone: searching the saved words, key details,
// asking a paper a question (it finds and quotes the matching lines), comparing two papers and
// finding a table. None of it is a chat AI, and the screens say so.
// ---------------------------------------------------------------------------------------------
const STOP = new Set(('the and for are was were with that this from have has had you your what when where which who whom how why does did can could will would shall should about into onto than then them they their there here been being its not but any all our out per via of in on at to is it be as by or an a ' +
  'yang dan untuk dengan ini itu dari ada adalah apa bila mana siapa macam mana berapa kah tak tidak pada akan atau juga satu saya aku kita kami awak anda dalam oleh kepada tentang').split(' '));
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
/** Finds the lines of a paper that best match a question. It only quotes what is written, and returns nothing when the words are not there. */
export function askText(text: string, q: string): Passage[] {
  const ts = terms(q); if (!ts.length || !text.trim()) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean); const out: Passage[] = [];
  for (let i = 0; i < lines.length; i++) {
    const win = lines[i] + (lines[i + 1] && lines[i].length < 40 ? ' ' + lines[i + 1] : ''); const low = win.toLowerCase();
    const hits = ts.filter((w) => low.includes(w)).length; if (hits) out.push({ text: win, hits });
  }
  const need = ts.length >= 3 ? 2 : 1;
  return out.filter((p) => p.hits >= need).sort((a, b) => b.hits - a.hits || a.text.length - b.text.length).filter((p, i, arr) => arr.findIndex((x) => x.text === p.text) === i).slice(0, 3);
}

export type Detail = { label: string; value: string };
/** The key details found in a paper by simple rules (dates, amounts, emails, phone numbers). This is not generated writing. */
export function keyDetails(text: string): Detail[] {
  const out: Detail[] = []; if (!text.trim()) return out;
  const seen = new Set<string>();
  datesIn(text).forEach((d) => { const k = d.date + d.label; if (!seen.has(k)) { seen.add(k); out.push({ label: d.label === 'Date' ? 'Date' : d.label + ' date', value: d.date }); } });
  const money = text.match(/(?:RM|MYR|USD|SGD|\$)\s?\d[\d,]*(?:\.\d{1,2})?/gi) || []; Array.from(new Set(money.map((x) => x.replace(/\s+/g, ' ')))).slice(0, 6).forEach((m) => out.push({ label: 'Amount', value: m }));
  const mail = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []; Array.from(new Set(mail)).slice(0, 3).forEach((m) => out.push({ label: 'Email', value: m }));
  const tel = text.match(/(?:\+?60|0)1\d[-\s]?\d{3,4}[-\s]?\d{4}\b|\b0[3-9][-\s]?\d{3,4}[-\s]?\d{4}\b/g) || []; Array.from(new Set(tel.map((x) => x.trim()))).slice(0, 3).forEach((m) => out.push({ label: 'Phone', value: m }));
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
export async function scanBoxes(uri: string): Promise<Box[] | null> {
  if (Platform.OS === 'web') return null;
  try {
    const M: any = await import('@react-native-ml-kit/text-recognition'); const r = await (M.default || M).recognize(uri); const out: Box[] = [];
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
