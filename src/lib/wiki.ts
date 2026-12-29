import { useEffect, useState } from 'react';
import { getItem, setItem } from './store';
import { tidy } from './points';

// Wikipedia answers for general questions the Assistant has no written answer for. It is off until the person says yes.
// Only the search words of the question are sent, straight to Wikipedia. Questions about the person's own data are never sent.
const KEY = 'ml_wiki';
let ST: '' | 'on' | 'off' = '';
const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => { try { f(); } catch (e) { } });
getItem<any>(KEY, '').then((v) => { ST = v === 'on' || v === 'off' ? v : ''; tell(); });
export const wikiState = () => ST;
export function setWiki(v: boolean) { ST = v ? 'on' : 'off'; setItem(KEY, ST); tell(); }
export function useWiki(): [boolean, (v: boolean) => void] {
  const [, n] = useState(0);
  useEffect(() => { const f = () => n((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return [ST === 'on', setWiki];
}

const low = (t: string) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const STOP = new Set(('a an the of in on at is are was were be been do does did can could will would should who whom what when where which why how much many tall old big far long and or to for from by with it its this that there please tell about explain describe meaning mean means define definition current currently now today latest '
  + 'siapa siapakah apa apakah bila bilakah mana manakah berapa berapakah kenapa mengapa bagaimana macam camne maksud erti makna definisi terangkan jelaskan ceritakan tentang pasal mengenai yang di ke dari dan atau ini itu ni tu ialah adalah tolong boleh sekarang semasa kini nama tinggi umur besar jauh').split(' '));
export const keyWords = (t: string) => [...new Set((low(t).match(/[a-z0-9\u00c0-\uffff]+/g) || []).filter((w) => w.length > 1 && !STOP.has(w)))];
const stem = (w: string) => (w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w);
const hits = (text: string, q: string[]) => { const t = low(text); return q.filter((w) => t.includes(stem(w))).length; };

/** A general question about the world. Anything personal, a price, news, weather, advice, sums or a long text stays out. */
export function wikiFits(q: string): boolean {
  const t = low(q).trim(); const k = keyWords(t);
  if (!k.length || k.length > 8 || t.length > 140) return false;
  if (/\b(saya|aku|sy|kita|kami|awak|kau|kamu|my|mine|me|i|im|we|our|us|you|your)\b/.test(t)) return false;
  if (/@|https?:|\d{5,}/.test(t)) return false;
  // It must be asked like a question, so a note such as "Ahmad owes 50" is never sent anywhere.
  if (!/\?\s*$|\b(what|whats|who|when|where|which|why|how|define|explain|meaning|history|capital|apa|apakah|siapa|siapakah|bila|bilakah|mana|kenapa|mengapa|bagaimana|maksud|definisi|sejarah|ibu negara|terangkan|jelaskan|ceritakan|tell me about)\b/.test(t) || /\b(rm|usd|\$)\s*\d/.test(t)) return false;
  if (/\b(harga|price|prices|cost|berita|news|cuaca|weather|skor|score|keputusan|jadual|resepi|recipe|kira|calculate|tulis|write|buat|make|create|terjemah|translate|cara|how to|patut|should|petua|tips?|cadang\w*|suggest\w*|recommend\w*)\b/.test(t)) return false;
  return true;
}

type Page = { index?: number; title?: string; extract?: string; fullurl?: string; pageprops?: { disambiguation?: string } };
export type WikiAnswer = { text: string; title: string; url: string; lang: 'en' | 'ms' };
const sentences = (t: string) => t.replace(/\s+/g, ' ').match(/[^.!?]+(?:[.!?](?!\s+[A-Z"']|$)[^.!?]*)*[.!?]*\s*/g) || [t];

/** Picks the page that is really about the question, or null. A page about something else is worse than no answer. */
export function pick(pages: Page[], q: string, lang: 'en' | 'ms'): WikiAnswer | null {
  const k = keyWords(q); if (!k.length) return null;
  const l = (pages || []).filter((p) => p.title && p.extract && p.extract.trim().length > 40 && !(p.pageprops && p.pageprops.disambiguation !== undefined))
    .map((p) => { const inT = hits(p.title!, k), tw = keyWords(p.title!).length || 1; return { p, inT, all: hits(p.title + ' ' + p.extract, k), s: inT * 2 + Math.min(1, inT / tw) * 2 - (p.index || 5) * 0.4 }; })
    .filter((x) => x.inT > 0 && x.all >= Math.max(1, Math.ceil(k.length * 0.6))).sort((a, b) => b.s - a.s);
  if (!l.length) return null;
  const best = l[0].p; let out = '';
  for (const s of sentences(tidy(best.extract!))) { if (out && (out + s).length > 460) break; out += s; if (out.length > 260) break; }
  // "Who is the prime minister?": the sentence that names the person now matters more than the ones about the post itself.
  if (/\b(siapa|siapakah|who|whos)\b/.test(low(q))) { const now = sentences(tidy(best.extract!)).find((s) => /\b(current|currently|incumbent|sekarang|ketika ini|penyandang|kini|semasa)\b/i.test(s) && s.length < 400); if (now && !out.includes(now.trim())) out = (sentences(tidy(best.extract!))[0].trim() + ' ' + now.trim()); }
  out = out.trim(); if (out.length > 620) out = out.slice(0, 620).replace(/\s+\S*$/, '') + '…';
  return { text: out, title: best.title!, url: best.fullurl || 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(best.title!.replace(/ /g, '_')), lang };
}

/** The whole article as plain text with its headings, for a summary in points. */
export async function wikiFull(title: string, lang: 'en' | 'ms'): Promise<string> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch('https://' + lang + '.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&origin=*&prop=extracts&explaintext=1&exsectionformat=wiki&titles=' + encodeURIComponent(title), { signal: c.signal, headers: { 'Api-User-Agent': 'MyLife/1.0 (https://mylife1app.com)' } });
    if (!r.ok) return ''; const d: any = await r.json(); return (d && d.query && d.query.pages && d.query.pages[0] && d.query.pages[0].extract) || '';
  } catch (e) { return ''; } finally { clearTimeout(t); }
}
async function search(q: string, lang: 'en' | 'ms'): Promise<Page[]> {
  const o: Record<string, string> = { action: 'query', format: 'json', formatversion: '2', redirects: '1', origin: '*', prop: 'extracts|info|pageprops', ppprop: 'disambiguation', inprop: 'url', explaintext: '1', exintro: '1', exlimit: 'max', generator: 'search', gsrsearch: keyWords(q).join(' '), gsrlimit: '5' };
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch('https://' + lang + '.wikipedia.org/w/api.php?' + Object.keys(o).map((k) => k + '=' + encodeURIComponent(o[k])).join('&'), { signal: c.signal, headers: { 'Api-User-Agent': 'MyLife/1.0 (https://mylife1app.com)' } });
    if (!r.ok) return [];
    const d: any = await r.json(); return (d && d.query && d.query.pages) || [];
  } finally { clearTimeout(t); }
}
/** Looks the question up. null means Wikipedia has no fitting page or there is no internet, so the AI may try. */
export async function wikiAsk(q: string, lang: string): Promise<WikiAnswer | null> {
  for (const l of (lang === 'ms' ? ['ms', 'en'] : ['en']) as ('en' | 'ms')[]) { try { const a = pick(await search(q, l), q, l); if (a) return a; } catch (e) { return null; } }
  return null;
}
