// "Log many at once": one message such as "lunch 12, petrol 10, 3 glasses of water, slept 7 hours" becomes several entries.
// Written rules only, on the phone. Nothing is saved from here: the person checks the list first.
import { cu, curCode } from './region';
import { modOn } from './hidden';

export type Item = { k: 'spend'; name: string; amt: number; cat: string; ydy: boolean } | { k: 'inc'; name: string; amt: number } | { k: 'cups'; n: number } | { k: 'sleep'; h: number }
  | { k: 'steps'; n: number } | { k: 'mood'; v: number } | { k: 'task'; name: string; tmr: boolean };
export type Many = { items: Item[]; unread: string[]; parts: number };
export const CATS = ['Food', 'Petrol', 'Bills', 'Shopping', 'Health', 'Other'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const WORDS: Record<string, string> = { satu: '1', se: '1', dua: '2', tiga: '3', empat: '4', lima: '5', enam: '6', tujuh: '7', lapan: '8', sembilan: '9', sepuluh: '10', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
const digits = (s: string) => s.replace(/\bsegelas\b/g, '1 gelas').replace(/\bseringgit\b/g, '1 ringgit').replace(/\b(a|an) (glass|cup)\b/g, '1 $2').replace(/\b[a-z]+\b/g, (w) => (w !== 'se' && WORDS[w]) || w);
const catOf = (t: string) => (/\b(makan|food|lunch|dinner|breakfast|sarapan|brunch|supper|minum|kopi|coffee|nasi|mee|mi|teh|tea|roti|burger|ayam|snack|milo|jus|juice|kfc|mcd|mamak)\b/.test(t) ? 'Food'
  : /\b(petrol|minyak|fuel|parking|tol|toll|grab|bas|bus|lrt|mrt|taxi|teksi|tng)\b/.test(t) ? 'Petrol' : /\b(bil|bill|elektrik|electricity|air|internet|wifi|phone|telco|topup|top up|reload|sewa|rent|insurance|insurans)\b/.test(t) ? 'Bills'
  : /\b(shop|shopping|shopee|lazada|baju|kasut|seluar|shirt|shoes|clothes|barang|groceries)\b/.test(t) ? 'Shopping' : /\b(klinik|clinic|ubat|medicine|farmasi|pharmacy|doktor|doctor|dentist|gigi|hospital)\b/.test(t) ? 'Health' : 'Other');
const NOT_MONEY = /\b(\d+(?:\.\d+)?\s*(?:km|kg|g|ml|l|cm|minit|minutes?|mins?|hari|days?|am|pm|pagi|petang|malam|bpm|kali|times|orang|people)\b|\d{1,2}:\d{2}|\d+\s*%|transfer|pindah|hutang|pinjam\w*|lend|lent|borrow\w*|loan|debt|langgan\w*|subscri\w*|odo\w*|mileage|milage|nadi|pulse|tekanan|bp|sasaran|goal|bajet|budget)\b/;
const ASKS = /\?|\b(berapa|how|what|when|where|why|who|which|apa|bila|mana|kenapa|siapa|macam mana|boleh ke|can i|should)\b/;

function one(raw: string): Item | null {
  const o = raw.trim().replace(/\s+/g, ' ').replace(/[.!]+$/, ''); if (!o || o.length > 90) return null; const t = digits(o.toLowerCase());
  const tk = /^(?:please |tolong )?(?:(?:add|tambah|new)\s+)?(?:a )?(?:task|tugasan|to-?do|ingatkan(?: saya| aku)?(?: untuk)?|remind me(?: to)?)\b[:\s]+(.{2,})$/i.exec(o);
  if (tk) { const tmr = /\b(esok|tomorrow|tmr)\b/i.test(tk[1]); const n = tk[1].replace(/\b(esok|tomorrow|tmr)\b/gi, ' ').replace(/\s+/g, ' ').trim(); return n && modOn('planner') ? { k: 'task', name: cap(n), tmr } : null; }
  const nums = t.replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/g) || []; const n = nums.length ? parseFloat(nums[0]!) : 0; const hb = modOn('habit');
  if (/\b(mood|perasaan|feeling|feel|rasa)\b/.test(t) && !nums.length) {
    const v = /\b(awful|teruk|terrible|bad)\b/.test(t) ? 1 : /\b(low|sedih|sad|rendah|down|penat|tired)\b/.test(t) ? 2 : /\b(great|hebat|excellent|best|terbaik)\b/.test(t) ? 5 : /\b(good|baik|happy|gembira|seronok|bagus)\b/.test(t) ? 4 : /\b(okay|ok|biasa|fine)\b/.test(t) ? 3 : 0;
    return v && hb && !/\b(tak|tidak|kurang|not)\b/.test(t) ? { k: 'mood', v } : null;
  }
  if (nums.length === 1 && n > 0) {
    if (/\b(tidur|tido|sleep|slept)\b/.test(t)) { const h = n + (/\b(setengah|half)\b/.test(t) ? 0.5 : 0); return hb && h <= 16 && !/\d\s*(am|pm|pagi|petang|malam|minit|min)/.test(t) ? { k: 'sleep', h } : null; }
    if (/\b(langkah|steps?)\b/.test(t)) return hb && n <= 100000 ? { k: 'steps', n: Math.round(n) } : null;
    if (/\d\s*(gelas|glass(es)?|cawan|cups?)\b/.test(t) && !/\b(kopi|coffee|teh|tea|milo|jus|juice|rm|ringgit)\b/.test(t)) return hb && n <= 20 ? { k: 'cups', n: Math.round(n) } : null;
  }
  if (nums.length !== 1 || !(n > 0) || n >= 100000 || NOT_MONEY.test(t) || !modOn('finance')) return null;
  // "buy 2 eggs" and "2 roti canai" are a count, not a price.
  if (!/\b(rm|ringgit)\b|rm\d/.test(t) && (/\b(beli|buy|bought)\s+\d+\s+(?!for|untuk|on\b)[a-z]/.test(t) || (n < 10 && /^\d+\s+(?!for|untuk|on\b)[a-z]/.test(t)))) return null;
  const inc = /\b(gaji|salary|bonus|overtime|ot|claim|tuntutan|elaun|allowance)\b/.exec(t);
  if (inc && !/\b(bayar|paid|beli|bought)\b/.test(t)) return { k: 'inc', amt: n, name: ({ gaji: 'Salary', salary: 'Salary', bonus: 'Bonus', overtime: 'Overtime', ot: 'Overtime', claim: 'Claim', tuntutan: 'Claim' } as any)[inc[1]] || 'Allowance' };
  const sym = cu().trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const cat = catOf(t);
  const nm = o.replace(new RegExp('(?:rm|' + sym + '|' + curCode() + ')\\s*(?=\\d)', 'gi'), ' ').replace(/\d[\d,]*(?:\.\d+)?\s*(?:ringgit|rm\b)?/gi, ' ')
    .replace(new RegExp('\\b(' + Object.keys(WORDS).join('|') + ')\\s+ringgit\\b', 'gi'), ' ').replace(/\b(saya|aku|i|dah|tadi|hari ini|harini|hari ni|today|yesterday|semalam|spent|spend|paid|pay|bayar|beli|bought|buy|belanja|habis|untuk|for|on|harga|ringgit|just|the)\b/gi, ' ').replace(/[^\p{L}\p{N}'&\/ -]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (nm.split(' ').length > 6) return null; if (!nm && !/\b(spent|spend|paid|bayar|beli|belanja|bought|rm|ringgit)\b/.test(t)) return null;
  return { k: 'spend', amt: Math.round(n * 100) / 100, name: cap(nm || (cat === 'Other' ? 'Spending' : cat)), cat, ydy: /\b(semalam|yesterday)\b/.test(t) };
}

export function parseMany(text: string): Many {
  const first = String(text || '').replace(/\r/g, '').split(/[\n;]+|,(?!\d{3}\b)|\.\s+|\s\+\s|\s&\s|\b(?:lepas tu|lepas itu|kemudian|pastu|then|dan|and)\b/i).map((x) => x.trim()).filter(Boolean);
  // Spoken words have no commas: "makan 12 minyak 10 tidur 7 jam" is cut after each number and its unit.
  const parts = first.flatMap((p) => ((digits(p.toLowerCase()).match(/\d+(?:\.\d+)?/g) || []).length > 1 && /^[a-z]/i.test(p) && !/^(rm|\d)/i.test(p)
    ? p.replace(/(\d+(?:\.\d+)?(?:\s*(?:gelas|glass(?:es)?(?: of water)?|cawan|cups?|jam|hours?|hrs?|langkah|steps?|ringgit|rm)\b)?)\s+(?=[a-z])(?!(?:gelas|glass(?:es)?|cawan|cups?|jam|hours?|hrs?|langkah|steps?|ringgit|rm|minit|minutes?|mins?|km|kg|am|pm|pagi|petang|malam|setengah|half|of|for|untuk|on)\b)/gi, '$1\n').split('\n') : [p]));
  const items: Item[] = []; const unread: string[] = []; let hold = '';
  for (const p of parts) {
    const has = /\d/.test(digits(p.toLowerCase())); let it = one(p);
    // "nasi and ayam 12" is one meal, not two entries.
    if (!it && !has && !hold) { hold = p; continue; }
    if (hold) { const j = it && it.k === 'spend' ? one(hold + ' ' + p) : null; if (j && j.k === 'spend') { it = { ...j, name: cap(hold + ' & ' + (it as any).name.toLowerCase()) }; } else unread.push(hold); hold = ''; if (!it && !has) { hold = p; continue; } }
    if (it) items.push(it); else unread.push(p);
  }
  if (hold) unread.push(hold);
  const out: Item[] = []; // water and steps are added together, sleep and mood keep the last one said
  items.forEach((x) => { const y: any = x.k === 'spend' || x.k === 'inc' || x.k === 'task' ? null : out.find((z) => z.k === x.k); if (!y) out.push({ ...x } as Item); else if (x.k === 'cups' || x.k === 'steps') y.n += x.n; else Object.assign(y, x); });
  return { items: out, unread, parts: parts.length };
}
/** Typed straight into the chat, without the card: only when every part is clear, so a normal question is never taken for a list. */
export const surelyMany = (text: string, m: Many) => m.items.length >= 2 && !m.unread.length && !ASKS.test(text.toLowerCase());
