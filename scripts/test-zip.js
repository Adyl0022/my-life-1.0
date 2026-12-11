// Test for making and opening ZIP files in Files (src/lib/filesZip.ts). Made-up files and a fake phone storage, no phone needed.
// Run: node scripts/test-zip.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib'); const disk = {};
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': {
  cacheDirectory: 'cache/', documentDirectory: 'doc/',
  readAsStringAsync: async (u) => { if (!(u in disk)) throw new Error('missing ' + u); return disk[u]; },
  writeAsStringAsync: async (u, b) => { disk[u] = b; },
  getInfoAsync: async (u) => ({ exists: u in disk, size: u in disk ? Buffer.from(disk[u], 'base64').length : 0 }),
  makeDirectoryAsync: async () => {} } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const Z = require(path.join(LIB, 'filesZip.ts')); const { zipSync, strToU8 } = require('fflate');
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const b64 = (u) => Buffer.from(u).toString('base64'); const rec = (id, name, uri, extra = {}) => ({ id, name, kind: 'image', mime: 'image/jpeg', uri, size: 10, at: 1, src: 'doc', ...extra });
(async () => {
  // base64 helpers agree with Node on every length (0..9 bytes) and on a big random block
  for (let n = 0; n < 10; n++) { const u = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255); ok(Z.u8ToB64(u) === Buffer.from(u).toString('base64'), 'b64 encode len ' + n); ok(Buffer.from(Z.b64ToU8(Buffer.from(u).toString('base64'))).equals(Buffer.from(u)), 'b64 decode len ' + n); }
  const big = Uint8Array.from({ length: 200003 }, (_, i) => (i * 131 + 7) & 255); ok(Z.u8ToB64(big) === Buffer.from(big).toString('base64') && Buffer.from(Z.b64ToU8(Z.u8ToB64(big))).equals(Buffer.from(big)), 'big block round trip');

  // names
  ok(Z.entryName('a/b/c.jpg') === 'c.jpg' && Z.entryName('x.pdf') === 'x.pdf', 'plain and folder names');
  ['../evil.sh', 'a/../../evil', '/etc/passwd', 'C:\\win\\x.exe', 'a/', '__MACOSX/._x', 'a/.DS_Store', '', '..\\..\\x'].forEach((n) => ok(Z.entryName(n) === '', 'skipped: ' + n, Z.entryName(n)));
  ok(Z.entryName('dir\\sub\\file.txt') === 'file.txt', 'backslash folders flattened');
  const used = new Set(); const un = ['a.jpg', 'a.jpg', 'A.JPG', 'b'].map((n) => Z.uniqueName(n, used)).join('|'); ok(un === 'a.jpg|a (2).jpg|A (3).JPG|b', 'unique names', un);

  // make a ZIP: a picture, a scan with 2 pages, two files with the same name
  disk['f/1.jpg'] = b64(Uint8Array.from([1, 2, 3, 4])); disk['f/2.jpg'] = b64(Uint8Array.from([5, 6])); disk['s/p1.jpg'] = b64(Uint8Array.from([7])); disk['s/p2.jpg'] = b64(Uint8Array.from([8, 9]));
  disk['f/t.txt'] = b64(strToU8('hello hello hello hello hello'));
  const recs = [rec(1, 'Receipt.jpg', 'f/1.jpg'), rec(2, 'Receipt.jpg', 'f/2.jpg'), { ...rec(3, 'My scan', 's/p1.jpg'), kind: 'scan', pages: ['s/p1.jpg', 's/p2.jpg'], size: 3 }, rec(4, 'Note.txt', 'f/t.txt', { kind: 'text' })];
  ok(Z.zipPlan(recs).map((p) => p.name).join('|') === 'Receipt.jpg|Receipt (2).jpg|My scan page 1.jpg|My scan page 2.jpg|Note.txt', 'plan names', Z.zipPlan(recs).map((p) => p.name));
  let prog = 0; const made = await Z.makeZip(recs, 'Vehicle: receipts/2026', () => { prog++; });
  ok(made.name === 'Vehicle receipts2026.zip' && made.count === 5 && prog === 5 && made.size > 0, 'zip made, name cleaned', made);
  const inside = require('fflate').unzipSync(Buffer.from(disk[made.uri], 'base64'));
  ok(Object.keys(inside).length === 5 && Buffer.from(inside['Receipt (2).jpg']).equals(Buffer.from([5, 6])) && Buffer.from(inside['My scan page 2.jpg']).equals(Buffer.from([8, 9])) && Buffer.from(inside['Note.txt']).toString() === 'hello hello hello hello hello', 'contents are exactly the files');

  // open it again
  const list = await Z.readZipList(made.uri, made.size); ok(list.length === 5 && list.every((e) => e.safe), 'list of 5 safe names');
  const got = await Z.extractZip(made.uri); ok(got.taken.length === 5 && got.skipped === 0, 'all 5 taken out', got);
  ok(got.taken.every((t) => disk[t.uri] !== undefined) && Buffer.from(disk[got.taken.find((t) => t.name === 'Receipt (2).jpg').uri], 'base64').equals(Buffer.from([5, 6])), 'files written, bytes equal');
  ok(got.taken.every((t) => t.uri.startsWith('doc/files/')), 'written only inside the app files folder');
  ok(got.taken.find((t) => t.name === 'Note.txt').kind === 'text' && got.taken.find((t) => t.name === 'Note.txt').mime === 'text/plain', 'kind and mime from the name');

  // hostile ZIP: climbing paths, folders, system files, duplicates, a 600-file bomb, bad data
  const evil = zipSync({ '../../evil.txt': strToU8('x'), 'ok/a.txt': strToU8('a'), 'ok2/a.txt': strToU8('b'), '__MACOSX/._a.txt': strToU8('m'), '/abs.txt': strToU8('y'), 'dir/': new Uint8Array(0) }); disk['e.zip'] = b64(evil);
  const g2 = await Z.extractZip('e.zip'); ok(g2.taken.map((t) => t.name).sort().join('|') === 'a (2).txt|a.txt' && g2.skipped === 4, 'hostile names skipped, duplicates renamed', [g2.taken.map((t) => t.name), g2.skipped]);
  ok(!Object.keys(disk).some((k) => k.includes('evil') || k.startsWith('/') || k.includes('..')), 'nothing written outside');
  const many = {}; for (let i = 0; i < 600; i++) many['f' + i + '.txt'] = strToU8('x'); disk['m.zip'] = b64(zipSync(many));
  let err = ''; try { await Z.extractZip('m.zip'); } catch (e) { err = e.message; } ok(err === 'big', 'too many files refused', err);
  disk['bad.zip'] = b64(strToU8('this is not a zip file at all')); err = ''; try { await Z.readZipList('bad.zip', 30); } catch (e) { err = e.message; } ok(err === 'bad', 'not a ZIP -> bad', err);
  err = ''; try { await Z.readZipList('bad.zip', 90 * 1048576); } catch (e) { err = e.message; } ok(err === 'big', 'huge ZIP refused', err);
  err = ''; try { await Z.makeZip([], 'x'); } catch (e) { err = e.message; } ok(err === 'none', 'nothing to zip', err);
  disk['huge.jpg'] = b64(new Uint8Array(10)); const realInfo = stubs['expo-file-system/legacy'].getInfoAsync; stubs['expo-file-system/legacy'].getInfoAsync = async () => ({ exists: true, size: 90 * 1048576 });
  err = ''; try { await Z.makeZip([rec(9, 'h.jpg', 'huge.jpg')], 'x'); } catch (e) { err = e.message; } ok(err === 'big', 'files over the limit refused', err); stubs['expo-file-system/legacy'].getInfoAsync = realInfo;
  // back up everything: folders per group, restore keeps them
  disk['v/1.jpg'] = b64(Uint8Array.from([1])); disk['v/2.jpg'] = b64(Uint8Array.from([2, 2]));
  const brecs = [rec(11, 'Bill.jpg', 'v/1.jpg', { mod: 'vehicle' }), rec(12, 'Bill.jpg', 'v/2.jpg', { mod: 'vehicle' }), rec(13, 'Note.txt', 'f/t.txt', { kind: 'text', mod: 'docs' }), rec(14, 'Gone.jpg', 'v/missing.jpg', { mod: 'docs' })];
  const gof = (r) => (r.mod === 'vehicle' ? 'My Vehicle' : 'My: Documents');
  const bp = Z.backupPlan(brecs, gof).map((p) => p.path).join('|'); ok(bp === 'My Vehicle/Bill.jpg|My Vehicle/Bill (2).jpg|My Documents/Note.txt|My Documents/Gone.jpg', 'backup paths', bp);
  let bprog = 0; const bz = await Z.makeBackupZip(brecs, gof, 'My Life backup', () => { bprog++; });
  ok(bz.count === 3 && bz.name === 'My Life backup.zip' && bprog === 4, 'backup made; missing picture left out', bz);
  const bin = require('fflate').unzipSync(Buffer.from(disk[bz.uri], 'base64')); ok(Object.keys(bin).sort().join('|') === 'My Documents/Note.txt|My Vehicle/Bill (2).jpg|My Vehicle/Bill.jpg', 'backup holds folders', Object.keys(bin));
  const flat = await Z.extractZip(bz.uri); ok(flat.taken.length === 3 && flat.taken.every((t) => !t.group), 'plain open ignores folders');
  const kept = await Z.extractZip(bz.uri, undefined, true); ok(kept.taken.filter((t) => t.group === 'My Vehicle').length === 2 && kept.taken.filter((t) => t.group === 'My Documents').length === 1 && kept.taken.some((t) => t.name === 'Bill (2).jpg'), 'folders kept on restore', kept.taken.map((t) => [t.group, t.name]));
  ok(Z.entryGroup('A/b.jpg') === 'A' && Z.entryGroup('b.jpg') === '' && Z.entryGroup('../A/b.jpg') === '', 'entryGroup');
  let cerr = ''; try { await Z.makeBackupZip(brecs, gof, 'x', undefined, () => true); } catch (e) { cerr = e.message; } ok(cerr === 'cancel', 'cancel stops', cerr);
  console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
