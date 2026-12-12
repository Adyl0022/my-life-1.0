// Tests for saving in src/lib/store.ts when the phone keystore is slow, with a made-up keystore. Run: node scripts/test-secure-store.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
let pass = 0, fail = 0; const ok = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const setup = { ksErr: false }; const ks = {}; const as = {}; const dirty = []; const timers = []; let toasts = 0;
const mocks = {
  react: { useEffect() {}, useRef: (v) => ({ current: v }), useState: (v) => [typeof v === 'function' ? v() : v, () => {}] },
  'react-native': { Platform: { OS: 'android' }, AppState: { addEventListener() {} }, ToastAndroid: { show() { toasts++; }, SHORT: 0, LONG: 1 } },
  'expo-secure-store': { getItemAsync: async (k) => { if (setup.ksErr) throw new Error('stuck'); return k in ks ? ks[k] : null; }, setItemAsync: async (k, v) => { if (setup.ksErr) throw new Error('stuck'); ks[k] = v; }, deleteItemAsync: async () => {} },
  'expo-crypto': { getRandomBytes: (n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)) },
  '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async (k) => (k in as ? as[k] : null), setItem: async (k, v) => { as[k] = v; }, removeItem: async (k) => { delete as[k]; }, getAllKeys: async () => Object.keys(as), multiRemove: async (ks2) => { ks2.forEach((k) => delete as[k]); } } },
  './sync': { markDirty: async (k) => { dirty.push(k); }, forgetSyncState: async () => {} },
  './budgetAlert': { checkBudget: async () => {} },
};
const orig = Module._load; const exp = {};
const loadTs = (f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', f), 'utf8');
  const js = ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2019', esModuleInterop: true } }).outputText;
  const m = { exports: {} }; const req = (id) => (id === './secure' ? exp.secure : mocks[id] ? mocks[id] : orig.call(Module, id, module, false));
  const fakeTimeout = (fn) => { const t = { fn }; timers.push(t); return t; };
  const real = f === 'secure.ts';
  new Function('module', 'exports', 'require', 'setTimeout', 'clearTimeout', js)(m, m.exports, req, real ? setTimeout : fakeTimeout, real ? clearTimeout : (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); });
  return m.exports;
};
(async () => {
  exp.secure = loadTs('secure.ts'); let store = loadTs('store.ts');
  // keystore works: normal save is sealed, local edit marks sync
  await store.setItem('ml_a', { n: 1 }); await new Promise((r) => setTimeout(r, 20)); ok('saved sealed', as['ml_a'].startsWith('enc2:')); ok('dirty marked', dirty.includes('ml_a'));
  // keystore stuck: nothing written in plain, old value kept, a retry is waiting
  const before = as['ml_a']; setup.ksErr = true; dirty.length = 0; toasts = 0; timers.length = 0;
  exp.secure = loadTs('secure.ts'); store = loadTs('store.ts'); // the app is opened again while the keystore is stuck
  await store.setItem('ml_a', { n: 2 }); ok('stuck: old value kept', as['ml_a'] === before); ok('stuck: no plain text anywhere', !Object.values(as).some((v) => v.includes('"n":2')));
  ok('stuck: told once', toasts === 1); ok('stuck: retry waiting', timers.length === 1);
  await store.setItem('ml_a', { n: 3 }); ok('stuck: second edit does not add another timer', timers.length === 1); ok('stuck: not told again at once', toasts === 1);
  // keystore back: the retry saves the NEWEST value and tells the cloud sync
  setup.ksErr = false; const t = timers.shift(); await t.fn(); await new Promise((r) => setTimeout(r, 20));
  ok('retry saved newest', (await exp.secure.open(as['ml_a'])) === '{"n":3}'); ok('retry marks sync', dirty.includes('ml_a'));
  // a value from the cloud that waits does not mark sync as a local edit
  setup.ksErr = true; exp.secure = loadTs('secure.ts'); store = loadTs('store.ts'); timers.length = 0; dirty.length = 0; await store.applyRemote('ml_b', { r: 1 }); setup.ksErr = false; const t2 = timers.shift(); await t2.fn(); await new Promise((r) => setTimeout(r, 20));
  ok('cloud value saved', (await exp.secure.open(as['ml_b'])) === '{"r":1}'); ok('cloud value not a local edit', !dirty.includes('ml_b'));
  // a wipe forgets what was waiting
  setup.ksErr = true; exp.secure = loadTs('secure.ts'); store = loadTs('store.ts'); timers.length = 0; await store.setItem('ml_c', { c: 1 }); await store.clearMine(false); setup.ksErr = false;
  const t3 = timers.shift(); if (t3) await t3.fn(); await new Promise((r) => setTimeout(r, 20)); ok('wipe: waiting edit not brought back', !('ml_c' in as));
  // encrypt-what-is-plain pass: plain gets sealed, already sealed (enc2) is left alone
  as['ml_plain'] = '{"p":1}'; await store.setItem('ml_s', { s: 1 }); const sealedBefore = as['ml_s'];
  await store.encryptExisting(); ok('plain sealed', as['ml_plain'].startsWith('enc2:')); ok('enc2 not sealed twice', as['ml_s'] === sealedBefore);
  // readPlain of a bookkeeping key sealed by mistake (enc2) comes back plain
  as['ml_sync_uid'] = await exp.secure.seal('uid-123'); ok('readPlain opens enc2', (await store.readPlain('ml_sync_uid')) === 'uid-123' && as['ml_sync_uid'] === 'uid-123');
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
