// Ask Documents: the person says what they want in their own words and this works out which AI Studio tools to use.
// Layer 1 (this file): written rules for English, Malay and everyday short forms. It runs on the phone, instantly, with no AI model and nothing sent anywhere.
// Layers 2 and 3 (the AI on the phone, then the translator for other languages) are in askDocsRun.ts and only help when these rules do not understand.
export type ActKind = 'merge' | 'split' | 'extract' | 'remove' | 'rotate' | 'compress' | 'topdf' | 'toword' | 'toexcel' | 'toppt' | 'topics' | 'ocr' | 'text' | 'report';
export type AskKind = 'summary' | 'explain' | 'find' | 'details' | 'compare' | 'ask';
export type Step = { act: ActKind; pages?: string; deg?: 90 | 180 | 270; every?: number };
export type Intent =
  | { type: 'act'; steps: Step[]; also?: AskKind }
  | { type: 'ask'; kind: AskKind }
  | { type: 'create'; tool: string; name: string }
  | { type: 'clarify'; text: string; options: { label: string; say: string }[] }
  | { type: 'chat'; kind: 'hello' | 'thanks' | 'help' | 'who' }
  | { type: 'general' }
  | { type: 'unknown' };

/** Lower case, no accents, no marks, one space between words, so "Cantumkan!!" and "cantumkan" are the same. */
export function norm(s: string): string {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{N}\s\-–,&'.]/gu, ' ').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
}
const W = (list: string) => new RegExp('(?:^|[^a-z0-9])(?:' + list + ')(?![a-z0-9])');

// ---- understanding people who type fast: typos, small talk, questions that are not about the papers ----
const VOC = ('summarize summarise summary summaries explain explanation compare comparison difference different merge combine compress shrink convert extract rotate remove delete split search find document documents paper papers ' +
  'translate simple simply details important information expiry expire expires amount total payment contact overview points rumus rumuskan ringkas ringkaskan ringkasan terangkan terangkanlah jelaskan bandingkan perbezaan gabung gabungkan ' +
  'cantumkan kecilkan mampatkan tukarkan tukar cari carikan dokumen kertas maklumat tarikh jumlah bayaran hubungi dalam tentang halaman muka surat buang padam putar pusingkan pecahkan asingkan tolong').split(' ');
const VSET = new Set(VOC);
const lev = (a: string, b: string): number => { // edit distance where swapping two neighbouring letters counts as one slip
  const m = a.length, n = b.length; const d: number[][] = []; for (let i = 0; i <= m; i++) { d[i] = []; for (let j = 0; j <= n; j++) d[i][j] = i === 0 ? j : j === 0 ? i : 0; }
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[m][n];
};
/** Mends common typing slips before the words are read: "summmarize" and "sumarize" become "summarize". Only words close to a known word are changed. */
export function fixTypos(q: string): string {
  return String(q || '').replace(/[A-Za-z]{5,}/g, (tok) => {
    const w = tok.toLowerCase(); if (VSET.has(w)) return tok;
    const sq = w.replace(/(.)\1{2,}/g, '$1$1'); if (VSET.has(sq)) return sq;
    const sq1 = sq.replace(/(.)\1+/g, '$1'); let best = ''; let bd = 9;
    for (const v of VOC) {
      if (v[0] !== w[0] || Math.abs(v.length - w.length) > 2) continue;
      const d = Math.min(lev(w, v), lev(sq1, v.replace(/(.)\1+/g, '$1')));
      if (d < bd) { bd = d; best = v; }
    }
    return best && bd <= (w.length >= 8 ? 2 : 1) ? best : tok;
  });
}
const FILLER = new Set(('find search look looking for locate show me tell about information info details detail in on at my the this that these those document documents paper papers pdf file files page pages please pls can could you would will i want to need how where is are there any some anything something what which ' +
  'cari carikan carilah tunjuk tunjukkan bagi beritahu maklumat dalam pada di dokumen dokumen kertas fail saya aku tolong boleh nak mahu tak ada apa mana dekat kat ni itu ini yang untuk tentang pasal sebut').split(' '));
/** What is left of a "find" sentence when the command words are taken out: "find information in my pdf" leaves nothing, "find the deposit" leaves "deposit". */
export function cleanQuery(q: string): string {
  return norm(q).replace(/[^a-z0-9À-ɏ ]/g, ' ').split(' ').filter((w) => w && !FILLER.has(w)).join(' ');
}
export const DOCWORDS = W('document|documents|dokumen|paper|papers|kertas|pdf|file|files|fail|page|pages|halaman|muka surat|letter|surat|agreement|perjanjian|contract|kontrak|receipt|resit|invoice|invois|bill|bil|statement|penyata|certificate|sijil|form|borang|policy|polisi|licence|license|lesen|scan|imbasan|attachment|lampiran|clause|klausa|tenancy|sewa');
const GENERAL = W("health|healthy|kesihatan|sihat|sakit|ubat|medicine|doctor|doktor|symptom|simptom|diet|exercise|senaman|weather|cuaca|recipe|resepi|news|berita|football|bola|movie|filem|song|lagu|joke|lawak|bitcoin|crypto|stock|stocks|saham|gold price|harga emas|prayer time|waktu solat|solat|sleep|tidur|steps|langkah|mood|my tasks?|tugasan saya|my spending|belanja saya|budget|bajet|calendar|kalendar|schedule|jadual|capital of|ibu negara|who is|siapa itu|how are you|apa khabar|love|cinta|jodoh|lonely|sedih|sad|bored|bosan|tell me a story|cerita");
export const looksGeneral = (q: string) => { const t = norm(fixTypos(q)); return GENERAL.test(t) && !DOCWORDS.test(t); };
/** Greetings, thanks and "what can you do": answered without needing a paper. */
export function chatKind(q: string): '' | 'hello' | 'thanks' | 'help' | 'who' {
  const t = norm(q); if (!t || t.split(' ').length > 7) return '';
  if (/^(?:hi|hello|hey|hai|helo|hye|salam|assalamualaikum|assalamu alaikum|selamat (?:pagi|petang|malam|tengahari|tengah hari))\b/.test(t)) return 'hello';
  if (/\b(?:thanks|thank you|thx|tq|terima kasih|makasih|tengkiu)\b/.test(t)) return 'thanks';
  if (/(?:who are you|siapa (?:awak|kau|kamu|anda)|awak siapa|kau siapa)/.test(t)) return 'who';
  if (/(?:what can you do|what do you do|how (?:do|to) (?:i )?use|apa (?:awak|kau|boleh) (?:boleh )?buat|boleh buat apa|awak boleh buat apa|macam mana (?:nak )?guna|cara guna|^help$|^tolong$|bantuan)/.test(t)) return 'help';
  return '';
}

// Words for each action. English, Malay, short forms, and some Indonesian that Malay speakers also write.
const ACTS: { act: ActKind; re: RegExp }[] = [
  { act: 'merge', re: W("merge|merging|combine|combined|join|put together|stitch|gabung\\w*|cantum\\w*|satukan|satu kan|jadikan satu|jadi satu|bagi satu|sambung\\w*|campur\\w*|one file|single file|satu fail") },
  { act: 'split', re: W("split|splitting|separate|break up|divide|pecah\\w*|asing\\w*|belah\\w*|bahagi\\w*|berasingan|each page as|setiap muka surat|setiap halaman jadi|satu satu") },
  { act: 'remove', re: W("remove pages?|delete pages?|drop pages?|take out pages?|without pages?|buang\\s+(?:muka surat|halaman|ms|page)\\w*|padam\\s+(?:muka surat|halaman|ms|page)\\w*|hapus\\s+halaman|tanpa halaman|tanpa muka surat") },
  { act: 'extract', re: W("extract pages?|keep pages?|only pages?|just pages?|pick pages?|take pages?|get pages?|ambil\\s+(?:muka surat|halaman|ms|page)\\w*|ambik\\s+(?:muka surat|halaman|ms|page)\\w*|pilih\\s+(?:muka surat|halaman|ms|page)\\w*|(?:muka surat|halaman|ms|page)\\s*[\\d\\-, ]+\\s*(?:sahaja|je|saja|only)") },
  { act: 'rotate', re: W("rotate|rotating|turn (?:it|the|this)(?! (?:in)?to\\b)|flip|putar\\w*|pusing\\w*|pusingkan|terbalik|senget|miring|landscape|potrait|portrait") },
  { act: 'compress', re: W("compress\\w*|shrink\\w*|smaller|reduce (?:the )?size|make it small|lighter|lower size|kecilkan\\w*|kecil kan|mampat\\w*|ringankan|kurangkan saiz|saiz kecil|besar sangat|terlalu besar|too big|too large|tak muat|upload limit") },
  { act: 'toword', re: W("to word|into word|as word|ke word|jadi word|jadikan word|docx|word file|fail word|dokumen word|word document|make (?:a |an )?word|buat word|buatkan word|pdf ke word|convert.*\\bword\\b") },
  { act: 'toexcel', re: W("to excel|into excel|as excel|ke excel|jadi excel|xlsx|excel file|fail excel|make (?:a |an )?excel|buat excel|spreadsheet|lembaran|jadual excel") },
  { act: 'toppt', re: W("to powerpoint|into powerpoint|as powerpoint|ke powerpoint|jadi powerpoint|powerpoint|power point|pptx|ppt|slide deck|make (?:some |a )?slides?|buat slaid|slaid|to slides?|ke slaid") },
  { act: 'topics', re: W("to (?:pictures?|images?|photos?|jpg|jpeg|png)|into (?:pictures?|images?|jpg|png)|as (?:pictures?|images?|jpg|png)|ke gambar|jadi gambar|jadikan gambar|tukar ke jpg|tukar ke png|jpg|jpeg|png") },
  { act: 'ocr', re: W("ocr|searchable|make (?:it )?searchable|boleh dicari|boleh cari|dapat dicari|imbasan boleh") },
  { act: 'text', re: W("(?:to|as|into|ke|jadi|jadikan) (?:a )?(?:txt|text|teks)(?: file| fail)?|(?:txt|text|teks) file|fail (?:txt|teks)|(?:export|save|download|simpan|muat turun)\\b.{0,20}\\b(?:txt|text|teks)|copy (?:the )?words(?: out)?|words out|salin perkataan|extract (?:the )?text|text from|words from|copy (?:the )?text|read (?:the )?text|get (?:the )?text|plain text|ambil teks|ambik teks|ambil tulisan|ambik tulisan|baca tulisan|salin teks|salin tulisan|keluarkan teks|keluarkan tulisan|tulisan (?:dalam|pada|di) (?:gambar|kertas|foto)|teks (?:dalam|pada|di|dari) (?:gambar|kertas|foto)|tulisan (?:dari|dalam) pdf") },
  { act: 'topdf', re: W("to pdf|into pdf|as (?:a )?pdf|convert.*\\bpdf\\b|make (?:it |this )?(?:a )?pdf|save as pdf|ke pdf|jadi pdf|jadikan pdf|tukar.*\\bpdf\\b|buat pdf|buatkan pdf|pdf kan|pdfkan|\\bjadi\\b.*\\bpdf\\b") },
  { act: 'report', re: W("report|laporan|summary pdf|simpan (?:sebagai|jadi) pdf|ringkasan (?:dalam|ke|jadi) pdf|summary as pdf|summary into pdf") },
];
const ASKS: { kind: AskKind; re: RegExp }[] = [
  { kind: 'compare', re: W("compare|comparison|difference|differences|different|same or|versus|vs|banding\\w*|bezakan|beza|perbezaan|sama tak|sama ke|sama ke tak") },
  { kind: 'details', re: W("key details?|important (?:dates?|details?|points?|info)|list (?:the |all )?(?:dates?|amounts?|names?)|senarai\\w* (?:semua )?(?:tarikh|jumlah|nama)|phone numbers?|nombor (?:telefon|tel|fon)|e-?mails?|emel|alamat|addresses|all dates?|dates? (?:in|from)|all amounts?|amounts? (?:in|from)|butiran penting|tarikh penting|maklumat penting|semua tarikh|semua jumlah") },
  { kind: 'summary', re: W("summar\\w*|sum up|tl ?dr|short version|in short|brief\\w*|overview|gist|main points?|key points?|highlights?|rumus\\w*|ringkas\\w*|intisari|inti|garis besar|poin penting|pasal apa|tentang apa|about what|what is (?:this|it) about") },
  { kind: 'explain', re: W("explain\\w*|simple words|simply|easy words?|easy way|in plain|what does (?:this|it|that) mean|meaning of|break (?:it )?down|walk me through|terang\\w*|jelas\\w*|maksud\\w*|apa maksud|senang|mudah|faham\\w*|fahamkan|bagi tahu|ceritakan|cerita") },
  { kind: 'find', re: W("find|search|look for|locate|where (?:is|does|do|can)|which page|cari\\w*|mana (?:ada|dia|satu)|kat mana|dekat mana|di mana|ada tak|ada tulis|ada sebut|mention\\w*") },
];
const CREATES: { re: RegExp; tool: string; name: string }[] = [
  { re: W("letter|surat|resign\\w*|letak jawatan|complaint|aduan|leave letter|surat cuti|surat rasmi|surat tuntutan|surat akuan"), tool: 'letters', name: 'Letters' },
  { re: W("agreement|perjanjian|akuan hutang|loan agreement|debt|hutang"), tool: 'agreement', name: 'Agreement' },
  { re: W("\\bcv\\b|resume|resum[eé]|curriculum vitae|biodata"), tool: 'cv', name: 'CV' },
  { re: W("receipt|invoice|quotation|quote|resit|invois|sebut harga|bil"), tool: 'bizdocs', name: 'Receipts & Invoices' },
  { re: W("pay ?slip|payslip|slip gaji|gaji"), tool: 'payslip', name: 'Pay slip' },
  { re: W("qr|qr code|kod qr"), tool: 'qr', name: 'QR code' },
  { re: W("passport photo|visa photo|gambar pasport|gambar passport|gambar visa|gambar ic|pas ?port ?photo"), tool: 'passport', name: 'Passport photo' },
  { re: W("ic copy|id copy|copy of (?:my )?(?:ic|id)|salinan ic|salinan kad|fotostat ic|fotokopi ic|copy ic|ic depan|ic belakang"), tool: 'idcopy', name: 'ID copy' },
  { re: W("company stamp|cop syarikat|cap syarikat|stamp|cop"), tool: 'stamp', name: 'Company stamp' },
];
const MAKE = W("make|create|write|draft|prepare|generate|build|help me (?:to )?(?:make|write|create)|buat\\w*|bikin|tulis\\w*|cipta\\w*|sediakan|siapkan|karang\\w*|nak|mahu|perlukan|need|i want a|i need a");

/** "pages 2-4", "page 3", "muka surat 5 hingga 8", "halaman 1,3 dan 5" give "2-4", "3", "5-8", "1,3,5". Empty when there is none. */
export function pageSpec(s: string): string {
  const t = norm(s); const m = t.match(/(?:pages?|halaman|muka surat|mukasurat|ms|pg|p\.)\s*(?:no\.?\s*)?(\d[\d\s,\-]*(?:\s*(?:to|hingga|sampai|ke|dan|and|&)\s*\d+)*(?:[\s,]*(?:dan|and|&)\s*\d+)*)/);
  if (!m) return '';
  return m[1].replace(/\s*(?:to|hingga|sampai)\s*/g, '-').replace(/\s*(?:dan|and|&|ke)\s*/g, ',').replace(/\s+/g, '').replace(/,{2,}/g, ',').replace(/^[,\-]+|[,\-]+$/g, '');
}
const NUMW: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, lapan: 8, sembilan: 9, sepuluh: 10 };
const numOf = (x: string) => (NUMW[x] != null ? NUMW[x] : +x);
const NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan|sepuluh)';

/** The first position of each action word, so "merge these and make it smaller" gives merge then compress. */
function found(t: string): { act: ActKind; at: number }[] {
  const out: { act: ActKind; at: number }[] = [];
  for (const a of ACTS) { const m = a.re.exec(t); if (m) out.push({ act: a.act, at: m.index }); }
  return out.sort((x, y) => x.at - y.at);
}
/** Works out what the person wants from one sentence, in English, Malay or everyday short forms. */
export function readIntent(q0: string): Intent {
  const ck = chatKind(q0); if (ck) return { type: 'chat', kind: ck };
  const q = fixTypos(q0); const t = norm(q); if (!t) return { type: 'unknown' };
  let hits = found(t);
  // "extract pages 2-4" (keep) is not "extract text"; a page number tells the two apart.
  const spec = pageSpec(q);
  if (hits.some((h) => h.act === 'text') && /extract|keluarkan|ambil|ambik/.test(t) && spec && !/text|teks|tulisan|words/.test(t)) hits = hits.filter((h) => h.act !== 'text');
  // A remove sentence also contains "pages", so it must not also count as keep.
  if (hits.some((h) => h.act === 'remove')) hits = hits.filter((h) => h.act !== 'extract');
  // "make it a pdf" together with merge/compress is just the output; plain converting only when it is the main job.
  const base = hits.filter((h) => h.act !== 'report');
  const asks = ASKS.filter((a) => a.re.test(t)).map((a) => a.kind);
  const wantReport = hits.some((h) => h.act === 'report') || (asks.includes('summary') && /\bpdf\b/.test(t) && /(as|jadi|ke|into|sebagai|save|simpan)/.test(t));
  if (/keluarkan\s+(?:muka surat|halaman|ms|page)/.test(t) && spec) return { type: 'clarify', text: 'Do you want to keep these pages, or remove them?', options: [{ label: 'Keep pages ' + spec, say: 'extract pages ' + spec }, { label: 'Remove pages ' + spec, say: 'remove pages ' + spec }] };
  if (base.length) {
    const steps: Step[] = [];
    for (const h of base) {
      if (steps.some((s) => s.act === h.act)) continue;
      const s: Step = { act: h.act };
      if (h.act === 'extract' || h.act === 'remove') { if (spec) s.pages = spec; }
      if (h.act === 'rotate') s.deg = /180|upside|terbalik|terbalikkan/.test(t) ? 180 : /(?:^|\W)(?:left|kiri|270|anti)/.test(t) ? 270 : 90;
      if (h.act === 'split') {
        const ev = t.match(new RegExp('(?:every|each|setiap|tiap|per|bagi)\\s*' + NUM + '?\\s*(?:pages?|halaman|muka surat|ms)')) || t.match(new RegExp(NUM + '\\s*(?:pages?|halaman|muka surat|ms)\\s*(?:each|every|satu fail|per file|setiap fail|sefail)'));
        if (ev) s.every = ev[1] ? Math.max(1, Math.min(50, numOf(ev[1]))) : 1;
        else if (/each page|every page|per page|page by page|satu satu|setiap muka surat|setiap halaman|tiap halaman|halaman demi halaman/.test(t)) s.every = 1;
        else if (spec) s.pages = spec;
      }
      steps.push(s);
    }
    // order that makes sense whatever the sentence order: join first, shape the pages, shrink last, convert at the end
    const rank: Record<ActKind, number> = { merge: 1, ocr: 2, remove: 3, extract: 3, rotate: 4, split: 5, compress: 6, text: 7, topdf: 8, toword: 9, toexcel: 9, toppt: 9, topics: 9, report: 10 };
    steps.sort((a, b) => rank[a.act] - rank[b.act]);
    // convert-to-pdf next to merge or compress adds nothing: both already give a PDF
    const clean = steps.filter((s) => !(s.act === 'topdf' && steps.some((x) => ['merge', 'compress', 'split', 'extract', 'remove', 'rotate', 'ocr'].includes(x.act))));
    if (wantReport) return { type: 'act', steps: clean.concat([{ act: 'report' }]), also: asks.find((k) => k !== 'ask') };
    return { type: 'act', steps: clean };
  }
  if (wantReport) return { type: 'act', steps: [{ act: 'report' }], also: 'summary' };
  // making a new paper (letter, CV, receipt ...)
  if (MAKE.test(t)) { const c = CREATES.find((x) => x.re.test(t)); if (c) return { type: 'create', tool: c.tool, name: c.name }; }
  if (!asks.length && looksGeneral(q)) return { type: 'general' };
  if (asks.length) { const order: AskKind[] = ['compare', 'details', 'summary', 'explain', 'find']; const k = order.find((x) => asks.includes(x)) as AskKind; return { type: 'ask', kind: k }; }
  // any other question about the paper
  if (/\?|^(?:what|when|where|who|why|how|which|is|are|do|does|did|can|will|siapa|apa|bila|bilakah|mana|kenapa|mengapa|berapa|bagaimana|macam mana|boleh|ada|adakah)\b/.test(t) || t.split(' ').length >= 3) return { type: 'ask', kind: 'ask' };
  return { type: 'unknown' };
}

// ---- What the chosen papers allow ----
export type SrcKind = 'pdf' | 'word' | 'image' | 'text' | 'other';
export type SrcInfo = { name: string; kind: SrcKind; locked?: boolean; pages?: number; size?: number };
export const MAX_DOCS = 6;
export const NEED_PDF_ONLINE: ActKind[] = ['toword', 'toexcel', 'toppt'];
/** The reason an action cannot run on the chosen papers, or '' when it can. Said in plain words. */
export function stepIssue(s: Step, docs: SrcInfo[]): string {
  const n = docs.length; const pdfs = docs.filter((d) => d.kind === 'pdf').length; const conv = docs.filter((d) => d.kind === 'pdf' || d.kind === 'word' || d.kind === 'image').length;
  if (!n) return 'Choose a paper first. Tap + Add.';
  if (docs.some((d) => d.locked) && s.act !== 'text') return 'One of the papers is locked. Unlock it first with Unlock a PDF.';
  switch (s.act) {
    case 'merge': return conv < 2 ? 'Merging needs at least two papers (PDF, Word or pictures). Add another.' : conv < n ? 'Some papers cannot be joined into a PDF. Remove them or choose PDF, Word or pictures.' : '';
    case 'split': case 'extract': case 'remove': case 'rotate': case 'compress': case 'ocr': return conv < n ? 'This works on PDF, Word or pictures. Remove the others.' : '';
    case 'toword': case 'toexcel': case 'toppt': case 'topics': return pdfs < n ? 'This needs PDF files. Choose a PDF.' : '';
    case 'topdf': return conv < n ? 'Only Word files and pictures can be made into a PDF here.' : '';
    case 'text': return n < 1 ? '' : '';
    case 'report': return '';
  }
  return '';
}
export function planIssue(steps: Step[], docs: SrcInfo[]): string {
  for (const s of steps) { const x = stepIssue(s, docs); if (x) return x; }
  if (steps.some((s) => (s.act === 'extract' || s.act === 'remove') && !s.pages)) return 'Which pages? Say for example "pages 2-4".';
  return '';
}
export const ACT_LABEL: Record<ActKind, string> = {
  merge: 'Join the papers into one PDF', split: 'Split into separate files', extract: 'Keep only some pages', remove: 'Remove some pages', rotate: 'Turn the pages around', compress: 'Make the file smaller',
  topdf: 'Make a PDF', toword: 'Make a Word file (online)', toexcel: 'Make an Excel file (online)', toppt: 'Make a PowerPoint file (online)', topics: 'Make a picture of each page', ocr: 'Make the words searchable', text: 'Copy out the words', report: 'Save the answer as a PDF',
};
export const stepText = (s: Step): string => {
  if (s.act === 'extract') return 'Keep only pages ' + (s.pages || '…');
  if (s.act === 'remove') return 'Remove pages ' + (s.pages || '…');
  if (s.act === 'rotate') return 'Turn the pages ' + (s.deg === 180 ? 'upside down' : s.deg === 270 ? 'to the left' : 'to the right');
  if (s.act === 'split') return s.every ? 'Split every ' + (s.every === 1 ? 'page' : s.every + ' pages') + ' into its own file' : s.pages ? 'Split into pages ' + s.pages : ACT_LABEL.split;
  return ACT_LABEL[s.act];
};
export const ONLINE_STEPS = (steps: Step[]) => steps.some((s) => NEED_PDF_ONLINE.includes(s.act));
/** The ideas on the start screen and the bar above the message box. Each one does its own job. The first six are about understanding the paper, then come the ones that make something from it, then quick answers and page tools. An idea with fill puts its words in the message box for you to finish, instead of sending. */
export const IDEAS: { t: string; say: string; icon: string; fill?: string }[] = [
  { t: 'Summarise', say: 'Summarise this document', icon: 'text' },
  { t: 'Explain simply', say: 'Explain this document in simple words', icon: 'bulb' },
  { t: 'Key details', say: 'Show the key details', icon: 'list' },
  { t: 'Find a word', say: 'Find information in my paper', icon: 'search' },
  { t: 'Dates and expiry', say: 'When does it end?', icon: 'calendar' },
  { t: 'Compare', say: 'Compare these papers', icon: 'compare' },
  { t: 'Make a PDF', say: 'Convert my file to PDF', icon: 'convert' },
  { t: 'Join PDFs', say: 'Merge multiple PDF files', icon: 'merge' },
  { t: 'Make it smaller', say: 'Make the file smaller', icon: 'shrink' },
  { t: 'Copy the words', say: 'Extract text from my file', icon: 'image' },
  { t: 'Split pages', say: 'Split every page into its own file', icon: 'split' },
  { t: 'Make a Word file', say: 'Convert my file to Word', icon: 'word' },
  { t: 'Amounts', say: 'How much is the total amount?', icon: 'money' },
  { t: 'Who to call', say: 'Who can I call about this?', icon: 'phone' },
  { t: 'What paper is this', say: 'What kind of paper is this?', icon: 'info' },
  { t: 'Make an Excel file', say: 'Convert my file to Excel', icon: 'table' },
  { t: 'Make a PowerPoint', say: 'Convert my file to PowerPoint', icon: 'slides' },
  { t: 'Make pictures', say: 'Turn my file into pictures', icon: 'image' },
  { t: 'Rotate pages', say: 'Rotate the pages', icon: 'rotate' },
  { t: 'Summary as PDF', say: 'Make a summary PDF', icon: 'text' },
  { t: 'Remove pages', say: 'Remove pages', icon: 'remove', fill: 'Remove pages ' },
];
export const SUGGESTED = IDEAS.map((x) => x.say);
/** Short, friendly answer line for a plan, used in the chat. */
export const planText = (steps: Step[]) => steps.map((s, i) => (i + 1) + '. ' + stepText(s)).join('\n');
