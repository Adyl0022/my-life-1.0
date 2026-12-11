// A copy of your papers (details and pictures) in one ZIP file, made on this phone. You choose where it goes from the share menu,
// for example your own Google Drive, Dropbox or OneDrive. A copy can be added back later, and papers already there are not doubled.
import { Platform } from 'react-native';
import { fileStamp } from './exporter';
import { u8ToB64, b64ToU8, MAX_ZIP_MB } from './pdfTools';
import type { Doc, DocStore } from './documents';
import type { CatStore } from './docCats';
import type { FileStore, FileRec } from './files';
import type { TaxStore } from './tax/types';

// Two papers are the same when the kind, title, number, expiry and, for receipts and income papers, the date, amount and receipt number all match.
// Without the receipt details, ten receipts from one shop would look like one paper and only the first would come back.
export const docKey = (d: Doc) => { const fx = d.fx || {}; return [d.cat || d.type, (d.title || '').trim().toLowerCase(), (d.number || '').trim(), d.expiry || '', fx.pdate || fx.docDate || fx.period || '', fx.amount || fx.gross || '', (fx.receiptNo || '').trim().toLowerCase(), (fx.merchant || '').trim().toLowerCase()].join('|'); };
const key = docKey;
const picsOf = (d: Doc): string[] => (d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : []);

export type Place = { name: string; folder?: string; fav?: boolean; size: number };
export async function shareBackup(docs: Doc[], cats: CatStore, extra?: { tax?: TaxStore; files?: FileStore }): Promise<{ count: number; photos: number; skipped: number }> {
  if (Platform.OS === 'web') throw new Error('web');
  const F = await import('fflate'); const FS: any = await import('expo-file-system/legacy'); const SH = await import('expo-sharing');
  const files: Record<string, Uint8Array> = {}; let bytes = 0, photos = 0, skipped = 0; const cap = MAX_ZIP_MB * 1048576;
  const out = []; const place: Record<string, Place> = {}; const lib = (extra && extra.files) || null;
  const folderName = (id?: number) => (lib && id ? (lib.folders || []).find((f) => f.id === id)?.name : undefined);
  for (const d of docs) {
    const refs: string[] = [];
    for (const u of picsOf(d)) {
      try {
        const b = await FS.readAsStringAsync(u, { encoding: 'base64' }); const u8 = b64ToU8(b);
        if (bytes + u8.length > cap) { skipped++; continue; }
        const name = 'photos/' + d.id + '-' + refs.length + '.jpg'; files[name] = u8; bytes += u8.length; photos++; refs.push(name);
        // Where the picture sits in Files (its name, folder and star), so it comes back in the same folder.
        const rec = lib ? lib.files.find((f) => !f.del && f.uri === u) : undefined; if (rec) place[name] = { name: rec.name, folder: folderName(rec.folder), fav: rec.fav || undefined, size: u8.length };
      } catch (e) { skipped++; }
    }
    out.push({ ...d, photo: refs[0] || undefined, photos: refs.length ? refs : undefined, logo: undefined, nlogo: undefined });
  }
  files['data.json'] = F.strToU8(JSON.stringify({ app: 'My Life 1.0', kind: 'documents-backup', v: 2, made: new Date().toISOString(), docs: out, cats, tax: (extra && extra.tax && extra.tax.profiles.length) ? extra.tax : undefined, folders: lib ? (lib.folders || []).map((f) => f.name) : [], place }));
  const b64 = u8ToB64(F.zipSync(files, { level: 6 }));
  const uri = (FS.cacheDirectory || '') + 'Document-my-life-backup-' + fileStamp() + '.zip';
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' });
  if (!(await SH.isAvailableAsync())) throw new Error('share');
  await SH.shareAsync(uri, { mimeType: 'application/zip', dialogTitle: 'Back up my papers' });
  return { count: docs.length, photos, skipped };
}

export type Restored = { docs: Doc[]; next: number; added: number; skipped: number; tax?: TaxStore; folders: string[]; placed: { uri: string; place: Place; at: number }[] };
export async function addFromBackup(b64: string, st: DocStore): Promise<Restored> {
  if (Platform.OS === 'web') throw new Error('web');
  const F = await import('fflate'); const FS: any = await import('expo-file-system/legacy');
  let z: Record<string, Uint8Array>; try { z = F.unzipSync(b64ToU8(b64)); } catch (e) { throw new Error('bad'); }
  const raw = z['data.json']; if (!raw) throw new Error('bad');
  let j: any; try { j = JSON.parse(F.strFromU8(raw)); } catch (e) { throw new Error('bad'); }
  if (!j || j.kind !== 'documents-backup' || !Array.isArray(j.docs)) throw new Error('bad');
  // Only papers already on this phone count as "already here". Two alike papers inside the backup are both added.
  const have = new Set(st.docs.map(key)); let next = st.next || 1; const add: Doc[] = []; let skipped = 0; let n = 0; const placed: { uri: string; place: Place; at: number }[] = [];
  const placeOf: Record<string, Place> = j.place && typeof j.place === 'object' ? j.place : {};
  const dir = (FS.documentDirectory || '') + 'docs/'; try { await FS.makeDirectoryAsync(dir, { intermediates: true }); } catch (e) { /* exists */ }
  for (const d of j.docs as Doc[]) {
    if (!d || typeof d.title !== 'string') continue;
    if (have.has(key(d))) { skipped++; continue; }
    const uris: string[] = [];
    for (const r of picsOf(d)) { const u8 = z[r]; if (!u8) continue; const to = dir + Date.now() + '-r' + (n++) + '.jpg'; await FS.writeAsStringAsync(to, u8ToB64(u8), { encoding: 'base64' }); uris.push(to); if (placeOf[r]) placed.push({ uri: to, place: placeOf[r], at: d.at || Date.now() }); }
    add.push({ ...d, id: next++, photo: uris[0], photos: uris.length ? uris : undefined });
  }
  const tax = j.tax && Array.isArray(j.tax.profiles) ? (j.tax as TaxStore) : undefined;
  return { docs: add, next, added: add.length, skipped, tax, folders: Array.isArray(j.folders) ? j.folders.filter((x: any) => typeof x === 'string') : [], placed };
}

/** Adds the tax profiles from a backup for countries this phone has no profile for yet. What is already here is never changed. */
export function mergeTax(cur: TaxStore, incoming?: TaxStore): TaxStore {
  if (!incoming) return cur; const have = new Set(cur.profiles.map((p) => p.cc));
  const add = incoming.profiles.filter((p) => p && p.cc && !have.has(p.cc));
  if (!add.length) return cur;
  return { ...cur, profiles: [...cur.profiles, ...add], active: cur.active && cur.profiles.some((p) => p.id === cur.active) ? cur.active : (incoming.active && add.some((p) => p.id === incoming.active) ? incoming.active : add[0].id) };
}

/** Puts the restored pictures back in their folders in Files. A folder that has the same name is reused. Nothing already in Files is touched. */
export function mergeFiles(cur: FileStore, folders: string[], placed: Restored['placed']): FileStore {
  if (!placed.length && !folders.length) return cur;
  let nextF = cur.nextF || 1; const fs = (cur.folders || []).slice(); const idOf: Record<string, number> = {};
  const need = new Set(folders.filter(Boolean)); placed.forEach((p) => { if (p.place.folder) need.add(p.place.folder); });
  need.forEach((n) => { const f = fs.find((x) => x.name.toLowerCase() === n.toLowerCase()); if (f) idOf[n] = f.id; else { fs.push({ id: nextF, name: n, at: Date.now() }); idOf[n] = nextF++; } });
  let next = cur.next || 1; const known = new Set(cur.files.map((f) => f.uri)); const add: FileRec[] = [];
  placed.forEach((p) => { if (known.has(p.uri)) return; known.add(p.uri); const nm = p.place.name || 'Paper.jpg'; add.push({ id: next++, name: nm, kind: 'image', mime: 'image/jpeg', uri: p.uri, size: p.place.size || 0, at: p.at, fav: p.place.fav, folder: p.place.folder ? idOf[p.place.folder] : undefined, src: 'doc' }); });
  return { ...cur, folders: fs, nextF, files: add.concat(cur.files), next };
}
