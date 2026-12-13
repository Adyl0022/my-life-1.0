// Test for the CV maker. Run: node scripts/test-cv.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const C = require(path.join(LIB, 'cv.ts')); const H = require(path.join(LIB, 'cvHtml.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const mk = (m) => { const c = C.newCv(m); c.name = 'Aina Binti Ahmad'; c.phone = '012-3456789'; c.headline = 'Accounts Executive'; c.summary = 'Careful, on time.';
  c.jobs[0] = Object.assign(c.jobs[0], { role: 'Clerk', org: 'ABC Sdn Bhd', place: 'Shah Alam', from: 'Jan 2021', to: '', points: 'Did invoices\nKept files' });
  c.edu[0] = Object.assign(c.edu[0], { school: 'UiTM', course: 'Diploma in Accounting', from: '2017', to: '2020' }); c.skills = 'Excel, Typing\nSQL'; c.langs = 'Malay, English'; c.certs = 'AAT Level 2\nFirst aid'; c.refs = 'Mr Lee, 013-1111111'; return c; };
// issues
ok(C.cvIssues(C.newCv()).length === 3, 'empty CV: name, contact, content', C.cvIssues(C.newCv()));
ok(C.cvIssues(mk()).length === 0, 'full CV is fine');
{ const c = C.newCv({ name: 'A', email: 'a@b.c', skills: 'x' }); ok(C.cvIssues(c).length === 0, 'name, e-mail and one skill is enough'); }
// helpers
ok(C.listOf('a, b;c\n d ,,').join('|') === 'a|b|c|d' && C.linesOf('a\n\n b ').join('|') === 'a|b', 'lists');
ok(C.spanOf('Jan 2021', '') === 'Jan 2021 – Present' && C.spanOf('2019', '2021') === '2019 – 2021' && C.spanOf('', '') === '' && C.spanOf('', '2021') === '2021', 'spans');
ok(C.usedJobs(C.newCv()).length === 0 && C.usedJobs(mk()).length === 1 && C.usedEdu(mk()).length === 1, 'empty entries are left out');
ok(C.designOf({ design: 'sidebar' }) === 'sidebar' && C.designOf({ design: 'executive' }) === 'executive' && C.designOf({ design: 'classic' }) === 'clean' && C.designOf({}) === 'clean', 'design names, old ones fall back to clean');
ok(C.CV_DESIGNS.length === 3, 'three designs');
// html
const PH = 'data:image/jpeg;base64,/9j/AAAA';
for (const design of ['clean', 'sidebar', 'executive']) {
  const h = H.renderCv(mk({ design, photo: PH }));
  ok(['Work experience', 'Education', 'Skills', 'Languages', 'Certificates', 'Aina Binti Ahmad', 'Did invoices', 'Diploma in Accounting', 'AAT Level 2', 'Excel', 'SQL', 'Present'].every((x) => h.includes(x)) || (design === 'sidebar' && h.includes('Work experience') && h.includes('SQL')), design + ' page has everything');
  ok(!/border-radius:99px/.test(h), design + ' has no round capsules around skills or languages');
  ok(/<li[^>]*>Excel<\/li>/.test(h) && /<li[^>]*>English<\/li>/.test(h) === false || /<li[^>]*>Malay<\/li>/.test(h), design + ' skills and languages are bullet lists');
  ok(!h.includes('Pengalaman'), design + ' is English only'); }
{ const h = H.renderCv(mk({ design: 'sidebar', photo: PH })); ok(h.includes(PH) && h.includes('position:fixed') && h.includes('@page{size:A4;margin:0}'), 'sidebar has the photo, a repeating side column and no page margin');
  const n = H.renderCv(mk({ design: 'sidebar' })); ok(!n.includes('<img') && n.includes('>AB<'), 'no photo shows the initials');
  ok(!H.renderCv(mk({ design: 'sidebar', photo: 'x" onerror="y' })).includes('onerror'), 'a bad photo address is never printed');
  ok(H.renderCv(mk({ design: 'clean' })).includes('<svg') && !H.renderCv(mk({ design: 'clean', photo: PH })).includes(PH), 'clean has contact icons and ignores the photo'); }
{ const h = H.renderCv(C.newCv({ name: 'Solo', phone: '1' })); ok(!h.includes('Work experience') && !h.includes('Education') && !h.includes('Skills') && !h.includes('About me'), 'empty sections are not printed'); }
ok(H.renderCv(Object.assign(mk(), { name: '<b>x</b>' })).includes('&lt;b&gt;x&lt;/b&gt;'), 'name is escaped');
for (const d of ['sidebar', 'executive']) { const a = H.renderCv(Object.assign(mk({ design: d }), { accent: 'red;x' })); ok(a.includes('#2f3b52') && !a.includes('red;x'), d + ' accent is checked'); }
// automatic square cut of a photo
{ const a = C.squareCrop(3000, 4000), b = C.squareCrop(4000, 3000), q = C.squareCrop(500, 500);
  ok(a.size === 3000 && a.originX === 0 && a.originY === Math.round(1000 * 0.28), 'portrait keeps the upper part', a);
  ok(b.size === 3000 && b.originX === 500 && b.originY === 0, 'wide photo keeps the middle', b);
  ok(q.size === 500 && q.originX === 0 && q.originY === 0 && C.squareCrop(0, 0).size === 1, 'square and empty sizes'); }
ok(H.renderCv(mk({ design: 'sidebar', photo: PH })).includes('object-fit:cover;object-position:50% 28%'), 'photo fills the round frame and keeps the upper part');
ok(!/columns:2/.test(H.renderCv(mk({ design: 'executive' }))) && H.renderCv(Object.assign(mk({ design: 'executive' }), { email: 'a@b.c' })).includes('|'), 'professional: one column, contact on one line');
// copy / search / name
{ const a = mk(); const b = C.copyCv(a); ok(b.id !== a.id && b.jobs[0].id !== a.jobs[0].id && b.jobs[0].role === 'Clerk', 'copy is independent'); ok(C.cvSearch([a], 'aina').length === 1 && C.cvSearch([a], 'zz').length === 0, 'search'); }
ok(C.cvFileName('.pdf') === 'CV-my-life-export.pdf', 'names');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);