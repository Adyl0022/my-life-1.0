import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import aesjs from 'aes-js';
import { bootMark } from './bootlog';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

// Data on the phone is encrypted with AES-256 (CTR) and stamped with a seal (HMAC-SHA256), so a changed value is noticed instead of being read as nonsense.
// The key is random, made on first use, and lives in the phone's secure keystore, never next to the data.
// On the web build there is no keystore, so data stays plain there.
//   enc2:  what is written now: IV, seal, then the encrypted text.
//   enc1:  what older versions wrote. It is still read, and is saved again as enc2 the next time it is saved.
const KEY_NAME = 'ml_data_key';
const OLD = 'enc1:';
const NEW = 'enc2:';
// Two small notes kept next to the data (not in the keystore). They have no secret in them, and no "ml_" start, so the data wipes and the
// "encrypt what is still plain" pass leave them alone.
const MADE = 'sec_key_made'; // a key was made on this phone before
const LOST = 'sec_key_lost'; // the keystore lost that key, so anything an older version sealed with it can never be opened again
let keyP: Promise<Uint8Array | null> | null = null;
let lostP: Promise<boolean> | null = null;

export const isSealed = (raw: string) => raw.startsWith(OLD) || raw.startsWith(NEW);

const toHex = (b: Uint8Array) => aesjs.utils.hex.fromBytes(b as any);
// aes-js gives plain arrays; the seal maths wants real byte arrays.
const fromHex = (h: string) => Uint8Array.from(aesjs.utils.hex.toBytes(h));
const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));
const goodKey = (h: string | null): h is string => typeof h === 'string' && /^[0-9a-f]{64}$/i.test(h);

// Reads the keystore, but never waits on it forever. Rejects when it cannot answer; resolves to null only when it answers "nothing saved".
const readKey = (): Promise<string | null> => {
  const s0 = Date.now();
  return Promise.race([SecureStore.getItemAsync(KEY_NAME), new Promise<never>((_, rej) => setTimeout(() => rej(new Error('keystore timeout')), 6000))]).then(
    (v) => { bootMark('keychain read ' + (Date.now() - s0) + 'ms ' + (v == null ? 'empty' : 'ok')); return v; },
    (e) => { bootMark('keychain read FAILED ' + (Date.now() - s0) + 'ms ' + ((e && e.message) || '')); throw e; });
};

function getKey(): Promise<Uint8Array | null> {
  if (Platform.OS === 'web') return Promise.resolve(null);
  if (!keyP) keyP = (async () => {
    // The phone's keystore can be slow or stuck right after the app wakes up. Try twice. An answer that is an error is never read as "no key":
    // only a clear "nothing saved" can lead to a new key, so a slow keystore can never replace a good one.
    for (let i = 0; i < 2; i++) {
      try {
        let have = await readKey();
        if (goodKey(have)) { AsyncStorage.getItem(MADE).then((m) => { if (m == null) AsyncStorage.setItem(MADE, '1').catch(() => {}); }).catch(() => {}); return fromHex(have); }
        // "Nothing saved". On a phone that never made a key this is normal. On a phone that did, it is suspicious, so ask the keystore a few more times before believing it.
        let made: string | null = null; try { made = await AsyncStorage.getItem(MADE); } catch (e) { throw new Error('storage not ready'); }
        if (made != null) {
          for (let j = 0; j < 3 && !goodKey(have); j++) { await wait(700); have = await readKey(); }
          if (goodKey(have)) return fromHex(have);
        }
        // Look once more right before writing, so a key that has just turned up is never written over.
        const again = await readKey(); if (goodKey(again)) return fromHex(again);
        const k = Crypto.getRandomBytes(32);
        await SecureStore.setItemAsync(KEY_NAME, toHex(k));
        if (made != null) { try { await AsyncStorage.setItem(LOST, '1'); } catch (e) {} lostP = Promise.resolve(true); }
        try { await AsyncStorage.setItem(MADE, '1'); } catch (e) {}
        return k;
      } catch (e) { /* try again once */ }
    }
    keyP = null; return null;
  })();
  return keyP;
}
// Wakes the keystore as soon as the app starts, so the first save after a long break does not have to wait for it.
export function warmKey() { getKey().catch(() => {}); }

// True when the keystore lost the old key and a new one had to be made: older (enc1) values cannot be opened any more.
function keyLost(): Promise<boolean> {
  if (!lostP) lostP = AsyncStorage.getItem(LOST).then((v) => v != null).catch(() => false);
  return lostP;
}

const macKey = (key: Uint8Array) => hmac(sha256, key, Uint8Array.from(aesjs.utils.utf8.toBytes('mylife-enc2-seal')));
const sealOf = (key: Uint8Array, iv: Uint8Array, body: Uint8Array): Uint8Array => {
  const tag = Uint8Array.from(aesjs.utils.utf8.toBytes('enc2'));
  const all = new Uint8Array(tag.length + iv.length + body.length); all.set(tag, 0); all.set(iv, tag.length); all.set(body, tag.length + iv.length);
  return hmac(sha256, macKey(key), all);
};
const sameBytes = (a: Uint8Array, b: Uint8Array) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

// Throws when the keystore cannot give the key right now. It never writes the text in plain form (the web build, which has no keystore, is the only plain one).
export async function seal(plain: string): Promise<string> {
  if (Platform.OS === 'web') return plain;
  const key = await getKey(); if (!key) throw new Error('no key');
  const iv = Crypto.getRandomBytes(16);
  const ctr = new aesjs.ModeOfOperation.ctr(key as any, new aesjs.Counter(iv as any));
  const body = ctr.encrypt(aesjs.utils.utf8.toBytes(plain));
  return NEW + toHex(iv) + toHex(sealOf(key, iv, body)) + toHex(body);
}

// Values saved before encryption was added are still read as plain text, and get encrypted on their next save.
// Throws when the value cannot be trusted: no key, a changed value (the seal does not match), or an older value whose key was lost.
export async function open(raw: string): Promise<string> {
  if (raw.startsWith(NEW)) {
    const key = await getKey(); if (!key) throw new Error('no key');
    const s0 = Date.now();
    try { return openNew(key, raw); } finally { const dt = Date.now() - s0; if (dt > 100) bootMark('decrypt ' + Math.round(raw.length / 1000) + 'KB ' + dt + 'ms'); }
  }
  return openOld(raw);
}
function openNew(key: Uint8Array, raw: string): string {
  {
    const h = raw.slice(NEW.length);
    if (h.length < 96 || !/^[0-9a-f]+$/i.test(h)) throw new Error('bad value');
    const iv = fromHex(h.slice(0, 32)); const tag = fromHex(h.slice(32, 96)); const body = fromHex(h.slice(96));
    if (!sameBytes(sealOf(key, iv, body), tag)) throw new Error('seal does not match');
    const ctr = new aesjs.ModeOfOperation.ctr(key as any, new aesjs.Counter(iv as any));
    return aesjs.utils.utf8.fromBytes(ctr.decrypt(body));
  }
}
async function openOld(raw: string): Promise<string> {
  if (!raw.startsWith(OLD)) return raw;
  const key = await getKey(); if (!key) throw new Error('no key');
  if (await keyLost()) throw new Error('key lost');
  const iv = fromHex(raw.slice(OLD.length, OLD.length + 32));
  const body = fromHex(raw.slice(OLD.length + 32));
  const ctr = new aesjs.ModeOfOperation.ctr(key as any, new aesjs.Counter(iv as any));
  return aesjs.utils.utf8.fromBytes(ctr.decrypt(body));
}

// Small secrets (app-lock settings and PIN hash) go straight into the keystore.
export async function secGet(k: string): Promise<string | null> {
  try { return Platform.OS === 'web' ? (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null) : await SecureStore.getItemAsync(k); } catch (e) { return null; }
}
export async function secSet(k: string, v: string) {
  try { if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); } else await SecureStore.setItemAsync(k, v); } catch (e) {}
}
export async function secDel(k: string) {
  try { if (Platform.OS === 'web') { if (typeof localStorage !== 'undefined') localStorage.removeItem(k); } else await SecureStore.deleteItemAsync(k); } catch (e) {}
}
export const randHex = (n: number) => toHex(Crypto.getRandomBytes(n));
