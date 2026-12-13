// Test for Ask Documents (understanding sentences). Run: node scripts/test-askdocs.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const A = require(path.join(LIB, 'askDocs.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const acts = (q) => { const i = A.readIntent(q); return i.type === 'act' ? i.steps.map((s) => s.act).join('+') : i.type + (i.kind ? ':' + i.kind : '') + (i.tool ? ':' + i.tool : ''); };
const T = (q, want) => ok(acts(q) === want, q, acts(q));
// merge in many ways
['merge these pdf', 'Combine my files', 'gabungkan semua pdf ni', 'cantumkan fail ni', 'satukan semua jadi satu', 'tolong cantum pdf', 'join them please', 'jadikan satu fail'].forEach((q) => T(q, 'merge'));
// compress
['compress this', 'kecilkan saiz fail ni', 'file too big, make it smaller', 'fail ni besar sangat', 'mampatkan pdf'].forEach((q) => T(q, 'compress'));
// chain
T('cantumkan semua ni jadi satu, kecilkan sikit', 'merge+compress'); T('merge them then make it smaller', 'merge+compress'); T('kecilkan lepas tu gabung', 'merge+compress'); T('gabung dan kecilkan', 'merge+compress');
// convert
T('convert my file to PDF', 'topdf'); T('tukar ke pdf', 'topdf'); T('jadikan pdf', 'topdf'); T('make it a pdf', 'topdf'); T('convert to word', 'toword'); T('tukar jadi excel', 'toexcel'); T('ke powerpoint', 'toppt'); T('jadikan gambar', 'topics');
// merge then pdf is just merge
T('merge and convert to pdf', 'merge');
// pages
T('ambil halaman 2-4', 'extract'); T('buang halaman 3', 'remove'); T('remove page 5', 'remove'); T('only pages 1 to 3', 'extract'); T('delete pages 2 and 4', 'remove');
ok(A.pageSpec('muka surat 5 hingga 8') === '5-8' && A.pageSpec('halaman 1,3 dan 5') === '1,3,5' && A.pageSpec('pages 2-4') === '2-4' && A.pageSpec('page 3') === '3' && A.pageSpec('hello') === '', 'pageSpec', [A.pageSpec('muka surat 5 hingga 8'), A.pageSpec('halaman 1,3 dan 5')]);
ok(A.readIntent('ambil halaman 2-4').steps[0].pages === '2-4' && A.readIntent('remove pages 2 and 4').steps[0].pages === '2,4', 'pages kept in the step');
ok(A.readIntent('keluarkan halaman 3').type === 'clarify' && A.readIntent('keluarkan halaman 3').options.length === 2, 'keluarkan is ambiguous so it asks');
// rotate
ok(A.readIntent('putar 180').steps[0].deg === 180 && A.readIntent('rotate to the left').steps[0].deg === 270 && A.readIntent('pusingkan pdf').steps[0].deg === 90, 'rotate degrees');
// split
ok(A.readIntent('split every 2 pages').steps[0].every === 2 && A.readIntent('pecahkan setiap halaman').steps[0].every === 1 && A.readIntent('split pages 1-3').steps[0].pages === '1-3' && A.readIntent('pecahkan fail ni').steps[0].every === undefined, 'split options');
// text and ocr
T('extract text from this image', 'text'); T('ambik tulisan dalam gambar ni', 'text'); T('ocr this', 'ocr'); T('make it searchable', 'ocr'); T('extract pages 2-3', 'extract');
// ask kinds
T('summarise my document', 'ask:summary'); T('rumuskan dokumen ni', 'ask:summary'); T('ringkaskan', 'ask:summary'); T('explain this document', 'ask:explain'); T('terangkan dalam bahasa senang', 'ask:explain'); T('find information in my pdf', 'ask:find'); T('cari tarikh tamat', 'ask:find'); T('compare these two', 'ask:compare'); T('apa beza dua dokumen ni', 'ask:compare'); T('important dates', 'ask:details'); T('tarikh penting', 'ask:details');
T('bila sewa ni tamat?', 'ask:ask'); T('how much is the deposit', 'ask:ask'); T('berapa bayaran bulanan', 'ask:ask');
// summary + pdf
{ const i = A.readIntent('rumuskan dan simpan sebagai pdf'); ok(i.type === 'act' && i.steps[i.steps.length - 1].act === 'report' && i.also === 'summary', 'summary saved as pdf', i); }
// create
T('buat surat berhenti kerja', 'create:letters'); T('write a resignation letter', 'create:letters'); T('make my cv', 'create:cv'); T('nak buat resit', 'create:bizdocs'); T('buat perjanjian hutang', 'create:agreement'); T('create a payslip', 'create:payslip'); T('buat salinan ic', 'create:idcopy'); T('buat gambar pasport', 'create:passport'); T('make a qr code', 'create:qr');
// unknown / empty
T('', 'unknown'); T('hi', 'chat:hello'); T('???', 'unknown');
// plan checks
const pdf = (n) => ({ name: n, kind: 'pdf' }); const img = { name: 'a.jpg', kind: 'image' }; const word = { name: 'a.docx', kind: 'word' }; const txt = { name: 'a.txt', kind: 'text' };
ok(A.planIssue([{ act: 'merge' }], [pdf('a')]).includes('two'), 'merge needs two'); ok(A.planIssue([{ act: 'merge' }], [pdf('a'), img, word]) === '', 'merge pdf, picture and word is fine');
ok(A.planIssue([{ act: 'merge' }], [pdf('a'), txt]).length > 0, 'a text file cannot be merged'); ok(A.planIssue([{ act: 'toword' }], [word]).length > 0, 'to word needs a pdf'); ok(A.planIssue([{ act: 'toword' }], [pdf('a')]) === '', 'pdf to word ok');
ok(A.planIssue([{ act: 'extract' }], [pdf('a')]).includes('Which pages'), 'extract needs pages'); ok(A.planIssue([{ act: 'extract', pages: '1-2' }], [pdf('a')]) === '', 'extract with pages ok');
ok(A.planIssue([{ act: 'compress' }], []).includes('Choose a paper'), 'no paper chosen'); ok(A.planIssue([{ act: 'compress' }], [{ name: 'x', kind: 'pdf', locked: true }]).includes('locked'), 'locked paper stops the action');
ok(A.planIssue([{ act: 'text' }], [{ name: 'x', kind: 'image' }]) === '', 'text from a picture is fine');
ok(A.topdfOk === undefined, 'no stray exports');
ok(A.stepText({ act: 'extract', pages: '2-4' }) === 'Keep only pages 2-4' && A.stepText({ act: 'rotate', deg: 180 }).includes('upside down') && A.stepText({ act: 'split', every: 1 }).includes('every page'), 'step text');
ok(A.ONLINE_STEPS([{ act: 'toword' }]) && !A.ONLINE_STEPS([{ act: 'merge' }]), 'online steps are known'); ok(A.SUGGESTED.length === 21, 'twenty-one suggested prompts');
ok(A.norm('  Cantumkan!!  Ini… ') === 'cantumkan ini', 'norm', A.norm('  Cantumkan!!  Ini… '));

// every idea button does what its name says
{ const want = { 'Amounts': 'ask:ask', 'Who to call': 'ask:ask', 'What paper is this': 'ask:ask', 'Make an Excel file': 'toexcel', 'Make a PowerPoint': 'toppt', 'Make pictures': 'topics', 'Rotate pages': 'rotate', 'Summary as PDF': 'report', 'Summarise': 'ask:summary', 'Make a PDF': 'topdf', 'Join PDFs': 'merge', 'Make it smaller': 'compress', 'Make a Word file': 'toword' };
  Object.keys(want).forEach((t) => { const x = A.IDEAS.find((i) => i.t === t); ok(!!x, 'idea exists: ' + t); if (x) T(x.say, want[t]); });
  const rm = A.IDEAS.find((i) => i.t === 'Remove pages'); ok(rm && rm.fill === 'Remove pages ', 'Remove pages is a fill idea'); T('Remove pages 2', 'remove'); T('Remove pages 2-3', 'remove');
  ok(new Set(A.IDEAS.map((i) => i.t)).size === A.IDEAS.length, 'idea names are unique'); ok(A.IDEAS.length % 3 === 0, 'ideas fill whole rows of three'); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
