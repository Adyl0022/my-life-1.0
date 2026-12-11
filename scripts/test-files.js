// Test for the module pictures in Files (src/lib/files.ts): listed once, tagged, never lost. Made-up data, no phone needed.
// Run: node scripts/test-files.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const F = require(path.join(LIB, 'files.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
(async () => {
  const stores = {
    record: { data: { Motorcycle: { docs: [{ id: 1765400000000, title: 'Oil change', date: '2026-11-12', uri: 'receipts/a.jpg' }, { id: 2, title: 'Web one', uri: 'data:image/jpeg;base64,xx' }] }, Car: {} } },
    collection: { items: [{ id: 5, name: 'Camera', cat: 'gadget', photo: 'col/1.jpg', photos: ['col/1.jpg', 'col/2.jpg'] }, { id: 6, name: 'Watch', photo: 'col/3.jpg' }, { id: 7, name: 'No photo', photo: '' }] },
    accounts: { accs: [{ id: 1, name: 'Maybank', photo: 'logo/m.png' }, { id: 2, name: 'Cash' }] },
    subs: { subs: [{ id: 1, name: 'Netflix', photo: 'logo/n.png' }] },
    watch: { items: [{ id: 1, title: 'Dune', photo: 'poster/d.jpg' }] },
  };
  const items = F.moduleItems(stores);
  ok(items.length === 7, 'seven file pictures found (data: pictures and empty ones skipped)', items.map((i) => i.uri));
  ok(items.filter((i) => i.mod === 'collection').length === 3 && items.find((i) => i.title === 'Camera 2'), 'collection photos numbered');
  ok(F.moduleItems({}).length === 0 && F.moduleItems({ record: 5, collection: 'x', accounts: null }).length === 0, 'odd stores add nothing and do not crash');

  const docs = [{ id: 1, type: 'tax', cat: 'tax', title: 'Receipt A', photo: 'docs/t.jpg', at: 10 }, { id: 2, type: 'passport', title: 'Passport', photos: ['docs/p.jpg'], at: 11 }];
  const r1 = await F.syncLibrary({ ...F.EMPTY_FILES, mig: true }, docs, [], items);
  ok(r1.changed && r1.store.files.length === 9, 'every picture listed once', r1.store.files.length);
  const byUri = (u) => r1.store.files.find((f) => f.uri === u);
  ok(byUri('docs/t.jpg').mod === 'tax' && byUri('docs/p.jpg').mod === 'docs' && byUri('receipts/a.jpg').mod === 'vehicle' && byUri('logo/n.png').mod === 'subs', 'each file knows its module');
  ok(r1.store.files.every((f) => f.src === 'doc'), 'module files are marked as found, not uploaded (so photo sync leaves them alone)');
  ok(byUri('receipts/a.jpg').at === 1765400000000 && byUri('logo/m.png').at > 1e12, 'date: vehicle uses the receipt time, others use now');
  const r2 = await F.syncLibrary(r1.store, docs, [], items);
  ok(!r2.changed && r2.store.files.length === 9, 'running again adds nothing');

  // Old records (made before module tags) get tagged, nothing else changes
  const old = { ...r1.store, files: r1.store.files.map((f) => { const { mod, ...rest } = f; return rest; }) };
  const r3 = await F.syncLibrary(old, docs, [], items);
  ok(r3.changed && r3.store.files.length === 9 && r3.store.files.every((f) => !!f.mod), 'older records get tagged', r3.store.files.filter((f) => !f.mod).length);
  ok(r3.store.files.every((f, i) => f.id === old.files[i].id && f.name === old.files[i].name && f.uri === old.files[i].uri), 'ids, names and paths unchanged');

  // A file in the bin stays on the phone while a module still uses it
  const bin = { ...r1.store, files: r1.store.files.map((f) => ({ ...f, del: 1 })) };
  const gone = F.expired(bin, docs, 1 + 40 * F.DAY, items).map((f) => f.uri);
  ok(gone.length === 0, 'files used by a paper or a module are never removed for good', gone);
  const gone2 = F.expired(bin, [], 1 + 40 * F.DAY, []).length;
  ok(gone2 === 9, 'unused files in the bin do expire', gone2);
  ok(F.usedByMods(byUri('col/2.jpg'), items).length === 1 && F.usedByMods(byUri('docs/t.jpg'), items).length === 0, 'usedByMods finds only module users');
  ok(F.modMeta('vehicle').n === 'My Vehicle' && !F.modMeta('zzz'), 'module names');
  console.log(pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
