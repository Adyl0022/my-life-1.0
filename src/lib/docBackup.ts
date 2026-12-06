// A copy of your papers (details and pictures) in one ZIP file, made on this phone. You choose where it goes from the share menu,
// for example your own Google Drive, Dropbox or OneDrive. A copy can be added back later, and papers already there are not doubled.
import { Platform } from 'react-native';
import { fileStamp } from './exporter';
import { u8ToB64, b64ToU8, MAX_ZIP_MB } from './pdfTools';
import type { Doc, DocStore } from './documents';
import type { CatStore } from './docCats';

const key = (d: Doc) => [d.cat || d.type, (d.title || '').trim().toLowerCase(), (d.number || '').trim(), d.expiry || ''].join('|');
const picsOf = (d: Doc): string[] => (d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : []);

export async function shareBackup(docs: Doc[], cats: CatStore): Promise<{ count: number; photos: number; skipped: number }> {
  if (Platform.OS === 'web') throw new Error('web');
  const F = await import('fflate'); const FS: any = await import('expo-file-system/legacy'); const SH = await import('expo-sharing');
  const files: Record<string, Uint8Array> = {}; let bytes = 0, photos = 0, skipped = 0; const cap = MAX_ZIP_MB * 1048576;
  const out = [];
  for (const d of docs) {
    const refs: string[] = [];
    for (const u of picsOf(d)) {
      try {
        const b = await FS.readAsStringAsync(u, { encoding: 'base64' }); const u8 = b64ToU8(b);
        if (bytes + u8.length > cap) { skipped++; continue; }
        const name = 'photos/' + d.id + '-' + refs.length + '.jpg'; files[name] = u8; bytes += u8.length; photos++; refs.push(name);
      } catch (e) { skipped++; }
    }
    out.push({ ...d, photo: refs[0] || undefined, photos: refs.length ? refs : undefined, logo: undefined, nlogo: undefined });
  }
  files['data.json'] = F.strToU8(JSON.stringify({ app: 'My Life 1.0', kind: 'documents-backup', v: 1, made: new Date().toISOString(), docs: out, cats }));
  const b64 = u8ToB64(F.zipSync(files, { level: 6 }));
  const uri = (FS.cacheDirectory || '') + 'Document-my-life-backup-' + fileStamp() + '.zip';
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' });
  if (!(await SH.isAvailableAsync())) throw new Error('share');
  await SH.shareAsync(uri, { mimeType: 'application/zip', dialogTitle: 'Back up my papers' });
  return { count: docs.length, photos, skipped };
}

export async function addFromBackup(b64: string, st: DocStore): Promise<{ docs: Doc[]; next: number; added: number; skipped: number }> {
  if (Platform.OS === 'web') throw new Error('web');
  const F = await import('fflate'); const FS: any = await import('expo-file-system/legacy');
  let z: Record<string, Uint8Array>; try { z = F.unzipSync(b64ToU8(b64)); } catch (e) { throw new Error('bad'); }
  const raw = z['data.json']; if (!raw) throw new Error('bad');
  let j: any; try { j = JSON.parse(F.strFromU8(raw)); } catch (e) { throw new Error('bad'); }
  if (!j || j.kind !== 'documents-backup' || !Array.isArray(j.docs)) throw new Error('bad');
  const have = new Set(st.docs.map(key)); let next = st.next || 1; const add: Doc[] = []; let skipped = 0; let n = 0;
  const dir = (FS.documentDirectory || '') + 'docs/'; try { await FS.makeDirectoryAsync(dir, { intermediates: true }); } catch (e) { /* exists */ }
  for (const d of j.docs as Doc[]) {
    if (!d || typeof d.title !== 'string') continue;
    if (have.has(key(d))) { skipped++; continue; }
    const uris: string[] = [];
    for (const r of picsOf(d)) { const u8 = z[r]; if (!u8) continue; const to = dir + Date.now() + '-r' + (n++) + '.jpg'; await FS.writeAsStringAsync(to, u8ToB64(u8), { encoding: 'base64' }); uris.push(to); }
    add.push({ ...d, id: next++, photo: uris[0], photos: uris.length ? uris : undefined }); have.add(key(d));
  }
  return { docs: add, next, added: add.length, skipped };
}
