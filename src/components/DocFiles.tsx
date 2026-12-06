import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LiveWork } from './LiveWork';
import { SafeImage } from './SafeImage';
import { View, Modal, ScrollView, ActivityIndicator, Platform, Alert, useWindowDimensions } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { SearchField } from './Shine';
import { Inp, W } from './Ui';
import { EqPills } from './TabSlide';
import { exportPdf } from './DocShare';
import { Btn, Soft, BackChip, Sheet, Thumb, BOX, LAB, dim, ScanIcon, FileGlyph } from './FilesUi';
import { useStored } from '../lib/store';
import { confirmDelete, showAlert } from '../lib/dialog';
import { scanPages, pickPages, keepScan, dropScanFiles, picSize, SCAN_Q, type ScanQ } from '../lib/photo';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';
import { askPaper, isOpen, usePaperLock } from '../lib/paperLock';
import {
  EMPTY_FILES, KINDS, kindMeta, extOf, cleanName, cleanFolder, dateText, bytesText, live, trashed, daysLeftIn, usedBy, repoint, syncLibrary, expired,
  arrange, search, usage, NO_FILTER, filterOn, pickFiles, keepFile, copyFile, removeFromPhone, md5Of, findDuplicates, phoneSpace, saveToPhone, shareFile, openOutside,
  getTrashDays, readContent, wordsOfFile, viewHere, sizeOf, canEdit, textName, readPlain, writeText, newTextFile, MAX_TEXT, MAX_FILE_MB, type FileRec, type FileStore, type FileFilter, type SortBy, type Content, type ScanLike,
} from '../lib/files';

type Props = { jump: string; onJumpDone: () => void; menu: boolean; onMenuClose: () => void; docs: Doc[]; setDocs: (d: Doc[]) => void; otx: Record<string, string>; onOpenDoc: (id: number) => void; home?: number };
const GRAD: [string, string] = ['#7c9cff', '#b794ff'];
const hap = (heavy?: boolean) => Haptics.impactAsync(heavy ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});

function CatTile({ c, kind, n, t, onPress }: { c: string; kind: string; n: number; t: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + t} style={({ pressed }) => ({ width: '31.2%' as any, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <View style={{ paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: c + '88' }}>
        <View style={{ width: 66, height: 70, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c + '33', borderWidth: 1.5, borderColor: c + 'AA' }}><FileGlyph kind={kind} s={28} /><Text numberOfLines={1} style={{ color: '#fff', fontSize: 11.5, fontWeight: '800', marginTop: 5, letterSpacing: 0.3 }}>{({ image: 'IMAGE', scan: 'SCAN', pdf: 'PDF', word: 'DOCX', sheet: 'XLSX', slide: 'PPTX', text: 'TXT', zip: 'ZIP' } as Record<string, string>)[kind] || 'FILE'}</Text></View>
        <Text numberOfLines={1} style={{ color: '#fff', fontSize: 12.5, fontWeight: '800', marginTop: 8 }}>{t}</Text>
        <Text numberOfLines={1} style={{ color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 2 }}>{n}</Text>
        <Text numberOfLines={1} style={{ color: dim, fontSize: 10.5 }}>{n === 1 ? 'file' : 'files'}</Text>
      </View>
    </Pressable>
  );
}
function SeeAll({ t, onPress }: { t: string; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityLabel={t}><View style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', backgroundColor: 'rgba(143,233,226,.1)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{t}</Text></View></Pressable>;
}
let LOCKED = new Map<string, number[]>();
const lockedIds = (r: FileRec): number[] => { const a = LOCKED.get(r.uri) || []; return a.filter((i) => !isOpen(i)); };
function Badge({ r, w, h }: { r: FileRec; w: number; h: number }) {
  if (lockedIds(r).length) return <View style={{ width: w, height: h, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' }}><FileGlyph kind="lock" s={Math.min(34, Math.round(w * 0.5))} /></View>;
  if (r.kind === 'image' || r.kind === 'scan') return <Thumb uri={(r.pages && r.pages[0]) || r.uri} w={w} h={h} n={r.pages && r.pages.length > 1 ? r.pages.length : undefined} />;
  const m = kindMeta(r.kind); const e = (extOf(r.name) || m.n).toUpperCase().slice(0, 4);
  return (
    <View style={{ width: w, height: h, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: m.c + '30', borderWidth: 1, borderColor: m.c + '99' }}>
      <FileGlyph kind={r.kind} s={Math.min(34, Math.round(w * 0.5))} />
      {h >= 56 ? <Text style={{ color: '#fff', fontSize: Math.max(9.5, Math.min(12, w / 6)), fontWeight: '800', letterSpacing: 0.5 }}>{e}</Text> : null}
    </View>
  );
}
const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 86400000); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : dateText(t); };
const Star = ({ on }: { on?: boolean }) => <Text style={{ color: on ? '#ffd24a' : 'rgba(255,255,255,.4)', fontSize: 17 }}>{on ? '★' : '☆'}</Text>;
const Chip = ({ t, on, onPress }: { t: string; on?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityLabel={t}><View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: on ? '#b794ff' : 'rgba(255,255,255,.25)', backgroundColor: on ? 'rgba(183,148,255,.28)' : 'rgba(255,255,255,.07)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{t}</Text></View></Pressable>
);
const Note = ({ title, text }: { title: string; text: string }) => (
  <View style={{ marginTop: 10, gap: 4, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(143,233,226,.08)', borderWidth: 1, borderColor: 'rgba(143,233,226,.3)' }}>
    <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>{title}</Text>
    <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 11.5, lineHeight: 16 }}>{text}</Text>
  </View>
);

export function DocFiles({ jump, onJumpDone, menu, onMenuClose, docs, setDocs, otx, onOpenDoc, home }: Props) {
  const { width: sw } = useWindowDimensions(); const gw = Math.floor((sw - 36 - 20) / 3);
  const [store, setStore, loaded] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const [old, , oldLoaded] = useStored<{ scans: ScanLike[]; next: number }>('ml_scans', { scans: [], next: 1 });
  const [words, setWords, wLoaded] = useStored<Record<string, string>>('ml_filetext', {});
  const [qk, setQk] = useStored<ScanQ>('ml_scan_q', 'hd');
  const [grid, setGrid] = useStored<boolean>('ml_files_grid', false);
  const [recentSet] = useStored<{ on: boolean }>('ml_files_recent', { on: true }); const recentOn = !recentSet || recentSet.on !== false;
  usePaperLock();
  { const m = new Map<string, number[]>(); docs.forEach((d) => { if (d.lock) [d.photo, ...(d.photos || [])].forEach((u) => { if (u) m.set(u, (m.get(u) || []).concat(d.id)); }); }); LOCKED = m; }
  const ref = useRef<FileStore>(store); ref.current = (store && store.files ? store : EMPTY_FILES);
  const wref = useRef<Record<string, string>>(words || {}); wref.current = words || {};
  const commit = (n: FileStore) => { ref.current = n; setStore(n); };
  const files = ref.current.files; const folders = ref.current.folders || [];

  const [sec, setSec] = useState(''); const [folder, setFolder] = useState(0); const [showEmpty, setShowEmpty] = useState(false);
  const [q, setQ] = useState(''); const [by, setBy] = useState<SortBy>('date'); const [asc, setAsc] = useState(false); const [flt, setFlt] = useState<FileFilter>(NO_FILTER); const [fsheet, setFsheet] = useState(false);
  const [selMode, setSelMode] = useState(false); const [sel, setSel] = useState<number[]>([]);
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(''); const [open, setOpen] = useState(0);
  const [move, setMove] = useState<number[] | null>(null); const [fd, setFd] = useState<{ id: number; name: string } | null>(null);
  const [dups, setDups] = useState<FileRec[][] | null>(null); const [dupN, setDupN] = useState(0); const [free, setFree] = useState<{ free: number; total: number } | null>(null);
  const [indexing, setIndexing] = useState(0);
  const [ed, setEd] = useState<{ id: number; name: string; text: string; first: string; bad: string } | null>(null);

  // ---- Keep the library in step with the papers: every picture a paper keeps is listed once, never copied ----
  const docKey = docs.map((d) => [d.photo, ...(d.photos || [])].join('|')).join('#');
  useEffect(() => {
    if (!loaded || !oldLoaded) return; let off = false;
    (async () => {
      const r = await syncLibrary(ref.current, docs, (old && old.scans) || []);
      if (off) return; let n = r.store; let ch = r.changed;
      const ex = expired(n, docs);
      if (ex.length) { for (const f of ex) await removeFromPhone(f); n = { ...n, files: n.files.filter((f) => !ex.includes(f)) }; ch = true; }
      if (ch && !off) commit(n);
    })();
    return () => { off = true; };
  }, [loaded, oldLoaded, docKey]);
  useEffect(() => { phoneSpace().then(setFree); }, [files.length]);

  // ---- Read the words of files, only once the person searches, so the battery is not used for nothing ----
  const searching = !!q.trim();
  const eff = sec || (searching ? 'all' : ''); const view = eff === 'bin' ? 3 : eff === 'folders' ? 1 : eff === 'fav' ? 2 : 0; const isHome = !eff;
  useEffect(() => {
    if (!searching || !loaded || !wLoaded) return; let off = false;
    (async () => {
      const todo = live(ref.current).filter((r) => wref.current[String(r.id)] === undefined && r.kind !== 'zip' && r.kind !== 'other' && !usedBy(r, docs).some((d) => otx[String(d.id)]));
      setIndexing(todo.length);
      for (let i = 0; i < todo.length; i++) {
        if (off) return;
        const t = await wordsOfFile(todo[i]); if (off) return;
        const next = { ...wref.current, [String(todo[i].id)]: t }; wref.current = next; setWords(next); setIndexing(todo.length - i - 1);
      }
    })();
    return () => { off = true; };
  }, [searching, loaded, wLoaded, files.length]);

  useEffect(() => {
    if (!jump || !loaded) return;
    if (jump === 'big') { setBy('size'); setAsc(false); go('all'); } else if (jump === 'bin') go('bin'); else if (jump === 'dups') { go(''); scanDups(); }
    onJumpDone();
  }, [jump, loaded]);
  const upd = (ids: number[], f: (r: FileRec) => FileRec) => commit({ ...ref.current, files: ref.current.files.map((r) => (ids.includes(r.id) ? f(r) : r)) });
  const docText = (r: FileRec) => usedBy(r, docs).filter((d) => !d.lock).map((d) => (otx && otx[String(d.id)]) || '').join(' ');

  // ---- What is shown ----
  const lib = live(ref.current); const bin = trashed(ref.current);
  const base = sec.startsWith('k:') ? lib.filter((r) => r.kind === sec.slice(2)) : view === 3 ? bin : view === 2 ? lib.filter((r) => r.fav) : sec === 'folders' ? (folder ? lib.filter((r) => r.folder === folder) : []) : lib;
  const shown = useMemo(() => search(arrange(base, by, asc, flt, docs), q, (() => { const w = { ...(words || {}) }; base.forEach((r) => { if (LOCKED.has(r.uri)) delete w[String(r.id)]; }); return w; })(), docText), [store, sec, view, folder, by, asc, flt, q, words, docKey]);
  const curFolder = folders.find((f) => f.id === folder) || null;
  const inFolders = view === 1 && !folder;
  const title = searching && !sec ? 'Search results' : sec === 'all' ? 'All files' : sec === 'fav' ? 'Favorites' : sec === 'bin' ? 'Recently deleted' : sec === 'folders' ? (curFolder ? curFolder.name : 'Folders') : sec.startsWith('k:') ? kindMeta(sec.slice(2) as any).plural : 'Files';
  const go = (s: string) => { setSec(s); setFolder(0); setSelMode(false); setSel([]); };
  // Tapping the Files tab again, while inside a section, goes straight back to the Files home.
  const homeSeen = useRef(home || 0);
  useEffect(() => { if ((home || 0) === homeSeen.current) return; homeSeen.current = home || 0; setQ(''); go(''); }, [home]);
  const back = () => { if (sec === 'folders' && folder) { setFolder(0); return; } if (searching && !sec) { setQ(''); return; } go(''); };
  const cur = files.find((r) => r.id === open) || null;
  const [a, b] = [usage(lib), lib.reduce((s, r) => s + r.size, 0)];
  const binBytes = bin.reduce((s, r) => s + r.size, 0);

  // ---- Adding ----
  const findTwin = async (c: FileStore, rec: FileRec): Promise<FileRec | null> => {
    const cand = c.files.filter((f) => f.kind !== 'scan' && rec.size > 0 && f.size === rec.size);
    if (!cand.length) return null; const h = await md5Of(rec.uri); if (!h) return null;
    for (const f of cand) if ((await md5Of(f.uri)) === h) return f;
    return null;
  };
  const addPicked = async () => {
    setMsg('');
    try {
      const ps = await pickFiles(); if (!ps.length) return;
      setBusy('Adding ' + ps.length + (ps.length === 1 ? ' file…' : ' files…'));
      let c = ref.current; let added = 0, same = 0, big = 0; let twinName = '';
      for (const p of ps) {
        if (p.size > MAX_FILE_MB * 1048576) { big++; continue; }
        const rec = await keepFile(p, c.next);
        const t = await findTwin(c, rec);
        if (t) { await removeFromPhone(rec); same++; twinName = t.name; if (t.del) c = { ...c, files: c.files.map((f) => (f.id === t.id ? { ...f, del: undefined } : f)) }; continue; }
        if (folder && view === 1) rec.folder = folder;
        c = { ...c, files: [rec, ...c.files], next: c.next + 1 }; added++;
      }
      commit(c); setBusy('');
      const parts: string[] = [];
      if (added) parts.push(added + (added === 1 ? ' file added.' : ' files added.'));
      if (same) parts.push(same === 1 ? '"' + twinName + '" is already in Files, so it was not added again.' : same + ' files were already in Files, so they were not added again.');
      if (big) parts.push(big + (big === 1 ? ' file is' : ' files are') + ' over ' + MAX_FILE_MB + ' MB and could not be added.');
      setMsg(parts.join(' '));
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'web' ? 'Adding files works in the Android app.' : 'Could not add the file. Please try again.'); }
  };

  // ---- Scanning (the same flow as before, now inside Files) ----
  const [draft, setDraft] = useState<{ uris: string[]; title: string } | null>(null); const [big, setBig] = useState(0); const [look, setLook] = useState('');
  const [pg, setPg] = useState(0); const [ask, setAsk] = useState<{ r: FileRec; name: string } | null>(null);
  useEffect(() => { let on = true; setBig(0); if (draft && draft.uris.length) Promise.all(draft.uris.slice(0, 8).map((u) => picSize(u))).then((r) => { if (on) setBig(Math.max(0, ...r.map((x) => (x ? Math.max(x.w, x.h) : 0)))); }); return () => { on = false; }; }, [draft ? draft.uris.join('|') : '']);
  const qi = Math.max(0, SCAN_Q.findIndex((x) => x.k === qk));
  const defTitle = () => 'Scan ' + dateText(Date.now());
  const fromGallery = (addTo = 0) => {
    if (Platform.OS !== 'android') { get('gallery', addTo); return; }
    Alert.alert('Photos from your gallery', 'The scanner opens next. Tap its gallery button to choose your photos, then crop them and pick a filter (Auto clean, Colour, Grey or Black and white).', [
      { text: 'Open scanner', onPress: () => get('scan', addTo) }, { text: 'Add as they are', onPress: () => get('gallery', addTo) }, { text: 'Cancel', style: 'cancel' },
    ]);
  };
  const get = async (how: 'scan' | 'gallery', addTo = 0) => {
    setMsg('');
    try {
      const uris = how === 'scan' ? await scanPages(30) : await pickPages(); if (!uris.length) return;
      if (addTo) {
        setBusy('Making ' + uris.length + (uris.length === 1 ? ' page' : ' pages') + ' sharp…');
        const k = ref.current.files.find((s) => s.id === addTo); const out: string[] = [];
        for (const u of uris) out.push(await keepScan(u, ((k && k.q) as ScanQ) || qk));
        const pages = ((k && k.pages) || []).concat(out); let size = 0; for (const p of pages) size += await sizeOf(p);
        upd([addTo], (s) => ({ ...s, pages, size })); setBusy(''); return;
      }
      setDraft({ uris, title: defTitle() });
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings to scan, or choose pictures from the gallery.' : 'Could not scan. Please try again.'); }
  };
  const saveDraft = async () => {
    if (!draft) return; const title = cleanName(draft.title) || defTitle();
    setBusy('Making ' + draft.uris.length + (draft.uris.length === 1 ? ' page' : ' pages') + ' sharp…');
    const pages: string[] = []; let size = 0;
    for (const u of draft.uris) { const k = await keepScan(u, qk); pages.push(k); size += await sizeOf(k); }
    const c = ref.current; const rec: FileRec = { id: c.next, name: title, kind: 'scan', mime: 'application/pdf', uri: pages[0], pages, size, at: Date.now(), q: qk, src: 'scan', folder: folder && view === 1 ? folder : undefined };
    commit({ ...c, files: [rec, ...c.files], next: c.next + 1 }); setBusy(''); setDraft(null);
  };
  const doPdf = async (r: FileRec, name: string) => {
    setMsg(''); setBusy('Making the PDF…');
    const nm = cleanName(name).replace(/\.pdf$/i, '');
    const res = await exportPdf(r.pages || [r.uri], r.name, nm || 'Document-scan-my-life-export', !!nm, () => setBusy(''));
    setBusy('');
    if (res === 'web') setMsg('Making a PDF works in the Android app.'); else if (res === 'fail') setMsg('Could not make the PDF. Try fewer pages or a lower quality.');
  };
  const pgMove = (r: FileRec, d: number) => { const ps = (r.pages || []).slice(); const i = pg + d; if (i < 0 || i >= ps.length) return; const t = ps[pg]; ps[pg] = ps[i]; ps[i] = t; upd([r.id], (x) => ({ ...x, pages: ps, uri: ps[0] })); setPg(i); };
  const pgTurn = async (r: FileRec) => {
    const ps = r.pages || []; setBusy('Turning the page…'); const o = ps[pg]; const nu = await keepScan(o, ((r.q as ScanQ) || qk), 90);
    if (nu !== o) { await dropScanFiles([o]); const np = ps.map((p, i) => (i === pg ? nu : p)); upd([r.id], (x) => ({ ...x, pages: np, uri: np[0] })); }
    setBusy('');
  };
  const pgDel = (r: FileRec) => {
    const ps = r.pages || [];
    if (ps.length < 2) { trash([r]); return; }
    confirmDelete('this page', async () => { const g = ps[pg]; await dropScanFiles([g]); const np = ps.filter((_, i) => i !== pg); let size = 0; for (const p of np) size += await sizeOf(p); upd([r.id], (x) => ({ ...x, pages: np, uri: np[0], size })); setPg(Math.max(0, pg - 1)); }, { title: 'Delete this page?', message: 'The page will be removed from this scan. This cannot be undone.' });
  };

  // ---- Deleting: soft first, never while a paper still uses the file ----
  const trash = (rs: FileRec[]) => {
    const used = rs.filter((r) => usedBy(r, docs).length); const ok = rs.filter((r) => !usedBy(r, docs).length);
    const why = (r: FileRec) => '"' + r.name + '" is used by ' + usedBy(r, docs).map((d) => '"' + d.title + '"').join(', ');
    if (!ok.length) { showAlert('This file is in use', why(used[0]) + (used.length > 1 ? ' (and ' + (used.length - 1) + ' more files are in use too)' : '') + '. Change or remove the picture in that paper first, then delete the file here.'); return; }
    const note = used.length ? '\n\n' + used.length + (used.length === 1 ? ' file stays because a paper uses it: ' : ' files stay because papers use them: ') + used.slice(0, 3).map((r) => r.name + ' (' + usedBy(r, docs).map((d) => d.title).join(', ') + ')').join('; ') + (used.length > 3 ? '…' : '') : '';
    confirmDelete('', () => { hap(true); upd(ok.map((r) => r.id), (r) => ({ ...r, del: Date.now() })); setSel([]); setSelMode(false); setOpen(0); }, { title: ok.length === 1 ? 'Delete this file?' : 'Delete ' + ok.length + ' files?', message: 'It goes to Recently Deleted for ' + getTrashDays() + ' days, then it is removed from this phone. You can restore it before then.' + note });
  };
  const forever = (rs: FileRec[]) => confirmDelete('', async () => {
    hap(true); for (const r of rs) await removeFromPhone(r);
    const ids = rs.map((r) => r.id); commit({ ...ref.current, files: ref.current.files.filter((f) => !ids.includes(f.id)) });
    const w = { ...wref.current }; ids.forEach((i) => { delete w[String(i)]; }); wref.current = w; setWords(w); setSel([]); setSelMode(false); setOpen(0);
  }, { title: rs.length === 1 ? 'Delete this file for good?' : 'Delete ' + rs.length + ' files for good?', message: 'It is removed from this phone now. This cannot be undone.', yes: 'Delete for good' });
  const restore = (rs: FileRec[]) => { hap(); upd(rs.map((r) => r.id), (r) => ({ ...r, del: undefined })); setSel([]); setSelMode(false); setOpen(0); };

  // ---- Writing a text file ----
  const setWord = (id: number, t: string) => { const w = { ...wref.current, [String(id)]: t.slice(0, 20000) }; wref.current = w; setWords(w); };
  const openEdit = async (r: FileRec) => {
    setBusy('Opening…'); const t = await readPlain(r); setBusy('');
    if (t === null) { setMsg(r.size > MAX_TEXT ? 'This file is over 2 MB, so it cannot be edited here.' : Platform.OS === 'web' ? 'Editing files works in the Android app.' : 'This file could not be opened for editing.'); return; }
    setOpen(0); setEd({ id: r.id, name: r.name, text: t, first: t, bad: '' });
  };
  const saveEd = async () => {
    if (!ed) return; const nm = textName(ed.name);
    if (!nm) { setEd({ ...ed, bad: 'Not valid. Type a name for the file.' }); return; }
    if (ed.text.length > MAX_TEXT) { setEd({ ...ed, bad: 'This text is too long. Keep it under 2 MB.' }); return; }
    setBusy('Saving…');
    try {
      if (!ed.id) {
        const c = ref.current; const rec = await newTextFile(nm, ed.text, c.next); if (folder && sec === 'folders') rec.folder = folder;
        commit({ ...c, files: [rec, ...c.files], next: c.next + 1 }); setWord(rec.id, ed.text); setMsg('"' + rec.name + '" was saved in Files.');
      } else {
        const r = ref.current.files.find((f) => f.id === ed.id); if (!r) throw new Error('gone');
        const size = await writeText(r.uri, ed.text); upd([r.id], (x) => ({ ...x, size, at: Date.now() })); setWord(r.id, ed.text); setMsg('Saved.');
      }
      setBusy(''); setEd(null);
    } catch (e: any) { setBusy(''); setEd({ ...ed, bad: e && e.message === 'web' ? 'Creating files works in the Android app.' : 'Could not save the file. Please try again.' }); }
  };
  const closeEd = () => { if (!ed) return; const changed = ed.text !== ed.first || (!ed.id && !!ed.name.trim()); if (!changed) { setEd(null); return; } confirmDelete('', () => setEd(null), { title: 'Close without saving?', message: 'What you typed will be lost.', yes: 'Discard' }); };

  // ---- Folders ----
  const saveFolder = () => {
    if (!fd) return; const n = cleanFolder(fd.name);
    if (!n) { setMsg('Not valid. Type a name for the folder.'); return; }
    if (folders.some((f) => f.id !== fd.id && f.name.toLowerCase() === n.toLowerCase())) { setMsg('A folder with this name already exists.'); return; }
    const c = ref.current;
    if (fd.id) commit({ ...c, folders: c.folders.map((f) => (f.id === fd.id ? { ...f, name: n } : f)) });
    else commit({ ...c, folders: [...c.folders, { id: c.nextF, name: n, at: Date.now() }], nextF: c.nextF + 1 });
    setMsg(''); setFd(null);
  };
  const delFolder = (f: { id: number; name: string }) => confirmDelete('this folder', () => { const c = ref.current; commit({ ...c, folders: c.folders.filter((x) => x.id !== f.id), files: c.files.map((r) => (r.folder === f.id ? { ...r, folder: undefined } : r)) }); setFolder(0); }, { title: 'Delete this folder?', message: 'Only the folder is removed. The files inside stay in All Files.' });

  // ---- Duplicates ----
  const scanDups = async () => {
    setMsg(''); if (Platform.OS === 'web') { setMsg('Finding copies works in the Android app.'); return; }
    setBusy('Comparing your files…'); const g = await findDuplicates(lib, (n, of) => setBusy('Comparing your files… ' + n + ' of ' + of)); setBusy('');
    setDupN(lib.length); setDups(g);
  };
  const dropExtra = (g: FileRec[]) => {
    const keep = g[0]; const rest = g.slice(1); let nd = docs;
    rest.forEach((r) => { nd = repoint(nd, r.uri, keep.uri); });
    if (nd !== docs) setDocs(nd);
    const ids = rest.map((r) => r.id); upd(ids, (r) => ({ ...r, del: Date.now() }));
    setDups((d) => (d ? d.filter((x) => x !== g) : d));
    setMsg(rest.length + (rest.length === 1 ? ' copy' : ' copies') + ' moved to Recently Deleted. Papers that used it now use "' + keep.name + '".');
  };

  const toggle = (id: number) => { hap(); setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); };
  const tap = async (r: FileRec) => { if (selMode) { toggle(r.id); return; } for (const id of lockedIds(r)) { const d = docs.find((x) => x.id === id); if (!(await askPaper(id, 'Open ' + (d ? d.title : 'this paper')))) return; } setPg(0); setOpen(r.id); };
  const hold = (r: FileRec) => { if (!selMode) { hap(); setSelMode(true); setSel([r.id]); } };
  const selRecs = shown.map((x) => x.r).filter((r) => sel.includes(r.id));

  const meta = (r: FileRec) => kindMeta(r.kind).n + ' · ' + (r.pages && r.pages.length > 1 ? r.pages.length + ' pages · ' : '') + bytesText(r.size) + ' · ' + dateText(r.at);
  const Row = ({ r, hit }: { r: FileRec; hit: string }) => {
    const on = sel.includes(r.id); const u = usedBy(r, docs);
    return (
      <Pressable onPress={() => tap(r)} onLongPress={() => hold(r)} accessibilityLabel={'Open ' + r.name} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, borderWidth: on ? 2 : 1, borderColor: on ? '#b794ff' : 'rgba(255,255,255,.22)', backgroundColor: on ? 'rgba(183,148,255,.18)' : 'rgba(255,255,255,.07)' }}>
          <Badge r={r} w={48} h={62} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{r.name}</Text>
            <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 2 }}>{view === 3 ? bytesText(r.size) + ' · ' + daysLeftIn(r) + (daysLeftIn(r) === 1 ? ' day left' : ' days left') : meta(r)}</Text>
            {hit ? <Text numberOfLines={2} style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 3 }}>{hit}</Text> : u.length ? <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 3 }}>{'Used by ' + u.map((d) => d.title).join(', ')}</Text> : null}
          </View>
          {selMode ? <Text style={{ color: on ? '#b794ff' : 'rgba(255,255,255,.4)', fontSize: 22 }}>{on ? '●' : '○'}</Text> : view !== 3 ? <Pressable onPress={() => { hap(); upd([r.id], (x) => ({ ...x, fav: !x.fav })); }} accessibilityLabel="Favorite" hitSlop={10}><Star on={r.fav} /></Pressable> : null}
        </View>
      </Pressable>
    );
  };
  const Tile = ({ r }: { r: FileRec }) => {
    const on = sel.includes(r.id);
    return (
      <Pressable onPress={() => tap(r)} onLongPress={() => hold(r)} accessibilityLabel={'Open ' + r.name} style={({ pressed }) => ({ width: '31.2%' as any, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <View style={{ padding: 6, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? '#b794ff' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(183,148,255,.18)' : 'rgba(255,255,255,.06)' }}>
          <Badge r={r} w={gw - 14} h={Math.round((gw - 14) * 1.15)} />
          <Text numberOfLines={2} style={{ color: W, fontSize: 11.5, fontWeight: '700', marginTop: 5, minHeight: 28 }}>{r.name}</Text>
          <Text numberOfLines={1} style={{ color: dim, fontSize: 10.5 }}>{bytesText(r.size)}</Text>
          {r.fav ? <Text style={{ position: 'absolute', right: 10, top: 8, color: '#ffd24a', fontSize: 15 }}>★</Text> : null}
          {selMode ? <Text style={{ position: 'absolute', left: 10, top: 6, color: on ? '#b794ff' : '#fff', fontSize: 20 }}>{on ? '●' : '○'}</Text> : null}
        </View>
      </Pressable>
    );
  };

  const empties = sec.startsWith('k:') ? ['No ' + kindMeta(sec.slice(2) as any).plural.toLowerCase(), 'Nothing of this type yet.'] : view === 3 ? ['Nothing deleted', 'Files you delete wait here for ' + getTrashDays() + ' days. You can restore them.'] : view === 2 ? ['No favorites yet', 'Tap the star on a file to keep it close.'] : view === 1 ? ['No files in this folder', 'Open a file and choose Move to folder.'] : [q.trim() || filterOn(flt) ? 'Nothing found' : 'No files yet', q.trim() || filterOn(flt) ? 'Try another word or clear the filter.' : 'Tap Add files, or scan a paper. Pictures you keep in your papers show here too.'];

  return (
    <View>
      {/* Search is always on top, like other file apps */}
      <View style={{ marginTop: 4 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or words inside" /></View>
      {searching && indexing > 0 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>{'Reading the words of ' + indexing + (indexing === 1 ? ' file' : ' files') + ' on this phone…'}</Text> : null}
      {searching ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>PDF files are found by name. Their inside words are not read.</Text> : null}
      {msg && !fd ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>{msg}</Text> : null}

      <Soft key={isHome ? 'home' : sec + '|' + folder}>{isHome ? (
        <View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn main flex label="Add files" onPress={addPicked} />
            <Btn flex label="Scan pages" onPress={() => get('scan')} />
            <Btn flex label="Gallery" onPress={() => fromGallery()} />
          </View>

          {lib.length && recentOn ? (
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}><Text style={{ ...LAB, flex: 1 }}>RECENT</Text><SeeAll t="See all" onPress={() => { setBy('date'); setAsc(false); go('all'); }} /></View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
                {lib.slice().sort((x, y) => y.at - x.at).slice(0, 10).map((r) => {
                  const m = kindMeta(r.kind); const pic = r.kind === 'image' || r.kind === 'scan';
                  return (
                    <Pressable key={r.id} onPress={() => tap(r)} accessibilityLabel={'Open ' + r.name} style={({ pressed }) => ({ width: 142, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                      <View style={{ borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                        <View style={{ height: 104, alignItems: 'center', justifyContent: 'center', backgroundColor: pic ? '#fff' : m.c + '30' }}>
                          {lockedIds(r).length ? <FileGlyph kind="lock" s={42} /> : pic ? <SafeImage source={{ uri: (r.pages && r.pages[0]) || r.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <FileGlyph kind={r.kind} s={42} />}
                          <View style={{ position: 'absolute', left: 8, top: 8, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0,0,0,.55)' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{(pic && r.kind === 'scan' ? 'SCAN' : (extOf(r.name) || m.n).toUpperCase().slice(0, 4))}</Text></View>
                          {r.fav ? <Text style={{ position: 'absolute', right: 8, top: 6, color: '#ffd24a', fontSize: 15 }}>★</Text> : null}
                        </View>
                        <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
                          <Text numberOfLines={1} style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{r.name}</Text>
                          <Text numberOfLines={1} style={{ color: dim, fontSize: 11, marginTop: 1 }}>{bytesText(r.size) + ' · ' + ago(r.at)}</Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}><Text style={{ ...LAB, flex: 1 }}>CATEGORIES</Text><SeeAll t={'All files · ' + lib.length} onPress={() => go('all')} /></View>
          {(() => { const cnt = (k: string) => lib.filter((r) => r.kind === k).length; const full = KINDS.filter((k) => cnt(k.k) > 0); const empty = KINDS.filter((k) => cnt(k.k) === 0); return (
            <>
              {full.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                  {full.map((k) => <CatTile key={k.k} c={k.c} kind={k.k} n={cnt(k.k)} t={k.plural} onPress={() => go('k:' + k.k)} />)}
                </View>
              ) : (
                <View style={{ marginTop: 10, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(40,34,92,.82)', alignItems: 'center' }}>
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>No files yet</Text>
                  <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, textAlign: 'center', lineHeight: 18 }}>Add files, scan pages or choose from your gallery. They are sorted into categories for you.</Text>
                </View>
              )}
              {empty.length && full.length ? (
                <>
                  <Pressable onPress={() => { hap(); setShowEmpty(!showEmpty); }} accessibilityLabel="Show empty categories" style={{ marginTop: 12 }}><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>{showEmpty ? 'Hide empty categories' : 'Show empty categories (' + empty.length + ')'}</Text></Pressable>
                  {showEmpty ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10, opacity: 0.8 }}>{empty.map((k) => <CatTile key={k.k} c={k.c} kind={k.k} n={0} t={k.plural} onPress={() => go('k:' + k.k)} />)}</View> : null}
                </>
              ) : null}
            </>
          ); })()}

          <Text style={{ ...LAB, marginTop: 20 }}>COLLECTIONS</Text>
          {[
            { k: 'fav', t: 'Favorites', s: lib.filter((r) => r.fav).length + (lib.filter((r) => r.fav).length === 1 ? ' file' : ' files'), i: 'star', c: '#ffd24a' },
            { k: 'folders', t: 'Folders', s: folders.length + (folders.length === 1 ? ' folder' : ' folders'), i: 'folder', c: '#fbbf24' },
            { k: 'bin', t: 'Recently deleted', s: bin.length + (bin.length === 1 ? ' file' : ' files') + (binBytes ? ' · ' + bytesText(binBytes) : ''), i: 'trash', c: '#ff8aa0' },
          ].map((x) => (
            <Pressable key={x.k} onPress={() => go(x.k)} accessibilityLabel={'Open ' + x.t} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: x.c + '2a', borderWidth: 1, borderColor: x.c + '88' }}><FileGlyph kind={x.i} s={22} /></View>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{x.t}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 1 }}>{x.s}</Text></View>
                <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
              </View>
            </Pressable>
          ))}

          <View style={BOX}>
            <Text style={LAB}>STORAGE</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{bytesText(b)}</Text><Text style={{ color: dim, fontSize: 12.5 }}>{'used by ' + lib.length + (lib.length === 1 ? ' file' : ' files')}</Text></View>
            {free ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 2 }}>{bytesText(free.free) + ' free on this phone'}</Text> : null}
            {b > 0 ? <View style={{ flexDirection: 'row', height: 10, borderRadius: 6, overflow: 'hidden', marginTop: 12, backgroundColor: 'rgba(255,255,255,.1)' }}>{a.map((u) => <View key={u.kind} style={{ flex: Math.max(u.bytes, 1), backgroundColor: kindMeta(u.kind).c }} />)}</View> : null}
            {a.map((u) => <View key={u.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: kindMeta(u.kind).c }} /><Text style={{ flex: 1, color: W, fontSize: 12.5, fontWeight: '700' }}>{kindMeta(u.kind).plural}</Text><Text style={{ color: dim, fontSize: 12 }}>{u.n + ' · ' + bytesText(u.bytes)}</Text></View>)}
            <View style={{ marginTop: 14 }}><Btn label="Find copies of the same file" onPress={scanDups} /></View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Files with the same content are found by comparing them on your phone. Nothing is uploaded.</Text>
          </View>
          <Note title="THIS PHONE ONLY" text="Files are kept on this phone only. They are not synced or uploaded. The pictures inside your papers keep working as before." />
        </View>
      ) : (
        <View>
          {/* A section: back, title, then the list */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <BackChip label={sec === 'folders' && folder ? 'Folders' : 'Files'} onPress={back} />
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800' }}>{title}</Text>{!inFolders ? <Text style={{ color: dim, fontSize: 12 }}>{shown.length + (shown.length === 1 ? ' file' : ' files')}</Text> : null}</View>
            {view === 1 && curFolder ? <Pressable onPress={() => setFd({ id: curFolder.id, name: curFolder.name })} accessibilityLabel="Rename folder"><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>Rename</Text></Pressable> : null}
            {view === 1 && curFolder ? <Pressable onPress={() => delFolder(curFolder)} accessibilityLabel="Delete folder"><Text style={{ color: '#ffb3c6', fontSize: 13, fontWeight: '800' }}>Delete</Text></Pressable> : null}
          </View>

          {inFolders ? (
            <View>
              <View style={{ marginTop: 12 }}><Btn main label="New folder" onPress={() => { setMsg(''); setFd({ id: 0, name: '' }); }} /></View>
              {folders.length ? folders.map((f) => {
                const n = lib.filter((r) => r.folder === f.id);
                return (
                  <Pressable key={f.id} onPress={() => setFolder(f.id)} accessibilityLabel={'Open ' + f.name} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,210,74,.18)', borderWidth: 1, borderColor: 'rgba(255,210,74,.5)' }}><FileGlyph kind="folder" s={24} /></View>
                      <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{f.name}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{n.length + (n.length === 1 ? ' file' : ' files') + ' · ' + bytesText(n.reduce((s, r) => s + r.size, 0))}</Text></View>
                      <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
                    </View>
                  </Pressable>
                );
              }) : <View style={{ marginTop: 26, alignItems: 'center', paddingHorizontal: 20 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>No folders yet</Text><Text style={{ color: dim, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>Make a folder to group files, like Car, House or Work. A file stays one file, the folder only points to it.</Text></View>}
            </View>
          ) : (
            <View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <View style={{ flex: 1.3 }}><Btn label={filterOn(flt) ? 'Filter · On' : 'Filter & Sort'} onPress={() => setFsheet(true)} /></View>
                <View style={{ flex: 1 }}><Btn label={grid ? 'List view' : 'Grid view'} onPress={() => { hap(); setGrid(!grid); }} /></View>
                <View style={{ flex: 1 }}><Btn label={selMode ? 'Cancel' : 'Select'} onPress={() => { setSelMode(!selMode); setSel([]); }} /></View>
              </View>
              {view === 3 && bin.length ? <View style={{ marginTop: 10 }}><Btn danger label="Empty Recently deleted" onPress={() => forever(bin)} /></View> : null}

              {selMode ? (
                <View style={BOX}>
                  <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{sel.length + ' selected'}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <Btn flex label="Select all" onPress={() => setSel(shown.map((x) => x.r.id))} />
                    {view === 3 ? <Btn flex label="Restore" disabled={!sel.length} onPress={() => restore(selRecs)} /> : <Btn flex label="Favorite" disabled={!sel.length} onPress={() => { const all = selRecs.every((r) => r.fav); upd(sel, (r) => ({ ...r, fav: !all })); setSel([]); setSelMode(false); }} />}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                    {view !== 3 ? <Btn flex label="Move" disabled={!sel.length} onPress={() => setMove(sel)} /> : null}
                    <Btn flex danger label={view === 3 ? 'Delete for good' : 'Delete'} disabled={!sel.length} onPress={() => (view === 3 ? forever(selRecs) : trash(selRecs))} />
                  </View>
                </View>
              ) : null}

              {shown.length ? (grid
                ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>{shown.map((x) => <Tile key={x.r.id} r={x.r} />)}</View>
                : shown.map((x) => <Row key={x.r.id} r={x.r} hit={x.hit} />))
                : <View style={{ marginTop: 26, alignItems: 'center', paddingHorizontal: 20 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{empties[0]}</Text><Text style={{ color: dim, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>{empties[1]}</Text></View>}
            </View>
          )}
        </View>
      )}</Soft>

      {ed ? (
        <Sheet title={ed.id ? 'Edit file' : 'New text file'} onClose={closeEd}>
          <View style={BOX}>
            <Text style={LAB}>FILE NAME</Text>
            <Inp style={{ marginTop: 8 }} value={ed.name} onChangeText={(x: string) => setEd({ ...ed, name: x, bad: '' })} placeholder="e.g. Shopping list" maxLength={80} />
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Saved as .txt unless you type .md or .csv.</Text>
            <Text style={{ ...LAB, marginTop: 16 }}>TEXT</Text>
            <Inp style={{ marginTop: 8, minHeight: 260, textAlignVertical: 'top', paddingTop: 12 }} multiline value={ed.text} onChangeText={(x: string) => setEd({ ...ed, text: x, bad: '' })} placeholder="Start typing…" autoCapitalize="sentences" />
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>{ed.text.length + (ed.text.length === 1 ? ' character' : ' characters')}</Text>
            {ed.bad ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{ed.bad}</Text> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Btn flex label="Cancel" onPress={closeEd} />
            <Btn main flex label="Save" disabled={!!busy} onPress={saveEd} />
          </View>
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>The file is kept on this phone only. It is not synced or uploaded.</Text>
        </Sheet>
      ) : null}

      {menu ? (
        <Sheet title="Add to Files" onClose={onMenuClose}>
          <View style={BOX}>
            <Text style={LAB}>CHOOSE HOW</Text>
            <View style={{ gap: 10, marginTop: 10 }}>
              <Btn main label="Add files" onPress={() => { onMenuClose(); addPicked(); }} />
              <Btn label="New text file" onPress={() => { onMenuClose(); setEd({ id: 0, name: '', text: '', first: '', bad: '' }); }} />
              <Btn label="Scan pages" onPress={() => { onMenuClose(); get('scan'); }} />
              <Btn label="Scan from gallery" onPress={() => { onMenuClose(); fromGallery(); }} />
              <Btn label="New folder" onPress={() => { onMenuClose(); setSec('folders'); setFolder(0); setMsg(''); setFd({ id: 0, name: '' }); }} />
            </View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12 }}>A file you add here stays in Files. To save a paper with its number and expiry date, use Home.</Text>
          </View>
        </Sheet>
      ) : null}

      {/* Detail */}
      {cur ? <Detail r={cur} docs={docs} folders={folders} pg={pg} setPg={setPg} qk={qk}
        onClose={() => setOpen(0)} onOpenDoc={(id) => { setOpen(0); onOpenDoc(id); }}
        onRename={(n) => upd([cur.id], (x) => ({ ...x, name: n }))} onFav={() => { hap(); upd([cur.id], (x) => ({ ...x, fav: !x.fav })); }}
        onMove={() => setMove([cur.id])} onTrash={() => trash([cur])} onForever={() => forever([cur])} onRestore={() => restore([cur])}
        onCopy={async () => { setBusy('Making a copy…'); try { const c = ref.current; const e = cur.kind === 'scan' ? '' : extOf(cur.name); const nm = (e ? cur.name.slice(0, -(e.length + 1)) : cur.name) + ' copy' + (e ? '.' + e : ''); const rec = await copyFile(cur, c.next, nm); commit({ ...ref.current, files: [rec, ...ref.current.files], next: c.next + 1 }); setMsg('A separate copy was made: "' + nm + '".'); } catch (e) { setMsg('Could not make a copy.'); } setBusy(''); setOpen(0); }}
        onDownload={async () => { const s = await saveToPhone(cur); setMsg(s === 'ok' ? 'Saved in the folder you chose.' : s === 'share' ? '' : s === 'big' ? 'This file is over 40 MB. Use Share instead.' : s === 'fail' ? 'Could not save the file.' : ''); if (s === 'share' && !(await shareFile(cur))) setMsg('Sharing is not available here.'); }}
        onEdit={() => openEdit(cur)} onShare={async () => { if (cur.kind === 'scan') setAsk({ r: cur, name: cur.name }); else if (!(await shareFile(cur))) setMsg('Sharing works in the Android app.'); }}
        onOutside={async () => { if (!(await openOutside(cur))) setMsg('Opening with another app works in the Android app.'); }}
        onScan={get} onFromGallery={fromGallery} pgMove={pgMove} pgTurn={pgTurn} pgDel={pgDel} msg={msg} /> : null}

      {/* Move */}
      {move ? (
        <Sheet title="Move to folder" onClose={() => setMove(null)}>
          <View style={BOX}>
            <Text style={LAB}>CHOOSE A FOLDER</Text>
            <View style={{ gap: 8, marginTop: 10 }}>
              <Btn label="No folder (All Files only)" onPress={() => { upd(move, (r) => ({ ...r, folder: undefined })); setMove(null); setSel([]); setSelMode(false); }} />
              {folders.map((f) => <Btn key={f.id} label={f.name} onPress={() => { upd(move, (r) => ({ ...r, folder: f.id })); setMove(null); setSel([]); setSelMode(false); }} />)}
              <Btn main label="New folder" onPress={() => { setMsg(''); setFd({ id: 0, name: '' }); }} />
            </View>
          </View>
        </Sheet>
      ) : null}

      {/* Folder name */}
      {fd ? (
        <Sheet title={fd.id ? 'Rename folder' : 'New folder'} onClose={() => setFd(null)}>
          <View style={BOX}>
            <Text style={LAB}>FOLDER NAME</Text>
            <Inp style={{ marginTop: 8 }} value={fd.name} onChangeText={(x: string) => setFd({ ...fd, name: x })} placeholder="e.g. Car" maxLength={40} />
            {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{msg}</Text> : null}
          </View>
          <View style={{ marginTop: 14 }}><Btn main label={fd.id ? 'Save name' : 'Make folder'} onPress={saveFolder} /></View>
        </Sheet>
      ) : null}

      {/* Filter & sort */}
      {fsheet ? (
        <Sheet title="Filter & Sort" onClose={() => setFsheet(false)}>
          <View style={BOX}>
            <Text style={LAB}>TYPE</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Chip t="All types" on={!flt.kind} onPress={() => setFlt({ ...flt, kind: '' })} />
              {KINDS.map((k) => <Chip key={k.k} t={k.plural} on={flt.kind === k.k} onPress={() => setFlt({ ...flt, kind: k.k })} />)}
            </View>
            <Text style={{ ...LAB, marginTop: 18 }}>USED BY A PAPER</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <Chip t="Any" on={!flt.use} onPress={() => setFlt({ ...flt, use: '' })} />
              <Chip t="Used" on={flt.use === 'used'} onPress={() => setFlt({ ...flt, use: 'used' })} />
              <Chip t="Not used" on={flt.use === 'unused'} onPress={() => setFlt({ ...flt, use: 'unused' })} />
            </View>
            <Text style={{ ...LAB, marginTop: 18, marginBottom: 8 }}>SORT BY</Text>
            <EqPills tabs={['Date', 'Name', 'Size']} index={['date', 'name', 'size'].indexOf(by)} onChange={(i) => setBy((['date', 'name', 'size'] as SortBy[])[i])} colors={GRAD} fontSize={12.5} />
            <View style={{ marginTop: 10 }}><EqPills tabs={by === 'name' ? ['A to Z', 'Z to A'] : by === 'size' ? ['Smallest first', 'Biggest first'] : ['Oldest first', 'Newest first']} index={asc ? 0 : 1} onChange={(i) => setAsc(i === 0)} colors={GRAD} fontSize={12.5} /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Btn flex label="Clear" onPress={() => { setFlt(NO_FILTER); setBy('date'); setAsc(false); }} />
            <Btn main flex label="Done" onPress={() => setFsheet(false)} />
          </View>
        </Sheet>
      ) : null}

      {/* Duplicates */}
      {dups ? (
        <Sheet title="Copies of the same file" onClose={() => setDups(null)}>
          {!dups.length ? (
            <View style={{ marginTop: 10, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(94,231,181,.12)', alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(94,231,181,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>✓</Text></View>
              <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginTop: 10 }}>{dupN ? 'No copies found' : 'All done'}</Text>
              <Text style={{ color: dim, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 4 }}>{dupN ? 'Compared ' + dupN + (dupN === 1 ? ' file' : ' files') + ' by what is inside them. Every file is different, so there is nothing to remove.' : 'No more copies.'}</Text>
            </View>
          ) : null}
          {dups.length ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>These files are exactly the same inside. Keep the oldest one: the extra copies go to Recently Deleted, and any paper that used a copy points to the kept file.</Text> : null}
          {dups.map((g, i) => (
            <View key={i} style={BOX}>
              {g.map((r, j) => <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: j ? 10 : 0 }}><Badge r={r} w={36} h={46} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{r.name}</Text><Text numberOfLines={1} style={{ color: j ? dim : '#8fe9e2', fontSize: 11.5 }}>{(j ? 'Extra copy' : 'Kept') + ' · ' + bytesText(r.size) + ' · ' + dateText(r.at)}</Text></View></View>)}
              <View style={{ marginTop: 12 }}><Btn main label={'Remove ' + (g.length - 1 === 1 ? 'the extra copy' : g.length - 1 + ' extra copies')} onPress={() => dropExtra(g)} /></View>
            </View>
          ))}
        </Sheet>
      ) : null}

      {/* New scan */}
      {draft ? (
        <Sheet title="Save this scan" onClose={() => (busy ? null : setDraft(null))}>
          <View style={BOX}>
            <Text style={LAB}>NAME</Text>
            <Inp style={{ marginTop: 8 }} value={draft.title} onChangeText={(x: string) => setDraft({ ...draft, title: x })} placeholder="e.g. Graduation letter" maxLength={60} />
            <Text style={{ ...LAB, marginTop: 16 }}>{draft.uris.length + (draft.uris.length === 1 ? ' PAGE' : ' PAGES')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8 }}>{draft.uris.map((u, i) => <Thumb key={u + i} uri={u} w={72} h={96} n={i + 1} onPress={() => setLook(u)} />)}</ScrollView>
            <Text style={{ ...LAB, marginTop: 16, marginBottom: 8 }}>QUALITY</Text>
            <EqPills tabs={SCAN_Q.map((x) => x.n)} index={qi} onChange={(i) => setQk(SCAN_Q[i].k)} colors={GRAD} fontSize={12.5} />
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>{SCAN_Q[qi].note + '. The long side of each page is ' + SCAN_Q[qi].px + ' pixels.'}</Text>
            {big > 0 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 4 }}>{big <= SCAN_Q[qi].px ? 'Your photo is ' + big + ' pixels on its long side, already at or below this quality, so it stays as it is. Quality only shrinks bigger photos.' : 'Your photo is ' + big + ' pixels on its long side. It will be shrunk to ' + SCAN_Q[qi].px + '.'}</Text> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
            <Btn flex label="Cancel" disabled={!!busy} onPress={() => confirmDelete('these pages', () => { setDraft(null); }, { title: 'Discard these pages?', message: 'The scanned pages that are not saved will be removed.', yes: 'Discard' })} />
            <Btn main flex label="Save scan" disabled={!!busy} onPress={saveDraft} />
          </View>
        </Sheet>
      ) : null}

      {ask ? (
        <Sheet title="Check your pages" onClose={() => setAsk(null)}>
          <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{(ask.r.pages || []).length + ((ask.r.pages || []).length === 1 ? ' page' : ' pages') + ' will go into the PDF, in this order. Tap a page to look at it closely.'}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>{(ask.r.pages || []).map((u, i) => <Thumb key={u + i} uri={u} w={gw} h={Math.round(gw * 1.32)} n={i + 1} onPress={() => setLook(u)} />)}</View>
          <Text style={{ ...LAB, marginTop: 18, marginBottom: 8 }}>FILE NAME</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ flex: 1 }}><Inp value={ask.name} onChangeText={(x: string) => setAsk({ ...ask, name: x })} placeholder="e.g. Graduation letter" maxLength={60} /></View><Text style={{ color: dim, fontSize: 14, fontWeight: '700' }}>.pdf</Text></View>
          <View style={{ marginTop: 16 }}><Btn main label="Share PDF" onPress={() => { const x = ask; setAsk(null); doPdf(x.r, x.name); }} /></View>
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 17, marginTop: 10 }}>The PDF is made on your phone and shared by you. Nothing is uploaded.</Text>
        </Sheet>
      ) : null}

      {look ? (
        <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => setLook('')}>
          <Pressable onPress={() => setLook('')} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.94)', padding: 16, justifyContent: 'center' }}>
            <SafeImage source={{ uri: look }} style={{ width: '100%', height: '80%' }} resizeMode="contain" />
            <Text style={{ color: dim, fontSize: 12.5, textAlign: 'center', marginTop: 10 }}>Tap anywhere to close</Text>
          </Pressable>
        </Modal>
      ) : null}
      {busy ? (
        <Modal visible transparent animationType="fade" statusBarTranslucent>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
            {/^Making the PDF/.test(busy) ? <View style={{ width: '100%', maxWidth: 420 }}><LiveWork label={busy} inline /></View> : <View style={{ paddingVertical: 22, paddingHorizontal: 28, borderRadius: 22, backgroundColor: '#241338', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" size="large" /><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{busy}</Text></View>}
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

// ---- One file: preview and everything you can do with it ----
function Detail(p: {
  r: FileRec; docs: Doc[]; folders: { id: number; name: string }[]; pg: number; setPg: (n: number) => void; qk: ScanQ; msg: string;
  onClose: () => void; onOpenDoc: (id: number) => void; onRename: (n: string) => void; onFav: () => void; onMove: () => void; onTrash: () => void; onForever: () => void; onRestore: () => void;
  onEdit: () => void; onCopy: () => void; onDownload: () => void; onShare: () => void; onOutside: () => void; onScan: (how: 'scan' | 'gallery', addTo?: number) => void; onFromGallery: (addTo?: number) => void;
  pgMove: (r: FileRec, d: number) => void; pgTurn: (r: FileRec) => void; pgDel: (r: FileRec) => void;
}) {
  const { r } = p; const deleted = !!r.del; const how = viewHere(r);
  const keepExt = r.kind === 'scan' ? '' : extOf(r.name); const baseOf = (n: string) => (keepExt ? n.slice(0, -(keepExt.length + 1)) : n);
  const [nm, setNm] = useState(baseOf(r.name)); const [bad, setBad] = useState(''); const [content, setContent] = useState<Content | null>(null); const [readMsg, setReadMsg] = useState(''); const [reading, setReading] = useState(false); const [bigPic, setBigPic] = useState('');
  useEffect(() => { setNm(baseOf(r.name)); setContent(null); setReadMsg(''); }, [r.id, r.at]);
  const used = usedBy(r, p.docs); const pages = r.pages && r.pages.length ? r.pages : [r.uri]; const folder = p.folders.find((f) => f.id === r.folder);
  const save = () => { const n = cleanName(nm); if (!n) { setBad('Not valid. Type a name for the file.'); return; } setBad(''); p.onRename(n + (keepExt ? '.' + keepExt : '')); };
  const readHere = async () => { setReading(true); setReadMsg(''); const c = await readContent(r); setReading(false); if (c) setContent(c); else setReadMsg(Platform.OS === 'web' ? 'Reading files here works in the Android app.' : 'This file could not be read here. Use "Open with another app".'); };
  return (
    <Sheet title={r.name} onClose={p.onClose}>
      {how === 'image' ? (
        <View style={BOX}>
          <View style={{ alignItems: 'center' }}><Thumb uri={pages[Math.min(p.pg, pages.length - 1)]} w={230} h={310} n={pages.length > 1 ? Math.min(p.pg, pages.length - 1) + 1 : undefined} onPress={() => setBigPic(pages[Math.min(p.pg, pages.length - 1)])} /></View>
          <Text style={{ color: dim, fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>Tap the picture to see it big</Text>
          {pages.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }}>{pages.map((u, i) => <Thumb key={u + i} uri={u} w={54} h={72} n={i + 1} on={i === p.pg} onPress={() => p.setPg(i)} />)}</ScrollView> : null}
        </View>
      ) : (
        <View style={{ ...BOX, alignItems: 'center' }}>
          <Badge r={r} w={96} h={120} />
          <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 10 }}>{kindMeta(r.kind).n + ' file'}</Text>
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 4, textAlign: 'center' }}>{how ? 'You can read it here, or open it with another app.' : r.kind === 'pdf' ? 'PDF files open with another app on your phone (your PDF viewer). Use AI Studio > PDF Tools to change them.' : 'This kind of file opens with another app on your phone.'}</Text>
        </View>
      )}
      {!deleted ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          {how && how !== 'image' ? <Btn main flex label={reading ? 'Reading…' : content ? 'Read again' : 'Read here'} disabled={reading} onPress={readHere} /> : null}
          <Btn main={!how || how === 'image'} flex label="Open with another app" onPress={p.onOutside} />
        </View>
      ) : null}
      {!deleted && canEdit(r) ? <View style={{ marginTop: 10 }}><Btn label="Edit this file" onPress={p.onEdit} /></View> : null}
      {readMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{readMsg}</Text> : null}
      {content ? (
        <View style={BOX}>
          {content.kind === 'text'
            ? <ScrollView nestedScrollEnabled style={{ maxHeight: 340 }}><Text selectable style={{ color: W, fontSize: 13, lineHeight: 19 }}>{content.text}</Text></ScrollView>
            : content.sheets.map((s, i) => (
              <View key={i} style={{ marginTop: i ? 14 : 0 }}>
                <Text style={LAB}>{s.name.toUpperCase()}</Text>
                <ScrollView horizontal nestedScrollEnabled style={{ marginTop: 8 }}><ScrollView nestedScrollEnabled style={{ maxHeight: 300 }}><View>
                  {s.rows.slice(0, 100).map((row, ri) => <View key={ri} style={{ flexDirection: 'row' }}>{row.slice(0, 12).map((c, ci) => <View key={ci} style={{ width: 112, padding: 6, borderWidth: 0.5, borderColor: 'rgba(255,255,255,.2)', backgroundColor: ri === 0 ? 'rgba(255,255,255,.1)' : 'transparent' }}><Text numberOfLines={2} style={{ color: W, fontSize: 11.5, fontWeight: ri === 0 ? '800' : '500' }}>{c}</Text></View>)}</View>)}
                </View></ScrollView></ScrollView>
                {s.rows.length > 100 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Showing the first 100 rows.</Text> : null}
              </View>
            ))}
        </View>
      ) : null}

      {/* Info */}
      <View style={BOX}>
        <Text style={LAB}>ABOUT THIS FILE</Text>
        <Text style={{ color: W, fontSize: 13, lineHeight: 21, marginTop: 8 }}>{'Type: ' + kindMeta(r.kind).n + '\nSize: ' + bytesText(r.size) + '\nAdded: ' + dateText(r.at) + (folder ? '\nFolder: ' + folder.name : '') + (deleted ? '\nWill be removed in ' + daysLeftIn(r) + ' days' : '')}</Text>
        {used.length ? (
          <View style={{ marginTop: 8 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800' }}>{'Used by ' + (used.length === 1 ? 'this paper' : 'these papers') + ':'}</Text>
            {used.map((d) => <Pressable key={d.id} onPress={() => p.onOpenDoc(d.id)} accessibilityLabel={'Open ' + d.title}><Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 4, textDecorationLine: 'underline' }}>{d.title}</Text></Pressable>)}
          </View>
        ) : <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>No paper uses this file. AI Studio can still use it.</Text>}
      </View>

      {!deleted ? (
        <>
          <View style={BOX}>
            <Text style={LAB}>NAME</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <View style={{ flex: 1 }}><Inp value={nm} onChangeText={(x: string) => { setNm(x); setBad(''); }} placeholder="File name" maxLength={80} /></View>
              {keepExt ? <Text style={{ color: dim, fontSize: 14, fontWeight: '700' }}>{'.' + keepExt}</Text> : null}
            </View>
            {bad ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 6 }}>{bad}</Text> : null}
            <View style={{ marginTop: 10 }}><Btn label="Save name" disabled={nm.trim() === baseOf(r.name)} onPress={save} /></View>
          </View>

          {r.kind === 'scan' ? (
            <View style={BOX}>
              <Text style={LAB}>{pages.length + (pages.length === 1 ? ' PAGE' : ' PAGES')}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Btn flex label="Earlier" disabled={p.pg < 1} onPress={() => p.pgMove(r, -1)} />
                <Btn flex label="Later" disabled={p.pg >= pages.length - 1} onPress={() => p.pgMove(r, 1)} />
                <Btn flex label="Turn" disabled={Platform.OS === 'web'} onPress={() => p.pgTurn(r)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <Btn flex label="Add by scan" onPress={() => p.onScan('scan', r.id)} />
                <Btn flex label="Add from gallery" onPress={() => p.onFromGallery(r.id)} />
              </View>
              <View style={{ marginTop: 8 }}><Btn danger label="Delete this page" onPress={() => p.pgDel(r)} /></View>
            </View>
          ) : null}

          <View style={BOX}>
            <Text style={LAB}>MANAGE</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Btn flex label={r.fav ? 'Remove favorite' : 'Add to favorites'} onPress={p.onFav} />
              <Btn flex label="Move to folder" onPress={p.onMove} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <Btn flex label={r.kind === 'scan' ? 'Make PDF and share' : 'Share'} onPress={p.onShare} />
              {r.kind !== 'scan' ? <Btn flex label="Download" onPress={p.onDownload} /> : null}
            </View>
            <View style={{ marginTop: 8 }}><Btn label="Make a separate copy" onPress={p.onCopy} /></View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{'Download saves a copy in a folder you choose on your phone' + (Platform.OS === 'android' ? '.' : ' (here it opens the share list).') + ' A separate copy is a second file that takes more space.'}</Text>
            {p.msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{p.msg}</Text> : null}
          </View>
          <View style={{ marginTop: 12 }}><Btn danger label="Delete this file" onPress={p.onTrash} /></View>
        </>
      ) : (
        <View style={{ marginTop: 12, gap: 10 }}>
          <Btn main label="Restore this file" onPress={p.onRestore} />
          <Btn danger label="Delete for good" onPress={p.onForever} />
        </View>
      )}
      {bigPic ? (
        <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => setBigPic('')}>
          <Pressable onPress={() => setBigPic('')} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.94)', padding: 16, justifyContent: 'center' }}>
            <SafeImage source={{ uri: bigPic }} style={{ width: '100%', height: '80%' }} resizeMode="contain" />
            <Text style={{ color: dim, fontSize: 12.5, textAlign: 'center', marginTop: 10 }}>Tap anywhere to close</Text>
          </Pressable>
        </Modal>
      ) : null}
    </Sheet>
  );
}
