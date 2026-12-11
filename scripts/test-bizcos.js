// Test for several companies (profiles, records, numbering, removing). Run: node scripts/test-bizcos.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
const LIB = path.join(__dirname, '..', 'src', 'lib');
const stubs = { 'react-native': { Platform: { OS: 'android' } }, 'expo-file-system/legacy': { getInfoAsync: async () => ({ size: 100 }) } };
const origResolve = Module._resolveFilename; const origLoad = Module._load;
Module._load = function (req, ...a) { if (stubs[req]) return stubs[req]; return origLoad.call(this, req, ...a); };
Module._resolveFilename = function (req, parent, ...rest) { if (stubs[req]) return req; if ((req.startsWith('./') || req.startsWith('../')) && parent && parent.filename && parent.filename.includes(path.join('src', 'lib'))) { const f = path.join(path.dirname(parent.filename), req + '.ts'); if (fs.existsSync(f)) return f; } return origResolve.call(this, req, parent, ...rest); };
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText, filename);
const C = require(path.join(LIB, 'bizCos.ts')); const B = require(path.join(LIB, 'bizDocs.ts'));
let pass = 0, fail = 0; const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('FAIL: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const prof = (name, o) => Object.assign(B.mergeProfile(null), { name }, o || {});

// An older phone: one profile in ml_bizprofile, nothing in ml_bizcos
const legacy = prof('Kedai Ahmad', { reg: 'SSM1', bank: 'Maybank', accNo: '111', logo: 'file:///x/scans/logo.png', sign: 'file:///x/scans/sign.png', cur: 'RM' });
legacy.numbers.invoice = { prefix: 'INV-', next: '57' }; legacy.stamp = { shape: 'round', top: 'KEDAI AHMAD' };
let cos = C.materialize(undefined, legacy);
ok(cos.list.length === 1 && cos.cur === 'main' && cos.list[0].id === 'main', 'legacy becomes the first company');
ok(cos.list[0].p.name === 'Kedai Ahmad' && cos.list[0].p.accNo === '111' && cos.list[0].p.numbers.invoice.next === '57' && cos.list[0].p.stamp.top === 'KEDAI AHMAD', 'legacy details kept, numbering and stamp too');
ok(C.materialize(null, null).list.length === 1 && C.materialize({ cur: 'x', list: [] }, null).list[0].id === 'main', 'always at least one company');
ok(C.materialize({ cur: 'x', list: 'bad' }, legacy).list[0].p.name === 'Kedai Ahmad', 'broken store falls back to legacy');

// documents made before companies have no tag and belong to the first company
const old = [{ id: 'd1', kind: 'invoice' }, { id: 'd2', kind: 'receipt' }];
ok(old.every((d) => C.coOf(d) === 'main') && C.coOf(null) === 'main' && C.coOf({ co: '' }) === 'main', 'untagged = main');
ok(C.ofCompany(old, 'main').length === 2 && C.ofCompany(old, 'c1').length === 0, 'old records show only in the first company');

// add a second company
const r = C.addCompany(cos); cos = r.cos;
ok(cos.list.length === 2 && cos.cur === r.id && r.id !== 'main' && /^c/.test(r.id), 'second company added and chosen');
ok(C.profileOf(cos).name === '' && C.profileOf(cos).accNo === '' && C.profileOf(cos).logo === '' && C.profileOf(cos).sign === '' && !C.profileOf(cos).stamp, 'new company starts empty, nothing copied except currency');
ok(C.profileOf(cos).cur === 'RM' && C.profileOf(cos).numbers.invoice.next === '1', 'currency copied, numbering starts at 1');
ok(C.companyName(C.profileOf(cos)) === 'New company', 'unnamed company label');
cos = C.setProfileOf(cos, r.id, Object.assign(C.profileOf(cos), { name: 'Ahmad Trading', accNo: '222' }));
ok(C.profileOf(cos, 'main').name === 'Kedai Ahmad' && C.profileOf(cos, 'main').accNo === '111', 'editing one company leaves the other alone');
ok(C.profileOf(cos, r.id).name === 'Ahmad Trading', 'second company saved');
cos = C.pickCompany(cos, 'main'); ok(C.curOf(cos) === 'main' && C.profileOf(cos).name === 'Kedai Ahmad', 'switch back');
ok(C.pickCompany(cos, 'nope').cur === 'main', 'unknown company ignored');
const again = C.materialize(JSON.parse(JSON.stringify(cos)), prof('')); ok(again.list.length === 2 && again.list[0].p.name === 'Kedai Ahmad', 'saved companies win over an empty legacy profile');
ok(C.materialize({ cur: 'gone', list: cos.list }, null).cur === 'main', 'chosen company that no longer exists falls back to the first');
ok(C.materialize({ cur: 'main', list: [cos.list[0], cos.list[0]] }, null).list.length === 1, 'duplicate ids dropped');

// separate numbering
const a = C.profileOf(cos, 'main'), b = C.profileOf(cos, r.id);
ok(B.numberText(a.numbers.invoice) === 'INV-0057' && B.numberText(b.numbers.invoice) === 'I-0001', 'each company counts its own numbers');

// records: separate lists, writes keep the others
let docs = [{ id: 'd1', kind: 'invoice' }, { id: 'd2', kind: 'receipt', co: r.id }, { id: 'd3', kind: 'invoice', co: r.id }];
ok(C.ofCompany(docs, 'main').map((x) => x.id).join() === 'd1' && C.ofCompany(docs, r.id).map((x) => x.id).join() === 'd2,d3', 'lists are separate');
docs = C.putCompany(docs, r.id, [{ id: 'd4', kind: 'quote' }, ...C.ofCompany(docs, r.id).filter((x) => x.id !== 'd2')]);
ok(docs.length === 3 && C.ofCompany(docs, 'main').length === 1 && C.ofCompany(docs, r.id).map((x) => x.id).sort().join() === 'd3,d4', 'saving in company 2 keeps company 1 untouched');
ok(C.ofCompany(docs, r.id).every((x) => x.co === r.id), 'new records are tagged');
docs = C.putCompany(docs, 'main', C.ofCompany(docs, 'main').filter((x) => x.id !== 'd1')); ok(C.ofCompany(docs, 'main').length === 0 && C.ofCompany(docs, r.id).length === 2, 'deleting in company 1 keeps company 2');
const saved = C.putCompany(old, 'main', old); ok(saved.every((x) => x.co === 'main') && saved.length === 2, 'old records get the first company tag when saved');

// remove
const three = C.addCompany(cos).cos; ok(three.list.length === 3, 'three companies');
const rem = C.removeCompany(three, three.cur); ok(rem.list.length === 2 && rem.cur === rem.list[0].id, 'removing the chosen one picks the first left');
const rem2 = C.removeCompany(three, 'main'); ok(rem2.list.length === 2 && !rem2.list.some((x) => x.id === 'main') && rem2.cur === three.cur, 'the first company can be removed too, choice stays');
const one = C.removeCompany(C.removeCompany(three, 'main'), three.list[1].id); ok(one.list.length === 1 && C.removeCompany(one, one.list[0].id).list.length === 1, 'the last company cannot be removed');
ok(C.removeCompany(three, 'nope').list.length === 3, 'unknown id ignored');
const gone = C.withoutCompany([{ id: 1 }, { id: 2, co: 'c9' }, { id: 3, co: 'c8' }], 'c9'); ok(gone.map((x) => x.id).join() === '1,3', 'records of a removed company go, others stay');
const gone2 = C.withoutCompany([{ id: 1 }, { id: 2, co: 'c9' }], 'main'); ok(gone2.map((x) => x.id).join() === '2', 'removing the first company takes the untagged records');
ok(C.filesOf(legacy).join() === 'file:///x/scans/logo.png,file:///x/scans/sign.png' && C.filesOf(prof('x')).length === 0, 'files to delete with a company');
ok(C.hasLegacy(legacy) && !C.hasLegacy(prof('')) && !C.hasLegacy(null) && !C.hasLegacy(B.mergeProfile(null)), 'legacy detection');
let big = C.materialize(null, null); for (let i = 0; i < 20; i++) { const x = C.addCompany(big); if (x) big = x.cos; } ok(big.list.length === C.MAX_COMPANIES && C.addCompany(big) === null, 'company limit');

// which signature is used
{ const P = require(path.join(LIB, 'signPick.ts'));
  ok(P.pickSign({ uri: 'a' }, ['b']) === 'a', 'shared signature wins'); ok(P.pickSign({ uri: '', cleared: true }, ['b']) === '', 'removed stays removed');
  ok(P.pickSign({}, ['b', 'c']) === 'b' && P.pickSign(null, ['', 'c']) === 'c' && P.pickSign(undefined, []) === '', 'old signature is the fallback, in order'); }

console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
