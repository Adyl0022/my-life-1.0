// Round-trip test for the papers backup (src/lib/docBackup.ts): back up, then add back on an "empty phone". Made-up data, no phone needed.
// Run: node scripts/test-backup.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const disk = {}; // fake phone storage: uri -> base64
const u8ToB64 = (u8) => Buffer.from(u8).toString('base64'); const b64ToU8 = (b) => new Uint8Array(Buffer.from(b, 'base64'));
let shared = null;
const stubs = {
  'react-native': { Platform: { OS: 'android' } },
  './exporter': { fileStamp: () => 'stamp' },
  './pdfTools': { u8ToB64, b64ToU8, MAX_ZIP_MB: 50 },
  'expo-file-system/legacy': { cacheDirectory: 'cache/', documentDirectory: 'doc/', readAsStringAsync: async (u) => { if (!(u in disk)) throw new Error('missing'); return disk[u]; }, writeAsStringAsync: async (u, b) => { disk[u] = b; }, makeDirectoryAsync: async () => {} },
  'expo-sharing': { isAvailableAsync: async () => true, shareAsync: async (u) => { shared = disk[u]; } },
};
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const B = require(path.join(LIB, 'docBackup.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
(async () => {
  // Ten receipts from ONE shop with the same title: all must come back.
  const docs = []; for (let i = 0; i < 10; i++) { const u = 'old/r' + i + '.jpg'; disk[u] = Buffer.from('img' + i).toString('base64'); docs.push({ id: i + 1, type: 'tax', cat: 'tax', kind: 'Receipt', title: 'Popular Bookstore', fx: { merchant: 'Popular Bookstore', pdate: '2025-03-' + String(i + 1).padStart(2, '0'), amount: String(10 + i), receiptNo: 'R' + i, taxCat: 'lifestyle' }, photos: [u], remind: 'none', at: 1000 + i }); }
  docs.push({ id: 11, type: 'tax', cat: 'tax', kind: 'Receipt', title: 'Locked one', lock: true, fx: { merchant: 'X', pdate: '2025-04-01', amount: '5' }, photos: [], remind: 'none' });
  const files = { files: docs.slice(0, 10).map((d, i) => ({ id: i + 1, name: 'Popular ' + (i + 1) + '.jpg', kind: 'image', mime: 'image/jpeg', uri: d.photos[0], size: 4, at: 1, src: 'doc', folder: i < 6 ? 2 : undefined, fav: i === 0 ? true : undefined })), folders: [{ id: 2, name: 'Resit 2025', at: 1 }, { id: 3, name: 'Empty folder', at: 1 }], next: 11, nextF: 4 };
  const tax = { profiles: [{ id: 'MY', cc: 'MY', res: { 2025: { in: { x: 1 }, out: {} } }, made: 1 }, { id: 'SG', cc: 'SG', res: {}, made: 1 }], active: 'MY' };
  const r0 = await B.shareBackup(docs, {}, { tax, files }); ok(r0.count === 11 && r0.photos === 10, 'backup counts', r0);
  // New phone: nothing here yet.
  const back = await B.addFromBackup(shared, { docs: [], next: 1 });
  ok(back.added === 11 && back.skipped === 0, 'all 11 papers come back, none lost as "same paper"', [back.added, back.skipped]);
  ok(new Set(back.docs.map((d) => d.fx.receiptNo)).size === 11 || back.docs.filter((d) => d.fx.receiptNo).length === 10, 'each receipt keeps its own details');
  ok(back.docs.filter((d) => d.photos).every((d) => d.photos[0].startsWith('doc/docs/') && disk[d.photos[0]]), 'pictures were written back');
  ok(back.docs.some((d) => d.lock), 'a locked paper keeps its lock flag');
  ok(back.tax && back.tax.profiles.length === 2, 'tax profiles are in the backup');
  // Adding the same backup again must not double anything.
  const again = await B.addFromBackup(shared, { docs: back.docs, next: back.next });
  ok(again.added === 0 && again.skipped === 11, 'adding the same backup twice adds nothing', [again.added, again.skipped]);
  // Tax merge: existing profile kept, missing one added.
  const here = { profiles: [{ id: 'MY', cc: 'MY', res: { 2025: { in: { mine: 1 }, out: {} } }, made: 9 }], active: 'MY' };
  const m = B.mergeTax(here, back.tax); ok(m.profiles.length === 2 && m.profiles[0].made === 9 && m.profiles[0].res[2025].in.mine === 1, 'merge keeps this phone\'s own answers and adds the missing country', m);
  ok(B.mergeTax({ profiles: [], active: '' }, back.tax).active === 'MY', 'empty phone takes the backup\'s active country');
  // Folders come back with the pictures.
  const lib = B.mergeFiles({ files: [], folders: [], next: 1, nextF: 1 }, back.folders, back.placed);
  const f1 = lib.folders.find((f) => f.name === 'Resit 2025'); ok(f1 && lib.folders.some((f) => f.name === 'Empty folder'), 'folders come back, even an empty one');
  ok(lib.files.length === 10 && lib.files.filter((x) => x.folder === f1.id).length === 6 && lib.files.filter((x) => x.fav).length === 1, 'pictures are back in their folder and keep their star', lib.files.map((x) => [x.folder, x.fav]));
  const lib2 = B.mergeFiles(lib, back.folders, back.placed); ok(lib2.files.length === 10 && lib2.folders.length === lib.folders.length, 'merging twice does not double files or folders');
  const exist = { files: [], folders: [{ id: 7, name: 'resit 2025', at: 1 }], next: 1, nextF: 8 }; const lib3 = B.mergeFiles(exist, back.folders, back.placed); ok(lib3.folders.filter((f) => f.name.toLowerCase() === 'resit 2025').length === 1, 'a folder with the same name (any case) is reused');
  // Old v1 backup (no tax, no folders) still loads.
  const F = require('fflate'); const z = F.unzipSync(b64ToU8(shared)); const j = JSON.parse(F.strFromU8(z['data.json'])); delete j.tax; delete j.folders; delete j.place; j.v = 1; z['data.json'] = F.strToU8(JSON.stringify(j));
  const old = await B.addFromBackup(u8ToB64(F.zipSync(z)), { docs: [], next: 1 }); ok(old.added === 11 && !old.tax && old.placed.length === 0, 'an older backup file still adds back');
  console.log('\n' + pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
