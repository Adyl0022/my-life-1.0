import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { getItem, setItem } from './store';
import { tidy } from './points';
import { rank, cut, type Src } from './wikiRead';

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
// Wikipedia turns away apps that do not say who they are (403), so every request carries the app's name and website.
const UA = 'MyLifeApp/1.0 (https://mylife1app.com)'; const HD = { 'User-Agent': UA, 'Api-User-Agent': UA };
// Why the last look-up gave nothing: 'none' no page fits, 'net' no answer at all, or the number Wikipedia sent back.
let WHY = ''; export const wikiWhy = () => WHY;
/** The person asked for a name, a date, a place or a number: something a small AI must not guess. */
export const factQ = (q: string) => /\b(siapa|siapakah|who|whos|when|bila|bilakah|where|which|berapa|berapakah|how many|how much|how old|how tall|capital|ibu negara|di mana)\b/.test(low(q));
/** The whole article as plain text with its headings, for a summary in points. */
export async function wikiFull(title: string, lang: 'en' | 'ms'): Promise<string> {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch('https://' + lang + '.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1' + (Platform.OS === 'web' ? '&origin=*' : '') + '&prop=extracts&explaintext=1&exsectionformat=wiki&titles=' + encodeURIComponent(title), { signal: c.signal, headers: HD });
    if (!r.ok) return ''; const d: any = await r.json(); return (d && d.query && d.query.pages && d.query.pages[0] && d.query.pages[0].extract) || '';
  } catch (e) { return ''; } finally { clearTimeout(t); }
}
async function search(q: string, lang: 'en' | 'ms'): Promise<Page[]> {
  const o: Record<string, string> = { action: 'query', format: 'json', formatversion: '2', redirects: '1', ...(Platform.OS === 'web' ? { origin: '*' } : {}), prop: 'extracts|info|pageprops', ppprop: 'disambiguation', inprop: 'url', explaintext: '1', exintro: '1', exlimit: 'max', generator: 'search', gsrsearch: q, gsrlimit: '5' };
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch('https://' + lang + '.wikipedia.org/w/api.php?' + Object.keys(o).map((k) => k + '=' + encodeURIComponent(o[k])).join('&'), { signal: c.signal, headers: HD });
    if (!r.ok) throw new Error('http ' + r.status);
    const d: any = await r.json(); return (d && d.query && d.query.pages) || [];
  } finally { clearTimeout(t); }
}
/** The pages that fit the question, best first, each cut down to the paragraphs that fit. Empty means nothing fits or Wikipedia could not be reached; wikiWhy() tells which.
 *  en: English search words worked out by the AI on the phone. They go first, then the person's own words. */
export async function wikiPages(q: string, lang: string, en = '', max = 1600): Promise<Src[]> {
  WHY = 'none'; let bad = ''; const own = keyWords(q).join(' ');
  const tries: ['en' | 'ms', string][] = [...(en ? [['en', en]] : []), ...(lang === 'ms' ? [['ms', own]] : []), ['en', own]] as any;
  for (const [l, w] of tries) {
    for (let go = 0; go < 2; go++) {
      try {
        const found = rank((await search(w, l)).filter((p) => p.title && p.extract && p.extract.trim().length > 40 && !(p.pageprops && p.pageprops.disambiguation !== undefined)).sort((a, b) => (a.index || 9) - (b.index || 9))
          .map((p) => ({ title: p.title!, url: p.fullurl || 'https://' + l + '.wikipedia.org/wiki/' + encodeURIComponent(p.title!.replace(/ /g, '_')), text: p.extract!, lang: l })), w).slice(0, 2);
        if (!found.length) break;
        const full = await wikiFull(found[0].title, l); // the answer is often further down than the introduction
        WHY = ''; return found.map((s, i) => ({ ...s, text: cut(tidyAll(i || !full ? s.text : full), w + ' ' + q, i ? 600 : max) }));
      } catch (e: any) { const m = /^http (\d+)/.exec(String((e && e.message) || '')); bad = m ? m[1] : 'net'; if (go || (m && m[1] === '403')) break; await new Promise((r) => setTimeout(r, 700)); } // one more try: a phone often drops the first call
    }
  }
  if (bad) WHY = bad; return [];
}
const tidyAll = (t: string) => t.split('\n').map((x) => tidy(x)).join('\n');
