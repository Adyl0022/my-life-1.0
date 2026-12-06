// Lock and unlock any file with a password, on this phone. Nothing is sent online.
//  1. Password ZIP: the standard AES-256 ZIP (WinZip AE-2). It opens in 7-Zip, WinZip, Keka, ZArchiver and most ZIP apps.
//  2. My Life 1.0 lock: the file is scrambled with AES-256 and only this app opens it again.
import { pbkdf2, pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { hmac } from '@noble/hashes/hmac.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { x25519 } from '@noble/curves/ed25519.js';
import { ecb, gcm } from '@noble/ciphers/aes.js';
import { zipSync, unzipSync, deflateSync, inflateSync } from 'fflate';

export const MAX_LOCK_MB = 30;
const enc = (s: string) => new TextEncoder().encode(s);
const dec = (u: Uint8Array) => new TextDecoder('utf-8').decode(u);

let rndFn: ((n: number) => Uint8Array) | null = null;
/** Lets the phone give its secure random bytes (set once from the screen). */
export function setRandom(f: (n: number) => Uint8Array) { rndFn = f; }
function rnd(n: number): Uint8Array {
  if (rndFn) return rndFn(n);
  const g: any = (globalThis as any).crypto; if (g && g.getRandomValues) return g.getRandomValues(new Uint8Array(n));
  throw new Error('random');
}

// ---------- little helpers ----------
const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const concat = (parts: Uint8Array[]) => { let n = 0; parts.forEach((p) => { n += p.length; }); const o = new Uint8Array(n); let k = 0; parts.forEach((p) => { o.set(p, k); k += p.length; }); return o; };
const same = (a: Uint8Array, b: Uint8Array) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

/** WinZip AES counter mode: the counter starts at 1 and counts up as a little-endian number. */
function aesCtrLE(key: Uint8Array, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length); const CH = 2048; let ctr = 1;
  for (let pos = 0; pos < data.length; pos += CH * 16) {
    const blocks = Math.min(CH, Math.ceil((data.length - pos) / 16)); const cb = new Uint8Array(blocks * 16);
    for (let b = 0; b < blocks; b++) { let c = ctr + b; for (let i = 0; i < 8 && c > 0; i++) { cb[b * 16 + i] = c % 256; c = Math.floor(c / 256); } }
    ctr += blocks; const ks = ecb(key, { disablePadding: true }).encrypt(cb);
    const end = Math.min(data.length, pos + blocks * 16); for (let i = pos; i < end; i++) out[i] = data[i] ^ ks[i - pos];
  }
  return out;
}
const aesKeys = (pw: string, salt: Uint8Array) => { const k = pbkdf2(sha1, enc(pw), salt, { c: 1000, dkLen: 66 }); return { enc: k.slice(0, 32), mac: k.slice(32, 64), ver: k.slice(64, 66) }; };

function dosTime(d = new Date()) { return { t: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), d: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }

export type ZItem = { name: string; data: Uint8Array };
/** A ZIP whose files are locked with a password (AES-256). */
export function zipLocked(items: ZItem[], pw: string): Uint8Array {
  const { t, d } = dosTime(); const locals: Uint8Array[] = []; const centrals: Uint8Array[] = []; let off = 0;
  for (const it of items) {
    const name = enc(it.name.replace(/[\\/:*?"<>|]/g, '_') || 'file'); const comp = deflateSync(it.data, { level: 6 }); const useDeflate = comp.length < it.data.length; const body = useDeflate ? comp : it.data; const method = useDeflate ? 8 : 0;
    const salt = rnd(16); const k = aesKeys(pw, salt); const ct = aesCtrLE(k.enc, body); const mac = hmac(sha1, k.mac, ct).slice(0, 10);
    const payload = concat([salt, k.ver, ct, mac]);
    const extra = new Uint8Array([0x01, 0x99, 7, 0, 2, 0, 0x41, 0x45, 3, method & 255, 0]);
    const lh = new Uint8Array(30); const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 51, true); lv.setUint16(6, 0x0801, true); lv.setUint16(8, 99, true); lv.setUint16(10, t, true); lv.setUint16(12, d, true); lv.setUint32(14, 0, true); lv.setUint32(18, payload.length, true); lv.setUint32(22, it.data.length, true); lv.setUint16(26, name.length, true); lv.setUint16(28, extra.length, true);
    const local = concat([lh, name, extra, payload]);
    const ch = new Uint8Array(46); const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 51, true); cv.setUint16(6, 51, true); cv.setUint16(8, 0x0801, true); cv.setUint16(10, 99, true); cv.setUint16(12, t, true); cv.setUint16(14, d, true); cv.setUint32(16, 0, true); cv.setUint32(20, payload.length, true); cv.setUint32(24, it.data.length, true); cv.setUint16(28, name.length, true); cv.setUint16(30, extra.length, true); cv.setUint32(42, off, true);
    centrals.push(concat([ch, name, extra])); locals.push(local); off += local.length;
  }
  const cd = concat(centrals); const eo = new Uint8Array(22); const ev = new DataView(eo.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, items.length, true); ev.setUint16(10, items.length, true); ev.setUint32(12, cd.length, true); ev.setUint32(16, off, true);
  return concat([...locals, cd, eo]);
}

export type ZOpen = { files: ZItem[]; locked: boolean };
/** Tells whether a ZIP has locked files. */
export function zipIsLocked(z: Uint8Array): boolean {
  try { const e = entries(z); return e.some((x) => (x.flags & 1) === 1); } catch (e) { return false; }
}
type Ent = { name: string; flags: number; method: number; csize: number; usize: number; crc: number; off: number; time: number; extra: Uint8Array };
function entries(z: Uint8Array): Ent[] {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength); let e = -1;
  for (let i = z.length - 22; i >= Math.max(0, z.length - 65600); i--) if (u32(v, i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('notzip');
  const n = u16(v, e + 10); let p = u32(v, e + 16); const out: Ent[] = [];
  for (let i = 0; i < n; i++) {
    if (u32(v, p) !== 0x02014b50) throw new Error('notzip');
    const nl = u16(v, p + 28), el = u16(v, p + 30), cl = u16(v, p + 32);
    out.push({ flags: u16(v, p + 8), method: u16(v, p + 10), time: u16(v, p + 12), crc: u32(v, p + 16), csize: u32(v, p + 20), usize: u32(v, p + 24), off: u32(v, p + 42), name: dec(z.subarray(p + 46, p + 46 + nl)), extra: z.subarray(p + 46 + nl, p + 46 + nl + el) });
    p += 46 + nl + el + cl;
  }
  return out;
}
/** The old ZIP password scheme, still used by many ZIP files. */
function zipCryptoOpen(data: Uint8Array, pw: string, check: number): Uint8Array | null {
  const k = [0x12345678, 0x23456789, 0x34567890];
  const upd = (b: number) => { k[0] = (CRCT[(k[0] ^ b) & 255] ^ (k[0] >>> 8)) >>> 0; k[1] = (Math.imul((k[1] + (k[0] & 255)) >>> 0, 134775813) + 1) >>> 0; k[2] = (CRCT[(k[2] ^ (k[1] >>> 24)) & 255] ^ (k[2] >>> 8)) >>> 0; };
  const sb = () => { const t = (k[2] | 2) & 0xffff; return ((t * (t ^ 1)) >>> 8) & 255; };
  enc(pw).forEach((b) => upd(b));
  const out = new Uint8Array(data.length - 12);
  for (let i = 0; i < data.length; i++) { const c = data[i] ^ sb(); upd(c); if (i >= 12) out[i - 12] = c; else if (i === 11 && c !== check) return null; }
  return out;
}
/** Opens a ZIP. Throws 'password' when the password is not right. */
export function zipOpen(z: Uint8Array, pw: string): ZItem[] {
  const list = entries(z); const v = new DataView(z.buffer, z.byteOffset, z.byteLength); const out: ZItem[] = [];
  for (const e of list) {
    if (e.name.endsWith('/')) continue;
    const lo = e.off; if (u32(v, lo) !== 0x04034b50) throw new Error('notzip');
    const start = lo + 30 + u16(v, lo + 26) + u16(v, lo + 28); const raw = z.subarray(start, start + e.csize); let body: Uint8Array; let method = e.method;
    if ((e.flags & 1) === 0) body = raw;
    else if (e.method === 99) {
      let ex = -1; for (let i = 0; i + 4 <= e.extra.length;) { const id = e.extra[i] | (e.extra[i + 1] << 8); const l = e.extra[i + 2] | (e.extra[i + 3] << 8); if (id === 0x9901) { ex = i + 4; break; } i += 4 + l; }
      if (ex < 0) throw new Error('unsupported');
      const strength = e.extra[ex + 4]; method = e.extra[ex + 5] | (e.extra[ex + 6] << 8); const sl = strength === 1 ? 8 : strength === 2 ? 12 : 16; const kl = strength === 1 ? 16 : strength === 2 ? 24 : 32;
      if (!pw) throw new Error('password');
      const salt = raw.subarray(0, sl); const ver = raw.subarray(sl, sl + 2); const ct = raw.subarray(sl + 2, raw.length - 10); const mac = raw.subarray(raw.length - 10);
      const k = pbkdf2(sha1, enc(pw), salt, { c: 1000, dkLen: 2 * kl + 2 }); const ek = k.slice(0, kl), mk = k.slice(kl, 2 * kl), vv = k.slice(2 * kl);
      if (!same(vv, ver)) throw new Error('password');
      if (!same(hmac(sha1, mk, ct).slice(0, 10), mac)) throw new Error('password');
      body = aesCtrLE(ek, ct);
    } else {
      if (!pw) throw new Error('password');
      const chk = (e.flags & 8) ? (e.time >> 8) & 255 : (e.crc >>> 24) & 255; const o = zipCryptoOpen(raw, pw, chk); if (!o) throw new Error('password'); body = o;
    }
    let data: Uint8Array; if (method === 0) data = body; else if (method === 8) data = inflateSync(body); else throw new Error('unsupported');
    out.push({ name: e.name, data });
  }
  return out;
}

// ---------- My Life 1.0 lock ----------
// The file is scrambled with one random key. That key is kept in small "boxes", and any one of them opens it:
//   1. the password of the person   2. a recovery code the person writes down   3. (only if the person agrees) the developer's public key.
const MAGIC1 = [0x4d, 0x4c, 0x4b, 0x31]; // "MLK1" older files, password only
const MAGIC2 = [0x4d, 0x4c, 0x4b, 0x32]; // "MLK2"
const ITER = 50000; const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const hexToU8 = (h: string) => { const o = new Uint8Array(h.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16); return o; };
const u8ToHex = (u: Uint8Array) => Array.from(u).map((b) => b.toString(16).padStart(2, '0')).join('');
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isMylifeLocked = (u: Uint8Array) => u.length > 48 && (MAGIC1.every((m, i) => u[i] === m) || MAGIC2.every((m, i) => u[i] === m));
const be16 = (n: number) => new Uint8Array([(n >> 8) & 255, n & 255]);
type Wrap = { t: number; d: Uint8Array };
const pwKey = (pw: string, salt: Uint8Array, c: number) => pbkdf2Async(sha256, enc(pw), salt, { c, dkLen: 32 });
const codeKey = (code: string, salt: Uint8Array) => pbkdf2(sha256, enc(normCode(code)), salt, { c: 5000, dkLen: 32 });
const ownerKey = (shared: Uint8Array) => hkdf(sha256, shared, undefined, enc('MLK2-owner'), 32);
const box = (key: Uint8Array, fk: Uint8Array) => { const iv = rnd(12); return concat([iv, gcm(key, iv).encrypt(fk)]); };
const unbox = (key: Uint8Array, b: Uint8Array) => gcm(key, b.subarray(0, 12)).decrypt(b.subarray(12));
const u32be = (n: number) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);

async function pwWrap(pw: string, fk: Uint8Array): Promise<Wrap> { const salt = rnd(16); const k = await pwKey(pw, salt, ITER); return { t: 1, d: concat([u32be(ITER), salt, box(k, fk)]) }; }
function packFile(wraps: Wrap[], bodyIv: Uint8Array, ct: Uint8Array): Uint8Array {
  return concat([new Uint8Array(MAGIC2), new Uint8Array([wraps.length]), ...wraps.flatMap((w) => [new Uint8Array([w.t]), be16(w.d.length), w.d]), bodyIv, ct]);
}
function readFile(u: Uint8Array): { wraps: Wrap[]; bodyIv: Uint8Array; ct: Uint8Array } {
  const n = u[4]; let p = 5; const wraps: Wrap[] = [];
  for (let i = 0; i < n; i++) { const t = u[p]; const l = (u[p + 1] << 8) | u[p + 2]; wraps.push({ t, d: u.subarray(p + 3, p + 3 + l) }); p += 3 + l; }
  return { wraps, bodyIv: u.subarray(p, p + 12), ct: u.subarray(p + 12) };
}
function newCode(): string { const r = rnd(20); let s = ''; for (let i = 0; i < 20; i++) s += CODE_CHARS[r[i] % 32]; return s.match(/.{4}/g)!.join('-'); }

/** What a locked My Life 1.0 file offers: a recovery code, and the developer's help. */
export function mylifeInfo(u: Uint8Array): { v: 1 | 2; recovery: boolean; owner: boolean } | null {
  if (!isMylifeLocked(u)) return null;
  if (MAGIC1.every((m, i) => u[i] === m)) return { v: 1, recovery: false, owner: false };
  try { const f = readFile(u); return { v: 2, recovery: f.wraps.some((w) => w.t === 2), owner: f.wraps.some((w) => w.t === 3) }; } catch (e) { return null; }
}
/** Scrambles a file so only My Life 1.0 can open it again. Gives back the file and the recovery code (shown to the person once). */
export async function mylifeLock(name: string, data: Uint8Array, pw: string, ownerPub = ''): Promise<{ file: Uint8Array; code: string }> {
  const fk = rnd(32); const bodyIv = rnd(12); const nm = enc(name);
  const plain = concat([be16(nm.length), nm, data]); const ct = gcm(fk, bodyIv).encrypt(plain);
  const wraps: Wrap[] = [await pwWrap(pw, fk)];
  const code = newCode(); const rs = rnd(16); wraps.push({ t: 2, d: concat([rs, box(codeKey(code, rs), fk)]) });
  if (ownerPub && ownerPub.length === 64) { const eph = rnd(32); const ep = x25519.getPublicKey(eph); const sh = x25519.getSharedSecret(eph, hexToU8(ownerPub)); wraps.push({ t: 3, d: concat([ep, box(ownerKey(sh), fk)]) }); }
  return { file: packFile(wraps, bodyIv, ct), code };
}
async function openWith(u: Uint8Array, fk: Uint8Array): Promise<ZItem> {
  const f = readFile(u); let plain: Uint8Array; try { plain = gcm(fk, f.bodyIv).decrypt(f.ct); } catch (e) { throw new Error('password'); }
  const nl = (plain[0] << 8) | plain[1]; return { name: dec(plain.subarray(2, 2 + nl)), data: plain.subarray(2 + nl) };
}
async function fkFromPassword(u: Uint8Array, pw: string): Promise<Uint8Array> {
  const f = readFile(u); const w = f.wraps.find((x) => x.t === 1); if (!w) throw new Error('password');
  const c = ((w.d[0] << 24) | (w.d[1] << 16) | (w.d[2] << 8) | w.d[3]) >>> 0; const salt = w.d.subarray(4, 20);
  try { return unbox(await pwKey(pw, salt, Math.min(c, 1000000)), w.d.subarray(20)); } catch (e) { throw new Error('password'); }
}
/** Opens a file locked by My Life 1.0. Throws 'password' when the password is not right. */
export async function mylifeOpen(u: Uint8Array, pw: string): Promise<ZItem> {
  if (!isMylifeLocked(u)) throw new Error('notlocked');
  if (MAGIC1.every((m, i) => u[i] === m)) {
    const c = ((u[4] << 24) | (u[5] << 16) | (u[6] << 8) | u[7]) >>> 0; const key = await pwKey(pw, u.subarray(8, 24), Math.min(c, 1000000)); let plain: Uint8Array;
    try { plain = gcm(key, u.subarray(24, 36)).decrypt(u.subarray(36)); } catch (e) { throw new Error('password'); }
    const nl = (plain[0] << 8) | plain[1]; return { name: dec(plain.subarray(2, 2 + nl)), data: plain.subarray(2 + nl) };
  }
  return openWith(u, await fkFromPassword(u, pw));
}
/** Forgot the password: the recovery code (or a helper key from the developer, 64 letters and numbers) opens the file, and a new password is set. Gives back the new locked file. */
function fileKeyFromSecret(u: Uint8Array, secret: string) {
  const info = mylifeInfo(u); if (!info || info.v !== 2) throw new Error('norecovery');
  const f = readFile(u); const s = secret.trim(); let fk: Uint8Array | null = null;
  if (/^[0-9a-fA-F]{64}$/.test(s)) fk = hexToU8(s.toLowerCase());
  else { const w = f.wraps.find((x) => x.t === 2); if (w) { try { fk = unbox(codeKey(s, w.d.subarray(0, 16)), w.d.subarray(16)); } catch (e) { fk = null; } } }
  if (!fk) throw new Error('password');
  try { gcm(fk, f.bodyIv).decrypt(f.ct); } catch (e) { throw new Error('password'); }
  return { f, fk };
}
export async function mylifeReset(u: Uint8Array, secret: string, newPw: string): Promise<Uint8Array> {
  const { f, fk } = fileKeyFromSecret(u, secret);
  return packFile([await pwWrap(newPw, fk), ...f.wraps.filter((w) => w.t !== 1)], f.bodyIv, f.ct);
}
/** Forgot the password: the recovery code (or a helper key) opens the file straight away, with no new password. Gives back the original file. */
export async function mylifeRecoverOpen(u: Uint8Array, secret: string): Promise<ZItem> {
  const { fk } = fileKeyFromSecret(u, secret);
  return openWith(u, fk);
}

/** A plain ZIP of several files (used when a locked ZIP holds more than one file). */
export function zipPlain(items: ZItem[]): Uint8Array { const f: Record<string, Uint8Array> = {}; items.forEach((i) => { f[i.name] = i.data; }); return zipSync(f, { level: 6 }); }
export { unzipSync };
