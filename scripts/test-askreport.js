// Tests for reading long papers (reports, letters) in Ask Documents. Run: node scripts/test-askreport.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = {
  'react-native': { Platform: { OS: 'android' } },
  './documents': { scanPhoto: async () => null, guessType: () => '', readText: async () => '', validDate: (s) => !isNaN(new Date(s).getTime()), ymd: (d) => d, typeOf: () => '' },
  './docCats': { catKeyOf: () => '', findCat: () => null },
};
const origLoad = Module._load; const origResolve = Module._resolveFilename;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const D = require(path.join(LIB, 'docAi.ts')); const B = require(path.join(LIB, 'askAnswer.ts')); const W = require(path.join(LIB, 'pdfWords.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };

// a report whose lines were wrapped by the page
const wrap = (t, n = 100) => { const out = []; let cur = ''; t.split(' ').forEach((w) => { if ((cur + ' ' + w).trim().length > n) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; }); if (cur.trim()) out.push(cur.trim()); return out.join('\n'); };
const REPORT = ['LAPORAN PENILAIAN AWAL KESELAMATAN', 'SISTEM MY APP 1.0', 'Disediakan oleh pasukan pembangun', '10 Disember 2026', '',
  '1. TUJUAN DAN SKOP', wrap('Dokumen ini disediakan sebagai rekod penilaian awal oleh pasukan pembangun My App 1.0 bagi membantu menunjukkan kawalan yang dikenal pasti dan perkara yang masih memerlukan pengesahan. Skop semakan adalah baca sahaja.'), '',
  '2. DAPATAN UTAMA', wrap('Dapatan pertama ialah kunci penyulitan boleh gagal diperoleh dan data disimpan tanpa penyulitan. Dapatan kedua ialah polisi akses pangkalan data belum disahkan dalam persekitaran sebenar. Kedua-dua perkara ini berisiko tinggi.'), '',
  '3. PELANTIKAN PEGAWAI', wrap('Pekeliling menetapkan keperluan pelantikan pegawai perlindungan data jika pemprosesan melibatkan lebih 20,000 subjek data. Pemilik projek perlu menentukan ambang sebenar berdasarkan operasi.'), '',
  '4. KESIMPULAN', wrap('Laporan ini bukan sijil pematuhan. Semua dapatan perlu disahkan oleh penasihat undang-undang yang berkelayakan sebelum sebarang dakwaan dibuat. Hubungi support@myapp.test untuk soalan.')].join('\n');

ok(D.isHeading('1. TUJUAN DAN SKOP') && D.isHeading('KESIMPULAN') && !D.isHeading('10 Disember 2026') && !D.isHeading('Dokumen ini disediakan sebagai rekod.'), 'headings');
ok(D.headingsOf(REPORT).length === 4, 'four headings', D.headingsOf(REPORT));
ok(D.sentencesOf('Versi 1.0 ialah versi pertama. Bil. 2 Tahun 2025 menetapkan sesuatu yang penting.').length === 2, 'sentences keep 1.0 and Bil.', D.sentencesOf('Versi 1.0 ialah versi pertama. Bil. 2 Tahun 2025 menetapkan sesuatu yang penting.'));
const un = D.unwrap(REPORT); ok(un.split('\n').filter((l) => l.length > 150).length >= 3, 'wrapped lines are joined');
ok(B.typeOf(REPORT, false) === 'a report' && B.typeOf(REPORT, true) === 'laporan', 'a report is a report', B.typeOf(REPORT, false));
ok(B.typeOf('Dear Mr Tan,\nThank you for your letter. Our ref: AB/12.\nYours sincerely,\nLim', false) === 'a letter', 'a letter');
const docs = [{ name: 'r.pdf', raw: REPORT, text: D.passagesText(REPORT) }];
const sum = B.buildSummary(docs, false); ok(/Looks like a report/.test(sum) && /What it covers/.test(sum) && /Tujuan dan skop: Dokumen ini/.test(sum), 'summary lists the parts', sum);
const sum2 = B.buildSummary(docs, true); ok(/Jenis: laporan/.test(sum2), 'summary in Malay');
const ex = B.buildExplain(docs, false); ok(/Part by part/.test(ex) && /Dapatan utama/.test(ex), 'explain goes part by part', ex);
const typ = B.buildDirect(docs, 'What kind of paper is this?', false); ok(typ && /This looks like a report/.test(typ.text) && /Title: LAPORAN PENILAIAN/.test(typ.text) && /Language: Malay/.test(typ.text), 'type answer has title and language', typ && typ.text);
const abt = B.buildDirect(docs, 'ini tentang apa', true); ok(abt && /Jenis: laporan/.test(abt.text), 'about answers like a summary', abt && abt.text);
// a question finds the right place, also when the word has another ending (dilantik / pelantikan)
const ps = D.askText(docs[0].text, 'Siapa perlu dilantik', 3); ok(ps.length && /pelantikan pegawai/.test(ps[0].text), 'stem match', ps);
const em = D.askText(docs[0].text, 'what is the email', 3); ok(true, 'no crash');
// text read one word per line is joined back
const words = Array.from({ length: 60 }, (_, i) => ['Dokumen', 'ini', 'ialah', 'laporan'][i % 4]).join('\n');
ok(D.reflow(words).indexOf('\n') < 0 && /^Dokumen ini ialah laporan/.test(D.reflow(words)), 'one word per line is joined');
ok(D.reflow('Satu\ndua tiga empat lima enam tujuh lapan\nsembilan sepuluh') === 'Satu\ndua tiga empat lima enam tujuh lapan\nsembilan sepuluh', 'normal text is left alone');
// a long paper is spread: the summary takes sentences from the whole paper, not only the top
const LONG = Array.from({ length: 40 }, (_, i) => 'Perkara nombor ' + (i + 1) + ' menerangkan bahagian ' + (i + 1) + ' bagi projek ini dengan jelas dan teliti.' + (i === 38 ? ' Kesimpulan akhir ialah projek ini perlu disemak semula.' : '')).join(' ');
const sm = D.summarize(LONG, 4); ok(sm.length === 4 && /nombor (3\d|4\d)\b/.test(sm[3]) && /nombor ([1-9]|10)\b/.test(sm[0]), 'summary covers the whole paper', sm);

// a PDF where every word sits in a box of its own (like the one that was read as one word per line)
(async () => {
  try {
    const { PDFDocument, StandardFonts } = require('pdf-lib');
    const doc = await PDFDocument.create(); const pg = doc.addPage([595, 842]); const font = await doc.embedFont(StandardFonts.Helvetica);
    ['LAPORAN TAHUNAN', 'Jumlah jualan ialah RM 1,200 pada tahun ini.', 'Hubungi kami di ali@test.my untuk maklumat.'].forEach((line, li) => { let x = 50; line.split(' ').forEach((w) => { pg.drawText(w, { x, y: 780 - li * 20, size: 12, font }); x += font.widthOfTextAtSize(w + ' ', 12); }); });
    const b64 = Buffer.from(await doc.save()).toString('base64'); const r = await W.pdfWords(b64);
    const lines = r.text.split('\n').filter(Boolean);
    ok(lines.length === 3 && lines[1] === 'Jumlah jualan ialah RM 1,200 pada tahun ini.', 'words in separate boxes stay on one line', lines);
  } catch (e) { ok(false, 'pdf test crashed', String(e && e.message)); }
  console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : 'all ' + pass + ' passed'); process.exit(fail ? 1 : 0);
})();
