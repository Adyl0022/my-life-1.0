// Tests for Ask Documents upgrades: phrase search, page numbers, rich text readers, more ways to ask. Run: node scripts/test-askupgrade.js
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
const D = require(path.join(LIB, 'docAi.ts')); const B = require(path.join(LIB, 'askAnswer.ts')); const T = require(path.join(LIB, 'textFrom.ts'));
let I; try { I = require(path.join(LIB, 'askDocs.ts')); } catch (e) { I = null; }
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };

// 1. phrase search
const tx = 'Design is fun.\nThe design process has five steps.\nAnother design idea.\nProcess of design: the design process again.\nProcess only.';
const ph = D.findPhrase(tx, 'design process');
ok(ph.total === 2, 'phrase counted as a phrase', ph.total);
ok(ph.lines.length === 2 && ph.lines[0].no === 2, 'phrase lines', ph.lines.map((l) => l.no));
ok(D.findPhrase(tx, 'process design').total === 0, 'reverse phrase is not a match');
const f = B.buildFind([{ name: 'a.pdf', text: tx }], 'design process', false);
ok(/phrase "design process" 2 times/.test(f), 'buildFind phrase text', f);
const f2 = B.buildFind([{ name: 'a.pdf', text: 'Only design here.\nAnd process there.' }], 'design process', false);
ok(/not in this paper/.test(f2) && /Found "design process"/.test(f2), 'buildFind falls back to words', f2);
ok(/Found "design" 3 times/.test(B.buildFind([{ name: 'a', text: tx }], 'design', false)) || /Found "design" \d+ times/.test(B.buildFind([{ name: 'a', text: tx }], 'design', false)), 'single word still works');

// 2. page numbers
const pages = 'First page about rent and deposit.\n\f\nSecond page talks about the deadline on 5 March 2027.\n\f\nThird page signatures.';
ok(D.pageOfSnippet(pages, 'Second page talks about the deadline on 5 March 2027.') === 2, 'page 2');
ok(D.pageOfSnippet(pages, 'Third page signatures…') === 3, 'page 3 with ellipsis');
ok(D.pageOfSnippet('one page only', 'one page only') === 0, 'single page has no number');
ok(D.pageOfSnippet(pages, 'not there at all in the paper') === 0, 'unknown snippet');
ok(D.pagesIn(pages) === 3 && D.pagesIn('x') === 1, 'pages in');

// 3. readers
const html = '<html><head><style>p{color:red}</style><title>T</title></head><body><h1>Rent &amp; deposit</h1><p>Pay RM1,200 by <b>5 March</b>.</p><script>alert(1)</script><table><tr><td>A</td><td>B</td></tr></table></body></html>';
const h = T.htmlToText(html); ok(/Rent & deposit/.test(h) && /Pay RM1,200 by 5 March\./.test(h) && !/alert|color:red/.test(h) && /A \| B/.test(h), 'html text', h);
const rtf = '{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}\\f0\\fs24 Hello \\b world\\b0\\par Second line caf\\\'e9 \\u8364? ok\\par}';
const r = T.rtfToText(rtf); ok(/Hello world/.test(r) && /Second line/.test(r) && !/Arial|fonttbl/.test(r) && /€/.test(r), 'rtf text', r);
const odf = '<office:text><text:p>Sewa RM800</text:p><text:p>Bayar pada<text:s text:c="2"/>1 haribulan<text:line-break/>setiap bulan</text:p><table:table-row><table:table-cell><text:p>A</text:p></table:table-cell><table:table-cell><text:p>B</text:p></table:table-cell></table:table-row></office:text>';
const o = T.odfToText(odf); ok(/Sewa RM800/.test(o) && /1 haribulan\nsetiap bulan/.test(o) && /A \| B/.test(o), 'odf text', o);

// 4. more ways to ask
const A = require(path.join(LIB, 'askDocs.ts'));
const W = { 'tl;dr': 'summary', 'senarai tarikh': 'details', 'nombor telefon': 'details', 'phone number': 'details', 'alamat': 'details', 'list all names': 'details', 'senaraikan semua jumlah wang': 'details', 'cari design process': 'find', 'summarise': 'summary' };
Object.keys(W).forEach((q) => { const r = A.readIntent(q); ok(r.type === 'ask' && r.kind === W[q], 'intent: ' + q, r); });
ok(B.qtype('berapa halaman dokumen ini') === 'size' && B.qtype('how many pages') === 'size', 'page count question');
const dd = B.buildDirect([{ name: 'a', text: 'x y z', raw: pages }], 'how many pages is it', false);
ok(dd && /3 pages/.test(dd.text), 'page count answer', dd);

console.log('passed ' + pass + ', failed ' + fail); process.exit(fail ? 1 : 0);
