// Ask Documents: the written answers (rules only, on the phone, nothing sent anywhere). One builder for each kind of question, so
// "summarise" and "explain" are different answers, "find" quotes the places, and a direct question (when, how much, who to call)
// gets a direct answer. Every line is copied from the paper or counted from it, so nothing can be made up.
import { kindByWords, keyDetails, datesIn, summarize, askText, findAll, detectLang } from './docAi';
import { cleanQuery, DOCWORDS, norm } from './askDocs';

type Doc = { name: string; text: string };
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const one = (s: string) => s.replace(/\s+/g, ' ').trim();

const TYPE_EN: Record<string, string> = { idcard: 'an ID card', driving: 'a driving licence', birth: 'a birth or family certificate', visa: 'a visa or permit paper', tax: 'a tax paper', insurance: 'an insurance paper', property: 'a property or home paper', medical: 'a medical paper', employment: 'a work or pay paper', education: 'a study certificate or result', financial: 'a bank or money paper', address: 'a bill or proof of address', legal: 'a legal paper or agreement', warranty: 'a receipt or warranty', members: 'a member card paper' };
const TYPE_MS: Record<string, string> = { idcard: 'kad pengenalan', driving: 'lesen memandu', birth: 'sijil kelahiran atau keluarga', visa: 'dokumen visa atau permit', tax: 'dokumen cukai', insurance: 'dokumen insurans', property: 'dokumen hartanah atau rumah', medical: 'dokumen perubatan', employment: 'dokumen kerja atau gaji', education: 'sijil atau keputusan pelajaran', financial: 'dokumen bank atau wang', address: 'bil atau bukti alamat', legal: 'dokumen undang-undang atau perjanjian', warranty: 'resit atau waranti', members: 'dokumen kad ahli' };
export function typeOf(text: string, ms: boolean): string {
  const k = kindByWords(text); if (!k) return '';
  return (ms ? TYPE_MS : TYPE_EN)[k.key] || '';
}
const LABEL_MS: Record<string, string> = { Total: 'Jumlah', Amount: 'Amaun', 'Expiry date': 'Tarikh tamat', 'Issued date': 'Tarikh dikeluarkan', 'Birth date': 'Tarikh lahir', Date: 'Tarikh', Email: 'Emel', Phone: 'Telefon' };
const lab = (l: string, ms: boolean) => (ms ? LABEL_MS[l] || l : l);
/** The facts that can be found in the words, as short "Label: value" parts (no word count). */
export function facts(text: string, ms: boolean, max = 6): string[] {
  const out: string[] = []; const seen = new Set<string>();
  for (const d of keyDetails(text)) { if (d.label === 'Words') continue; const s = lab(d.label, ms) + ': ' + d.value; if (!seen.has(s)) { seen.add(s); out.push(s); } if (out.length >= max) break; }
  return out;
}
const days = (iso: string) => { const a = new Date(iso + 'T00:00:00'); const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((a.getTime() - t.getTime()) / 86400000); };
/** "Ends in 30 days", "ended 12 days ago", from the first end date in the words. */
export function expiryNote(text: string, ms: boolean): string {
  const e = datesIn(text).find((d) => d.label === 'Expiry'); if (!e) return '';
  const n = days(e.date);
  if (n < 0) return ms ? 'Tarikh tamat ' + e.date + ' sudah lepas ' + -n + ' hari.' : 'The end date ' + e.date + ' passed ' + -n + (n === -1 ? ' day ago.' : ' days ago.');
  if (n === 0) return ms ? 'Tarikh tamat ialah hari ini (' + e.date + ').' : 'The end date is today (' + e.date + ').';
  return ms ? 'Tarikh tamat ' + e.date + ', lagi ' + n + ' hari.' : 'The end date is ' + e.date + ', in ' + n + (n === 1 ? ' day.' : ' days.');
}
const title = (text: string) => { const l = text.split(/\r?\n/).map(one).find((x) => x.length >= 4 && /[A-Za-zÀ-ɏ]{3}/.test(x)); return l ? clip(l, 90) : ''; };
const head = (d: Doc, many: boolean) => (many ? d.name + ':\n' : '');

/** Summary: the few main points, then the facts that matter. */
export function buildSummary(docs: Doc[], ms: boolean): string {
  return docs.map((d) => {
    const ty = typeOf(d.text, ms); const pts = summarize(d.text, 5); const f = facts(d.text, ms, 5); const ex = expiryNote(d.text, ms);
    return head(d, docs.length > 1)
      + (ty ? (ms ? 'Jenis: ' + ty + '.\n' : 'Looks like ' + ty + '.\n') : '')
      + (pts.length ? (ms ? 'Perkara utama:\n' : 'Main points:\n') + pts.map((x) => '• ' + x).join('\n') : clip(one(d.text), 300))
      + (f.length ? '\n\n' + (ms ? 'Fakta penting: ' : 'Key facts: ') + f.join(' · ') : '') + (ex ? '\n' + ex : '');
  }).join('\n\n');
}
/** Explain: a walk through the paper in reading order, in plain steps, then what to watch. Different from the summary on purpose. */
export function buildExplain(docs: Doc[], ms: boolean): string {
  return docs.map((d) => {
    const ty = typeOf(d.text, ms); const t = title(d.text); const lang = detectLang(d.text);
    const sents = d.text.split(/\r?\n/).reduce((a: string[], l) => a.concat(l.match(/.+?(?:[.!?]+(?=\s|$)|$)/g) || [l]), []).map(one).filter((x) => x.length >= 25 && /[A-Za-zÀ-ɏ]{4}/.test(x));
    const walk = sents.filter((x, i) => sents.indexOf(x) === i).slice(0, 5);
    const f = facts(d.text, ms, 4); const ex = expiryNote(d.text, ms);
    const intro = ms
      ? 'Dalam bahasa mudah: ini ialah ' + (ty || 'sebuah dokumen') + (t ? ' bertajuk "' + t + '"' : '') + (lang === 'en' ? ', ditulis dalam bahasa Inggeris' : '') + '.'
      : 'In simple words: this is ' + (ty || 'a document') + (t ? ' titled "' + t + '"' : '') + (lang === 'ms' ? ', written in Malay' : '') + '.';
    return head(d, docs.length > 1) + intro
      + (walk.length ? '\n\n' + (ms ? 'Apa yang dinyatakan, ikut susunan:\n' : 'What it says, in order:\n') + walk.map((x, i) => (i + 1) + '. ' + x).join('\n') : '')
      + (f.length || ex ? '\n\n' + (ms ? 'Perlu diberi perhatian:\n' : 'Worth your attention:\n') + f.map((x) => '• ' + x).join('\n') + (ex ? (f.length ? '\n' : '') + '• ' + ex : '') : '');
  }).join('\n\n');
}
/** The overview shown when someone asks to "find information" without saying what to find. */
export function buildOverview(docs: Doc[], ms: boolean): string {
  const o = docs.map((d) => { const ty = typeOf(d.text, ms); const f = facts(d.text, ms, 4); return (docs.length > 1 ? d.name + ': ' : '') + (ty ? (ms ? 'ini ' + ty : 'this looks like ' + ty) : (ms ? 'dokumen ini' : 'this paper')) + (f.length ? ' · ' + f.join(' · ') : ''); }).join('\n');
  return o + '\n\n' + (ms ? 'Apa yang anda mahu cari? Taip satu perkataan (contoh: "deposit", "tarikh", "nama") atau soalan, dan saya tunjuk tempatnya.' : 'What do you want to find? Type a word (for example "deposit", "date" or "name") or a question, and I will show you where it is.');
}
/** Find: how many times the words appear and the first places, each with its line number. */
export function buildFind(docs: Doc[], q: string, ms: boolean): string {
  const w = cleanQuery(q); if (!w) return buildOverview(docs, ms);
  return docs.map((d) => {
    const f = findAll(d.text, w);
    if (!f.total) return head(d, docs.length > 1) + (ms ? 'Tiada "' + w + '" dalam dokumen ini. Cuba perkataan lain atau ejaan lain.' : 'No "' + w + '" in this paper. Try another word or spelling.');
    return head(d, docs.length > 1) + (ms ? 'Ditemui "' + w + '" ' + f.total + ' kali. Tempat pertama:\n' : 'Found "' + w + '" ' + f.total + (f.total === 1 ? ' time. ' : ' times. ') + 'First places:\n')
      + f.lines.slice(0, 5).map((l) => '• ' + (ms ? 'Baris ' : 'Line ') + l.no + ': ' + clip(one(l.text), 130)).join('\n') + (f.lines.length > 5 ? '\n' + (ms ? '…dan ' : '…and ') + (f.lines.length - 5) + (ms ? ' baris lagi.' : ' more lines.') : '');
  }).join('\n\n');
}

// ---- questions with a direct answer ----
type QT = 'when' | 'money' | 'contact' | 'type' | 'lang' | 'size' | '';
const QWHEN = /\b(when|bila|bilakah|date|dates|tarikh|expiry|expires?|expired|tamat|luput|due|deadline|valid until|sampai bila|berakhir|renew|renewal)\b/;
const QMONEY = /\b(how much|berapa|jumlah|total|amount|price|harga|cost|payment|bayaran|bayar|deposit|rent|sewa|fee|yuran|salary|gaji|balance|baki|rm)\b/;
const QCONTACT = /\b(contact|\w*hubung\w*|phone|telefon|tel|email|emel|call|whatsapp|number to call)\b/;
const QTYPE = /(what (?:kind|type|sort) of|what is this (?:document|paper|file)?|what paper|apa jenis|jenis (?:dokumen|kertas)|dokumen apa|kertas apa|ini apa|ini dokumen apa|document type)/;
const QLANG = /\b(language|bahasa apa|which language|bahasa)\b/;
const QSIZE = /(how many (?:words|lines)|berapa (?:banyak )?(?:perkataan|patah|baris)|word count)/;
export function qtype(q: string): QT {
  const t = norm(q);
  if (QSIZE.test(t)) return 'size'; if (QTYPE.test(t)) return 'type'; if (QLANG.test(t)) return 'lang'; if (QCONTACT.test(t)) return 'contact';
  if (QMONEY.test(t)) return 'money'; if (QWHEN.test(t)) return 'when'; return '';
}
/** A direct answer for questions like "when does it end", "how much is the deposit", "who do I call". Empty when the paper has nothing for it. */
export function buildDirect(docs: Doc[], q: string, ms: boolean): { text: string; refs: { doc: string; snippet: string }[] } | null {
  const k = qtype(q); if (!k) return null;
  const parts: string[] = []; const refs: { doc: string; snippet: string }[] = [];
  for (const d of docs) {
    const lines: string[] = []; const det = keyDetails(d.text);
    if (k === 'when') {
      const ex = expiryNote(d.text, ms); if (ex) lines.push(ex);
      const seen = new Set<string>(); datesIn(d.text).slice(0, 5).forEach((x) => { const s = (ms ? LABEL_MS[x.label === 'Date' ? 'Date' : x.label + ' date'] || x.label : x.label === 'Date' ? 'Date' : x.label + ' date') + ': ' + x.date; if (!seen.has(s)) { seen.add(s); lines.push('• ' + s); } });
    } else if (k === 'money') {
      det.filter((x) => x.label === 'Total' || x.label === 'Amount').slice(0, 5).forEach((x) => lines.push('• ' + lab(x.label, ms) + ': ' + x.value));
    } else if (k === 'contact') {
      det.filter((x) => x.label === 'Phone' || x.label === 'Email').slice(0, 5).forEach((x) => lines.push('• ' + lab(x.label, ms) + ': ' + x.value));
    } else if (k === 'type') {
      const ty = typeOf(d.text, ms); const t = title(d.text); lines.push((ty ? (ms ? 'Ini nampak seperti ' + ty + '.' : 'This looks like ' + ty + '.') : (ms ? 'Saya tidak pasti jenisnya.' : 'I am not sure what kind it is.')) + (t ? (ms ? ' Baris pertama: "' : ' First line: "') + t + '".' : ''));
    } else if (k === 'lang') {
      const l = detectLang(d.text); const n: Record<string, [string, string]> = { en: ['English', 'Inggeris'], ms: ['Malay', 'Melayu'], zh: ['Chinese', 'Cina'], ja: ['Japanese', 'Jepun'], ko: ['Korean', 'Korea'], ar: ['Arabic', 'Arab'], hi: ['Hindi', 'Hindi'], th: ['Thai', 'Thai'], ru: ['Russian', 'Rusia'] };
      lines.push(ms ? 'Bahasa dokumen: ' + (n[l] ? n[l][1] : l) + '.' : 'Language: ' + (n[l] ? n[l][0] : l) + '.');
    } else if (k === 'size') {
      const w = d.text.split(/\s+/).filter(Boolean).length; const ln = d.text.split(/\r?\n/).filter((x) => x.trim()).length;
      lines.push(ms ? w + ' perkataan, ' + ln + ' baris.' : w + ' words, ' + ln + ' lines.');
    }
    if (lines.length) parts.push(head(d, docs.length > 1) + lines.join('\n'));
    if (k === 'when' || k === 'money' || k === 'contact') askText(d.text, q).slice(0, 2).forEach((p) => refs.push({ doc: d.name, snippet: clip(p.text, 160) }));
  }
  return parts.length ? { text: parts.join('\n\n'), refs } : null;
}
export const outOfScope = (ms: boolean) => (ms
  ? 'Soalan ini bukan tentang kertas yang anda pilih, jadi saya tak boleh jawab di sini. Untuk soalan umum seperti kesihatan, wang, solat atau jadual harian, tanya My Life Assistant di Dashboard.'
  : 'That question is not about the papers you chose, so I cannot answer it here. For general questions like health, money, prayer or your day, ask My Life Assistant on the Dashboard.');
export const notFound = (ms: boolean) => (ms
  ? 'Saya tak jumpa jawapan itu dalam kertas ini. Cuba perkataan lain, atau minta "butiran penting" untuk lihat tarikh dan jumlah, atau "cari" satu perkataan.'
  : 'I could not find that in this paper. Try other words, ask for "key details" to see the dates and amounts, or "find" one word.');
export { DOCWORDS };
