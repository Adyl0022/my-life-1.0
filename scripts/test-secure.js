// Tests for the data seal (src/lib/secure.ts) and the sign-in storage (src/lib/authStorage.ts) with a made-up keystore.
// Nothing real is read or written. Run: node scripts/test-secure.js
const fs = require('fs'); const path = require('path'); const ts = require('typescript'); const Module = require('module');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const throws = async (n, f) => { try { await f(); fail++; console.log('FAIL (no throw)', n); } catch (e) { pass++; } };

// A fresh copy of the code with a made-up keystore and a made-up phone storage.
function load(setup) {
  const ks = setup.ks || {}; const as = setup.as || {};
  const st = { get: async (k) => { if (setup.ksErr) throw new Error('keystore stuck'); if (setup.ksNull && k === 'ml_data_key') return null; if (setup.ksNullFirst && k === 'ml_data_key' && !st.n++) return null; return k in ks ? ks[k] : null; }, n: 0 };
  const mocks = {
    'react-native': { Platform: { OS: setup.web ? 'web' : 'android' } },
    'expo-secure-store': { getItemAsync: st.get, setItemAsync: async (k, v) => { if (setup.ksSetErr) throw new Error('cannot save'); ks[k] = v; }, deleteItemAsync: async (k) => { delete ks[k]; } },
    'expo-crypto': { getRandomBytes: (n) => { const b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256); return b; } },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async (k) => (k in as ? as[k] : null), setItem: async (k, v) => { as[k] = v; }, removeItem: async (k) => { delete as[k]; } } },
  };
  const orig = Module._load;
  const loadTs = (f) => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', f), 'utf8');
    const js = ts.transpileModule(src, { compilerOptions: { module: 'commonjs', target: 'es2019', esModuleInterop: true } }).outputText;
    const m = { exports: {} };
    const req = (id) => { if (id === './secure') return sec; if (mocks[id]) return mocks[id]; return orig.call(Module, id, module, false); };
    new Function('module', 'exports', 'require', js)(m, m.exports, req); return m.exports;
  };
  let sec; sec = loadTs('secure.ts'); const auth = loadTs('authStorage.ts').authStorage;
  return { sec, auth, ks, as };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // 1. Round trip, new format, no plain text anywhere
  let t = load({}); let s = await t.sec.seal('{"a":"héllo 你好 ☕"}');
  ok('enc2 prefix', s.startsWith('enc2:')); ok('not plain', !s.includes('héllo'));
  ok('round trip', (await t.sec.open(s)) === '{"a":"héllo 你好 ☕"}');
  ok('isSealed', t.sec.isSealed(s) && t.sec.isSealed('enc1:00') && !t.sec.isSealed('{"a":1}'));
  ok('two seals differ (random IV)', (await t.sec.seal('x')) !== (await t.sec.seal('x')));
  ok('marker written', t.as['sec_key_made'] === '1'); ok('key stored', /^[0-9a-f]{64}$/.test(t.ks['ml_data_key']));
  // 2. A changed value is refused
  const flip = (str, i) => str.slice(0, i) + (str[i] === '0' ? '1' : '0') + str.slice(i + 1);
  await throws('changed body', () => t.sec.open(flip(s, s.length - 3)));
  await throws('changed tag', () => t.sec.open(flip(s, 5 + 32 + 4)));
  await throws('changed iv', () => t.sec.open(flip(s, 5 + 3)));
  await throws('cut short', () => t.sec.open(s.slice(0, 60)));
  await throws('not hex', () => t.sec.open('enc2:' + 'zz'.repeat(60)));
  // 3. A plain value passes through, an old enc1 value still opens
  ok('plain passes', (await t.sec.open('{"x":1}')) === '{"x":1}');
  const aesjs = require('aes-js'); const key = aesjs.utils.hex.toBytes(t.ks['ml_data_key']); const iv = new Uint8Array(16).fill(7);
  const body = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv)).encrypt(aesjs.utils.utf8.toBytes('{"old":true}'));
  const old = 'enc1:' + aesjs.utils.hex.fromBytes(iv) + aesjs.utils.hex.fromBytes(body);
  ok('old enc1 opens', (await t.sec.open(old)) === '{"old":true}');
  // 4. Keystore stuck: never plain text, and it recovers
  t = load({ ksErr: true }); await throws('stuck keystore: seal throws', () => t.sec.seal('secret'));
  ok('stuck keystore: nothing written', Object.keys(t.ks).length === 0 && !t.as['sec_key_made']);
  // 5. Web build keeps plain text (no keystore there)
  t = load({ web: true }); ok('web plain', (await t.sec.seal('abc')) === 'abc');
  // 6. First run with nothing saved: makes a key once
  t = load({}); await t.sec.seal('a'); const k1 = t.ks['ml_data_key']; await t.sec.seal('b'); ok('key made once', t.ks['ml_data_key'] === k1);
  // 7. A key that was made before and is "missing" for a moment: the old key is used, not replaced
  const good = 'ab'.repeat(32);
  t = load({ ks: { ml_data_key: good }, as: { sec_key_made: '1' }, ksNullFirst: true });
  s = await t.sec.seal('keep'); ok('slow keystore: old key kept', t.ks['ml_data_key'] === good && !t.as['sec_key_lost']);
  // 8. A key that is really gone: new key, old enc1 refused, new values fine
  t = load({ as: { sec_key_made: '1' }, ksNull: true }); s = await t.sec.seal('fresh');
  ok('lost: marked', t.as['sec_key_lost'] === '1'); ok('lost: new works', (await t.sec.open(s)) === 'fresh');
  await throws('lost: old enc1 refused', () => t.sec.open(old));
  // 9. A key that is not real hex is not used and not trusted
  t = load({ ks: { ml_data_key: 'oops' } }); s = await t.sec.seal('z'); ok('bad key replaced (first run)', /^[0-9a-f]{64}$/.test(t.ks['ml_data_key']));
  // 10. Could not save a new key: seal throws, nothing plain
  t = load({ ksSetErr: true }); await throws('cannot save key: seal throws', () => t.sec.seal('q'));
  // 11. Sign-in storage
  t = load({}); await t.auth.setItem('sb-x-auth-token', '{"refresh_token":"R123"}');
  ok('session sealed', t.as['sb-x-auth-token'].startsWith('enc2:') && !t.as['sb-x-auth-token'].includes('R123'));
  ok('session read', (await t.auth.getItem('sb-x-auth-token')) === '{"refresh_token":"R123"}');
  t.as['plain-key'] = '{"refresh_token":"OLD"}'; ok('old plain session read', (await t.auth.getItem('plain-key')) === '{"refresh_token":"OLD"}');
  await wait(50); ok('old plain session sealed after read', t.as['plain-key'].startsWith('enc2:'));
  ok('missing session', (await t.auth.getItem('nope')) === null);
  await t.auth.removeItem('sb-x-auth-token'); ok('session removed', !('sb-x-auth-token' in t.as));
  // keystore stuck: session not deleted, not plain, read gives null
  const sealed = t.as['plain-key']; const t2 = load({ ksErr: true, as: { sess: sealed } });
  ok('stuck: read null', (await t2.auth.getItem('sess')) === null); ok('stuck: stored value untouched', t2.as['sess'] === sealed);
  await t2.auth.setItem('sess', '{"x":1}'); ok('stuck: not written plain', t2.as['sess'] === sealed);
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
