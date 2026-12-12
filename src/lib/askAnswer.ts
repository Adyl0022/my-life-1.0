// Ask Documents: the written answers (rules only, on the phone, nothing sent anywhere). One builder for each kind of question, so
// "summarise" and "explain" are different answers, "find" quotes the places, and a direct question (when, how much, who to call)
// gets a direct answer. Every line is copied from the paper or counted from it, so nothing can be made up.
import { kindByWords, keyDetails, datesIn, summarize, askText, findAll, detectLang, headingsOf, leadsOf, unwrap, isHeading, sentencesOf, denoise, slideOutline, findPhrase, pagesIn } from './docAi';
// Capital letters in a heading are made small, but short names that the paper writes in capitals inside its sentences (PDPA, DPO) stay as they are.
const acrOf = (raw: string) => { const set = new Set<string>(); raw.split(/\r?\n/).forEach((l) => { if (/[a-z]{3}/.test(l)) (l.match(/\b[A-Z]{2,6}\b/g) || []).forEach((w) => set.add(w)); }); return set; };
const nice = (h: string, acr?: Set<string>) => { const x = h.replace(/^(\d{1,2}(\.\d{1,2}){0,2}\.?|[A-Z][.)]|\d{1,2}[.)])\s+/, '').trim(); let y = /[a-z]/.test(x) ? x : x.toLowerCase(); if (acr && acr.size) y = y.replace(/\b[a-z]{2,6}\b/g, (w) => (acr.has(w.toUpperCase()) ? w.toUpperCase() : w)); return y.charAt(0).toUpperCase() + y.slice(1); };
import { cleanQuery, DOCWORDS, norm } from './askDocs';

type Doc = { name: string; text: string; raw?: string }; // raw: the lines as they were read (a checklist is told from its lines); text may be the same words joined into paragraphs
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const one = (s: string) => s.replace(/\s+/g, ' ').trim();
/** The same paper without the lines that were misread, for summaries (searching still uses every word). */
const tidy = (d: Doc): Doc => ({ ...d, text: denoise(d.text), raw: d.raw ? denoise(d.raw) : d.raw });

const TYPE_EN: Record<string, string> = { idcard: 'an ID card', driving: 'a driving licence', birth: 'a birth or family certificate', visa: 'a visa or permit paper', tax: 'a tax paper', insurance: 'an insurance paper', property: 'a property or home paper', medical: 'a medical paper', employment: 'a work or pay paper', education: 'a study certificate or result', financial: 'a bank or money paper', address: 'a bill or proof of address', legal: 'a legal paper or agreement', warranty: 'a receipt or warranty', members: 'a member card paper' };
const TYPE_MS: Record<string, string> = { idcard: 'kad pengenalan', driving: 'lesen memandu', birth: 'sijil kelahiran atau keluarga', visa: 'dokumen visa atau permit', tax: 'dokumen cukai', insurance: 'dokumen insurans', property: 'dokumen hartanah atau rumah', medical: 'dokumen perubatan', employment: 'dokumen kerja atau gaji', education: 'sijil atau keputusan pelajaran', financial: 'dokumen bank atau wang', address: 'bil atau bukti alamat', legal: 'dokumen undang-undang atau perjanjian', warranty: 'resit atau waranti', members: 'dokumen kad ahli' };
// Kinds of paper that are not a card or a bill: told from the words and the way the paper is built, so a report or a letter is not "not sure".
const GEN: { k: string; en: string; ms: string; re: RegExp }[] = [
  { k: 'report', en: 'a report', ms: 'laporan', re: /\b(laporan|report|dapatan|findings|penilaian|assessment|audit|kajian|analysis|analisis|executive summary|ringkasan eksekutif|kesimpulan|conclusions?|dokumentasi|documentation|recommendations?|cadangan tindakan|skop|scope|metodologi|methodology)\b/g },
  { k: 'letter', en: 'a letter', ms: 'surat', re: /\b(dear (sir|madam|mr|ms|mrs)|tuan\/puan|yang berhormat|yang benar|yours (sincerely|faithfully)|sincerely|kind regards|salam sejahtera|rujukan kami|our ref|your ref|perkara|subject)\b/g },
  { k: 'agreement', en: 'an agreement or contract', ms: 'perjanjian atau kontrak', re: /\b(agreement|contract|perjanjian|kontrak|the parties|pihak pertama|pihak kedua|hereby|clause|klausa|witness|saksi|party a|party b)\b/g },
  { k: 'invoice', en: 'an invoice, quotation or receipt', ms: 'invois, sebut harga atau resit', re: /\b(invoice|invois|quotation|sebut harga|receipt|resit|bill to|subtotal|sub-total|grand total|amount due|tax invoice|qty|unit price|payment terms)\b/g },
  { k: 'minutes', en: 'meeting minutes', ms: 'minit mesyuarat', re: /\b(minutes of|minit mesyuarat|agenda|attendees|attendance|hadir|action items|chairperson|pengerusi|adjourned|ditangguhkan)\b/g },
  { k: 'cv', en: 'a CV or resume', ms: 'resume atau CV', re: /\b(curriculum vitae|resume|work experience|pengalaman kerja|education|pendidikan|skills|kemahiran|career objective)\b/g },
  { k: 'policy', en: 'a policy or guideline', ms: 'polisi atau garis panduan', re: /\b(policy|polisi|dasar|guidelines?|garis panduan|procedure|prosedur|sop|standard operating|compliance|pematuhan|applicability)\b/g },
  { k: 'manual', en: 'a manual or guide', ms: 'manual atau panduan', re: /\b(manual|user guide|panduan pengguna|how to|cara menggunakan|step \d|langkah \d|installation|pemasangan|troubleshooting)\b/g },
  { k: 'statement', en: 'a statement of account', ms: 'penyata akaun', re: /\b(statement of account|penyata akaun|account statement|opening balance|closing balance|baki awal|baki akhir|debit|kredit|transaction|transaksi)\b/g },
  { k: 'proposal', en: 'a proposal or plan', ms: 'cadangan atau pelan', re: /\b(proposal|cadangan|objective|objektif|budget|bajet|timeline|garis masa|deliverables?|milestones?|action plan|project plan|pelan tindakan)\b/g },
  { k: 'form', en: 'a form', ms: 'borang', re: /\b(borang|application form|please fill|sila isi|signature|tandatangan|tick|tandakan)\b/g },
  { k: 'notice', en: 'a notice or circular', ms: 'notis atau pekeliling', re: /\b(notice|notis|circular|pekeliling|announcement|pengumuman|please be informed|dimaklumkan)\b/g },
  { k: 'schedule', en: 'a schedule or timetable', ms: 'jadual', re: /\b(timetable|schedule|jadual|isnin|selasa|rabu|khamis|monday|tuesday|wednesday|thursday|minggu \d|week \d)\b/g },
  { k: 'study', en: 'an article or study notes', ms: 'artikel atau nota belajar', re: /\b(abstract|abstrak|introduction|pengenalan|chapter|bab \d|bibliography|bibliografi|journal|definition|definisi)\b/g },
];
/** What kind of paper this is, from its words (the first lines count double). Empty when nothing stands out. */
export function genericType(text: string, ms: boolean): { key: string; label: string; score: number } | null {
  const head = text.slice(0, 600).toLowerCase(); const body = text.slice(0, 6000).toLowerCase(); let best: { key: string; label: string; score: number } | null = null;
  for (const g of GEN) { const a = new Set(body.match(g.re) || []); const h = new Set(head.match(g.re) || []); const score = a.size + h.size; if (score >= 2 && (!best || score > best.score)) best = { key: g.k, label: ms ? g.ms : g.en, score }; }
  return best;
}
export function typeOf(text: string, ms: boolean): string {
  const k = kindByWords(text); const g = genericType(text, ms);
  const kt = k && !(k.n < 2 && text.length > 900) ? (ms ? TYPE_MS : TYPE_EN)[k.key] || '' : '';
  // A word or two of a card or bill in a long report does not make it a card or bill.
  if (g && (!kt || (g.score >= 3 && g.score > (k ? k.n : 0)))) return g.label;
  return kt;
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
const isCaps = (x: string) => x.length >= 4 && /[A-Z]{3}/.test(x) && !/[a-z]{3}/.test(x);
export const title = (text: string) => {
  const ls = text.split(/\r?\n/).map(one).filter((x) => x.length >= 4 && /[A-Za-zÀ-ɏ]{3}/.test(x));
  if (!ls.length) return '';
  if (!isCaps(ls[0])) return clip(ls[0], 90);
  const parts = [ls[0]]; for (let i = 1; i < ls.length && parts.length < 3; i++) { if (isCaps(ls[i]) && !/^[A-Z]\.\s/.test(ls[i])) parts.push(ls[i]); else break; }
  return clip(parts.join(' · '), 110);
};

// ---- checklists and forms: a paper made of numbered checks with OK / Not OK boxes and names to sign is told as what it is, not as a list of odd lines ----
type Form = { title: string; sections: { head: string; n: number; eg: string[] }[]; total: number; blanks: string[]; signers: string[]; names: { name: string; role: string }[]; okBoxes: boolean };
export function formInfo(text: string): Form | null {
  const ls = text.split(/\r?\n/).map(one).filter(Boolean);
  const secAt: number[] = []; ls.forEach((l, i) => { if (/^[A-Z]\.\s+[A-Z][A-Z0-9 &\/\-(),]{3,}$/.test(l)) secAt.push(i); });
  const checks = ls.filter((l) => /^(check|to check|to carry out|to de-dust|to re-tighten|visual|verify|periksa|semak|testing)\b/i.test(l)).length;
  const okBoxes = /\bOK\b/.test(text) && /\bNOT OK\b/i.test(text);
  const signRe = /(checked|verified|acknowledged?|approved|prepared|inspected|disemak|disahkan|diluluskan|disediakan)\s*by\b/ig;
  const signers: string[] = []; (text.match(signRe) || []).forEach((x) => { const t = one(x).replace(/\b([a-z])/g, (m) => m.toUpperCase()); if (!signers.includes(t)) signers.push(t); });
  if (!(checks >= 5 && (signers.length || okBoxes || secAt.length >= 2))) return null;
  const sections = secAt.map((at, k) => {
    const seg = ls.slice(at + 1, k + 1 < secAt.length ? secAt[k + 1] : ls.length); let n = 0; const items: string[] = []; let cur = -1;
    seg.forEach((l) => {
      const m = /^(\d{1,2})(?:[\s.)]+(.+))?$/.exec(l);
      if (m && +m[1] === n + 1) { n++; items.push(m[2] || ''); cur = items.length - 1; }
      else if (cur >= 0 && items[cur].split(' ').length < 14 && /^[A-Za-zÀ-ɏ(]/.test(l) && !/^(OK|NOT OK|REMARKS|JOCKEY|DUTY|STANDBY|HOSEREEL|PUMP \d|Checked|Verified|Acknowledge)/i.test(l)) items[cur] = (items[cur] + ' ' + l).trim();
    });
    return { head: ls[at], n, eg: items.filter((x) => /^[A-Z]/.test(x)).slice(0, 2).map((x) => clip(x, 70)) };
  });
  const blanks: string[] = []; ls.forEach((l, i) => { const m = /^([A-Za-zÀ-ɏ\/. ]{2,24})\s*:$/.exec(l); if (m && (!ls[i + 1] || /:$/.test(ls[i + 1]) || /^[A-Z]/.test(ls[i + 1]) === false || true)) { const b = m[1].trim(); if (!/\bby$/i.test(b) && !blanks.includes(b)) blanks.push(b); } });
  const names: { name: string; role: string }[] = [];
  ls.forEach((l, i) => { if (/\b(BIN|BINTI|A\/L|A\/P)\b/.test(l) && isCaps(l) && names.length < 3) names.push({ name: l, role: [ls[i + 1], ls[i + 2]].filter((x) => x && /[a-z]/.test(x) && x.length < 50).join(', ') }); });
  return { title: title(text), sections, total: sections.reduce((a, x) => a + x.n, 0), blanks: blanks.slice(0, 6), signers: signers.slice(0, 4), names, okBoxes };
}
function formSummary(f: Form, ms: boolean): string {
  const sec = f.sections.filter((x) => x.n);
  return (ms ? 'Ini nampak seperti borang senarai semak.' : 'This looks like a checklist (an inspection form).')
    + (f.title ? '\n' + (ms ? 'Tajuk: ' : 'Title: ') + f.title : '')
    + (f.total ? '\n' + (ms ? 'Kira-kira ' + f.total + ' semakan dalam ' + sec.length + ' bahagian:' : 'About ' + f.total + (f.total === 1 ? ' check' : ' checks') + ' in ' + sec.length + (sec.length === 1 ? ' part:' : ' parts:')) + '\n' + sec.map((x) => '• ' + x.head + ' (' + x.n + ')').join('\n') : '')
    + (f.blanks.length ? '\n' + (ms ? 'Ruang untuk diisi: ' : 'Fields to fill in: ') + f.blanks.join(', ') : '')
    + (f.signers.length ? '\n' + (ms ? 'Ditandatangani oleh: ' : 'Signed by: ') + f.signers.join(', ') : '')
    + (f.names.length ? '\n' + (ms ? 'Nama di atasnya: ' : 'Name on it: ') + f.names.map((x) => x.name + (x.role ? ' (' + x.role + ')' : '')).join('; ') : '');
}
/** The facts of a checklist as short lines (for "key details"). Empty when the paper is not a checklist. */
export function formLines(text: string, ms: boolean): string[] {
  const f = formInfo(text); if (!f) return [];
  const sec = f.sections.filter((x) => x.n); const out: string[] = [];
  out.push((ms ? 'Jenis: ' : 'Type: ') + (ms ? 'borang senarai semak' : 'checklist (inspection form)'));
  if (f.total) out.push((ms ? 'Semakan: ' : 'Checks: ') + f.total + (ms ? ' dalam ' + sec.length + ' bahagian' : ' in ' + sec.length + (sec.length === 1 ? ' part' : ' parts')));
  if (f.blanks.length) out.push((ms ? 'Ruang untuk diisi: ' : 'Fields to fill in: ') + f.blanks.join(', '));
  if (f.signers.length) out.push((ms ? 'Ditandatangani oleh: ' : 'Signed by: ') + f.signers.join(', '));
  f.names.forEach((x) => out.push((ms ? 'Nama: ' : 'Name: ') + x.name + (x.role ? ' (' + x.role + ')' : '')));
  return out;
}
function formExplain(f: Form, ms: boolean): string {
  const sec = f.sections.filter((x) => x.n);
  return (ms ? 'Dalam bahasa mudah: ini borang senarai semak' + (f.title ? ' bertajuk "' + f.title + '"' : '') + '.' : 'In simple words: this is a checklist form' + (f.title ? ' titled "' + f.title + '"' : '') + '.')
    + '\n\n' + (ms ? 'Cara guna: periksa setiap perkara' + (f.okBoxes ? ' dan tanda OK atau Not OK' : '') + ', satu bahagian demi satu bahagian.' : 'How it is used: go through each check' + (f.okBoxes ? ' and mark it OK or Not OK' : '') + ', one part after another.')
    + (sec.length ? '\n\n' + sec.map((x, i) => (i + 1) + '. ' + x.head + ' (' + x.n + (ms ? ' semakan' : x.n === 1 ? ' check' : ' checks') + ')' + (x.eg.length ? (ms ? ', contohnya: ' : ', for example: ') + x.eg.join('; ') : '')).join('\n') : '')
    + (f.signers.length ? '\n\n' + (ms ? 'Selepas itu ia ditandatangani oleh: ' : 'Then it is signed by: ') + f.signers.join(', ') + '.' : '');
}
const head = (d: Doc, many: boolean) => (many ? d.name + ':\n' : '');

const langName = (t: string, ms: boolean) => { const l = detectLang(t); const n: Record<string, [string, string]> = { en: ['English', 'Inggeris'], ms: ['Malay', 'Melayu'], zh: ['Chinese', 'Cina'], ja: ['Japanese', 'Jepun'], ko: ['Korean', 'Korea'], ar: ['Arabic', 'Arab'], hi: ['Hindi', 'Hindi'], th: ['Thai', 'Thai'], ru: ['Russian', 'Rusia'] }; return n[l] ? n[l][ms ? 1 : 0] : ''; };
/** Summary: what it is, then the main points from the whole paper, the parts it is made of, and the facts that matter. */
export function buildSummary(docs: Doc[], ms: boolean): string {
  return docs.map((d0) => {
    const fm = formInfo(d0.raw || d0.text); if (fm) return head(d0, docs.length > 1) + formSummary(fm, ms);
    const d = tidy(d0);
    const ty = typeOf(d.text, ms); const t = title(d.raw || d.text); const hs = headingsOf(d.raw || d.text, 9); const long = hs.length >= 3 || d.text.length > 2500;
    const ls = hs.length >= 3 ? leadsOf(d.raw || d.text, 14, 170).filter((x) => x.head) : [];
    const so = ls.length >= 3 ? [] : slideOutline(d.raw || d.text, 10);
    const pts = ls.length >= 3 || so.length >= 3 ? [] : summarize(d.text, long ? 6 : 5); const f = facts(d.text, ms, 5); const ex = expiryNote(d.text, ms);
    return head(d, docs.length > 1)
      + (ty ? (ms ? 'Jenis: ' + ty + '.\n' : 'Looks like ' + ty + '.\n') : '')
      + (t && long ? (ms ? 'Tajuk: ' : 'Title: ') + t + '\n' : '')
      + (ls.length >= 3 ? (ms ? 'Apa yang dibincangkan:\n' : 'What it covers:\n') + ls.slice(0, 8).map((x) => '• ' + nice(x.head, acrOf(d.raw || d.text)) + ': ' + x.text).join('\n')
        : so.length >= 3 ? (ms ? 'Tajuk-tajuk yang dibincangkan:\n' : 'Topics it covers:\n') + so.map((x) => '• ' + nice(x.head, acrOf(d.raw || d.text)) + (x.points.length ? ': ' + x.points.join('; ') : '')).join('\n')
        : pts.length ? (ms ? 'Perkara utama:\n' : 'Main points:\n') + pts.map((x) => '• ' + x).join('\n') : clip(one(d.text), 300))
      + (f.length ? '\n\n' + (ms ? 'Fakta penting: ' : 'Key facts: ') + f.join(' · ') : '') + (ex ? '\n' + ex : '');
  }).join('\n\n');
}
/** Explain: a walk through the paper in reading order, in plain steps, then what to watch. Different from the summary on purpose. */
export function buildExplain(docs: Doc[], ms: boolean): string {
  return docs.map((d0) => {
    const fm = formInfo(d0.raw || d0.text); if (fm) return head(d0, docs.length > 1) + formExplain(fm, ms);
    const d = tidy(d0); const raw = d.raw || d.text; const ty = typeOf(d.text, ms); const t = title(raw); const lang = detectLang(d.text);
    const hs = headingsOf(raw, 9); const ls = hs.length >= 3 ? leadsOf(raw, 14, 260).filter((x) => x.head) : []; const so = ls.length >= 3 ? [] : slideOutline(raw, 10);
    const sents = d.text.split(/\r?\n/).filter((l) => l && !isHeading(l)).reduce((a: string[], l) => a.concat(sentencesOf(l)), []).map(one).filter((x) => x.length >= 25 && /[A-Za-zÀ-ɏ]{4}/.test(x) && /[.!?]["')\]]?$/.test(x));
    const walk = sents.filter((x, i) => sents.indexOf(x) === i).slice(0, 5);
    const f = facts(d.text, ms, 4); const ex = expiryNote(d.text, ms);
    const intro = ms
      ? 'Dalam bahasa mudah: ini ialah ' + (ty || 'sebuah dokumen') + (t ? ' bertajuk "' + t + '"' : '') + (lang === 'en' ? ', ditulis dalam bahasa Inggeris' : '') + '.'
      : 'In simple words: this is ' + (ty || 'a document') + (t ? ' titled "' + t + '"' : '') + (lang === 'ms' ? ', written in Malay' : '') + '.';
    return head(d, docs.length > 1) + intro
      + (ls.length >= 3 ? '\n\n' + (ms ? 'Bahagian demi bahagian:\n' : 'Part by part:\n') + ls.slice(0, 8).map((x, i) => (i + 1) + '. ' + nice(x.head, acrOf(d.raw || d.text)) + ': ' + x.text).join('\n')
        : so.length >= 3 ? '\n\n' + (ms ? 'Bahagian demi bahagian:\n' : 'Part by part:\n') + so.map((x, i) => (i + 1) + '. ' + nice(x.head, acrOf(raw)) + (x.points.length ? ': ' + x.points.join('; ') : '')).join('\n')
        : walk.length ? '\n\n' + (ms ? 'Apa yang dinyatakan, ikut susunan:\n' : 'What it says, in order:\n') + walk.map((x, i) => (i + 1) + '. ' + x).join('\n') : '')
      + (f.length || ex ? '\n\n' + (ms ? 'Perlu diberi perhatian:\n' : 'Worth your attention:\n') + f.map((x) => '• ' + x).join('\n') + (ex ? (f.length ? '\n' : '') + '• ' + ex : '') : '');
  }).join('\n\n');
}
/** The overview shown when someone asks to "find information" without saying what to find. */
export function buildOverview(docs: Doc[], ms: boolean): string {
  const o = docs.map((d) => { const ty = formInfo(d.raw || d.text) ? (ms ? 'borang senarai semak' : 'a checklist form') : typeOf(d.text, ms); const f = facts(d.text, ms, 4); return (docs.length > 1 ? d.name + ': ' : '') + (ty ? (ms ? 'ini ' + ty : 'this looks like ' + ty) : (ms ? 'dokumen ini' : 'this paper')) + (f.length ? ' · ' + f.join(' · ') : ''); }).join('\n');
  return o + '\n\n' + (ms ? 'Apa yang anda mahu cari? Taip satu perkataan (contoh: "deposit", "tarikh", "nama") atau soalan, dan saya tunjuk tempatnya.' : 'What do you want to find? Type a word (for example "deposit", "date" or "name") or a question, and I will show you where it is.');
}
/** Find: how many times the words appear and the first places, each with its line number. */
export function buildFind(docs: Doc[], q: string, ms: boolean): string {
  const w = cleanQuery(q); if (!w) return buildOverview(docs, ms);
  const phrase = w.split(' ').filter(Boolean).length >= 2;
  return docs.map((d) => {
    // Two or more words: the whole phrase is looked for first, so "design process" is not counted every time "design" appears.
    if (phrase) {
      const ph = findPhrase(d.text, w);
      if (ph.total) return head(d, docs.length > 1) + (ms ? 'Frasa "' + w + '" ditemui ' + ph.total + ' kali. Tempat pertama:\n' : 'Found the phrase "' + w + '" ' + ph.total + (ph.total === 1 ? ' time. ' : ' times. ') + 'First places:\n')
        + ph.lines.slice(0, 5).map((l) => '• ' + (ms ? 'Baris ' : 'Line ') + l.no + ': ' + clip(one(l.text), 130)).join('\n') + (ph.lines.length > 5 ? '\n' + (ms ? '…dan ' : '…and ') + (ph.lines.length - 5) + (ms ? ' baris lagi.' : ' more lines.') : '');
    }
    const f = findAll(d.text, w);
    if (!f.total) return head(d, docs.length > 1) + (ms ? 'Tiada "' + w + '" dalam dokumen ini. Cuba perkataan lain atau ejaan lain.' : 'No "' + w + '" in this paper. Try another word or spelling.');
    return head(d, docs.length > 1) + (phrase ? (ms ? 'Frasa penuh "' + w + '" tiada. Baris di bawah ada sebahagian perkataannya.\n' : 'The whole phrase "' + w + '" is not in this paper. These lines have some of its words.\n') : '')
      + (ms ? 'Ditemui "' + w + '" ' + f.total + ' kali. Tempat pertama:\n' : 'Found "' + w + '" ' + f.total + (f.total === 1 ? ' time. ' : ' times. ') + 'First places:\n')
      + f.lines.slice(0, 5).map((l) => '• ' + (ms ? 'Baris ' : 'Line ') + l.no + ': ' + clip(one(l.text), 130)).join('\n') + (f.lines.length > 5 ? '\n' + (ms ? '…dan ' : '…and ') + (f.lines.length - 5) + (ms ? ' baris lagi.' : ' more lines.') : '');
  }).join('\n\n');
}

// ---- questions with a direct answer ----
type QT = 'when' | 'money' | 'contact' | 'type' | 'lang' | 'size' | 'count' | 'who' | 'about' | '';
const QWHEN = /\b(when|bila|bilakah|date|dates|tarikh|expiry|expires?|expired|tamat|luput|due|deadline|valid until|sampai bila|berakhir|renew|renewal)\b/;
const QMONEY = /\b(how much|berapa|jumlah|total|amount|price|harga|cost|payment|bayaran|bayar|deposit|rent|sewa|fee|yuran|salary|gaji|balance|baki|rm)\b/;
const QCONTACT = /\b(contact|\w*hubung\w*|phone|telefon|tel|email|emel|call|whatsapp|number to call)\b/;
const QTYPE = /(what (?:kind|type|sort) of|what is this (?:document|paper|file)?|what paper|apa jenis|jenis (?:dokumen|kertas)|dokumen apa|kertas apa|ini apa|ini dokumen apa|document type)/;
const QABOUT = /(what is (?:this|it|the (?:document|paper|report|file)) about|what(?:'s| is) in (?:this|it)|what does (?:this|it|the (?:document|paper|report)) (?:say|contain|cover)|about what|tentang apa|mengenai apa|berkenaan apa|apa (?:isi|kandungan)|isi (?:dokumen|kandungan)|apa (?:yang )?(?:dinyatakan|ada) (?:dalam|di)|kandungan dokumen)/;
const QLANG = /\b(language|bahasa apa|which language|bahasa)\b/;
const QSIZE = /(how many (?:words|lines|pages)|berapa (?:banyak )?(?:halaman|muka surat)|page count|number of pages|bilangan halaman|berapa (?:banyak )?(?:perkataan|patah|baris)|word count)/;
const QCOUNT = /(how many (?:items|checks|points|sections|parts|questions)|berapa (?:banyak )?(?:item|semakan|bahagian|soalan))/;
const QWHO = /(who (?:signed|checked|verified|approved|prepared|filled|is the supervisor|is the name)|siapa (?:yang )?(?:tandatangan|semak|sahkan|lulus|sediakan|penyelia)|name on (?:it|this))/;
export function qtype(q: string): QT {
  const t = norm(q);
  if (QSIZE.test(t)) return 'size'; if (QCOUNT.test(t)) return 'count'; if (QWHO.test(t)) return 'who'; if (QTYPE.test(t)) return 'type'; if (QABOUT.test(t)) return 'about'; if (QLANG.test(t)) return 'lang'; if (QCONTACT.test(t)) return 'contact';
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
      const fm = formInfo(d.raw || d.text); const ty = fm ? (ms ? 'borang senarai semak' : 'a checklist (an inspection form)') : typeOf(d.text, ms); const dt = tidy(d); const t = title(dt.raw || dt.text); const hs = headingsOf(dt.raw || dt.text, 6); const ln = langName(d.text, ms);
      const lead = leadsOf(dt.text, 1, 200)[0];
      lines.push((ty ? (ms ? 'Ini nampak seperti ' + ty + '.' : 'This looks like ' + ty + '.') : (ms ? 'Saya tidak pasti jenisnya dengan tepat.' : 'I am not sure exactly what kind it is.'))
        + (t ? '\n' + (ms ? 'Tajuk: ' : 'Title: ') + t : '')
        + (ln ? '\n' + (ms ? 'Bahasa: ' : 'Language: ') + ln : '')
        + (hs.length >= 3 ? '\n' + (ms ? 'Bahagian: ' : 'Parts: ') + hs.slice(0, 5).join('; ') + (hs.length > 5 ? '…' : '') : (lead && !ty ? '\n' + (ms ? 'Ia bermula dengan: ' : 'It begins: ') + clip(lead.text, 160) : '')));
    } else if (k === 'about') {
      lines.push(buildSummary([d], ms));
    } else if (k === 'lang') {
      const l = detectLang(d.text); const n: Record<string, [string, string]> = { en: ['English', 'Inggeris'], ms: ['Malay', 'Melayu'], zh: ['Chinese', 'Cina'], ja: ['Japanese', 'Jepun'], ko: ['Korean', 'Korea'], ar: ['Arabic', 'Arab'], hi: ['Hindi', 'Hindi'], th: ['Thai', 'Thai'], ru: ['Russian', 'Rusia'] };
      lines.push(ms ? 'Bahasa dokumen: ' + (n[l] ? n[l][1] : l) + '.' : 'Language: ' + (n[l] ? n[l][0] : l) + '.');
    } else if (k === 'who') {
      const fm = formInfo(d.raw || d.text); if (fm && (fm.names.length || fm.signers.length)) lines.push((fm.signers.length ? (ms ? 'Ada ruang untuk: ' : 'The form has places for: ') + fm.signers.join(', ') + '.' : '') + (fm.names.length ? (fm.signers.length ? '\n' : '') + (ms ? 'Nama yang boleh dibaca: ' : 'The name I can read: ') + fm.names.map((x) => x.name + (x.role ? ' (' + x.role + ')' : '')).join('; ') + (ms ? '. Saya tak pasti nama itu di bahagian mana.' : '. I cannot tell which box it belongs to.') : ''));
    } else if (k === 'count') {
      const fm = formInfo(d.raw || d.text); if (fm && fm.total) lines.push((ms ? 'Kira-kira ' + fm.total + ' semakan dalam ' : 'About ' + fm.total + ' checks in ') + fm.sections.filter((x) => x.n).length + (ms ? ' bahagian.' : ' parts.') + '\n' + fm.sections.filter((x) => x.n).map((x) => '• ' + x.head + ' (' + x.n + ')').join('\n'));
    } else if (k === 'size') {
      const w = d.text.split(/\s+/).filter(Boolean).length; const ln = d.text.split(/\r?\n/).filter((x) => x.trim()).length;
      const np = d.raw ? pagesIn(d.raw) : 1;
      lines.push((np > 1 ? (ms ? np + ' halaman, ' : np + ' pages, ') : '') + (ms ? w + ' perkataan, ' + ln + ' baris.' : w + ' words, ' + ln + ' lines.'));
    }
    if (lines.length) parts.push(head(d, docs.length > 1) + lines.join('\n'));
    if (k === 'when' || k === 'money' || k === 'contact') askText(d.text, q).slice(0, 2).forEach((p) => refs.push({ doc: d.name, snippet: clip(p.text, 160) }));
  }
  if (!parts.length && (k === 'when' || k === 'money' || k === 'contact' || k === 'count')) {
    const none: Record<string, [string, string]> = { when: ['I did not find an end date or any other date in this paper.', 'Saya tak jumpa tarikh tamat atau tarikh lain dalam dokumen ini.'], money: ['I did not find an amount or total in this paper.', 'Saya tak jumpa amaun atau jumlah dalam dokumen ini.'], contact: ['I did not find a phone number or email in this paper.', 'Saya tak jumpa nombor telefon atau emel dalam dokumen ini.'], count: ['I could not count items in this paper.', 'Saya tak dapat mengira item dalam dokumen ini.'] };
    return { text: none[k][ms ? 1 : 0], refs: [] };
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
