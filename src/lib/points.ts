// Turns a long answer into short points. No AI is used: the most telling sentences are picked out word for word, so nothing is made up.
const low = (t: string) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const STOP = new Set(('the a an of in on at is are was were be been being do does did has have had can could will would may might must shall should who whom whose what when where which why how many much and or but nor so if then than as to for from by with without into onto over under about after before between during through it its this that these those there their them they he she his her him we our you your i not no also more most other some such only own same very just because while both each few all any one two first new used use known called including include often usually however although '
  + 'yang di ke dari dan atau ini itu ialah adalah pada untuk dengan oleh dalam sebagai juga telah sudah akan boleh tidak bukan lebih paling satu dua mereka ia dia kami kita ada secara kepada antara apabila jika bagi seperti serta para lain iaitu').split(' '));
const words = (t: string) => (low(t).match(/[a-z0-9\u00c0-\uffff]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 5 ? w.replace(/(ies|es|s|ing|ed)$/, '') : w));
const SHORT = /(?:^|\s|\()(?:[A-Z]|Dr|Mr|Mrs|Ms|St|No|vs|etc|c|ca|e\.g|i\.e|Jr|Sr|Inc|Ltd|Prof|Hj|Bhd|Sdn)\.$/;
export function sentences(t: string): string[] {
  const out: string[] = []; let cur = '';
  for (const p of t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["')\]]?)\s+(?=["'(]?[A-Z0-9\u00c0-\u024f])/)) { cur = cur ? cur + ' ' + p : p; if (SHORT.test(cur)) continue; out.push(cur); cur = ''; }
  if (cur) out.push(cur); return out;
}
const END = /^(see also|references?|notes?|external links|further reading|bibliography|sources|citations|footnotes|gallery|works cited|lihat juga|rujukan|nota|pautan luar|bacaan lanjut|sumber|galeri|bibliografi|catatan)\b/i;
const LEAN = /^(this|these|those|it|its|he|she|his|her|they|their|such|however|but|and|or|also|then|thus|therefore|moreover|furthermore|as a result|for example|for instance|another|other|here|there|ini|itu|ia|beliau|mereka|namun|tetapi|selain|oleh itu|justeru|contohnya|dan|manakala)\b/i;
export const tidy = (s: string) => s.replace(/\s*\((?=[^)]*(?:[/ˈˌːɪəʊæθðŋ]|pronounced|listen|disebut|IPA))[^)]*\)/g, '').replace(/\(\s*[;,]?\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();

export type Point = { h: string; t: string };
/** The best few sentences in the order they were written. `h` is the heading they came from, if the text has headings like "== History ==". */
export function points(text: string, title = '', max = 6): Point[] {
  const all: { h: string; t: string; w: string[]; i: number; first: boolean }[] = []; let h = '';
  for (const ln of String(text).split(/\n+/)) {
    const m = /^\s*(={2,6})\s*(.+?)\s*\1\s*$/.exec(ln); if (m) { if (m[1].length === 2) { if (END.test(m[2])) break; h = m[2]; } continue; }
    sentences(ln).forEach((s, k) => { const t = tidy(s); if (t.length >= 35 && t.length <= 300 && /[.!?]["')\]]?$/.test(t) && !/[{}|]|\\\w/.test(t)) all.push({ h, t, w: [...new Set(words(t))], i: all.length, first: k === 0 }); });
  }
  if (!all.length) return [];
  const f: Record<string, number> = {}; all.forEach((s) => s.w.forEach((w) => { f[w] = (f[w] || 0) + 1; })); const top = Math.max(...Object.values(f), 1); const tw = new Set(words(title));
  const base = all.map((s) => {
    let v = s.w.reduce((a, w) => a + f[w] / top, 0) / Math.sqrt(s.w.length + 4);
    if (s.w.some((w) => tw.has(w))) v += 0.18; if (s.i === 0) v += 9; else if (!s.h) v += 0.3; if (s.first) v += 0.2; if (/\d/.test(s.t)) v += 0.1;
    if (LEAN.test(s.t) && s.i) v -= 0.55; if (s.t.length > 210) v -= 0.25; return v;
  });
  const got: number[] = [];
  while (got.length < max) {
    let bi = -1, bv = -1e9;
    all.forEach((s, i) => {
      if (got.includes(i)) return; let same = 0; got.forEach((g) => { const o = all[g]; const n = s.w.filter((w) => o.w.includes(w)).length; same = Math.max(same, n / Math.max(1, Math.min(s.w.length, o.w.length))); });
      if (same > 0.7) return; const v = base[i] - same * 0.7 - (s.h ? got.filter((g) => all[g].h === s.h).length * 0.4 : got.filter((g) => !all[g].h).length * 0.12); if (v > bv) { bv = v; bi = i; }
    });
    if (bi < 0) break; got.push(bi);
  }
  return got.sort((a, b) => a - b).map((i) => ({ h: all[i].h, t: all[i].t }));
}
export const pointsText = (l: Point[]) => l.map((p, i) => '• ' + (p.h && !(i && l[i - 1].h === p.h) ? '**' + p.h + ':** ' : '') + p.t).join('\n');
/** Long enough to be worth it, and not already a list. */
export const worthPoints = (t: string) => t.length >= 220 && sentences(t).length >= 3 && !/^\s*([-*•]|\d+[.)])\s+/m.test(t);
/** The answer without the note about AI at the end. */
export const bodyOf = (t: string) => t.replace(/\n\n\((An AI answer|Online AI answer|Jawapan AI|Ada dalam bahasa)[\s\S]*$/, '').replace(/\*\*/g, '').trim();
