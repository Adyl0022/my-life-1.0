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
