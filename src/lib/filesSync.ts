// Files (File Manager) follow the account, for the owner account only (the same one that has photo sync).
// The list of files goes in one row of the cloud table. The files themselves go in the private bucket "my-files".
// A paper's own pictures are not handled here: they already go with photo sync, and the Files library adds them again by itself.
// Everything here is fenced: if anything fails, the rest of the sync is not touched, and the next sync tries again.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { getText, applyRemote } from './store';
import { EMPTY_FILES, type FileStore, type FileRec } from './files';

const KEY = 'ml_files', ROW = 'ml_files_cloud', BUCKET = 'my-files', SIGKEY = 'ml_files_sig', UPKEY = 'ml_files_up';
const MAX_BYTES = 20 * 1048576;
type CRec = { name: string; kind: FileRec['kind']; mime: string; uri: string; pages?: string[]; size: number; at: number; src: FileRec['src']; q?: string; fav?: boolean; fk?: number; del?: number; mt: number };
type CFolder = { name: string; at: number };
type Cloud = { v: 1; files: CRec[]; folders: CFolder[]; gone: string[] };
type Sig = { m: Record<string, { h: string; mt: number }>; gone: string[] };

const extOf = (n: string) => { const m = /\.([A-Za-z0-9]{1,5})$/.exec(n); return m ? m[1].toLowerCase() : 'bin'; };
const rkey = (r: { at: number; size: number; name: string }) => r.at + '|' + r.size + '|' + extOf(r.name);
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const bytesOf = (b: string): Uint8Array => { const s = atob(b.replace(/[^A-Za-z0-9+/]/g, '')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

let up: Set<string> | null = null;
async function loadUp(): Promise<Set<string>> { if (up) return up; try { up = new Set(JSON.parse((await AsyncStorage.getItem(UPKEY)) || '[]')); } catch (e) { up = new Set(); } return up as Set<string>; }
async function loadSig(): Promise<Sig> { try { const j = JSON.parse((await AsyncStorage.getItem(SIGKEY)) || 'null'); if (j && j.m) return { m: j.m, gone: Array.isArray(j.gone) ? j.gone : [] }; } catch (e) { /* new */ } return { m: {}, gone: [] }; }
async function saveSig(s: Sig) { try { await AsyncStorage.setItem(SIGKEY, JSON.stringify({ m: s.m, gone: s.gone.slice(-2000) })); } catch (e) { /* ignore */ } }

/** Phone to cloud: uploads one file once. Returns the cloud name, or '' when it cannot go (missing, too big, or no signal). */
export async function upFile(uid: string, key: string, uri: string, mime: string, tag: string): Promise<string> {
  if (!uri) return '';
  if (uri.startsWith('sb:')) return uri;
  if (!/^(file:|\/)/.test(uri)) return '';
  const FS: any = await import('expo-file-system/legacy');
  const name = uid + '/' + hash(key + '|' + tag) + '.' + extOf(uri.split('?')[0]); const set = await loadUp();
  if (!set.has(name)) {
    const info = await FS.getInfoAsync(uri).catch(() => null); if (!info || !info.exists || (info.size || 0) > MAX_BYTES) return '';
    let b64 = ''; try { b64 = await FS.readAsStringAsync(uri, { encoding: 'base64' }); } catch (e) { return ''; } if (!b64) return '';
    const { error } = await supabase.storage.from(BUCKET).upload(name, bytesOf(b64), { contentType: mime || 'application/octet-stream', upsert: true });
    if (error) return '';
    set.add(name); try { await AsyncStorage.setItem(UPKEY, JSON.stringify([...set].slice(-5000))); } catch (e) { /* ignore */ }
  }
  return 'sb:' + name;
}
/** Cloud to phone: downloads one file into the app's own storage (once). Returns the phone path, or '' when it cannot be fetched now. */
export async function downFile(ref: string): Promise<string> {
  if (!ref.startsWith('sb:')) return ref;
  try {
    const FS: any = await import('expo-file-system/legacy'); const name = ref.slice(3); const dir = (FS.documentDirectory || '') + 'files/'; const to = dir + name.replace(/\//g, '_');
    const info = await FS.getInfoAsync(to); if (info.exists) return to;
    await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(name, 300); if (error || !data) return '';
    const r = await FS.downloadAsync(data.signedUrl, to); if (r.status === 200) return to;
    await FS.deleteAsync(to, { idempotent: true }).catch(() => {}); return '';
  } catch (e) { return ''; }
}

let running = false;
/** Two-way merge of the Files library with the cloud copy. Safe to call often. */
export async function syncFiles(uid: string): Promise<void> {
  if (running) return; running = true;
  try {
    const t = await getText(KEY); const L: FileStore = t ? JSON.parse(t) : EMPTY_FILES; if (!L || !Array.isArray(L.files)) return;
    const sig = await loadSig(); const now = Date.now();
    const { data: row, error } = await supabase.from('user_data').select('value').eq('user_id', uid).eq('key', ROW).maybeSingle(); if (error) return;
    const R: Cloud | null = row && row.value && Array.isArray((row.value as any).files) ? (row.value as Cloud) : null;
    const rmap = new Map<string, CRec>(); (R ? R.files : []).forEach((r) => rmap.set(rkey(r), r));
    const folderAt = (id?: number) => { const f = id ? L.folders.find((x) => x.id === id) : null; return f ? f.at : 0; };
    // 1. What changed on this phone since the last sync
    const mine = L.files.filter((r) => r.src !== 'doc'); const mt = new Map<string, number>(); const seen = new Set<string>();
    for (const r of mine) {
      const k = rkey(r); seen.add(k); const h = hash(JSON.stringify([r.name, r.fav ? 1 : 0, folderAt(r.folder), r.del || 0])); const s = sig.m[k];
      if (!s) { sig.m[k] = { h, mt: now }; } else if (s.h !== h) { sig.m[k] = { h, mt: now }; }
      mt.set(k, sig.m[k].mt);
    }
    const gone = new Set<string>([...sig.gone, ...(R ? R.gone : [])]);
    Object.keys(sig.m).forEach((k) => { if (!seen.has(k)) { gone.add(k); delete sig.m[k]; } });
    // 2. Cloud to phone
    const FS: any = await import('expo-file-system/legacy'); let files = L.files.slice(); let folders = L.folders.slice(); let next = L.next || 1; let nextF = L.nextF || 1; let changed = false;
    const folderId = (at: number): number | undefined => { if (!at) return undefined; let f = folders.find((x) => x.at === at); if (!f) { const rf = R ? R.folders.find((x) => x.at === at) : null; if (!rf) return undefined; f = { id: nextF++, name: rf.name, at: rf.at }; folders = [...folders, f]; changed = true; } return f.id; };
    (R ? R.folders : []).forEach((f) => { folderId(f.at); });
    for (const k of Array.from(gone)) {
      const i = files.findIndex((r) => r.src !== 'doc' && rkey(r) === k);
      if (i >= 0 && R && R.gone.includes(k)) { const r = files[i]; files = files.filter((_, j) => j !== i); changed = true; delete sig.m[k]; try { await FS.deleteAsync(r.uri, { idempotent: true }); } catch (e) { /* ignore */ } }
    }
    const got = new Map<string, boolean>();
    for (const [k, rr] of rmap) {
      if (gone.has(k)) continue;
      const i = files.findIndex((r) => r.src !== 'doc' && rkey(r) === k);
      if (i >= 0) {
        let lr = files[i]; const lmt = mt.get(k) || 0;
        // The file is gone from where the record says it is (for example the app's folder moved after the app was installed again), but the cloud still has it: fetch it again and fix the record.
        try {
          if (rr.uri && rr.uri.startsWith('sb:')) {
            const gotMain = (await FS.getInfoAsync(lr.uri)).exists; let pagesOk = true;
            for (const pg of lr.pages || []) { if (!(await FS.getInfoAsync(pg)).exists) { pagesOk = false; break; } }
            if (!gotMain || (!pagesOk && rr.pages && rr.pages.length === (lr.pages || []).length)) {
              const u = gotMain ? lr.uri : await downFile(rr.uri); const ps: string[] = []; let ok = !!u;
              if (ok && lr.pages && lr.pages.length && rr.pages) { for (const pg of rr.pages) { const x = await downFile(pg); if (!x) { ok = false; break; } ps.push(x); } }
              if (ok) { const nr: FileRec = { ...lr, uri: u }; if (ps.length) nr.pages = ps; files[i] = nr; lr = nr; changed = true; }
            }
          }
        } catch (e) { /* the next sync tries again */ }
        if (rr.mt > lmt) { files = files.map((r, j) => (j === i ? { ...r, name: rr.name, fav: rr.fav, del: rr.del, folder: folderId(rr.fk || 0) } : r)); const nr = files[i]; sig.m[k] = { h: hash(JSON.stringify([nr.name, nr.fav ? 1 : 0, folderAt(nr.folder), nr.del || 0])), mt: rr.mt }; mt.set(k, rr.mt); changed = true; }
        got.set(k, true); void lr;
      } else {
        const uri = await downFile(rr.uri); if (!uri) continue; const pages: string[] = []; let ok = true;
        for (const p of rr.pages || []) { const u = await downFile(p); if (!u) { ok = false; break; } pages.push(u); } if (!ok) continue;
        const rec: FileRec = { id: next++, name: rr.name, kind: rr.kind, mime: rr.mime, uri, size: rr.size, at: rr.at, src: rr.src, q: rr.q, fav: rr.fav, del: rr.del, folder: folderId(rr.fk || 0) }; if (pages.length) rec.pages = pages;
        files = [rec, ...files]; sig.m[k] = { h: hash(JSON.stringify([rec.name, rec.fav ? 1 : 0, folderAt(rec.folder) || (rr.fk || 0), rec.del || 0])), mt: rr.mt }; mt.set(k, rr.mt); changed = true; got.set(k, true);
      }
    }
    if (changed) { const ns: FileStore = { ...L, files, folders, next, nextF }; L.files = files; L.folders = folders; L.next = next; L.nextF = nextF; await applyRemote(KEY, ns); }
    // 3. Phone to cloud
    const out: CRec[] = []; const seenOut = new Set<string>();
    for (const r of files) {
      if (r.src === 'doc') continue; const k = rkey(r); if (gone.has(k)) continue; seenOut.add(k);
      const rr = rmap.get(k); const lmt = (sig.m[k] && sig.m[k].mt) || now;
      let uri = rr && rr.uri; let pages = rr && rr.pages;
      if (!uri) { uri = await upFile(uid, k, r.uri, r.mime, 'main'); if (!uri) continue; }
      if (r.pages && r.pages.length && (!pages || pages.length !== r.pages.length)) { const ps: string[] = []; for (let i = 0; i < r.pages.length; i++) { const u = await upFile(uid, k, r.pages[i], 'image/jpeg', 'p' + i); if (!u) { ps.length = 0; break; } ps.push(u); } if (!ps.length) continue; pages = ps; }
      const c: CRec = { name: r.name, kind: r.kind, mime: r.mime, uri, size: r.size, at: r.at, src: r.src, fav: r.fav || undefined, fk: folderAt(r.folder) || undefined, del: r.del || undefined, mt: lmt, q: r.q }; if (pages && pages.length) c.pages = pages; out.push(c);
    }
    for (const [k, rr] of rmap) if (!seenOut.has(k) && !gone.has(k)) out.push(rr);
    const fo = new Map<number, CFolder>(); (R ? R.folders : []).forEach((f) => fo.set(f.at, { name: f.name, at: f.at })); folders.forEach((f) => fo.set(f.at, { name: f.name, at: f.at }));
    const cloud: Cloud = { v: 1, files: out.sort((a, b) => a.at - b.at), folders: Array.from(fo.values()), gone: Array.from(gone).slice(-2000) };
    sig.gone = Array.from(gone); await saveSig(sig);
    const same = R && JSON.stringify({ ...R, files: [...R.files].sort((a, b) => a.at - b.at) }) === JSON.stringify(cloud);
    if (!same) { const { error: e2 } = await supabase.from('user_data').upsert([{ user_id: uid, key: ROW, value: cloud, updated_at: new Date().toISOString() }], { onConflict: 'user_id,key' }); if (e2) return; }
    // Files that were removed for good on this phone: take them out of the cloud storage too.
    const drop = (R ? R.files : []).filter((r) => gone.has(rkey(r))).flatMap((r) => [r.uri, ...(r.pages || [])]).filter((u) => u.startsWith('sb:')).map((u) => u.slice(3));
    if (drop.length) { try { await supabase.storage.from(BUCKET).remove(drop); } catch (e) { /* ignore */ } }
  } catch (e) { /* the next sync tries again */ } finally { running = false; }
}

/** Reset all data: removes this account's files from the cloud storage. */
export async function wipeFilesCloud(uid: string) {
  try { const { data } = await supabase.storage.from(BUCKET).list(uid, { limit: 1000 }); if (data && data.length) await supabase.storage.from(BUCKET).remove(data.map((f: any) => uid + '/' + f.name)); } catch (e) { /* ignore */ }
  up = new Set(); try { await AsyncStorage.multiRemove([UPKEY, SIGKEY]); } catch (e) { /* ignore */ }
}
/** Forgets which files were uploaded, so they upload again (used when the cloud copies were removed). */
export async function forgetFileUploads() { up = new Set(); try { await AsyncStorage.multiRemove([UPKEY, SIGKEY]); } catch (e) { /* ignore */ } }
