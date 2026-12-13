// Packs: a saved list of papers that you send again and again (a loan, a visa, a vehicle). A pack keeps only the list of papers, never a copy of them.
import type { Doc } from './documents';
import { statusOf } from './documents';
import { kindOf, mimeOf, extOf, uriList, type FileRec } from './files';

export type Pack = { id: number; name: string; docs: number[]; at: number; /** Files kept in Files (from this phone's storage), by their Files id. Older packs have none. */ files?: number[] };
export type PackStore = { packs: Pack[]; next: number };
export const EMPTY_PACKS: PackStore = { packs: [], next: 1 };
export const MAX_PACK_NAME = 40;

/** A pack name without characters that cannot be in a file name. */
export const cleanPack = (n: string) => String(n || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_PACK_NAME);
export const nameTaken = (s: PackStore, name: string, exceptId = 0) => { const n = cleanPack(name).toLowerCase(); return !!n && s.packs.some((p) => p.id !== exceptId && p.name.toLowerCase() === n); };

export function addPack(s: PackStore, name: string, docs: number[], now = Date.now(), files: number[] = []): PackStore {
  return { packs: [{ id: s.next, name: cleanPack(name), docs: Array.from(new Set(docs)), at: now, ...(files.length ? { files: Array.from(new Set(files)) } : {}) }, ...s.packs], next: s.next + 1 };
}
export const editPack = (s: PackStore, id: number, patch: Partial<Pick<Pack, 'name' | 'docs' | 'files'>>): PackStore => ({ ...s, packs: s.packs.map((p) => (p.id === id ? { ...p, ...(patch.name !== undefined ? { name: cleanPack(patch.name) } : {}), ...(patch.docs ? { docs: Array.from(new Set(patch.docs)) } : {}), ...(patch.files ? { files: Array.from(new Set(patch.files)) } : {}) } : p)) });
export const dropPack = (s: PackStore, id: number): PackStore => ({ ...s, packs: s.packs.filter((p) => p.id !== id) });

/** The papers of a pack that still exist, in the order they were added. A paper that was deleted in Documents just drops out. */
export const packPapers = (p: Pack, docs: Doc[]): Doc[] => p.docs.map((id) => docs.find((d) => d.id === id)).filter((d): d is Doc => !!d);

/** The files of a pack that still exist in Files (a file that was deleted there just drops out). */
export const packFiles = (p: Pack, files: FileRec[]): FileRec[] => (p.files || []).map((id) => files.find((f) => f.id === id)).filter((f): f is FileRec => !!f && !f.del);

export type PackWarn = { id: number; text: string };
export type PackSend = { recs: FileRec[]; locked: Doc[]; noPic: Doc[]; warn: PackWarn[]; papers: number; pictures: number; files: number };
/** What goes into the ZIP of a pack. A locked paper is never put in (its picture stays hidden), a paper with no picture has nothing to send, and a paper that is ending soon gets a warning. */
export function packSend(p: Pack, docs: Doc[], now = new Date(), fileList: FileRec[] = []): PackSend {
  const all = packPapers(p, docs); const recs: FileRec[] = []; const locked: Doc[] = []; const noPic: Doc[] = []; const warn: PackWarn[] = []; let pictures = 0;
  for (const d of all) {
    const st = statusOf(d, now);
    if (st.n != null && st.n <= 30) warn.push({ id: d.id, text: d.title + (st.n < 0 ? ' ended ' + -st.n + (st.n === -1 ? ' day ago' : ' days ago') : st.n === 0 ? ' ends today' : ' ends in ' + st.n + (st.n === 1 ? ' day' : ' days')) });
    if (d.lock) { locked.push(d); continue; }
    const us = uriList(d); if (!us.length) { noPic.push(d); continue; }
    pictures += us.length;
    if (us.length > 1) recs.push({ id: -d.id, name: d.title || 'Paper', kind: 'scan', mime: 'image/jpeg', uri: us[0], size: 0, at: d.at || 0, pages: us, src: 'doc' });
    else { const e = extOf(us[0]) || 'jpg'; const nm = (d.title || 'Paper') + '.' + e; recs.push({ id: -d.id, name: nm, kind: kindOf(nm), mime: mimeOf(nm, 'image/jpeg'), uri: us[0], size: 0, at: d.at || 0, src: 'doc' }); }
  }
  const fs = packFiles(p, fileList);
  for (const f of fs) { recs.push(f); pictures += f.pages && f.pages.length ? f.pages.length : 1; }
  return { recs, locked, noPic, warn, papers: all.length, pictures, files: fs.length };
}
