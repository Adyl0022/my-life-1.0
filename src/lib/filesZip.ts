// Files: make a ZIP from files and folders, and open (extract) a ZIP. Everything happens on the phone; nothing is uploaded.
// A ZIP made here is not locked with a password (that comes later). When opening a ZIP, names that could write outside the new folder are skipped.
import { Platform } from 'react-native';
import { zipSync, unzipSync, type Zippable } from 'fflate';
import { cleanName, extOf, kindOf, mimeOf, dir, uid, type FileRec } from './files';

export const MAX_ZIP_MB = 80;       // files to put into one ZIP
export const MAX_OPEN_MB = 80;      // size of a ZIP that can be opened
export const MAX_OPEN_FILES = 500;  // files taken out of one ZIP
export const MAX_BACKUP_MB = 150;  // everything together in one backup ZIP
export const MAX_OUT_MB = 200;      // all the files of one ZIP together, once opened

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function u8ToB64(u: Uint8Array): string {
  const parts: string[] = [];
  for (let s = 0; s < u.length; s += 49152) {
    const e = Math.min(u.length, s + 49152); let t = '';
    for (let i = s; i < e; i += 3) {
      const a = u[i], b = i + 1 < e ? u[i + 1] : 0, c = i + 2 < e ? u[i + 2] : 0;
      t += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < e ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < e ? B64[c & 63] : '=');
    }
    parts.push(t);
  }
  return parts.join('');
}
export function b64ToU8(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, ''); const n = Math.floor((clean.length * 3) / 4); const out = new Uint8Array(n); let o = 0;
  const idx = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) idx[B64.charCodeAt(i)] = i;
  for (let i = 0; i < clean.length; i += 4) {
    const a = idx[clean.charCodeAt(i)], b = idx[clean.charCodeAt(i + 1)], c = i + 2 < clean.length ? idx[clean.charCodeAt(i + 2)] : -1, d = i + 3 < clean.length ? idx[clean.charCodeAt(i + 3)] : -1;
    if (o < n) out[o++] = (a << 2) | (b >> 4); if (c >= 0 && o < n) out[o++] = ((b & 15) << 4) | (c >> 2); if (d >= 0 && o < n) out[o++] = ((c & 3) << 6) | d;
  }
  return out;
}

/** A safe file name for something found inside a ZIP, or '' when it must be skipped (folders, hidden system files, paths that climb out). */
export function entryName(raw: string): string {
  const n = String(raw || '').replace(/\\/g, '/');
  if (!n || n.endsWith('/') || n.startsWith('/') || /^[A-Za-z]:/.test(n)) return '';
  const parts = n.split('/');
  if (parts.some((p) => p === '..')) return '';
  if (parts[0] === '__MACOSX' || parts.some((p) => p === '.DS_Store' || p === 'Thumbs.db')) return '';
  const base = cleanName(parts[parts.length - 1]); return base && base !== '.' ? base : '';
}
/** Gives each name once: "a.jpg", then "a (2).jpg", "a (3).jpg". */
export function uniqueName(name: string, used: Set<string>): string {
  let n = name; const e = extOf(name); const stem = e ? name.slice(0, -(e.length + 1)) : name; const dot = e ? name.slice(-(e.length + 1)) : ''; let i = 2;
  while (used.has(n.toLowerCase())) { n = stem + ' (' + i + ')' + dot; i++; }
  used.add(n.toLowerCase()); return n;
}
const PACKED = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'gif', 'zip', 'rar', '7z', 'docx', 'xlsx', 'pptx', 'pdf', 'mp3', 'mp4']);

/** Which files go in, under which names. Scans go in as one picture per page. Pictures of locked papers are never included (the caller removes them first). */
export function zipPlan(recs: FileRec[]): { uri: string; name: string; size: number }[] {
  const used = new Set<string>(); const out: { uri: string; name: string; size: number }[] = [];
  for (const r of recs) {
    if (r.pages && r.pages.length) {
      const base = cleanName(r.name) || 'Scan';
      r.pages.forEach((u, i) => out.push({ uri: u, name: uniqueName(base + ' page ' + (i + 1) + '.jpg', used), size: Math.round(r.size / r.pages!.length) }));
    } else out.push({ uri: r.uri, name: uniqueName(cleanName(r.name) || 'File', used), size: r.size });
  }
  return out;
}

export type ZipMade = { uri: string; name: string; size: number; count: number };
/** Puts the files into one ZIP in the phone's cache folder. Throws 'big' when the files together are over the limit, 'web' on the web. */
export async function makeZip(recs: FileRec[], zipName: string, progress?: (n: number, of: number) => void): Promise<ZipMade> {
  if (Platform.OS === 'web') throw new Error('web');
  const plan = zipPlan(recs); if (!plan.length) throw new Error('none');
  const FS = await import('expo-file-system/legacy');
  let total = 0; for (const p of plan) { const i: any = await FS.getInfoAsync(p.uri); total += Number(i && i.size) || p.size; }
  if (total > MAX_ZIP_MB * 1048576) throw new Error('big');
  const z: Zippable = {};
  for (let i = 0; i < plan.length; i++) {
    if (progress) progress(i + 1, plan.length);
    const data = b64ToU8(await FS.readAsStringAsync(plan[i].uri, { encoding: 'base64' as any }));
    z[plan[i].name] = [data, { level: PACKED.has(extOf(plan[i].name)) ? 0 : 6 }];
  }
  const out = zipSync(z); const nm = (cleanName(zipName).replace(/\.zip$/i, '') || 'Files') + '.zip';
  const uri = (FS.cacheDirectory || '') + nm;
  await FS.writeAsStringAsync(uri, u8ToB64(out), { encoding: 'base64' as any });
  return { uri, name: nm, size: out.length, count: plan.length };
}

export type ZipEntry = { name: string; safe: string; size: number };
/** The list of files inside a ZIP, without opening them. Throws 'big' or 'bad'. */
export function listZipBytes(data: Uint8Array): ZipEntry[] {
  const out: ZipEntry[] = [];
  try { unzipSync(data, { filter: (f) => { out.push({ name: f.name, safe: entryName(f.name), size: f.originalSize }); return false; } }); } catch (e) { throw new Error('bad'); }
  return out;
}
export async function readZipList(uri: string, size: number): Promise<ZipEntry[]> {
  if (Platform.OS === 'web') throw new Error('web');
  if (size > MAX_OPEN_MB * 1048576) throw new Error('big');
  const FS = await import('expo-file-system/legacy');
  return listZipBytes(b64ToU8(await FS.readAsStringAsync(uri, { encoding: 'base64' as any })));
}
export type Taken = { name: string; uri: string; size: number; mime: string; kind: FileRec['kind']; group?: string };
/** Takes the safe files out of a ZIP, one by one, into the app's files folder. Returns what was kept and how many were skipped. */
export async function extractZip(uri: string, progress?: (n: number, of: number) => void, keepFolders = false): Promise<{ taken: Taken[]; skipped: number }> {
  if (Platform.OS === 'web') throw new Error('web');
  const FS = await import('expo-file-system/legacy'); const { d } = await dir();
  const data = b64ToU8(await FS.readAsStringAsync(uri, { encoding: 'base64' as any }));
  const list = listZipBytes(data); const good = list.filter((e) => e.safe);
  if (good.length > MAX_OPEN_FILES || good.reduce((a, e) => a + e.size, 0) > MAX_OUT_MB * 1048576) throw new Error('big');
  const used = new Set<string>(); const usedG: Record<string, Set<string>> = {}; const taken: Taken[] = []; let skipped = list.length - good.length;
  for (let i = 0; i < good.length; i++) {
    if (progress) progress(i + 1, good.length);
    if (good[i].size > 50 * 1048576) { skipped++; continue; }
    let one: Record<string, Uint8Array>; try { one = unzipSync(data, { filter: (f) => f.name === good[i].name }); } catch (e) { throw new Error('bad'); }
    const bytes = one[good[i].name]; if (!bytes) { skipped++; continue; }
    const grp = keepFolders ? entryGroup(good[i].name) : ''; const nm = uniqueName(good[i].safe, grp ? (usedG[grp] || (usedG[grp] = new Set<string>())) : used); const e = extOf(nm);
    const to = d + uid() + (e ? '.' + e : '');
    await FS.writeAsStringAsync(to, u8ToB64(bytes), { encoding: 'base64' as any });
    taken.push({ name: nm, uri: to, size: bytes.length, mime: mimeOf(nm), kind: kindOf(nm), group: grp || undefined });
  }
  return { taken, skipped };
}


// ---- Back up everything: one ZIP with a folder for each module / each Files folder ----
export type BackupItem = { uri: string; name: string; group: string };
/** Folder name and file name inside the backup ZIP, e.g. "My Vehicle/Receipt.jpg". Same names get "(2)". */
export function backupPlan(recs: FileRec[], groupOf: (r: FileRec) => string): { uri: string; path: string; size: number }[] {
  const used: Record<string, Set<string>> = {}; const spell: Record<string, string> = {}; const out: { uri: string; path: string; size: number }[] = [];
  for (const r of recs) {
    // "Tax" and "tax" are one folder: the first spelling is used for both, so the names inside never clash
    const g0 = cleanName(groupOf(r)) || 'Files'; const g = spell[g0.toLowerCase()] || (spell[g0.toLowerCase()] = g0); const set = used[g] || (used[g] = new Set<string>());
    zipPlan([r]).forEach((p) => out.push({ uri: p.uri, path: g + '/' + uniqueName(p.name, set), size: p.size }));
  }
  return out;
}
/** Makes the backup ZIP. Throws 'cancel' when cancel() says so, 'big' over MAX_BACKUP_MB, 'none' when empty. */
export async function makeBackupZip(recs: FileRec[], groupOf: (r: FileRec) => string, zipName: string, progress?: (n: number, of: number) => void, cancel?: () => boolean): Promise<ZipMade> {
  if (Platform.OS === 'web') throw new Error('web');
  const plan = backupPlan(recs, groupOf); if (!plan.length) throw new Error('none');
  const FS = await import('expo-file-system/legacy');
  let total = 0; for (const p of plan) { const i: any = await FS.getInfoAsync(p.uri); total += Number(i && i.size) || p.size; }
  if (total > MAX_BACKUP_MB * 1048576) throw new Error('big');
  const z: Zippable = {}; let made = 0;
  for (let i = 0; i < plan.length; i++) {
    if (cancel && cancel()) throw new Error('cancel');
    if (progress) progress(i + 1, plan.length);
    try { const data = b64ToU8(await FS.readAsStringAsync(plan[i].uri, { encoding: 'base64' as any })); z[plan[i].path] = [data, { level: PACKED.has(extOf(plan[i].path)) ? 0 : 6 }]; made++; } catch (e) { /* a picture that is gone from the phone is left out */ }
  }
  if (!made) throw new Error('none');
  if (cancel && cancel()) throw new Error('cancel');
  const out = zipSync(z); const nm = (cleanName(zipName).replace(/\.zip$/i, '') || 'My Life backup') + '.zip';
  const uri = (FS.cacheDirectory || '') + nm;
  await FS.writeAsStringAsync(uri, u8ToB64(out), { encoding: 'base64' as any });
  return { uri, name: nm, size: out.length, count: made };
}
/** The first folder of a ZIP entry ("My Vehicle" for "My Vehicle/a.jpg"), or '' when the file is not in a folder or the path is not safe. */
export function entryGroup(raw: string): string {
  const n = String(raw || '').replace(/\\/g, '/'); if (!entryName(raw)) return '';
  const parts = n.split('/'); return parts.length > 1 ? cleanName(parts[0]) : '';
}
