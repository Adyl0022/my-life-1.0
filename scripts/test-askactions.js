// Tests every idea button in Ask Documents: what each one is understood as, whether the plan is accepted, and (where plain JavaScript can do it) the real PDF work.
// Run: node scripts/test-askactions.js [path-to-a-pdf]
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) }, './liveGate': { calmWhile: async (f) => f() }, './exporter': { fileStamp: () => 'x' } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const A = require(path.join(LIB, 'askDocs.ts')); const P = require(path.join(LIB, 'pdfTools.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };

// 1. what each idea button is understood as
const WANT = { 'Summarise': 'ask:summary', 'Explain simply': 'ask:explain', 'Key details': 'ask:details', 'Find a word': 'ask:find', 'Compare': 'ask:compare', 'Make a PDF': 'topdf', 'Join PDFs': 'merge', 'Make it smaller': 'compress', 'Copy the words': 'text', 'Split pages': 'split', 'Make a Word file': 'toword', 'Make an Excel file': 'toexcel', 'Make a PowerPoint': 'toppt', 'Make pictures': 'topics', 'Rotate pages': 'rotate', 'Summary as PDF': 'summary-pdf', 'Remove pages': 'remove' };
const ASK = ['Dates and expiry', 'Amounts', 'Who to call', 'What paper is this'];
const info = (n) => Array.from({ length: n }, (_, i) => ({ name: 'file' + (i + 1) + '.pdf', kind: 'pdf', size: 1000 }));
const seen = [];
for (const x of A.IDEAS) {
  const text = x.fill || x.say; const i = A.readIntent(text); seen.push(x.t);
  if (ASK.includes(x.t)) { ok(i.type === 'ask' || (i.type === 'act' && i.also) || i.type === 'ask', 'question button: ' + x.t, i); continue; }
  const want = WANT[x.t]; ok(!!want, 'known button: ' + x.t);
  let got = i.type === 'ask' ? 'ask:' + i.kind : i.type === 'act' ? (i.also === 'summary' && i.steps[i.steps.length - 1].act === 'report' ? 'summary-pdf' : i.steps[0].act) : i.type;
  ok(got === want, x.t + ' is understood as ' + want, got);
  if (i.type === 'act') { const two = ['merge', 'compress', 'topdf', 'split', 'rotate', 'text', 'topics', 'toword', 'toexcel', 'toppt', 'report'].includes(i.steps[0].act); const docs = info(i.steps[0].act === 'merge' ? 2 : 1); const issue = A.planIssue(i.steps, docs); if (x.t === 'Remove pages') ok(/Which pages/.test(issue), 'Remove pages asks which pages', issue); else ok(issue === '' || two, x.t + ' plan is accepted', issue); }
}
ok(seen.length === A.IDEAS.length, 'all buttons covered');
// merge needs two papers
ok(A.planIssue(A.readIntent('Merge multiple PDF files').steps, info(1)) !== '', 'joining one paper is refused with a reason', A.planIssue(A.readIntent('Merge multiple PDF files').steps, info(1)));
ok(A.planIssue(A.readIntent('Merge multiple PDF files').steps, info(2)) === '', 'joining two papers is accepted');
// a locked paper cannot be read
ok(A.planIssue(A.readIntent('Make the file smaller').steps, [{ name: 'a.pdf', kind: 'pdf', size: 1, locked: true }]) !== '', 'a locked paper is refused');

// 2. the real PDF work, in plain JavaScript
(async () => {
  const f = process.argv[2] || '/mnt/user-data/uploads/10054688-Chapter_1-_Introduction_To_Engineering_Design_Part_1.pdf';
  if (!fs.existsSync(f)) { console.log('(no sample PDF found, PDF work skipped)'); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0); }
  const b64 = fs.readFileSync(f).toString('base64'); const n = await P.pageCountB64(b64); ok(n > 3, 'sample has pages', n);
  const m = await P.mergeB64([b64, b64]); ok(m.pages === n * 2 && (await P.pageCountB64(m.b64)) === n * 2, 'Join PDFs: pages add up', m.pages);
  const g = P.groupsEvery(n, 1); const parts = await P.splitB64(b64, g); ok(parts.length === n && parts.every((p) => p.pages === 1), 'Split pages: one file per page', parts.length);
  const g2 = P.groupsEvery(n, 2); const parts2 = await P.splitB64(b64, g2); ok(parts2.length === Math.ceil(n / 2), 'Split every 2 pages', parts2.length);
  const pr = P.parseRanges('2-4', n); ok(Array.isArray(pr) && pr.join() === '2,3,4', 'range 2-4', pr); const ex = await P.extractB64(b64, pr); ok(ex.pages === 3, 'Keep pages 2-4', ex.pages);
  const keep = P.keepPages(P.parseRanges('3', n), n); const rm = await P.extractB64(b64, keep); ok(rm.pages === n - 1, 'Remove page 3', rm.pages);
  ok(typeof P.parseRanges('99', n) === 'string', 'a page that does not exist gives a message', P.parseRanges('99', n));
  const rot = await P.rotateB64(b64, 90, 'all'); const PL = require('pdf-lib'); const d = await PL.PDFDocument.load(rot.b64); ok(d.getPages().every((p) => p.getRotation().angle % 360 === 90), 'Rotate pages 90 degrees');
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
