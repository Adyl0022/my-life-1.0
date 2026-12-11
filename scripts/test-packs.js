// Test for Packs (src/lib/packs.ts): the list, what goes into the ZIP, locked papers, warnings. Made-up papers, no phone needed.
// Run: node scripts/test-packs.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const P = require(path.join(LIB, 'packs.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const inDays = (n) => ymd(new Date(Date.now() + n * 86400000));
const docs = [
  { id: 1, type: 'mykad', title: 'MyKad', photo: 'd/1.jpg', remind: 'off' },
  { id: 2, type: 'passport', title: 'Passport', photos: ['d/2a.jpg', 'd/2b.jpg'], expiry: inDays(24), remind: 'off' },
  { id: 3, type: 'other', title: 'Payslip', photo: 'd/3.png', remind: 'off' },
  { id: 4, type: 'bank', title: 'Bank card', photo: 'd/4.jpg', lock: true, remind: 'off' },
  { id: 5, type: 'other', title: 'Note only', remind: 'off' },
  { id: 6, type: 'other', title: 'Old licence', photo: 'd/6.jpg', expiry: inDays(-3), remind: 'off' },
  { id: 7, type: 'other', title: 'Web photo', photo: 'data:image/jpeg;base64,xx', remind: 'off' },
];
let s = P.EMPTY_PACKS;
s = P.addPack(s, '  Loan: pack/2026 ', [1, 3, 4, 3]); ok(s.packs.length === 1 && s.packs[0].name === 'Loan pack2026' && s.packs[0].id === 1 && s.next === 2, 'pack added, name cleaned', s);
ok(s.packs[0].docs.join() === '1,3,4', 'same paper only once');
ok(P.nameTaken(s, 'loan pack2026') && !P.nameTaken(s, 'Visa') && !P.nameTaken(s, 'Loan pack2026', 1), 'name taken ignores case and itself');
s = P.addPack(s, 'Visa', [2, 99]); ok(s.packs[0].name === 'Visa' && s.packs.length === 2, 'newest pack first');
ok(P.packPapers(s.packs[0], docs).map((d) => d.id).join() === '2', 'a paper that no longer exists drops out quietly');
s = P.editPack(s, 1, { name: 'Loan', docs: [1, 5] }); ok(s.packs.find((p) => p.id === 1).name === 'Loan' && s.packs.find((p) => p.id === 1).docs.join() === '1,5' && s.packs.find((p) => p.id === 2).name === 'Visa', 'rename and change papers, other pack untouched');
ok(P.editPack(s, 77, { name: 'x' }).packs.length === 2, 'unknown pack changes nothing');
ok(P.dropPack(s, 1).packs.length === 1 && P.dropPack(s, 1).packs[0].id === 2, 'pack deleted');
ok(P.cleanPack('a'.repeat(90)).length === 40, 'name length limit');

const visa = { id: 9, name: 'Visa', docs: [1, 2, 3, 4, 5, 6, 7], at: 1 };
const r = P.packSend(visa, docs);
ok(r.papers === 7 && r.recs.length === 4, 'four papers go into the ZIP', r.recs.map((x) => x.name));
ok(r.locked.map((d) => d.title).join() === 'Bank card', 'locked paper never goes in');
ok(r.noPic.map((d) => d.title).join() === 'Note only,Web photo', 'paper with no real picture is left out (web photo too)');
ok(r.recs.find((x) => x.name === 'Passport').pages.length === 2 && r.recs.find((x) => x.name === 'Passport').kind === 'scan', 'two pictures become pages');
ok(r.recs.find((x) => x.name === 'Payslip.png').mime === 'image/png', 'png keeps its type');
ok(r.pictures === 5, 'five pictures', r.pictures);
ok(r.warn.length === 2 && r.warn[0].text === 'Passport ends in 24 days' && r.warn[1].text === 'Old licence ended 3 days ago', 'warnings for papers ending soon or ended', r.warn);
ok(P.packSend({ id: 1, name: 'x', docs: [], at: 0 }, docs).recs.length === 0, 'empty pack sends nothing');
ok(P.packSend(visa, []).papers === 0, 'no papers at all does not crash');
// ---- Files from the phone's storage ----
const fl = [{ id: 11, name: 'Payslip.pdf', kind: 'pdf', mime: 'application/pdf', uri: 'f/11.pdf', size: 2000, at: 1, src: 'upload' }, { id: 12, name: 'Scan', kind: 'scan', mime: 'image/jpeg', uri: 'f/12a.jpg', pages: ['f/12a.jpg', 'f/12b.jpg'], size: 0, at: 2, src: 'scan' }, { id: 13, name: 'Gone.png', kind: 'image', mime: 'image/png', uri: 'f/13.png', size: 10, at: 3, src: 'upload', del: 5 }];
let fs2 = P.addPack(P.EMPTY_PACKS, 'Loan', [1], Date.now(), [11, 12, 13, 11]);
ok(fs2.packs[0].files.join() === '11,12,13', 'files kept once each', fs2.packs[0].files);
ok(P.addPack(P.EMPTY_PACKS, 'x', [1]).packs[0].files === undefined, 'an old style pack has no files');
ok(P.packFiles(fs2.packs[0], fl).map((f) => f.id).join() === '11,12', 'a deleted or missing file drops out');
const rs = P.packSend(fs2.packs[0], docs, new Date(), fl);
ok(rs.files === 2 && rs.recs.length === 3 && rs.pictures === 1 + 1 + 2, 'files go into the ZIP with the papers', { files: rs.files, recs: rs.recs.length, pictures: rs.pictures });
ok(P.packSend(fs2.packs[0], docs).files === 0, 'no file list given means no files');
fs2 = P.editPack(fs2, fs2.packs[0].id, { files: [12] }); ok(fs2.packs[0].files.join() === '12' && fs2.packs[0].docs.join() === '1', 'edit files only keeps the papers');
fs2 = P.editPack(fs2, fs2.packs[0].id, { name: 'Loan 2' }); ok(fs2.packs[0].files.join() === '12', 'rename keeps the files');
ok(P.packSend({ id: 3, name: 'f', docs: [], files: [11], at: 0 }, [], new Date(), fl).recs.length === 1, 'a pack of files only can be sent');

console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);