// My Record > Documents > Files: one library for every file. One File, One Storage:
// each file sits on the phone once. A paper (Documents) and AI Studio point to the same file, they never get their own copy.
import { Platform } from 'react-native';
import type { Doc } from './documents';

export type FKind = 'image' | 'scan' | 'pdf' | 'word' | 'sheet' | 'slide' | 'text' | 'zip' | 'other';
export type FileRec = {
  id: number; name: string; kind: FKind; mime: string; uri: string; size: number; at: number;
  pages?: string[]; q?: string; fav?: boolean; hid?: boolean; lock?: boolean; folder?: number; del?: number; src: 'scan' | 'upload' | 'doc' | 'ai';
  /** Which module keeps this picture (see MODS). Only set for files the library found by itself. */
  mod?: string;
};
export type Folder = { id: number; name: string; at: number };
export type FileStore = { files: FileRec[]; folders: Folder[]; next: number; nextF: number; mig?: boolean };
export const EMPTY_FILES: FileStore = { files: [], folders: [], next: 1, nextF: 1 };
export type ScanLike = { id: number; title: string; pages: string[]; at: number; q?: string };

export const MAX_FILE_MB = 50;
let trashDays = 30;
/** How many days a deleted file waits in Recently Deleted (7, 14 or 30), chosen in Documents > Settings. */
export const setTrashDays = (n: number) => { trashDays = [7, 14, 30].includes(n) ? n : 30; };
export const getTrashDays = () => trashDays;
export const DAY = 86400000;

export const KINDS: { k: FKind; n: string; plural: string; c: string }[] = [
  { k: 'image', n: 'Picture', plural: 'Pictures', c: '#22d3ee' },
  { k: 'scan', n: 'Scan', plural: 'Scans', c: '#b794ff' },
  { k: 'pdf', n: 'PDF', plural: 'PDF files', c: '#f2594a' },
  { k: 'word', n: 'Word', plural: 'Word files', c: '#4a86f7' },
  { k: 'sheet', n: 'Sheet', plural: 'Spreadsheets', c: '#2fbf6b' },
  { k: 'slide', n: 'Slides', plural: 'Slides', c: '#f98f1d' },
  { k: 'text', n: 'Text', plural: 'Text files', c: '#8ea8ff' },
  { k: 'zip', n: 'ZIP', plural: 'ZIP files', c: '#fbbf24' },
  { k: 'other', n: 'File', plural: 'Other files', c: '#9aa6c7' },
];
export const kindMeta = (k: FKind) => KINDS.find((x) => x.k === k) || KINDS[KINDS.length - 1];

const EXT: Record<string, FKind> = {
  jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image', heic: 'image', heif: 'image', bmp: 'image',
  pdf: 'pdf', doc: 'word', docx: 'word', odt: 'word', rtf: 'word',
  xls: 'sheet', xlsx: 'sheet', ods: 'sheet', csv: 'sheet',
  ppt: 'slide', pptx: 'slide', odp: 'slide',
  txt: 'text', md: 'text', json: 'text', xml: 'text', log: 'text', html: 'text', htm: 'text', srt: 'text', vcf: 'text', ics: 'text', tsv: 'text', yml: 'text', yaml: 'text', ini: 'text', tex: 'text',
  zip: 'zip', rar: 'zip', '7z': 'zip',
};
const MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', bmp: 'image/bmp',
  pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', odt: 'application/vnd.oasis.opendocument.text', rtf: 'application/rtf',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ods: 'application/vnd.oasis.opendocument.spreadsheet', csv: 'text/csv',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', odp: 'application/vnd.oasis.opendocument.presentation',
  txt: 'text/plain', md: 'text/markdown', json: 'application/json', xml: 'application/xml', log: 'text/plain', html: 'text/html', htm: 'text/html', srt: 'text/plain', vcf: 'text/vcard', ics: 'text/calendar', tsv: 'text/tab-separated-values', yml: 'text/plain', yaml: 'text/plain', ini: 'text/plain', tex: 'text/plain',
  zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed',
};
export const extOf = (name: string) => { const m = /\.([A-Za-z0-9]{1,5})$/.exec(name || ''); return m ? m[1].toLowerCase() : ''; };
export const kindOf = (name: string): FKind => EXT[extOf(name)] || 'other';
export const mimeOf = (name: string, hint = ''): string => MIME[extOf(name)] || (hint && hint !== 'application/octet-stream' ? hint : 'application/octet-stream');

/** Which files can be read inside this app. The rest are opened with another app on the phone. */
export function viewHere(r: { kind: FKind; name: string }): 'image' | 'text' | 'docx' | 'xlsx' | 'csv' | 'pptx' | '' {
  const e = extOf(r.name);
  if (r.kind === 'image' || r.kind === 'scan') return 'image';
  if (r.kind === 'text') return 'text';
  if (e === 'docx') return 'docx';
  if (e === 'xlsx') return 'xlsx';
  if (e === 'csv') return 'csv';
  if (e === 'pptx') return 'pptx';
  return '';
}

/** A name the phone and every app accept: no slashes or other marks that break a file name. */
/** A name for a file inside the app's own storage. The counter makes two files kept in the same millisecond never share one. */
let uidSeq = 0;
export const uid = () => Date.now() + '-' + (uidSeq++) + '-' + Math.floor(Math.random() * 1e4);
/** A clean file name, at most 80 letters. A long name is cut in the middle of the name, so the extension (.pdf) stays. */
export const cleanName = (n: string) => {
  const c = n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(); if (c.length <= 80) return c;
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(c); return m ? c.slice(0, 80 - m[0].length).trimEnd() + m[0] : c.slice(0, 80);
};
export const cleanFolder = (n: string) => n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dateText = (t: number) => { const d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
export const bytesText = (b: number) => (b < 1024 ? b + ' B' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB' : (b / 1073741824).toFixed(1) + ' GB');

export const live = (s: FileStore) => s.files.filter((f) => !f.del);
export const trashed = (s: FileStore) => s.files.filter((f) => !!f.del).sort((a, b) => (b.del || 0) - (a.del || 0));
export const daysLeftIn = (f: FileRec, now = Date.now()) => Math.max(0, Math.ceil((((f.del || now) + getTrashDays() * DAY) - now) / DAY));

// ---- Pictures that other modules keep (My Vehicle, Personal Collection, My Accounts, Subscriptions, Watchlist) ----
// Files only reads these. It never changes them and never copies the picture ("One File, One Storage").
export type ModKey = 'docs' | 'tax' | 'vehicle' | 'collection' | 'accounts' | 'subs' | 'watch';
export const MODS: { k: ModKey; n: string; c: string; icon: string }[] = [
  { k: 'docs', n: 'My Documents', c: '#8ea8ff', icon: 'id' },
  { k: 'tax', n: 'Tax Records', c: '#f59e0b', icon: 'tax' },
  { k: 'vehicle', n: 'My Vehicle', c: '#10b981', icon: 'car' },
  { k: 'collection', n: 'Personal Collection', c: '#a855f7', icon: 'coll' },
  { k: 'accounts', n: 'My Accounts', c: '#ec4899', icon: 'bank' },
  { k: 'subs', n: 'Subscriptions', c: '#14b8a6', icon: 'rep' },
  { k: 'watch', n: 'Watchlist', c: '#f97316', icon: 'watch' },
];
export const modMeta = (k?: string) => MODS.find((m) => m.k === k);
/** One picture that a module keeps: where it is, what it belongs to, and which module. */
export type ModItem = { uri: string; title: string; mod: ModKey; at: number; sub?: string };
export type ModStores = { record?: any; collection?: any; accounts?: any; subs?: any; watch?: any };
const okUri = (u: any): u is string => typeof u === 'string' && !!u && u.indexOf('data:') !== 0;
/** Every picture the other modules keep. Only reads the stores; skips anything that is not a file on the phone. */
export function moduleItems(m: ModStores): ModItem[] {
  const out: ModItem[] = [];
  try {
    const rec = m.record && m.record.data ? m.record.data : {};
    Object.keys(rec).forEach((veh) => { ((rec[veh] && rec[veh].docs) || []).forEach((d: any) => { if (d && okUri(d.uri)) out.push({ uri: d.uri, title: String(d.title || 'Receipt'), mod: 'vehicle', at: Number(d.id) || 0, sub: veh }); }); });
    ((m.collection && m.collection.items) || []).forEach((it: any) => {
      const ps: string[] = it && it.photos && it.photos.length ? it.photos : it && it.photo ? [it.photo] : [];
      ps.forEach((u, i) => { if (okUri(u)) out.push({ uri: u, title: String(it.name || 'Item') + (ps.length > 1 ? ' ' + (i + 1) : ''), mod: 'collection', at: Number(it.id) || 0, sub: String(it.cat || '') }); });
    });
    ((m.accounts && m.accounts.accs) || []).forEach((a: any) => { if (a && okUri(a.photo)) out.push({ uri: a.photo, title: String(a.name || 'Account'), mod: 'accounts', at: Number(a.id) || 0 }); });
    ((m.subs && m.subs.subs) || []).forEach((x: any) => { if (x && okUri(x.photo)) out.push({ uri: x.photo, title: String(x.name || 'Subscription'), mod: 'subs', at: Number(x.id) || 0 }); });
    ((m.watch && m.watch.items) || []).forEach((x: any) => { if (x && okUri(x.photo)) out.push({ uri: x.photo, title: String(x.title || 'Poster'), mod: 'watch', at: Number(x.id) || 0 }); });
  } catch (e) { /* a store with an unexpected shape adds nothing */ }
  return out;
}
/** Which module a paper of My Documents belongs to. */
export const docMod = (d: Doc): ModKey => (d.cat === 'tax' ? 'tax' : 'docs');
/** The modules (other than Documents papers) that keep this file. */
export const usedByMods = (r: FileRec, items: ModItem[]): ModItem[] => items.filter((i) => i.uri === r.uri || (r.pages || []).includes(i.uri));

// ---- Which papers use a file ----
export const uriList = (d: Doc): string[] => [d.photo, ...(d.photos || [])].filter((x): x is string => !!x && x.indexOf('data:') !== 0);
export const usedBy = (r: FileRec, docs: Doc[]): Doc[] => docs.filter((d) => uriList(d).includes(r.uri));
/** Points every paper that used one file at another file. Used when a duplicate is removed. */
export function repoint(docs: Doc[], from: string, to: string): Doc[] {
  return docs.map((d) => {
    if (!uriList(d).includes(from)) return d;
    const photos = (d.photos || []).map((p) => (p === from ? to : p));
    const dedup = photos.filter((p, i) => photos.indexOf(p) === i);
    return { ...d, photo: d.photo === from ? to : d.photo, photos: d.photos ? dedup : d.photos };
  });
}

export async function sizeOf(u: string): Promise<number> { try { const FS = await import('expo-file-system/legacy'); const i: any = await FS.getInfoAsync(u); return Number(i && i.size) || 0; } catch (e) { return 0; } }

/** Makes sure every picture that a paper keeps, and every old scan, is in the library once. Nothing is copied: the library points at the same file. */
export async function syncLibrary(s: FileStore, docs: Doc[], scans: ScanLike[], mods: ModItem[] = []): Promise<{ store: FileStore; changed: boolean }> {
  let store = s; let changed = false;
  const known = new Set<string>(); s.files.forEach((f) => { known.add(f.uri); (f.pages || []).forEach((p) => known.add(p)); });
  const add: FileRec[] = []; let next = s.next;
  for (const d of docs) {
    const us = uriList(d);
    for (let i = 0; i < us.length; i++) {
      const u = us[i]; if (known.has(u)) continue; known.add(u);
      const ext = extOf(u.split('?')[0]) || 'jpg';
      add.push({ id: next++, name: cleanName((d.title || 'Paper') + (us.length > 1 ? ' ' + (i + 1) : '')) + '.' + ext, kind: 'image', mime: mimeOf('x.' + ext, 'image/jpeg'), uri: u, size: Platform.OS === 'web' ? 0 : await sizeOf(u), at: d.at || Date.now(), src: 'doc', mod: docMod(d) });
    }
  }
  for (const it of mods) {
    if (known.has(it.uri)) continue; known.add(it.uri);
    const ext = extOf(it.uri.split('?')[0]) || 'jpg';
    add.push({ id: next++, name: cleanName(it.title || 'Picture') + '.' + ext, kind: 'image', mime: mimeOf('x.' + ext, 'image/jpeg'), uri: it.uri, size: Platform.OS === 'web' ? 0 : await sizeOf(it.uri), at: it.at > 1e11 ? it.at : Date.now(), src: 'doc', mod: it.mod });
  }
  // Name the module on records the library already had (older records have no tag). Nothing else is touched.
  const tag = new Map<string, ModKey>(); docs.forEach((d) => uriList(d).forEach((u) => { if (!tag.has(u)) tag.set(u, docMod(d)); })); mods.forEach((it) => { if (!tag.has(it.uri)) tag.set(it.uri, it.mod); });
  if (s.files.some((f) => !f.mod && f.src === 'doc' && tag.has(f.uri))) { store = { ...store, files: store.files.map((f) => (!f.mod && f.src === 'doc' && tag.has(f.uri) ? { ...f, mod: tag.get(f.uri) } : f)) }; changed = true; }
  if (!s.mig) {
    for (const sc of scans) {
      if (!sc.pages || !sc.pages.length || known.has(sc.pages[0])) continue;
      sc.pages.forEach((p) => known.add(p));
      let size = 0; if (Platform.OS !== 'web') for (const p of sc.pages) size += await sizeOf(p);
      add.push({ id: next++, name: cleanName(sc.title || 'Scan') || 'Scan', kind: 'scan', mime: 'application/pdf', uri: sc.pages[0], pages: sc.pages, size, at: sc.at, q: sc.q, src: 'scan' });
    }
    store = { ...store, mig: true }; changed = true;
  }
  if (add.length) { store = { ...store, files: add.concat(store.files), next }; changed = true; }
  return { store, changed };
}

/** Files that stayed in Recently Deleted for more than 30 days are gone for good. Returns the ones to remove from the phone. */
export function expired(s: FileStore, docs: Doc[], now = Date.now(), mods: ModItem[] = []): FileRec[] {
  return s.files.filter((f) => f.del && now - f.del > getTrashDays() * DAY && usedBy(f, docs).length === 0 && usedByMods(f, mods).length === 0);
}

// ---- Looking at the list ----
export type SortBy = 'date' | 'name' | 'size';
export type FileFilter = { kind: FKind | ''; use: '' | 'used' | 'unused' };
export const NO_FILTER: FileFilter = { kind: '', use: '' };
export const filterOn = (f: FileFilter) => !!f.kind || !!f.use;
export function arrange(list: FileRec[], by: SortBy, asc: boolean, f: FileFilter, docs: Doc[]): FileRec[] {
  const used = new Set<string>(); docs.forEach((d) => uriList(d).forEach((u) => used.add(u)));
  const out = list.filter((r) => (!f.kind || r.kind === f.kind) && (!f.use || (f.use === 'used') === used.has(r.uri)));
  const dir = asc ? 1 : -1;
  return out.sort((a, b) => (by === 'name' ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) : by === 'size' ? a.size - b.size : a.at - b.at) * dir || a.id - b.id);
}
/** Finds files by name or by the words inside them. */
export function search(list: FileRec[], q: string, words: Record<string, string>, docText: (r: FileRec) => string): { r: FileRec; hit: string }[] {
  const n = q.trim().toLowerCase(); if (!n) return list.map((r) => ({ r, hit: '' }));
  const out: { r: FileRec; hit: string }[] = [];
  for (const r of list) {
    if (r.name.toLowerCase().includes(n)) { out.push({ r, hit: '' }); continue; }
    const t = (words[String(r.id)] || '') + '\n' + docText(r); const i = t.toLowerCase().indexOf(n);
    if (i >= 0) { const a = Math.max(0, i - 24); out.push({ r, hit: (a > 0 ? '…' : '') + t.slice(a, i + n.length + 40).replace(/\s+/g, ' ').trim() + '…' }); }
  }
  return out;
}

export type Usage = { kind: FKind; n: number; bytes: number }[];
export function usage(files: FileRec[]): Usage {
  const m = new Map<FKind, { n: number; bytes: number }>();
  for (const f of files) { const x = m.get(f.kind) || { n: 0, bytes: 0 }; x.n++; x.bytes += f.size; m.set(f.kind, x); }
  return KINDS.filter((k) => m.has(k.k)).map((k) => ({ kind: k.k, n: m.get(k.k)!.n, bytes: m.get(k.k)!.bytes })).sort((a, b) => b.bytes - a.bytes);
}

// ---- On the phone: choosing, keeping, removing, saving and opening ----
export const dir = async () => { const FS = await import('expo-file-system/legacy'); const d = (FS.documentDirectory || '') + 'files/'; await FS.makeDirectoryAsync(d, { intermediates: true }).catch(() => {}); return { FS, d }; };
export type Picked = { uri: string; name: string; size: number; mime: string };
export async function pickFiles(): Promise<Picked[]> {
  const DP = await import('expo-document-picker');
  const r: any = await DP.getDocumentAsync({ type: '*/*', multiple: true, copyToCacheDirectory: true });
  if (r.canceled || !r.assets) return [];
  return r.assets.map((a: any) => ({ uri: String(a.uri), name: String(a.name || 'File'), size: Number(a.size) || 0, mime: String(a.mimeType || '') }));
}
/** Keeps a picked file in the app's own storage, once, and gives back the record to add to the library. */
export async function keepFile(p: Picked, id: number): Promise<FileRec> {
  if (Platform.OS === 'web') throw new Error('web');
  const { FS, d } = await dir();
  const name = cleanName(p.name) || 'File';
  const to = d + uid() + (extOf(name) ? '.' + extOf(name) : '');
  await FS.copyAsync({ from: p.uri, to });
  const info: any = await FS.getInfoAsync(to);
  if (!info || !info.exists) throw new Error('keep');
  const kind = kindOf(name);
  return { id, name, kind, mime: mimeOf(name, p.mime), uri: to, size: Number(info.size) || p.size, at: Date.now(), src: 'upload' };
}
/** An independent copy of a file, when the person asks for "Make a copy". */
export async function copyFile(r: FileRec, id: number, name: string): Promise<FileRec> {
  const { FS, d } = await dir();
  const to = d + uid() + (extOf(r.name) ? '.' + extOf(r.name) : '');
  if (r.pages && r.pages.length) {
    const pages: string[] = [];
    for (let i = 0; i < r.pages.length; i++) { const t = d + uid() + '.jpg'; await FS.copyAsync({ from: r.pages[i], to: t }); pages.push(t); }
    return { ...r, id, name, uri: pages[0], pages, at: Date.now(), fav: false, hid: false, mod: undefined, del: undefined, src: 'upload' };
  }
  await FS.copyAsync({ from: r.uri, to });
  return { ...r, id, name, uri: to, at: Date.now(), fav: false, hid: false, mod: undefined, del: undefined, src: 'upload' };
}
export async function removeFromPhone(r: FileRec) {
  if (Platform.OS === 'web') return;
  try { const FS = await import('expo-file-system/legacy'); for (const u of [r.uri, ...(r.pages || [])]) await FS.deleteAsync(u, { idempotent: true }).catch(() => {}); } catch (e) { /* nothing to remove */ }
}
export async function md5Of(uri: string): Promise<string> {
  try { const FS = await import('expo-file-system/legacy'); const i: any = await FS.getInfoAsync(uri, { md5: true }); return (i && i.md5) || ''; } catch (e) { return ''; }
}
/** Groups of files that are exactly the same inside. Compares the size first, then a fingerprint. */
export async function findDuplicates(files: FileRec[], progress?: (n: number, of: number) => void): Promise<FileRec[][]> {
  const one = files.filter((f) => f.kind !== 'scan' && f.size > 0);
  const bySize = new Map<number, FileRec[]>(); one.forEach((f) => bySize.set(f.size, (bySize.get(f.size) || []).concat(f)));
  const cand = Array.from(bySize.values()).filter((g) => g.length > 1); const total = cand.reduce((a, g) => a + g.length, 0); let done = 0;
  const out: FileRec[][] = [];
  for (const g of cand) {
    const m = new Map<string, FileRec[]>();
    for (const f of g) { const h = await md5Of(f.uri); done++; if (progress) progress(done, total); if (h) m.set(h, (m.get(h) || []).concat(f)); }
    m.forEach((x) => { if (x.length > 1) out.push(x.sort((a, b) => a.at - b.at)); });
  }
  return out;
}
export async function phoneSpace(): Promise<{ free: number; total: number } | null> {
  try { const FS = await import('expo-file-system/legacy'); return { free: await FS.getFreeDiskStorageAsync(), total: await FS.getTotalDiskCapacityAsync() }; } catch (e) { return null; }
}
/** Saves a copy where the person chooses on the phone (Android). Other phones use the share sheet. */
export async function saveToPhone(r: FileRec): Promise<'ok' | 'cancel' | 'share' | 'big' | 'fail'> {
  if (Platform.OS !== 'android') return 'share';
  if (r.size > 40 * 1048576) return 'big';
  try {
    const FS = await import('expo-file-system/legacy'); const SAF = FS.StorageAccessFramework;
    const p = await SAF.requestDirectoryPermissionsAsync(); if (!p.granted) return 'cancel';
    const known = !!MIME[extOf(r.name)];
    const dest = await SAF.createFileAsync(p.directoryUri, known ? r.name.replace(/\.[^.]+$/, '') : r.name, r.mime || 'application/octet-stream');
    await SAF.writeAsStringAsync(dest, await FS.readAsStringAsync(r.uri, { encoding: 'base64' as any }), { encoding: 'base64' as any });
    return 'ok';
  } catch (e) { return 'fail'; }
}
export async function shareFile(r: FileRec): Promise<boolean> {
  try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) return false; await SH.shareAsync(r.uri, { mimeType: r.mime, dialogTitle: r.name }); return true; } catch (e) { return false; }
}
/** Like shareFile, but says why when the share sheet could not open (empty text means it opened). */
export async function shareFileWhy(r: FileRec): Promise<string> {
  try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) return 'Sharing is not available on this phone.'; await SH.shareAsync(r.uri, { mimeType: r.mime, dialogTitle: r.name }); return ''; } catch (e: any) { return 'Could not open the share sheet' + (e && e.message ? ' (' + String(e.message).slice(0, 80) + ')' : '') + '. Try Save to my phone.'; }
}
/** What to tell the person when opening or sharing a file did not work. Empty means it worked. On the iPhone the real reason is said (the old text talked about Android). */
export async function openMsg(r: FileRec, share = false): Promise<string> {
  if (Platform.OS === 'ios') {
    try { const FS = await import('expo-file-system/legacy'); const i = await FS.getInfoAsync(r.uri); if (!i.exists) return 'This file is not on this iPhone yet. Open the Files page and wait for it to finish syncing, then try again.'; } catch (e) { /* go on and try */ }
    return shareFileWhy(r);
  }
  const ok = share ? await shareFile(r) : await openOutside(r);
  return ok ? '' : share ? 'Sharing works in the Android app.' : 'Opening with another app works in the Android app.';
}
/** Opens the file with another app on the phone. */
export async function openOutside(r: FileRec): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      const FS = await import('expo-file-system/legacy'); const IL = await import('expo-intent-launcher');
      const cu = await FS.getContentUriAsync(r.uri);
      await IL.startActivityAsync('android.intent.action.VIEW', { data: cu, flags: 1, type: r.mime || '*/*' });
      return true;
    }
    return await shareFile(r);
  } catch (e) { return shareFile(r); }
}

// ---- Reading the words of a file, so it can be shown here and searched ----
const unesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const attr = (s: string) => unesc(s);
export function b64ToBytes(b: string): Uint8Array { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
export function wordsFromDocx(files: Record<string, string>): string {
  const x = files['word/document.xml'] || ''; if (!x) return '';
  const paras = x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || [];
  return paras.map((p) => { let t = ''; const re = /<w:t[^>]*>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g; let m: RegExpExecArray | null; while ((m = re.exec(p))) t += m[1] != null ? unesc(m[1]) : m[0] === '<w:tab/>' ? '\t' : '\n'; return t; }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function wordsFromPptx(files: Record<string, string>): string {
  const names = Object.keys(files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10));
  return names.map((k, i) => { const paras = files[k].match(/<a:p>[\s\S]*?<\/a:p>|<a:p [\s\S]*?<\/a:p>/g) || []; const t = paras.map((p) => { let s = ''; const re = /<a:t>([\s\S]*?)<\/a:t>/g; let m: RegExpExecArray | null; while ((m = re.exec(p))) s += unesc(m[1]); return s; }).filter(Boolean).join('\n'); return 'Slide ' + (i + 1) + '\n' + t; }).join('\n\n').trim();
}
export type Sheet = { name: string; rows: string[][] };
const colN = (l: string) => { let n = 0; for (let i = 0; i < l.length; i++) n = n * 26 + (l.charCodeAt(i) - 64); return n - 1; };
export function sheetsFromXlsx(files: Record<string, string>): Sheet[] {
  const ss: string[] = []; const sx = files['xl/sharedStrings.xml'] || '';
  (sx.match(/<si>[\s\S]*?<\/si>|<si [\s\S]*?<\/si>/g) || []).forEach((si) => { let t = ''; const re = /<t[^>]*>([\s\S]*?)<\/t>/g; let m: RegExpExecArray | null; while ((m = re.exec(si))) t += unesc(m[1]); ss.push(t); });
  const names: string[] = []; const wb = files['xl/workbook.xml'] || ''; const rn = /<sheet [^>]*?name="([^"]*)"/g; let mm: RegExpExecArray | null; while ((mm = rn.exec(wb))) names.push(attr(mm[1]));
  const keys = Object.keys(files).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.replace(/\D/g, ''), 10) - parseInt(b.replace(/\D/g, ''), 10)).slice(0, 8);
  return keys.map((k, si) => {
    const rows: string[][] = []; const xml = files[k]; const re = /<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; let m: RegExpExecArray | null;
    while ((m = re.exec(xml))) {
      const r = +m[2] - 1, c = colN(m[1]); if (r > 299 || c > 25) continue; const body = m[4] || ''; const t = /t="(\w+)"/.exec(m[3]); const v = /<v>([\s\S]*?)<\/v>/.exec(body);
      let val = ''; if (t && t[1] === 's') val = ss[+(v ? v[1] : -1)] || ''; else if (t && t[1] === 'inlineStr') { const it = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body); val = it ? unesc(it[1]) : ''; } else if (t && t[1] === 'b') val = v && v[1] === '1' ? 'TRUE' : 'FALSE'; else val = v ? unesc(v[1]) : '';
      while (rows.length <= r) rows.push([]); rows[r][c] = val;
    }
    return { name: names[si] || 'Sheet ' + (si + 1), rows: rows.map((row) => Array.from({ length: row.length }, (_, i) => row[i] || '')) };
  });
}
export function rowsFromCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length && rows.length < 300; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
export type Content = { kind: 'text'; text: string } | { kind: 'sheets'; sheets: Sheet[] };
/** The words (or the table) of a file that can be read here. Returns null when it cannot be read. */
export async function readContent(r: FileRec): Promise<Content | null> {
  if (Platform.OS === 'web') return null;
  const v = viewHere(r); if (!v || v === 'image') return null;
  try {
    const FS = await import('expo-file-system/legacy');
    if (v === 'text' || v === 'csv') {
      if (r.size > 2 * 1048576) return null;
      const t = await FS.readAsStringAsync(r.uri);
      return v === 'csv' ? { kind: 'sheets', sheets: [{ name: 'CSV', rows: rowsFromCsv(t) }] } : { kind: 'text', text: t.slice(0, 200000) };
    }
    if (r.size > 25 * 1048576) return null;
    const { unzipSync, strFromU8 } = await import('fflate');
    const z = unzipSync(b64ToBytes(await FS.readAsStringAsync(r.uri, { encoding: 'base64' as any })), { filter: (f) => /\.xml$/.test(f.name) });
    const files: Record<string, string> = {}; Object.keys(z).forEach((k) => { files[k] = strFromU8(z[k]); });
    if (v === 'docx') return { kind: 'text', text: wordsFromDocx(files) || '(No words found)' };
    if (v === 'pptx') return { kind: 'text', text: wordsFromPptx(files) || '(No words found)' };
    return { kind: 'sheets', sheets: sheetsFromXlsx(files) };
  } catch (e) { return null; }
}
export const contentText = (c: Content): string => (c.kind === 'text' ? c.text : c.sheets.map((s) => s.name + '\n' + s.rows.map((r) => r.join(' ')).join('\n')).join('\n'));
/** All the words of a file, for searching. Pictures are read with the text reader of the phone. */
/** deep: for one paper the person asked about, a picture is also tried in Chinese, Japanese, Korean and Hindi writing when Latin letters find almost nothing. */
export const BIG_FILE = 25 * 1048576;
/** Other writing formats that Ask Documents can read by plain code: rich text and OpenDocument files. */
export const extraRead = (r: { name: string }): '' | 'rtf' | 'odf' => { const e = extOf(r.name); return e === 'rtf' ? 'rtf' : ['odt', 'ods', 'odp'].includes(e) ? 'odf' : ''; };
/** A file that is too big to read on the phone. */
export const tooBigToRead = (r: { size: number; kind: FKind; name: string }) => r.size > BIG_FILE && (r.kind === 'pdf' || !!viewHere(r) && viewHere(r) !== 'image' && viewHere(r) !== 'text' && viewHere(r) !== 'csv' || !!extraRead(r));
export async function wordsOfFile(r: FileRec, max = 20000, deep = false, onPage?: (page: number, total: number) => void): Promise<string> {
  try {
    if (r.kind === 'image' || r.kind === 'scan') {
      const { scanAuto, scanPhoto } = await import('./documents'); let t = '';
      for (const u of (r.pages && r.pages.length ? r.pages : [r.uri]).slice(0, 10)) { const x = deep ? await scanAuto(u, true) : await scanPhoto(u, undefined, true); if (x) t += x + '\n\n'; }
      return t.trim().slice(0, max);
    }
    if (r.kind === 'pdf') {
      if (r.size > BIG_FILE) return '';
      const FS = await import('expo-file-system/legacy'); const { pdfWords } = await import('./pdfWords'); const { reflow } = await import('./docAi');
      const b64 = await FS.readAsStringAsync(r.uri, { encoding: 'base64' as any });
      if (deep) { try { const { deepPdfText } = await import('./pdfDeep'); const d = await deepPdfText(r.uri, b64, onPage); if (d.trim().length >= 12) return reflowPages(d, reflow).slice(0, max); } catch (e) { /* the plain reading below */ } }
      const x = await pdfWords(b64); return reflow(x.text).slice(0, max);
    }
    const ex = extraRead(r);
    if (ex) {
      if (r.size > BIG_FILE) return '';
      const FS = await import('expo-file-system/legacy'); const T = await import('./textFrom');
      if (ex === 'rtf') return T.rtfToText(await FS.readAsStringAsync(r.uri)).slice(0, max);
      const { unzipSync, strFromU8 } = await import('fflate');
      const z = unzipSync(b64ToBytes(await FS.readAsStringAsync(r.uri, { encoding: 'base64' as any })), { filter: (f) => f.name === 'content.xml' });
      return z['content.xml'] ? T.odfToText(strFromU8(z['content.xml'])).slice(0, max) : '';
    }
    if (['html', 'htm', 'xml'].includes(extOf(r.name)) && r.size <= 2 * 1048576) { const FS = await import('expo-file-system/legacy'); const T = await import('./textFrom'); return T.htmlToText(await FS.readAsStringAsync(r.uri)).slice(0, max); }
    const c = await readContent(r); return c ? contentText(c).slice(0, max) : '';
  } catch (e) { return ''; }
}
/** Pages are kept apart with a form feed so an answer can say which page it came from. */
const reflowPages = (d: string, reflow: (x: string) => string) => d.split('\f').map((x) => reflow(x)).join('\n\f\n');
/** Files that AI Studio can read the words of: papers, PDF files, text, Word, sheets, slides and pictures. */
export const readableFile = (r: FileRec): boolean => !r.del && (!!extraRead(r) || r.kind === 'pdf' || r.kind === 'image' || r.kind === 'scan' || ['text', 'docx', 'xlsx', 'csv', 'pptx'].includes(viewHere(r) as string));

// ---- Writing text files inside the app ----
export const MAX_TEXT = 2 * 1048576;
export const canEdit = (r: { name: string; kind: FKind }) => r.kind !== 'scan' && ['txt', 'md', 'csv'].includes(extOf(r.name));
/** The name with a text extension: txt, md or csv are kept, anything else gets .txt. */
export function textName(n: string): string { const c = cleanName(n).replace(/\.+$/, ''); if (!c) return ''; return ['txt', 'md', 'csv'].includes(extOf(c)) ? c : c + '.txt'; }
export async function readPlain(r: FileRec): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try { if (r.size > MAX_TEXT) return null; const FS = await import('expo-file-system/legacy'); return await FS.readAsStringAsync(r.uri); } catch (e) { return null; }
}
/** Makes a new text file in the library's own folder, or writes over an existing one. Returns its size in bytes. */
export async function writeText(uri: string, text: string): Promise<number> {
  const FS = await import('expo-file-system/legacy'); await FS.writeAsStringAsync(uri, text);
  const i: any = await FS.getInfoAsync(uri); return Number(i && i.size) || text.length;
}
export async function newTextFile(name: string, text: string, id: number): Promise<FileRec> {
  if (Platform.OS === 'web') throw new Error('web');
  const { d } = await dir(); const nm = textName(name); const uri = d + uid() + '.' + extOf(nm);
  const size = await writeText(uri, text);
  return { id, name: nm, kind: kindOf(nm), mime: mimeOf(nm), uri, size, at: Date.now(), src: 'upload' };
}
