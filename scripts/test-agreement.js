// Test for agreements (templates in English and Malay, layout). Run: node scripts/test-agreement.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const A = require(path.join(LIB, 'agreement.ts')); const H = require(path.join(LIB, 'agreementHtml.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const mk = (kind, format, more) => Object.assign(A.newAgreement(kind, format), { date: '2026-12-11', amount: '1500.00', a: { name: 'Ali bin Abu', idNo: '800101-01-1234', address: 'No 1, Jalan A', phone: '' }, b: { name: 'Tan Mei', idNo: '', address: '', phone: '012' }, due: '2027-03-01' }, more || {});
// issues
ok(A.agIssues(A.newAgreement('debt')).length >= 3, 'empty agreement has issues');
ok(A.agIssues(mk('debt', 'my')).length === 0, 'complete lump agreement is fine');
ok(A.agIssues(mk('debt', 'my', { due: '2026-01-01' })).length === 1 && A.agIssues(mk('debt', 'my', { due: '' })).length === 1, 'due date checked');
ok(A.agIssues(mk('loan', 'intl', { plan: 'monthly', first: '2027-01-11', instalment: '250' })).length === 0, 'monthly is fine');
ok(A.agIssues(mk('loan', 'intl', { plan: 'monthly', first: '', instalment: '' })).length === 2 && A.agIssues(mk('loan', 'intl', { plan: 'monthly', first: '2027-01-11', instalment: '2000' })).length === 1, 'monthly checked');
ok(A.agIssues(mk('loan', 'intl', { plan: 'monthly', first: '2027-01-11', instalment: '1' })).length === 1, 'more than 600 payments is refused');
// instalments
ok(JSON.stringify(A.instalments(mk('loan', 'my', { instalment: '400' }))) === '{"n":4,"each":40000,"last":30000}', 'instalments with a smaller last one');
ok(A.instalments(mk('loan', 'my', { instalment: '500' })).last === 50000 && A.instalments(mk('loan', 'my', { instalment: '' })).n === 0, 'even split, empty');
// text
for (const kind of ['debt', 'loan']) for (const fm of ['my', 'intl']) for (const plan of ['lump', 'monthly']) {
  const a = mk(kind, fm, { plan, first: '2027-01-11', instalment: '400', reason: 'a car repair', extra: 'Line one.\n\nLine two.' }); const c = A.clausesOf(a); const t = c.join('|');
  ok(c.length === 8 && c[6] === 'Line one.' && c[7] === 'Line two.' && t.includes('1,500.00') && t.includes('RM'), kind + fm + plan + ' clauses');
  ok(plan === 'lump' ? t.includes(fm === 'my' ? '1 Mac 2027' : '1 March 2027') : t.includes('4') && t.includes('300.00'), kind + fm + plan + ' repayment');
  ok(/faedah/i.test(t) === (fm === 'my') && /interest/.test(t) === (fm === 'intl'), kind + fm + ' no interest in the right language');
  ok(t.includes(fm === 'my' ? 'bagi a car repair' : 'for a car repair'), kind + fm + ' reason'); }
ok(A.clausesOf(mk('debt', 'my', { reason: '' }))[0].indexOf(' bagi ') === -1, 'no reason, no filler');
// the person's own wording replaces the written paragraphs, paragraph by paragraph
{ const b = mk('debt', 'intl', { extra: '' }); const own = A.baseClauses(b).slice(0, 3).concat(['My own paragraph.', '  ']);
  const w = mk('debt', 'intl', { extra: '', cl: own }); const c = A.clausesOf(w);
  ok(c.length === 4 && c[3] === 'My own paragraph.' && A.clausesOf(b).length === 6, 'own wording replaces the paragraphs; blanks are left out');
  ok(A.copyAg(w).cl !== w.cl && A.copyAg(w).cl.length === 5, 'copy keeps own wording as a separate list');
  ok(H.renderAgreement(w).includes('My own paragraph.') && !H.renderAgreement(w).includes('is not a waiver'), 'the page uses the own wording'); }
ok(/acknowledges and confirms/.test(A.clausesOf(mk('debt', 'intl'))[0]) && /undertakes to pay/.test(A.clausesOf(mk('debt', 'intl'))[1]) && /written notice/.test(A.clausesOf(mk('debt', 'intl'))[4]), 'formal debt wording');
ok(/mengakui dan mengesahkan/.test(A.clausesOf(mk('debt', 'my'))[0]) && /notis bertulis/.test(A.clausesOf(mk('debt', 'my'))[4]), 'formal Malay debt wording');
// html
const h = H.renderAgreement(mk('debt', 'my', { place: 'Shah Alam', wit1: 'Siti', extra: '' })); const e = H.renderAgreement(mk('loan', 'intl'));
ok(h.includes('AKUAN HUTANG') && h.includes('ALI BIN ABU') && h.includes('TAN MEI') && h.includes('di Shah Alam') && h.includes('Saksi 1: SITI') && h.includes('Saksi 2') && h.includes('Pemiutang') && h.includes('Penghutang'), 'malay page');
ok(e.includes('LOAN AGREEMENT') && e.includes('Witnessed by:') && e.includes('Lender') && e.includes('Borrower') && !e.includes('Pemiutang'), 'english page');
ok(H.renderAgreement(mk('debt', 'my', { a: { name: '<b>x</b>', idNo: '', address: '', phone: '' } })).includes('&lt;B&gt;X&lt;/B&gt;'), 'names are escaped');
ok((h.match(/height:0.3mm;background:#000/g) || []).length === 4, 'two signature lines and two witness lines');
// copy / search / names
const c1 = mk('debt', 'my'); const c2 = A.copyAg(c1); ok(c2.id !== c1.id && c2.a !== c1.a && c2.a.name === c1.a.name, 'copy is independent');
ok(A.agSearch([c1], 'tan').length === 1 && A.agSearch([c1], 'zzz').length === 0 && A.agSearch([c1], '').length === 1, 'search');
ok(A.agFileName('.pdf') === 'Agreement-my-life-export.pdf' && A.fmtOf('x') === 'my' && A.kindOfAg('zz').k === 'debt', 'names and fallbacks');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);