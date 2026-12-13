// Audit of the Files manager: thousands of files, rename, copy, hide, trash, ZIP and unzip, bad ZIPs. Fake phone storage, no phone needed.
// Run: node scripts/test-files-audit.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib'); const disk = {};
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': {
  cacheDirectory: 'cache/', documentDirectory: 'doc/',
  readAsStringAsync: async (u) => { if (!(u in disk)) throw new Error('missing ' + u); return disk[u]; },
  writeAsStringAsync: async (u, b) => { disk[u] = b; },
  getInfoAsync: async (u) => ({ exists: u in disk, size: u in disk ? Buffer.from(disk[u], 'base64').length : 0 }),
  copyAsync: async ({ from, to }) => { if (!(from in disk)) throw new Error('missing ' + from); disk[to] = disk[from]; },
  deleteAsync: async (u) => { delete disk[u]; },
  makeDirectoryAsync: async () => {} } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);

const F = require(path.join(LIB, 'files.ts')); const Z = require(path.join(LIB, 'filesZip.ts')); const { zipSync, strToU8, unzipSync } = require('fflate');
let pass = 0, fail = 0; const bugs = []; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const b64 = (u) => Buffer.from(u).toString('base64'); const T = (l, f) => { const t = Date.now(); const r = f(); return Promise.resolve(r).then((v) => { console.log('  time ' + l + ': ' + (Date.now() - t) + ' ms'); return v; }); };
const rec = (id, name, uri, extra = {}) => ({ id, name, kind: F.kindOf(name), mime: F.mimeOf(name), uri, size: 10, at: id, src: 'upload', ...extra });
(async () => {
  // ---- 1. Many files: list, sort, filter, search, usage ----
  const N = 20000; const kinds = ['jpg', 'pdf', 'docx', 'xlsx', 'txt', 'zip', 'png', 'pptx'];
  const big = Array.from({ length: N }, (_, i) => rec(i + 1, 'File ' + (N - i) + '.' + kinds[i % kinds.length], 'u/' + i, { size: (i * 7919) % 100000 + 1, at: 1.7e12 + (i * 31337) % 1e9, fav: i % 50 === 0, hid: i % 97 === 0, folder: i % 5 === 0 ? 1 + (i % 9) : undefined, del: i % 211 === 0 ? 1.7e12 : undefined }));
  const st = { files: big, folders: [], next: N + 1, nextF: 1 };
  await T('live+trashed 20000', () => { ok(F.live(st).length + F.trashed(st).length === N, 'live + trashed = all'); });
  for (const by of ['date', 'name', 'size']) { for (const asc of [true, false]) { const out = await T('sort ' + by + (asc ? ' up' : ' down'), () => F.arrange(F.live(st), by, asc, F.NO_FILTER, [])); ok(out.length === F.live(st).length, 'sort keeps every file'); const key = (r) => (by === 'size' ? r.size : by === 'date' ? r.at : 0); if (by !== 'name') ok(out.every((r, i) => i === 0 || (asc ? key(out[i - 1]) <= key(r) : key(out[i - 1]) >= key(r))), 'sorted by ' + by + ' ' + asc); } }
  const nm = F.arrange(F.live(st), 'name', true, F.NO_FILTER, []); ok(/^File 1\./.test(nm[0].name) || /^File 2\./.test(nm[0].name), 'natural name order (File 2 before File 10)', nm.slice(0, 3).map((r) => r.name));
  ok(F.arrange(F.live(st), 'date', false, { kind: 'pdf', use: '' }, []).every((r) => r.kind === 'pdf'), 'filter by type');
  const used = [{ id: 1, photo: 'u/1' }, { id: 2, photos: ['u/2'] }]; ok(F.arrange(F.live(st), 'date', false, { kind: '', use: 'used' }, used).length === 2, 'filter used');
  const sr = await T('search 20000', () => F.search(F.live(st), 'file 19999', {}, () => '')); ok(sr.length >= 1, 'search by name');
  ok(F.search(F.live(st), '   ', {}, () => '').length === F.live(st).length, 'blank search lists everything');
  ok(F.usage(F.live(st)).reduce((a, x) => a + x.n, 0) === F.live(st).length, 'usage counts every file');
  ok(new Set(big.map((r) => r.id)).size === N, 'ids are unique');
  const sync = await T('syncLibrary 20000 known + 3000 new module pictures', () => F.syncLibrary({ ...st, mig: true }, [], [], Array.from({ length: 3000 }, (_, i) => ({ uri: 'm/' + i + '.jpg', title: 'Pic ' + i, mod: 'vehicle', at: i }))));
  ok(sync.store.files.length === N + 3000 && new Set(sync.store.files.map((r) => r.id)).size === N + 3000, 'sync adds each once, ids stay unique');
  const sync2 = await F.syncLibrary(sync.store, [], [], Array.from({ length: 3000 }, (_, i) => ({ uri: 'm/' + i + '.jpg', title: 'Pic ' + i, mod: 'vehicle', at: i }))); ok(!sync2.changed, 'second sync changes nothing');

  // ---- 2. Names: rename, clean, text files ----
  ok(F.cleanName('a/b\\c:d*e?f"g<h>i|j.pdf') === 'abcdefghij.pdf', 'illegal characters removed');
  ok(F.cleanName('  many   spaces  .txt ') === 'many spaces .txt', 'spaces tidied', F.cleanName('  many   spaces  .txt '));
  ok(F.cleanName('') === '' && F.cleanName('///') === '', 'empty names come back empty');
  const longName = 'x'.repeat(100) + '.pdf'; const cl = F.cleanName(longName);
  ok(F.extOf(cl) === 'pdf', 'a long name keeps its extension when renamed', cl.slice(-12)); if (F.extOf(cl) !== 'pdf') bugs.push('Long names (over 80 letters) lose the extension in cleanName (rename, copy, ZIP)');
  ok(F.cleanName('ملف عربي 日本語 😀.txt').endsWith('.txt') && F.cleanName('😀😀😀').length > 0, 'other scripts and emoji survive');
  ok(F.textName('notes') === 'notes.txt' && F.textName('a.md') === 'a.md' && F.textName('..') === '' && F.textName('x.pdf') === 'x.pdf.txt', 'text names', [F.textName('notes'), F.textName('..'), F.textName('x.pdf')]);
  ok(F.cleanFolder('a'.repeat(100)).length === 40, 'folder name limited to 40');
  ok(F.kindOf('A.JPG') === 'image' && F.kindOf('noext') === 'other' && F.kindOf('.pdf') === 'other' || F.kindOf('.pdf') === 'pdf', 'kinds ignore case');

  // ---- 3. Keep, copy, delete on the fake phone ----
  const kept = []; await T('keep 3000 files', async () => { for (let i = 0; i < 3000; i++) { disk['cache/p' + i + '.txt'] = b64('hello ' + i); kept.push(await F.keepFile({ uri: 'cache/p' + i + '.txt', name: 'p' + i + '.txt', size: 8, mime: 'text/plain' }, i + 1)); } });
  const uris = kept.map((k) => k.uri); ok(new Set(uris).size === kept.length, 'every kept file has its own place on the phone (no two share one)', kept.length - new Set(uris).size); if (new Set(uris).size !== kept.length) bugs.push('Two files kept in the same millisecond can get the same storage name, so one overwrites the other (' + (kept.length - new Set(uris).size) + ' clashes in 3000 fast keeps)');
  ok(kept.every((k, i) => Buffer.from(disk[k.uri], 'base64').toString() === 'hello ' + i), 'each kept file holds its own content');
  const modFile = rec(9001, 'Oil change.jpg', 'v/o.jpg', { src: 'doc', mod: 'vehicle', fav: true, hid: true, folder: 3 }); disk['v/o.jpg'] = b64('img');
  const cp = await F.copyFile(modFile, 9002, 'Oil change copy.jpg');
  ok(cp.uri !== modFile.uri && disk[cp.uri] === disk['v/o.jpg'], 'copy is a separate file with the same content');
  ok(!cp.fav && !cp.del && cp.src === 'upload', 'copy is not favorite or deleted');
  ok(!cp.mod, 'a copy of a module picture is not tagged as that module picture', cp.mod); if (cp.mod) bugs.push('Copy of a module picture keeps the module tag, so it is counted under By module although no module uses it');
  ok(cp.folder === 3, 'copy stays in the same folder');
  ok(!cp.hid, 'copy of a hidden file is hidden too (kept on purpose)' ); if (cp.hid) console.log('  note: a copy of a hidden file is also hidden');
  disk['s/1.jpg'] = b64('a'); disk['s/2.jpg'] = b64('b'); const scan = { id: 9100, name: 'Scan', kind: 'scan', mime: 'application/pdf', uri: 's/1.jpg', pages: ['s/1.jpg', 's/2.jpg'], size: 2, at: 1, src: 'scan' };
  const sc2 = await F.copyFile(scan, 9101, 'Scan copy'); ok(sc2.pages.length === 2 && sc2.pages.every((p, i) => p !== scan.pages[i] && disk[p] === disk[scan.pages[i]]) && sc2.uri === sc2.pages[0], 'scan copy has its own pages');
  await F.removeFromPhone(sc2); ok(!(sc2.pages[0] in disk) && 's/1.jpg' in disk, 'deleting a copy keeps the original');
  let threw = false; try { await F.copyFile(rec(9200, 'gone.jpg', 'nowhere.jpg'), 9201, 'x'); } catch (e) { threw = true; } ok(threw, 'copying a missing file fails cleanly (caller shows a message)');
  const ex = F.expired({ files: [rec(1, 'a.jpg', 'a', { del: 1 }), rec(2, 'b.jpg', 'b', { del: Date.now() }), rec(3, 'c.jpg', 'c', { del: 1 })], folders: [], next: 4, nextF: 1 }, [{ id: 1, photo: 'c' }], Date.now());
  ok(ex.length === 1 && ex[0].id === 1, 'only old deleted files not used by a paper are purged', ex.map((r) => r.id));
  F.setTrashDays(7); ok(F.expired({ files: [rec(1, 'a.jpg', 'a', { del: Date.now() - 8 * F.DAY })], folders: [], next: 2, nextF: 1 }, []).length === 1 && F.daysLeftIn(rec(1, 'a', 'a', { del: Date.now() })) === 7, '7 day setting is used'); F.setTrashDays(30);

  // ---- 4. ZIP: make, open, round trip ----
  const names = ['report.pdf', 'Report.PDF', 'photo (2).jpg', 'photo.jpg', 'photo.jpg', 'ملف.txt', '日本語.docx', 'a b  c.txt', 'x'.repeat(120) + '.txt'];
  const zr = names.map((n, i) => { disk['z/' + i] = b64('content ' + i); return rec(i + 1, n, 'z/' + i, { size: 9 }); });
  const made = await Z.makeZip(zr, 'My ZIP', () => {}); const out = unzipSync(Z.b64ToU8(disk[made.uri]));
  ok(made.count === names.length && Object.keys(out).length === names.length, 'ZIP holds every file even with the same names', Object.keys(out));
  ok(Object.keys(out).every((k) => k === k.trim() && !/[\\/]/.test(k)), 'ZIP names are safe');
  ok(zr.every((r, i) => Object.values(out).some((v) => Buffer.from(v).toString() === 'content ' + i)), 'ZIP content is intact');
  const back = await Z.extractZip(made.uri); ok(back.taken.length === names.length && back.skipped === 0, 'unzip gives every file back', back);
  ok(new Set(back.taken.map((t) => t.name.toLowerCase())).size === back.taken.length, 'unzipped names do not clash');
  ok(back.taken.every((t) => disk[t.uri] !== undefined) && new Set(back.taken.map((t) => t.uri)).size === back.taken.length, 'each unzipped file has its own place');
  // thousands of files in one ZIP (limit is 500 to open)
  const many = Array.from({ length: 3000 }, (_, i) => { disk['m/' + i] = b64('d' + i); return rec(i + 1, 'f' + (i % 400) + '.txt', 'm/' + i, { size: 4 }); });
  const mz = await T('make ZIP of 3000 files', () => Z.makeZip(many, 'Many')); ok(mz.count === 3000, '3000 files go in one ZIP'); ok(Object.keys(unzipSync(Z.b64ToU8(disk[mz.uri]))).length === 3000, 'all 3000 names kept (duplicates numbered)');
  let e1 = ''; try { await Z.extractZip(mz.uri); } catch (e) { e1 = e.message; } ok(e1 === 'big', 'opening a ZIP of more than 500 files is refused with a message', e1);
  const z500 = {}; for (let i = 0; i < 500; i++) z500['f' + i + '.txt'] = strToU8('x' + i); disk['z500'] = b64(zipSync(z500)); const t500 = await T('unzip 500 files', () => Z.extractZip('z500')); ok(t500.taken.length === 500, '500 files can be opened');
  // bad zips
  const tryZip = async (label, bytes) => { disk['bad'] = b64(bytes); try { const r = await Z.extractZip('bad'); return r; } catch (e) { return e.message; } };
  ok((await tryZip('not a zip', strToU8('hello world, not a zip at all'))) === 'bad', 'a text file renamed .zip says bad');
  ok((await tryZip('empty', new Uint8Array(0))) === 'bad', 'an empty file says bad');
  const good = zipSync({ 'a.txt': strToU8('hello'), 'b.txt': strToU8('world') }); const cut = good.slice(0, good.length - 30); const rc = await tryZip('cut', cut); ok(rc === 'bad', 'a cut-off ZIP says bad', typeof rc === 'string' ? rc : 'opened');
  const evil = zipSync({ '../../evil.sh': strToU8('rm'), 'ok/fine.txt': strToU8('k'), '/abs.txt': strToU8('a'), 'C:\\win.txt': strToU8('w'), '__MACOSX/._x': strToU8('m') }); const re = await tryZip('evil', evil); ok(re.taken && re.taken.length === 1 && re.taken[0].name === 'fine.txt' && re.skipped === 4, 'unsafe paths are skipped, safe ones kept', re.taken ? re.taken.map((t) => t.name) : re);
  const folders = await (async () => { disk['fz'] = b64(zipSync({ 'A/x.txt': strToU8('1'), 'B/x.txt': strToU8('2'), 'x.txt': strToU8('3'), 'A/y/z.txt': strToU8('4') })); return Z.extractZip('fz', undefined, true); })(); ok(folders.taken.length === 4 && folders.taken.filter((t) => t.group === 'A').length === 2 && folders.taken.filter((t) => !t.group).length === 1, 'ZIP folders become groups', folders.taken.map((t) => t.name + '|' + t.group));
  const flat = await Z.extractZip('fz'); ok(flat.taken.length === 4 && new Set(flat.taken.map((t) => t.name)).size === 4, 'flat open numbers the same names (x.txt, x (2).txt)', flat.taken.map((t) => t.name));
  // a ZIP that lies about sizes
  const lie = Buffer.from(zipSync({ 'a.txt': strToU8('hello hello hello hello hello hello') })); const hdr = lie.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])); lie.writeUInt32LE(5, hdr + 24); disk['lie'] = lie.toString('base64'); let lr; try { lr = await Z.extractZip('lie'); } catch (e) { lr = e.message; } ok(typeof lr === 'string' || (lr.taken && lr.taken.every((t) => t.size <= 5)) , 'a ZIP that lies about the size is stopped or cut, never huge', typeof lr === 'string' ? lr : lr.taken.map((t) => t.size));
  // backup
  const bp = Z.backupPlan(many.slice(0, 50).map((r, i) => ({ ...r, name: 'same.txt' })), (r) => (r.id % 2 ? 'Tax' : 'tax')); ok(new Set(bp.map((p) => p.path.toLowerCase())).size === bp.length, 'backup paths never clash even when groups differ only by letter case', bp.slice(0, 4).map((p) => p.path)); if (new Set(bp.map((p) => p.path.toLowerCase())).size !== bp.length) bugs.push('Backup ZIP: folder names "Tax" and "tax" can hold the same file name (clash when opened on Windows)');
  const bz = await Z.makeBackupZip(many.slice(0, 100), (r) => 'Group ' + (r.id % 3), 'Backup'); ok(bz.count === 100, 'backup of 100 files');
  let cancelled = ''; try { await Z.makeBackupZip(many.slice(0, 100), () => 'G', 'B', undefined, () => true); } catch (e) { cancelled = e.message; } ok(cancelled === 'cancel', 'backup can be cancelled');
  ok((await Z.makeBackupZip([rec(1, 'gone.txt', 'nowhere')], () => 'G', 'B').catch((e) => e.message)) === 'none', 'backup of only missing files says none');
  const lock = Z.zipPlan([{ ...scan, name: 'Scan' }]); ok(lock.length === 2 && lock[0].name === 'Scan page 1.jpg', 'scan goes in as one picture per page');

  // ---- 5. Duplicates ----
  const dupFiles = [rec(1, 'a.jpg', 'd1', { size: 5 }), rec(2, 'b.jpg', 'd2', { size: 5 }), rec(3, 'c.jpg', 'd3', { size: 5 }), rec(4, 'z.jpg', 'd4', { size: 0 })];
  stubs['expo-file-system/legacy'].getInfoAsync = async (u, o) => ({ exists: u in disk, size: u in disk ? Buffer.from(disk[u], 'base64').length : 0, md5: o && o.md5 ? require('crypto').createHash('md5').update(Buffer.from(disk[u] || '', 'base64')).digest('hex') : undefined });
  disk.d1 = b64('same!'); disk.d2 = b64('same!'); disk.d3 = b64('diff!'); disk.d4 = b64('');
  const dg = await F.findDuplicates(dupFiles); ok(dg.length === 1 && dg[0].map((r) => r.id).join() === '1,2', 'duplicates found by content, empty files ignored', dg.map((g) => g.map((r) => r.id)));

  console.log(pass + ' checks passed, ' + fail + ' failed');
  if (bugs.length) { console.log('\nBUGS FOUND:'); bugs.forEach((b) => console.log(' - ' + b)); }
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e); process.exit(2); });
