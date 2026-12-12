// Ask Documents: runs the chosen steps with the AI Studio tools that already exist (nothing here is a copy or a pretend version of them),
// and answers questions about the papers the person chose. Only the papers chosen in this chat are ever opened.
import { Platform } from 'react-native';
import type { Doc } from './documents';
import { uriList, kindOf, mimeOf, wordsOfFile, readableFile, keepFile, viewHere, tooBigToRead, type FileRec, type FileStore, type FKind } from './files';
import * as P from './pdfTools';
import { askText, summarize, keyDetails, findAll, diffText, detectLang, headingsOf, leadsOf, passagesText, unwrap, isHeading, pageOfSnippet, textQuality } from './docAi';
import { onlineOn, onlineAsk, onlineNote } from './onlineAi';
import { fixTypos, DOCWORDS, norm, type Step, type AskKind, type SrcInfo, type SrcKind } from './askDocs';
import { buildSummary, buildExplain, buildFind, buildDirect, outOfScope, notFound, formLines, qtype, title as titleOf } from './askAnswer';

export type Src = { id: string; name: string; fkind: FKind; uri: string; pages?: string[]; size: number; from: 'doc' | 'files' | 'upload'; words?: string; locked?: boolean };
export const kindOfSrc = (s: Src): SrcKind => (s.fkind === 'pdf' ? 'pdf' : s.fkind === 'image' || s.fkind === 'scan' ? 'image' : s.fkind === 'word' || /\.docx$/i.test(s.name) ? 'word' : s.fkind === 'text' ? 'text' : 'other');
export const infoOf = (s: Src): SrcInfo => ({ name: s.name, kind: kindOfSrc(s), locked: s.locked, size: s.size });

export const srcFromFile = (r: FileRec): Src => ({ id: 'f' + r.id, name: r.name, fkind: r.kind, uri: r.uri, pages: r.pages, size: r.size, from: 'files', locked: r.lock ? true : undefined });
export const srcFromDoc = (d: Doc, words: string): Src => { const u = uriList(d); return { id: 'd' + d.id, name: d.title || 'Document', fkind: 'image', uri: u[0] || '', pages: u, size: 0, from: 'doc', words }; };
export async function srcFromPicked(p: { uri: string; name: string; size: number; mime: string }): Promise<Src> {
  const k = kindOf(p.name); return { id: 'u' + Date.now() + Math.floor(Math.random() * 1000), name: p.name, fkind: k, uri: p.uri, size: p.size, from: 'upload' };
}
/** Marks a PDF as locked, so the plan can say so before anything runs. */
export async function checkLocked(s: Src): Promise<Src> {
  if (s.fkind !== 'pdf' || s.size > 25 * 1048576) return s;
  try { return { ...s, locked: await P.isLockedB64(await P.readB64(s.uri)) }; } catch (e) { return s; }
}
const rec = (s: Src): FileRec => ({ id: 0, name: s.name, kind: s.fkind, mime: mimeOf(s.name), uri: s.uri, size: s.size, at: Date.now(), pages: s.pages, src: 'upload' });
/** The words of a paper, read on the phone. Papers from My Documents already have their words. */
export type TextCache = { get: (key: string) => string | undefined; set: (key: string, text: string) => void };
/** A paper that is too big for this phone to read (so the chat can say so, instead of saying it has no words). */
export const tooBig = (s: Src): boolean => s.from !== 'doc' && tooBigToRead({ size: s.size, kind: s.fkind, name: s.name });
/** Only papers that are not locked are ever remembered; the key changes when the file changes. */
const cacheKey = (s: Src): string => (s.locked || s.from === 'doc' || !s.uri ? '' : 'v2|' + s.uri + '|' + s.size);
export async function wordsOf(s: Src, o: { cache?: TextCache; onPage?: (page: number, total: number) => void } = {}): Promise<string> {
  if (s.words != null && s.words !== '') return s.words;
  const key = o.cache ? cacheKey(s) : ''; if (key && o.cache) { const c = o.cache.get(key); if (c) return c; }
  const t = await wordsOfFile(rec(s), 60000, true, o.onPage);
  if (key && o.cache && t.trim().length >= 40) o.cache.set(key, t);
  return t;
}

// ---- Getting a paper ready as a PDF ----
async function toPdf(s: Src): Promise<{ b64: string; pages: number }> {
  const k = kindOfSrc(s);
  if (k === 'pdf') { const b64 = await P.readB64(s.uri); return { b64, pages: await P.pageCountB64(b64) }; }
  if (k === 'word') { const { docxToPdfB64 } = await import('./docxPdf'); const b64 = await P.readB64(s.uri); const r = await docxToPdfB64(P.b64ToU8(b64)); return { b64: r.b64, pages: r.pages }; }
  if (k === 'image') return P.picturesToPdf(s.pages && s.pages.length ? s.pages : [s.uri], 'medium');
  throw new Error('kind');
}
export type Out = P.PdfOut & { name: string; note?: string };
const stamp = () => { const d = new Date(); const z = (n: number) => String(n).padStart(2, '0'); return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()); };
let seq = 0;
async function savePdfNamed(b64: string, pages: number, label: string): Promise<Out> {
  if (Platform.OS === 'web') throw new Error('web');
  const FS: any = await import('expo-file-system/legacy'); const name = 'Ask-documents-my-life-export-' + stamp() + '-' + (++seq) + '.pdf'; const uri = (FS.cacheDirectory || '') + name;
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' as any }); const i: any = await FS.getInfoAsync(uri);
  return { uri, pages, bytes: Number(i && i.size) || Math.round((b64.length * 3) / 4), label, name };
}
const kb = (n: number) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
export const sizeText = kb;
export class StepError extends Error { constructor(public msg: string) { super(msg); } }

export type Progress = (text: string) => void;
/** Runs the steps in order. Joins first, then shapes pages, shrinks, and converts last (the order is already set by readIntent). Never changes or deletes the chosen papers. */
export async function runSteps(steps: Step[], srcs: Src[], say: Progress, summaryText = ''): Promise<Out[]> {
  if (Platform.OS === 'web') throw new StepError('Making files works in the Android app.');
  const acts = steps.map((s) => s.act);
  // steps that read the words or send a PDF out do not need the papers turned into PDF first, except to make one PDF
  let docs: { name: string; b64: string; pages: number; before: number }[] = [];
  const needPdf = steps.some((s) => !['text', 'report'].includes(s.act));
  if (needPdf) { let i = 0; for (const s of srcs) { say('Getting ' + s.name + ' ready (' + (++i) + ' of ' + srcs.length + ')…'); try { const r = await toPdf(s); docs.push({ name: s.name, b64: r.b64, pages: r.pages, before: s.size || Math.round((r.b64.length * 3) / 4) }); } catch (e) { throw new StepError(s.name + ' could not be read. It may be damaged or too big.'); } } }
  const outs: Out[] = [];
  for (const st of steps) {
    if (st.act === 'merge') { say('Joining ' + docs.length + ' papers…'); const m = await P.mergeB64(docs.map((d) => d.b64)); docs = [{ name: 'Joined', b64: m.b64, pages: m.pages, before: docs.reduce((a, d) => a + d.before, 0) }]; }
    else if (st.act === 'ocr') { const next = []; for (const d of docs) { say('Reading the words on ' + d.name + '…'); const { ocrOnPhone } = await import('./pdfOcr'); const o = await ocrOnPhone(d.b64, (a, b) => say('Reading page ' + a + ' of ' + b + '…')); const b64 = await P.readB64(o.uri); next.push({ ...d, b64, pages: o.pages }); } docs = next; }
    else if (st.act === 'remove' || st.act === 'extract') {
      const next = []; for (const d of docs) { const r = P.parseRanges(st.pages || '', d.pages); if (typeof r === 'string') throw new StepError(d.name + ': ' + r); say((st.act === 'remove' ? 'Removing' : 'Keeping') + ' pages ' + st.pages + '…'); const keep = st.act === 'remove' ? P.keepPages(r, d.pages) : r; if (!keep.length) throw new StepError('That would leave no pages.'); const x = await P.extractB64(d.b64, keep); next.push({ ...d, b64: x.b64, pages: x.pages }); } docs = next; }
    else if (st.act === 'rotate') { const next = []; for (const d of docs) { say('Turning the pages…'); const x = await P.rotateB64(d.b64, st.deg || 90, 'all'); next.push({ ...d, b64: x.b64, pages: x.pages }); } docs = next; }
    else if (st.act === 'split') {
      const next: typeof docs = []; for (const d of docs) { say('Splitting ' + d.name + '…'); const g = st.every ? P.groupsEvery(d.pages, st.every) : P.groupsFromText(st.pages || '', d.pages); if (typeof g === 'string') throw new StepError(d.name + ': ' + g);
        if (g.length > 40) throw new StepError('That would make more than 40 files. Choose bigger parts.'); const parts = await P.splitB64(d.b64, g); parts.forEach((p, i) => next.push({ name: d.name + ' part ' + (i + 1), b64: p.b64, pages: p.pages, before: d.before })); } docs = next; }
    else if (st.act === 'compress') { const next = []; for (const d of docs) { say('Making ' + d.name + ' smaller…'); const x = await P.tidyB64(d.b64); next.push({ ...d, b64: x.b64, pages: x.pages }); } docs = next; }
    else if (st.act === 'topics') {
      for (const d of docs) { say('Making pictures of ' + d.name + '…'); const f: any = await import('expo-file-system/legacy'); const tmp = (f.cacheDirectory || '') + 'ask-pics-in.pdf'; await f.writeAsStringAsync(tmp, d.b64, { encoding: 'base64' as any }); const { picturesOnPhone, picturesOnPhoneOk } = await import('./pdfPictures'); if (!picturesOnPhoneOk()) throw new StepError('Making pictures of pages needs a newer build of the app.'); const o = await picturesOnPhone(tmp, 'jpeg', (a, b) => say('Page ' + a + ' of ' + b + '…')); outs.push({ ...o, name: d.name }); }
      return outs; }
    else if (st.act === 'toword' || st.act === 'toexcel' || st.act === 'toppt') {
      const to = st.act === 'toword' ? 'docx' : st.act === 'toexcel' ? 'xlsx' : 'pptx';
      for (const d of docs) { if (d.before > P.MAX_CONVERT_MB * 1048576) throw new StepError(d.name + ' is bigger than ' + P.MAX_CONVERT_MB + ' MB, which is the most the online converter takes.'); say('Converting ' + d.name + ' online…'); try { const o = await P.convertOnline(d.b64, to); outs.push({ ...o, name: d.name }); } catch (e: any) { throw new StepError(convertWhy(String(e && e.message))); } }
      return outs; }
    else if (st.act === 'text') {
      for (const s of srcs) { say('Reading the words of ' + s.name + '…'); if (tooBig(s)) throw new StepError(s.name + ' is too big (over 25 MB) to read on this phone. Make it smaller or split it first.'); const t = (await wordsOf(s)).replace(/\n?\f\n?/g, '\n\n'); if (!t.trim()) throw new StepError('No words were found in ' + s.name + '. Try "make it searchable" for a scanned PDF, or a clearer photo.'); const o = await P.saveText(s.name.replace(/\.[A-Za-z0-9]{1,5}$/, ''), t, 'txt', 'Ask-documents-my-life-export-'); outs.push({ ...o, name: s.name, note: t.split(/\s+/).length + ' words' }); }
      return outs; }
    else if (st.act === 'report') { say('Making the PDF…'); const o = await P.wordsToPdf('Ask Documents', summaryText || 'Nothing to show.'); outs.push({ ...o, name: 'Answer' }); return outs; }
    // 'topdf' is the PDF itself and needs no change
  }
  for (const d of docs) { const o = await savePdfNamed(d.b64, d.pages, acts.includes('compress') ? 'PDF, smaller' : 'PDF'); outs.push({ ...o, name: d.name, note: acts.includes('compress') ? 'Was ' + kb(d.before) + ', now ' + kb(o.bytes) + (o.bytes >= d.before * 0.95 ? '. A scanned PDF may not get much smaller this way.' : '.') : undefined }); }
  return outs;
}
export function convertWhy(m: string): string {
  const x: Record<string, string> = { login: 'Sign in first to use the online converter.', user_limit: 'Your daily limit for the online converter is used up. Try again tomorrow.', global_limit: 'The online converter is busy today. Try again tomorrow.', big: 'This file is too big for the online converter.', notpdf: 'The online converter said this is not a PDF.', offline: 'Could not reach the online converter. Check your internet.', web: 'Making files works in the Android app.' };
  return x[m] || 'The online converter could not finish. Please try again.';
}
/** Keeps a result in Files as a new file. Nothing that is already there is replaced. */
export async function saveToFiles(o: Out, store: FileStore): Promise<FileStore> {
  const ext = (/\.[A-Za-z0-9]{1,5}$/.exec(o.uri) || ['.pdf'])[0]; const name = (o.uri.split('/').pop() || 'Ask-documents-my-life-export' + ext);
  const FS: any = await import('expo-file-system/legacy'); const i: any = await FS.getInfoAsync(o.uri);
  const r: FileRec = { ...(await keepFile({ uri: o.uri, name, size: Number(i && i.size) || o.bytes, mime: o.mime || mimeOf(name) }, store.next)), src: 'ai' };
  return { ...store, files: [r, ...store.files], next: store.next + 1 };
}

// ---- Questions ----
export type Ref = { doc: string; snippet: string; page?: number };
export type Answer = { text: string; refs: Ref[]; via: 'rules' | 'phone' | 'online'; model?: string; note?: string; assist?: boolean; weak?: boolean };
const TOP = 3;
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
type FDoc = { name: string; text: string; raw?: string };
/** What the AI is shown: the title and the parts of the paper (so it knows what it is looking at), then, for a summary, the first lines of each part,
 *  or, for a question, the passages that match it with the line after each. A long paper is never cut off at the top. */
function context(texts: FDoc[], q: string, kind: AskKind, max: number): { ctx: string; refs: { doc: string; snippet: string }[] } {
  const refs: { doc: string; snippet: string }[] = []; let ctx = ''; const per = Math.floor(max / Math.max(1, texts.length));
  for (const t of texts) {
    const raw = t.raw || t.text; const hs = headingsOf(raw, 12); const ti = titleOf(raw);
    const top = (ti ? 'Title: ' + ti + '\n' : '') + (hs.length >= 3 ? 'Parts: ' + hs.join('; ') + '\n' : '');
    const lines = t.text.split('\n').filter(Boolean); let body = '';
    if (kind === 'summary' || kind === 'explain') {
      const ls = leadsOf(raw, 14, kind === 'explain' ? 300 : 220);
      body = ls.length >= 3 ? ls.map((x) => (x.head ? '[' + x.head + '] ' : '') + x.text).join('\n') : summarize(t.text, 10).join('\n') || clip(t.text, per);
    } else {
      const ps = askText(t.text, q, 6); const seen = new Set<string>();
      ps.forEach((p) => {
        // the passage with the lines after it (a table cell or a sentence often carries on in the next line), once only
        const i = lines.findIndex((l) => p.text.startsWith(l)); let win = p.text; let k = i + 1;
        if (i >= 0) { while (lines[k] && p.text.includes(lines[k])) k++; while (win.length < 300 && lines[k] && k <= i + 3 && !isHeading(lines[k])) win += ' ' + lines[k++]; }
        const key = win.slice(0, 50); if (!seen.has(key) && !body.includes(key)) { seen.add(key); body += win + '\n'; }
      });
      if (!body) { const ls = leadsOf(raw, 10, 220); body = ls.map((x) => (x.head ? '[' + x.head + '] ' : '') + x.text).join('\n') || summarize(t.text, 6).join('\n'); }
    }
    ctx += 'DOCUMENT "' + t.name + '":\n' + clip(top, Math.floor(per * 0.3)) + clip(body, per - Math.min(top.length, Math.floor(per * 0.3))) + '\n';
    for (const p of askText(t.text, q).slice(0, TOP)) refs.push({ doc: t.name, snippet: clip(p.text, 160) });
  }
  return { ctx: clip(ctx, max), refs };
}
const cantRead = (ms: boolean) => (ms ? 'Tiada tulisan yang boleh dibaca. Jika ia imbasan, cuba "jadikan boleh dicari" atau gambar yang lebih jelas.' : 'No words could be read. If it is a scan, try "make it searchable" or a clearer photo.');
/** Answers with written rules first (always works, offline). The AI on the phone, or Online AI if the person turned it on and agreed, only rewrites it in simpler words. */
export async function answerCore(kind: AskKind, q: string, docs: { name: string; text: string }[], opts: { lang: string; online: boolean; onPart?: (t: string) => void }): Promise<Answer> {
  q = fixTypos(q); const ms = opts.lang === 'ms'; const rawHave = docs.filter((d) => d.text.trim());
  // The same words with the lines the page wrapped joined into sentences, in short passages. Lines as read are kept for finding a word (line numbers), checklists and key details.
  const have: FDoc[] = rawHave.map((d) => ({ name: d.name, raw: d.text, text: passagesText(d.text) }));
  if (!have.length) return { text: cantRead(ms), refs: [], via: 'rules' };
  if (kind === 'compare') {
    if (have.length < 2) return { text: ms ? 'Pilih dua dokumen untuk dibanding.' : 'Choose two papers to compare.', refs: [], via: 'rules' };
    const d = diffText(rawHave[0].text, rawHave[1].text);
    return { text: (ms ? 'Sama: ' + d.pct + '%.' : d.pct + '% is the same.') + (d.onlyA.length ? '\n\n' + (ms ? 'Hanya dalam ' : 'Only in ') + have[0].name + ':\n• ' + d.onlyA.slice(0, 5).map((x) => clip(x, 110)).join('\n• ') : '') + (d.onlyB.length ? '\n\n' + (ms ? 'Hanya dalam ' : 'Only in ') + have[1].name + ':\n• ' + d.onlyB.slice(0, 5).map((x) => clip(x, 110)).join('\n• ') : ''), refs: [], via: 'rules' };
  }
  if (kind === 'details') {
    const lines = rawHave.map((d) => { const k0 = keyDetails(d.text); const fl = formLines(d.text, ms); const k = fl.length || k0.some((x) => x.label !== 'Words') ? k0.filter((x) => x.label !== 'Words') : k0; const all = fl.map((x) => '• ' + x).concat(k.map((x) => '• ' + x.label + ': ' + x.value)); return (have.length > 1 ? d.name + ':\n' : '') + (all.length ? all.join('\n') : (ms ? 'Tiada tarikh, jumlah atau hubungan ditemui.' : 'No dates, amounts or contacts were found.')); });
    return { text: lines.join('\n\n'), refs: [], via: 'rules' };
  }
  if (kind === 'find') return { text: buildFind(rawHave, q, ms), refs: [], via: 'rules' };
  // A direct question (when, how much, who to call, what kind of paper) gets a direct answer from the facts in the paper.
  let direct: { text: string; refs: { doc: string; snippet: string }[] } | null = null;
  if (kind === 'ask') {
    direct = buildDirect(have, q, ms);
    // Nothing in the papers matches and the question is not about a paper at all: send the person to the Assistant instead of saying "no answer".
    if (!direct && !askText(have.map((d) => d.text).join('\n'), q).length && !DOCWORDS.test(norm(q))) return { text: outOfScope(ms), refs: [], via: 'rules', assist: true };
  }
  const { ctx, refs } = context(have, q, kind, 2800);
  const rules0 = kind === 'summary' ? buildSummary(have, ms)
    : kind === 'explain' ? buildExplain(have, ms)
    : direct ? direct.text
    : (refs.length ? (ms ? 'Tempat paling hampir dalam dokumen:\n' : 'The closest places in the paper:\n') + refs.map((r) => '• ' + r.snippet).join('\n') : notFound(ms));
  if (direct && direct.refs.length) refs.splice(0, refs.length, ...direct.refs);
  // A direct answer from the facts in the paper is already exact: the AI is not needed to reword it.
  // In a long paper a date, an amount or a contact is asked about a certain thing, so the AI (when there is one) reads the matching passages instead.
  const factQ = ['when', 'money', 'contact'].includes(qtype(q)); const longDoc = have.some((d) => d.text.length > 3000);
  const places = refs.length ? (ms ? 'Tempat paling hampir dalam dokumen:\n' : 'The closest places in the paper:\n') + refs.map((r) => '• ' + r.snippet).join('\n') : '';
  const rules = direct && factQ && longDoc ? direct.text + (places ? '\n\n' + places : '') : rules0;
  if (direct && !(factQ && longDoc)) return { text: rules, refs, via: 'rules' };
  const task = kind === 'summary' ? (ms ? 'Ringkaskan dokumen ini: apa ia, tujuannya dan perkara paling penting, dalam beberapa poin pendek.' : 'Summarise this document: what it is, its purpose and the most important points, in a few short bullet points.')
    : kind === 'explain' ? (ms ? 'Terangkan dokumen ini dalam bahasa yang senang difahami, ikut susunannya.' : 'Explain this document in simple words, following its order.') : q;
  const rule = ms ? 'Teks di bawah ialah tajuk, bahagian dan petikan paling berkaitan daripada dokumen (mungkin sebahagian daripada dokumen yang lebih panjang). Jawab dalam bahasa yang sama dengan soalan, dengan ayat pendek dan jelas, guna nama, nombor dan tarikh yang ada dalam teks. Jangan reka apa-apa. Jika jawapan tiada dalam teks, katakan begitu.' : 'The text below is the title, the parts and the most relevant passages of the document (it may be part of a longer document). Answer in the same language as the question, in short clear sentences, using the names, numbers and dates that are in the text. Do not invent anything. If the answer is not in the text, say so.';
  // 1. Online AI, when the person chose it in this chat and agreed to send these passages
  let note: string | undefined;
  if (opts.online && onlineOn()) {
    const tail = '\n\n' + (ms ? 'Tugas: ' : 'Task: ') + task; const bigCtx = context(have, q, kind, Math.max(1200, 3880 - rule.length - tail.length - 4)).ctx;
    const r = await onlineAsk(rule + '\n\n' + bigCtx + tail, opts.lang);
    if ('text' in r) return { text: r.text, refs, via: 'online' };
    note = onlineNote(r.why, opts.lang) || undefined;
  }
  // 2. the AI on the phone (free, private)
  try {
    const { smartReady, smartAsk, smartModelName } = await import('./llm');
    if (smartReady() && (refs.length || kind === 'summary' || kind === 'explain')) {
      const t = await smartAsk(task + ' ' + (ms ? 'Jawab hanya daripada teks dokumen. Jika tiada jawapan dalam teks, katakan begitu.' : 'Answer only from the document text. If the answer is not in the text, say so.'), opts.lang, [], opts.onPart, false, ctx);
      if (t && t.trim()) return { text: t.trim(), refs, via: 'phone', model: smartModelName() };
    }
  } catch (e) { /* fall through */ }
  // 3. the written rules, which always work
  return { text: rules, refs, via: 'rules', note };
}
/** The answer, with the page of every place it points to, and a flag when the words of a paper were read poorly. */
export async function answer(kind: AskKind, q: string, docs: { name: string; text: string }[], opts: { lang: string; online: boolean; onPart?: (t: string) => void }): Promise<Answer> {
  const a = await answerCore(kind, q, docs, opts); const used = docs.filter((d) => d.text.trim()); if (!used.length) return a;
  const refs = a.refs.map((r) => { const d = used.find((x) => x.name === r.doc); const pg = d ? pageOfSnippet(d.text, r.snippet) : 0; return pg ? { ...r, page: pg } : r; });
  const weak = used.some((d) => textQuality(d.text.slice(0, 20000)) < 0.75);
  return { ...a, refs, weak };
}
export const langOf = (q: string) => detectLang(q);
export { readableFile, viewHere };

