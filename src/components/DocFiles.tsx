import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PlainWork } from './LiveWork';
import { SafeImage } from './SafeImage';
import { View, Modal, ScrollView, ActivityIndicator, Platform, Alert, BackHandler, useWindowDimensions } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { SearchField } from './Shine';
import { Inp, W } from './Ui';
import { EqPills } from './TabSlide';
import { exportPdf } from './DocShare';
import { Btn, Soft, Sheet, ActionSheet, CardPop, type PopAction, Thumb, BOX, LAB, dim, ScanIcon, FileGlyph, RoundBtn, ActionBar } from './FilesUi';
import { useStored } from '../lib/store';
import { confirmDelete, showAlert } from '../lib/dialog';
import { scanPages, pickPages, keepScan, dropScanFiles, picSize, SCAN_Q, type ScanQ } from '../lib/photo';
import type { Doc } from '../lib/documents';
import { CATS } from '../lib/collection';
import { makeZip, makeBackupZip, entryGroup, MAX_BACKUP_MB, readZipList, extractZip, MAX_ZIP_MB, MAX_OPEN_MB, type ZipEntry } from '../lib/filesZip';
import * as Haptics from '../lib/haptics';
import { askPaper, isOpen, usePaperLock, canLockPaper, markOpen, allowLockingPaper } from '../lib/paperLock';
import {
  EMPTY_FILES, KINDS, kindMeta, extOf, cleanName, cleanFolder, dateText, bytesText, live, trashed, daysLeftIn, usedBy, repoint, syncLibrary, expired,
  arrange, search, usage, NO_FILTER, filterOn, pickFiles, keepFile, copyFile, removeFromPhone, md5Of, findDuplicates, phoneSpace, saveToPhone, shareFile, shareFileWhy, openOutside,
  getTrashDays, moduleItems, usedByMods, MODS, modMeta, type ModItem, readContent, wordsOfFile, viewHere, sizeOf, canEdit, textName, readPlain, writeText, newTextFile, MAX_TEXT, MAX_FILE_MB, type FileRec, type FileStore, type FileFilter, type SortBy, type Content, type ScanLike,
  setTrashDays,
} from '../lib/files';

type Props = { jump: string; onJumpDone: () => void; menu: boolean; onMenuClose: () => void; docs: Doc[]; setDocs: (d: Doc[]) => void; otx: Record<string, string>; onOpenDoc: (id: number) => void; home?: number; onSection?: (sec: string) => void; onDeep?: (deep: boolean) => void; onExit?: () => void; onSettings?: () => void; onAdd?: () => void };
const GRAD: [string, string] = ['#7c9cff', '#b794ff'];
const hap = (heavy?: boolean) => Haptics.impactAsync(heavy ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/** A solid coloured tile with a white line glyph, like the icons of other file apps. */
function GTile({ c, g, s }: { c: string; g: string; s: number }) {
  return <View style={{ width: s, height: s, borderRadius: Math.round(s * 0.3), alignItems: 'center', justifyContent: 'center', backgroundColor: c }}><FileGlyph kind={g} s={Math.round(s * 0.6)} /></View>;
}
/** A calm tile for modules: a thin line icon on glass, one accent colour, no filled colour block. */
function QTile({ g, s }: { g: string; s: number }) {
  return <View style={{ width: s, height: s, borderRadius: Math.round(s * 0.32), alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', backgroundColor: 'rgba(143,233,226,.1)' }}><FileGlyph kind={g} s={Math.round(s * 0.55)} color="#8fe9e2" /></View>;
}
function SeeAll({ t, onPress }: { t: string; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityLabel={t}><View style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', backgroundColor: 'rgba(143,233,226,.1)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{t}</Text></View></Pressable>;
}
const fileKey = (id: number) => -1000 - id; // lock key of a file locked on its own (paper locks use the paper's own id)
const HID_ID = -7; // one session key for the Hidden section; the phone check unlocks it until you leave the app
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

export function DocFiles({ jump, onJumpDone, menu, onMenuClose, docs, setDocs, otx, onOpenDoc, home, onSection, onDeep, onExit, onSettings, onAdd }: Props) {
  const { width: sw } = useWindowDimensions(); const gw = Math.floor((sw - 36 - 20) / 3);
  const [store, setStore, loaded] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const [old, , oldLoaded] = useStored<{ scans: ScanLike[]; next: number }>('ml_scans', { scans: [], next: 1 });
  const [words, setWords, wLoaded] = useStored<Record<string, string>>('ml_filetext', {});
  const [qk, setQk] = useStored<ScanQ>('ml_scan_q', 'hd');
  const [grid, setGrid] = useStored<boolean>('ml_files_grid', false);
  // Read-only views of the other modules that keep pictures. Files never writes to these stores.
  const [mRec] = useStored<any>('ml_record', { data: {} }); const [mCol] = useStored<any>('ml_collection', {}); const [mAcc] = useStored<any>('ml_accounts', {}); const [mSub] = useStored<any>('ml_subs', {}); const [mWat] = useStored<any>('ml_watch', {});
  const modItems: ModItem[] = useMemo(() => moduleItems({ record: mRec, collection: mCol, accounts: mAcc, subs: mSub, watch: mWat }), [mRec, mCol, mAcc, mSub, mWat]);
  const modKey = modItems.map((m) => m.mod + m.uri).join('#');
  const modOf = (r: FileRec) => usedByMods(r, modItems);
  const [recentSet] = useStored<{ on: boolean }>('ml_files_recent', { on: true }); const recentOn = !recentSet || recentSet.on !== false;
  const [fset] = useStored<{ trash: number; hid?: boolean }>('ml_files_set', { trash: 30 }); setTrashDays(fset && fset.trash ? fset.trash : 30);
  usePaperLock();
  { const m = new Map<string, number[]>(); docs.forEach((d) => { if (d.lock) [d.photo, ...(d.photos || [])].forEach((u) => { if (u) m.set(u, (m.get(u) || []).concat(d.id)); }); }); LOCKED = m; }
  const ref = useRef<FileStore>(store); ref.current = (store && store.files ? store : EMPTY_FILES);
  ref.current.files.forEach((f) => { if (f.lock && !f.del) LOCKED.set(f.uri, (LOCKED.get(f.uri) || []).concat(fileKey(f.id))); });
  const wref = useRef<Record<string, string>>(words || {}); wref.current = words || {};
  const commit = (n: FileStore) => { ref.current = n; setStore(n); };
  const files = ref.current.files; const folders = ref.current.folders || [];

  const [sec, setSec] = useState(''); const [folder, setFolder] = useState(0); const [tileW, setTileW] = useState(0);
  const [q, setQ] = useState(''); const [by, setBy] = useState<SortBy>('date'); const [asc, setAsc] = useState(false); const [flt, setFlt] = useState<FileFilter>(NO_FILTER); const [fsheet, setFsheet] = useState(false); const [sOpen, setSOpen] = useState(false);
  const [selMode, setSelMode] = useState(false); const [sel, setSel] = useState<number[]>([]);
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(''); const [open, setOpen] = useState(0);
  const [move, setMove] = useState<number[] | null>(null); const [fd, setFd] = useState<{ id: number; name: string } | null>(null);
  const [dups, setDups] = useState<FileRec[][] | null>(null); const [dupN, setDupN] = useState(0); const [free, setFree] = useState<{ free: number; total: number } | null>(null);
  const [indexing, setIndexing] = useState(0); const [pop, setPop] = useState(0); const [msub, setMsub] = useState(''); const [zp, setZp] = useState<{ recs: FileRec[]; name: string; left: number } | null>(null); const [ex, setEx] = useState<{ uri: string; name: string; size: number; entries: ZipEntry[]; folder: string; keep: boolean } | null>(null); const [bk, setBk] = useState<{ recs: FileRec[]; left: number; groups: { n: string; c: number }[]; size: number } | null>(null); const stopBk = useRef(false); const [rn, setRn] = useState<{ id: number; name: string; ext: string; bad: string } | null>(null);
  const [ed, setEd] = useState<{ id: number; name: string; text: string; first: string; bad: string } | null>(null);

  // ---- Keep the library in step with the papers: every picture a paper keeps is listed once, never copied ----
  const docKey = docs.map((d) => [d.photo, ...(d.photos || [])].join('|')).join('#');
  useEffect(() => {
    if (!loaded || !oldLoaded) return; let off = false;
    (async () => {
      const r = await syncLibrary(ref.current, docs, (old && old.scans) || [], modItems);
      if (off) return; let n = r.store; let ch = r.changed;
      const ex = expired(n, docs, Date.now(), modItems);
      if (ex.length) { for (const f of ex) await removeFromPhone(f); n = { ...n, files: n.files.filter((f) => !ex.includes(f)) }; ch = true; }
      if (ch && !off) commit(n);
    })();
    return () => { off = true; };
  }, [loaded, oldLoaded, docKey, modKey]);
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
    if (jump === 'recent') { setQ(''); setBy('date'); setAsc(false); go('all'); } else if (jump === 'big') { setBy('size'); setAsc(false); go('all'); } else if (jump === 'bin') go('bin'); else if (jump === 'dups') { go(''); scanDups(); }
    onJumpDone();
  }, [jump, loaded]);
  const upd = (ids: number[], f: (r: FileRec) => FileRec) => commit({ ...ref.current, files: ref.current.files.map((r) => (ids.includes(r.id) ? f(r) : r)) });
  const docText = (r: FileRec) => usedBy(r, docs).filter((d) => !d.lock).map((d) => (otx && otx[String(d.id)]) || '').join(' ');

  // ---- What is shown ----
  const lib = live(ref.current).filter((r) => !r.hid); const bin = trashed(ref.current);
  const hiddenAll = live(ref.current).filter((r) => r.hid); const hidOpen = isOpen(HID_ID);
  const modSec = sec.startsWith('m:') ? sec.slice(2) : '';
  const subName = (k: string, sub: string) => (k === 'collection' ? ((CATS as any)[sub] || { title: sub || 'Other' }).title : sub || 'Other');
  const base0 = sec === 'hidden' ? (hidOpen ? hiddenAll : []) : sec === 'locked' ? lib.filter((r) => LOCKED.has(r.uri)) : sec === 'g:doc' ? lib.filter((r) => ['word', 'sheet', 'slide', 'text'].includes(r.kind)) : sec.startsWith('m:') ? lib.filter((r) => (sec.slice(2) === 'docs' ? r.mod === 'docs' || (r.src === 'doc' && !r.mod) : r.mod === sec.slice(2))) : sec.startsWith('k:') ? lib.filter((r) => r.kind === sec.slice(2)) : view === 3 ? bin : view === 2 ? lib.filter((r) => r.fav) : sec === 'folders' ? (folder ? lib.filter((r) => r.folder === folder) : []) : lib;
  const base = msub && modSec ? base0.filter((r) => modOf(r).some((i) => i.mod === modSec && (i.sub || '') === msub)) : base0;
  const subs = useMemo(() => { if (!modSec || (modSec !== 'vehicle' && modSec !== 'collection')) return [] as { k: string; n: string; c: number }[]; const g: Record<string, number> = {}; base0.forEach((r) => { const ks = new Set(modOf(r).filter((i) => i.mod === modSec).map((i) => i.sub || '')); ks.forEach((k) => { g[k] = (g[k] || 0) + 1; }); }); const ks = Object.keys(g); return ks.length > 1 ? ks.sort().map((k) => ({ k, n: subName(modSec, k), c: g[k] })) : []; }, [sec, store, modKey]);
  const shown = useMemo(() => search(arrange(base, by, asc, flt, docs), q, (() => { const w = { ...(words || {}) }; base.forEach((r) => { if (LOCKED.has(r.uri)) delete w[String(r.id)]; }); return w; })(), docText), [store, sec, msub, modKey, view, folder, by, asc, flt, q, words, docKey]);
  const curFolder = folders.find((f) => f.id === folder) || null;
  const inFolders = view === 1 && !folder;
  const title = searching && !sec ? 'Search results' : sec === 'locked' ? 'Locked' : sec === 'hidden' ? 'Hidden' : sec === 'g:doc' ? 'Documents' : sec === 'all' ? 'All files' : sec === 'fav' ? 'Favorites' : sec === 'bin' ? 'Recently deleted' : sec === 'folders' ? (curFolder ? curFolder.name : 'Folders') : sec.startsWith('m:') ? (msub ? subName(modSec, msub) : (modMeta(sec.slice(2)) || { n: 'Module' }).n) : sec.startsWith('k:') ? kindMeta(sec.slice(2) as any).plural : 'Files';
  const go = (s: string) => { setMsub(''); setSec(s); setFolder(0); setSelMode(false); setSel([]); };
  /** Hidden files open with the phone's own fingerprint, face or PIN. A phone with no lock set opens them straight away, since there is nothing to ask. */
  const openHidden = async () => {
    hap(); if (isOpen(HID_ID)) { go('hidden'); return; }
    if (!(await canLockPaper())) { markOpen(HID_ID); go('hidden'); return; }
    if (await askPaper(HID_ID, 'Open hidden files')) go('hidden'); else setMsg('Hidden files stay hidden until you confirm it is you.');
  };
  // Tapping the Files tab again, while inside a section, goes straight back to the Files home.
  const homeSeen = useRef(home || 0);
  useEffect(() => { if ((home || 0) === homeSeen.current) return; homeSeen.current = home || 0; setQ(''); go(''); }, [home]);
  useEffect(() => { if (onSection) onSection(sec); }, [sec]);
  useEffect(() => { if (onDeep) onDeep(!!sec || searching); }, [sec, searching]);
  const back = () => { if (msub) { setMsub(''); return; } if (sec === 'folders' && folder) { setFolder(0); return; } if (searching && !sec) { setQ(''); return; } go(''); };
  // The phone's back button steps out of a section first, and only then leaves Files.
  const backRef = useRef(back); backRef.current = back; const deep = !!sec || searching;
  useEffect(() => { if (!deep) return; const h = BackHandler.addEventListener('hardwareBackPress', () => { backRef.current(); return true; }); return () => h.remove(); }, [deep]);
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
    const inUse = (r: FileRec) => usedBy(r, docs).length + modOf(r).length > 0;
    const used = rs.filter(inUse); const ok = rs.filter((r) => !inUse(r));
    const users = (r: FileRec) => usedBy(r, docs).map((d) => d.title).concat(modOf(r).map((m) => m.title + ' in ' + (modMeta(m.mod) || { n: 'a module' }).n));
    const why = (r: FileRec) => '"' + r.name + '" is used by ' + users(r).map((t) => '"' + t + '"').join(', ');
    if (!ok.length) { showAlert('This file is in use', why(used[0]) + (used.length > 1 ? ' (and ' + (used.length - 1) + ' more files are in use too)' : '') + '. Change or remove the picture there first, then delete the file here.'); return; }
    const note = used.length ? '\n\n' + used.length + (used.length === 1 ? ' file stays because it is in use: ' : ' files stay because they are in use: ') + used.slice(0, 3).map((r) => r.name + ' (' + users(r).join(', ') + ')').join('; ') + (used.length > 3 ? '…' : '') : '';
    confirmDelete('', () => { hap(true); upd(ok.map((r) => r.id), (r) => ({ ...r, del: Date.now() })); setSel([]); setSelMode(false); setOpen(0); }, { title: ok.length === 1 ? 'Delete this file?' : 'Delete ' + ok.length + ' files?', message: 'It goes to Recently Deleted for ' + getTrashDays() + ' days, then it is removed from this phone. You can restore it before then.' + note });
  };
  const forever = (rs: FileRec[]) => confirmDelete('', async () => {
    hap(true); for (const r of rs) await removeFromPhone(r);
    const ids = rs.map((r) => r.id); commit({ ...ref.current, files: ref.current.files.filter((f) => !ids.includes(f.id)) });
    const w = { ...wref.current }; ids.forEach((i) => { delete w[String(i)]; }); wref.current = w; setWords(w); setSel([]); setSelMode(false); setOpen(0);
  }, { title: rs.length === 1 ? 'Delete this file permanently?' : 'Delete ' + rs.length + ' files permanently?', message: rs.length === 1 ? 'It will be removed from this phone and cannot be recovered.' : 'They will be removed from this phone and cannot be recovered.', yes: 'Delete' });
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
    const mk = g.find((x) => modOf(x).length) || g[0]; const keep = mk; const rest = g.filter((x) => x !== keep && !modOf(x).length); let nd = docs;
    if (!rest.length) { setDups((d) => (d ? d.filter((x) => x !== g) : d)); return; }
    rest.forEach((r) => { nd = repoint(nd, r.uri, keep.uri); });
    if (nd !== docs) setDocs(nd);
    const ids = rest.map((r) => r.id); upd(ids, (r) => ({ ...r, del: Date.now() }));
    setDups((d) => (d ? d.filter((x) => x !== g) : d));
    setMsg(rest.length + (rest.length === 1 ? ' copy' : ' copies') + ' moved to Recently Deleted. Papers that used it now use "' + keep.name + '".');
  };

  const toggle = (id: number) => { hap(); setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); };
  const askLocks = async (r: FileRec): Promise<boolean> => { for (const id of lockedIds(r)) { const d = docs.find((x) => x.id === id); if (!(await askPaper(id, 'Open ' + (id <= -1000 ? 'this file' : d ? d.title : 'this paper')))) return false; } return true; };
  const lockOne = async (r: FileRec) => { setPop(0); const a = await allowLockingPaper(); if (a === 'nolock') { setMsg('Set a PIN, fingerprint or face on your phone first. A locked file opens with it.'); return; } if (a !== 'ok') return; hap(); upd([r.id], (x) => ({ ...x, lock: true })); setMsg('The file is locked. It opens with your phone\'s fingerprint, face or PIN.'); };
  const unlockOne = async (r: FileRec) => { setPop(0); if (!(await askLocks(r))) return; hap(); upd([r.id], (x) => ({ ...x, lock: false })); LOCKED.delete(r.uri); setMsg('The file is unlocked.'); };
  const tap = async (r: FileRec) => { if (selMode) { toggle(r.id); return; } if (!(await askLocks(r))) return; setPg(0); setOpen(r.id); };
  // Holding a file down opens its menu. Choosing "Select more files" there starts selecting, like the old hold.
  const hold = (r: FileRec) => { if (!selMode) { hap(true); setPop(r.id); } };
  const copyOne = async (cur: FileRec) => { setPop(0); setBusy('Making a copy…'); try { const c = ref.current; const e = cur.kind === 'scan' ? '' : extOf(cur.name); const nm = (e ? cur.name.slice(0, -(e.length + 1)) : cur.name) + ' copy' + (e ? '.' + e : ''); const rec = await copyFile(cur, c.next, nm); commit({ ...ref.current, files: [rec, ...ref.current.files], next: c.next + 1 }); setMsg('A separate copy was made: "' + nm + '".'); } catch (e) { setMsg('Could not make a copy.'); } setBusy(''); };
  const saveOne = async (cur: FileRec) => { setPop(0); const s = await saveToPhone(cur); setMsg(s === 'ok' ? 'Saved in the folder you chose.' : s === 'share' ? '' : s === 'big' ? 'This file is over 40 MB. Use Share instead.' : s === 'fail' ? 'Could not save the file.' : ''); if (s === 'share' && !(await shareFile(cur))) setMsg('Sharing is not available here.'); };
  const outsideOne = async (cur: FileRec) => { setPop(0); if (!(await openOutside(cur))) setMsg('Opening with another app works in the Android app.'); };
  // ---- ZIP: make one from files, or open one into a new folder ----
  const zipErr = (e: any) => (e && e.message === 'web' ? 'ZIP files work in the Android app.' : e && e.message === 'big' ? 'These files are over ' + MAX_ZIP_MB + ' MB together. Choose fewer files.' : e && e.message === 'none' ? 'There is nothing to put in a ZIP.' : 'Could not make the ZIP. Please try again.');
  const startZip = (recs: FileRec[], name: string) => {
    setPop(0); setMsg(''); const ok = recs.filter((r) => !lockedIds(r).length && !r.del); const left = recs.length - ok.length;
    if (!ok.length) { setMsg('Files of locked papers cannot be put in a ZIP. Unlock the paper first.'); return; }
    setZp({ recs: ok, name: cleanName(name).replace(/\.zip$/i, '') || 'Files ' + dateText(Date.now()), left });
  };
  const doZip = async (how: 'save' | 'share') => {
    if (!zp) return; const z = zp; setBusy('Making the ZIP…');
    try {
      const m = await makeZip(z.recs, z.name, (n, of) => setBusy('Making the ZIP… ' + n + ' of ' + of));
      const rec: FileRec = { id: -1, name: m.name, kind: 'zip', mime: 'application/zip', uri: m.uri, size: m.size, at: Date.now(), src: 'upload' };
      setBusy(''); setZp(null); setSel([]); setSelMode(false);
      if (how === 'save') { const r = await saveToPhone(rec); setMsg(r === 'ok' ? 'The ZIP "' + m.name + '" (' + m.count + (m.count === 1 ? ' file' : ' files') + ') was saved in the folder you chose.' : r === 'big' ? 'The ZIP is over 40 MB. Use Share to send it or save it from there.' : r === 'fail' ? 'Could not save the ZIP.' : r === 'share' ? '' : ''); if (r === 'share' && !(await shareFile(rec))) setMsg('Sharing is not available here.'); if (r === 'big') await shareFile(rec); }
      else { await new Promise((ok) => setTimeout(ok, 450)); const why = await shareFileWhy(rec); if (why) setMsg(why); }
      setTimeout(() => { removeFromPhone(rec); }, 180000);
    } catch (e: any) { setBusy(''); setMsg(zipErr(e)); }
  };
  const openZip = async (u: { uri: string; name: string; size: number }) => {
    setPop(0); setMsg(''); setBusy('Reading the ZIP…');
    try {
      const entries = await readZipList(u.uri, u.size); setBusy('');
      if (!entries.length) { setMsg('This ZIP is empty.'); return; }
      const base = cleanFolder(u.name.replace(/\.zip$/i, '')) || 'ZIP files'; let nm = base; let i = 2; while (folders.some((f) => f.name.toLowerCase() === nm.toLowerCase())) nm = cleanFolder(base + ' ' + i++);
      setEx({ ...u, entries, folder: nm, keep: entries.some((e) => e.safe && entryGroup(e.name)) });
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'big' ? 'This ZIP is over ' + MAX_OPEN_MB + ' MB, so it cannot be opened here.' : e && e.message === 'web' ? 'Opening a ZIP works in the Android app.' : 'This ZIP could not be read. It may be locked with a password or damaged.'); }
  };
  const doExtract = async () => {
    if (!ex) return; const z = ex; const fname = cleanFolder(z.folder);
    const hasGroups = z.keep && z.entries.some((e) => e.safe && entryGroup(e.name));
    if (!hasGroups && !fname) { setEx({ ...z, folder: '' }); return; }
    if (!hasGroups && folders.some((f) => f.name.toLowerCase() === fname.toLowerCase())) { setMsg('A folder with this name already exists. Choose another name.'); return; }
    setBusy('Taking out the files…');
    try {
      const r = await extractZip(z.uri, (n, of) => setBusy('Taking out file ' + n + ' of ' + of + '…'), !!hasGroups);
      if (!r.taken.length) { setBusy(''); setEx(null); setMsg('Nothing could be taken out of this ZIP.' + (r.skipped ? ' ' + r.skipped + ' skipped.' : '')); return; }
      const c = ref.current; let nf = c.nextF; let next = c.next; const made: { id: number; name: string; at: number }[] = []; const idOf: Record<string, number> = {};
      const taken = new Set((c.folders || []).map((f) => f.name.toLowerCase()));
      const folderFor = (g: string) => {
        if (idOf[g] !== undefined) return idOf[g];
        let nm = cleanFolder(g || fname) || 'ZIP files'; const base = nm; let i = 2; while (taken.has(nm.toLowerCase())) nm = cleanFolder(base + ' ' + i++);
        taken.add(nm.toLowerCase()); const id = nf++; made.push({ id, name: nm, at: Date.now() }); idOf[g] = id; return id;
      };
      const add: FileRec[] = r.taken.map((t) => ({ id: next++, name: t.name, kind: t.kind, mime: t.mime, uri: t.uri, size: t.size, at: Date.now(), src: 'upload', folder: folderFor(hasGroups ? t.group || '' : '') }));
      commit({ ...c, folders: [...c.folders, ...made], nextF: nf, files: add.concat(c.files), next });
      setBusy(''); setEx(null);
      if (made.length === 1) { setSec('folders'); setFolder(made[0].id); }
      setMsg(r.taken.length + (r.taken.length === 1 ? ' file was' : ' files were') + ' put in ' + (made.length === 1 ? 'the folder "' + made[0].name + '"' : made.length + ' new folders') + '.' + (r.skipped ? ' ' + r.skipped + ' skipped because their names were not safe or they were too big.' : ''));
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'big' ? 'This ZIP has too many or too large files to open here.' : 'This ZIP could not be opened. It may be locked with a password or damaged.'); }
  };
  // ---- Back up everything ----
  const bkGroup = (r: FileRec) => (r.mod ? (modMeta(r.mod) || { n: 'Files' }).n : r.folder ? (folders.find((f) => f.id === r.folder) || { name: 'Files' }).name : r.src === 'doc' ? 'My Documents' : r.kind === 'scan' ? 'Scans' : 'Files');
  const startBackup = () => {
    setPop(0); setMsg(''); const all = live(ref.current); const recs = all.filter((r) => !lockedIds(r).length); const left = all.length - recs.length;
    if (!recs.length) { setMsg('There are no files to back up yet.'); return; }
    const g: Record<string, number> = {}; recs.forEach((r) => { const k = bkGroup(r); g[k] = (g[k] || 0) + 1; });
    setBk({ recs, left, groups: Object.keys(g).sort().map((n) => ({ n, c: g[n] })), size: recs.reduce((a, r) => a + r.size, 0) });
  };
  const doBackup = async (how: 'save' | 'share') => {
    if (!bk || busy) return; stopBk.current = false; setMsg(''); const z = bk;
    try {
      const m = await makeBackupZip(z.recs, bkGroup, 'My Life backup ' + dateText(Date.now()), (n, of) => setBusy('Packing file ' + n + ' of ' + of + '…'), () => stopBk.current);
      const rec: FileRec = { id: -1, name: m.name, kind: 'zip', mime: 'application/zip', uri: m.uri, size: m.size, at: Date.now(), src: 'upload' };
      setBusy(''); setBk(null);
      if (how === 'save') { const r = await saveToPhone(rec); setMsg(r === 'ok' ? 'The backup "' + m.name + '" (' + m.count + ' files) was saved in the folder you chose.' : r === 'big' ? 'The backup is over 40 MB. Use Share to send it or save it from there.' : r === 'fail' ? 'Could not save the backup.' : ''); if (r === 'big' || r === 'share') { if (!(await shareFile(rec))) setMsg('Sharing is not available here.'); } }
      else { await new Promise((ok) => setTimeout(ok, 450)); const why = await shareFileWhy(rec); if (why) setMsg(why); }
      setTimeout(() => { removeFromPhone(rec); }, 180000);
    } catch (e: any) { setBusy(''); if (e && e.message === 'cancel') { setMsg('The backup was cancelled. Nothing was saved.'); return; } setMsg(e && e.message === 'big' ? 'Everything together is over ' + MAX_BACKUP_MB + ' MB. Zip one module or folder at a time instead.' : e && e.message === 'web' ? 'Backups work in the Android app.' : e && e.message === 'none' ? 'The pictures could not be read from the phone.' : 'Could not make the backup. Please try again.'); }
  };
  const openZipFromPhone = async () => {
    setMsg(''); try { const ps = await pickFiles(); const p = ps.find((x) => extOf(x.name) === 'zip'); if (!ps.length) return; if (!p) { setMsg('Choose a .zip file.'); return; } await openZip({ uri: p.uri, name: p.name, size: p.size }); } catch (e) { setMsg('Could not open the file picker.'); }
  };
  const startSelect = (r: FileRec) => { setPop(0); setSelMode(true); setSel([r.id]); };
  const shareOne = async (r: FileRec) => { setPop(0); if (r.kind === 'scan') setAsk({ r, name: r.name }); else if (!(await shareFile(r))) setMsg('Sharing works in the Android app.'); };
  const startRename = (r: FileRec) => { setPop(0); const e = r.kind === 'scan' ? '' : extOf(r.name); setRn({ id: r.id, name: e ? r.name.slice(0, -(e.length + 1)) : r.name, ext: e, bad: '' }); };
  const saveRename = () => { if (!rn) return; const n = cleanName(rn.name); if (!n) { setRn({ ...rn, bad: 'Not valid. Type a name for the file.' }); return; } upd([rn.id], (x) => ({ ...x, name: n + (rn.ext ? '.' + rn.ext : '') })); setRn(null); };
  const menuFor = (r: FileRec): PopAction[] => {
    const inUse = usedBy(r, docs).length + modOf(r).length > 0;
    if (r.del) return [
      { k: 'open', t: 'Open', g: 'eye', onPress: () => { setPop(0); tap(r); } },
      { k: 'restore', t: 'Restore', g: 'clock', onPress: () => { setPop(0); restore([r]); } },
      { k: 'sel', t: 'Select more files', g: 'check', onPress: () => startSelect(r) },
      { k: 'forever', t: 'Delete permanently', g: 'trash', danger: true, onPress: () => { setPop(0); forever([r]); } },
    ];
    return [
      { k: 'open', t: lockedIds(r).length ? 'Unlock and open' : 'Open', g: lockedIds(r).length ? 'lock' : 'eye', onPress: () => { setPop(0); tap(r); } },
      ...(lockedIds(r).length ? [] : [{ k: 'share', t: 'Share', g: 'share', onPress: () => shareOne(r) }]),
      ...(lockedIds(r).length ? [] : [{ k: 'outside', t: 'Open with another app', g: 'eye', onPress: () => outsideOne(r) }, { k: 'save', t: 'Save to my phone', g: 'share', onPress: () => saveOne(r) }, { k: 'copy', t: 'Make a copy', g: 'folder', onPress: () => copyOne(r) }]),
      { k: 'move', t: 'Move to a folder', g: 'folder', onPress: () => { setPop(0); setMove([r.id]); } },
      ...(extOf(r.name) === 'zip' && !lockedIds(r).length ? [{ k: 'extract', t: 'Extract to a new folder', g: 'zip', onPress: () => openZip({ uri: r.uri, name: r.name, size: r.size }) }] : []),
      { k: 'rename', t: 'Rename', g: 'pencil', onPress: () => startRename(r) },
      { k: 'fav', t: r.fav ? 'Remove from Favorites' : 'Add to Favorites', g: 'star', onPress: () => { setPop(0); hap(); upd([r.id], (x) => ({ ...x, fav: !x.fav })); } },
      ...(r.lock ? [{ k: 'unlock', t: 'Unlock file', g: 'lock', onPress: () => unlockOne(r) }] : lockedIds(r).length || LOCKED.has(r.uri) ? [] : [{ k: 'lockf', t: 'Lock file', g: 'lock', onPress: () => lockOne(r) }]),
      { k: 'hide', t: r.hid ? 'Unhide file' : 'Hide file', g: 'eye', onPress: () => { setPop(0); hap(); upd([r.id], (x) => ({ ...x, hid: !x.hid })); setMsg(r.hid ? 'The file is visible again.' : 'The file is hidden. Find it in Browse, under Hidden.'); } },
      ...(lockedIds(r).length ? [] : [{ k: 'zip', t: 'Zip', g: 'zip', note: 'this file', onPress: () => startZip([r], r.name.replace(/\.[^.]+$/, '')) }]),
      { k: 'info', t: 'Details', g: 'info', onPress: () => { setPop(0); tap(r); } },
      { k: 'sel', t: 'Select more files', g: 'check', onPress: () => startSelect(r) },
      { k: 'del', t: 'Delete', g: 'trash', danger: true, note: inUse ? 'In use' : undefined, onPress: async () => { setPop(0); if (r.lock && !(await askLocks(r))) return; trash([r]); } },
    ];
  };
  const selRecs = shown.map((x) => x.r).filter((r) => sel.includes(r.id));

  const meta = (r: FileRec) => kindMeta(r.kind).n + ' · ' + (r.pages && r.pages.length > 1 ? r.pages.length + ' pages · ' : '') + bytesText(r.size) + ' · ' + dateText(r.at);
  const Row = ({ r, hit }: { r: FileRec; hit: string }) => {
    const on = sel.includes(r.id); const u = usedBy(r, docs);
    return (
      <Pressable onPress={() => tap(r)} onLongPress={() => hold(r)} accessibilityLabel={'Open ' + r.name} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.12)', borderRadius: on ? 14 : 0, backgroundColor: on ? 'rgba(183,148,255,.18)' : 'transparent' }}>
          <Badge r={r} w={46} h={58} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{r.name}</Text>
            <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 2 }}>{view === 3 ? bytesText(r.size) + ' · ' + daysLeftIn(r) + (daysLeftIn(r) === 1 ? ' day left' : ' days left') : meta(r)}</Text>
            {hit ? <Text numberOfLines={2} style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 3 }}>{hit}</Text> : u.length ? <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 3 }}>{'Used by ' + u.map((d) => d.title).join(', ')}</Text> : modOf(r).length ? <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 3 }}>{'Used in ' + (modMeta(modOf(r)[0].mod) || { n: 'a module' }).n + ' · ' + modOf(r)[0].title}</Text> : null}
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

  const empties = sec === 'hidden' ? (hidOpen ? ['Nothing hidden', 'Open a file\'s menu and choose Hide file. It then moves here and leaves every other list.'] : ['Locked again', 'Go back and open Hidden again to see your files.']) : sec === 'locked' ? ['Nothing locked', 'Files you lock here, and papers you lock in Documents, show up here.'] : sec === 'g:doc' ? ['No documents', 'Word, spreadsheet, slide and text files show up here.'] : sec.startsWith('m:') ? ['Nothing here yet', 'Pictures you add in ' + ((modMeta(sec.slice(2)) || { n: 'this module' }).n) + ' show up here by themselves.'] : sec.startsWith('k:') ? ['No ' + kindMeta(sec.slice(2) as any).plural.toLowerCase(), 'Nothing of this type yet.'] : view === 3 ? ['Nothing deleted', 'Files you delete wait here for ' + getTrashDays() + ' days. You can restore them.'] : view === 2 ? ['No favorites yet', 'Tap the star on a file to keep it close.'] : view === 1 ? ['No files in this folder', 'Open a file and choose Move to folder.'] : [q.trim() || filterOn(flt) ? 'Nothing found' : 'No files yet', q.trim() || filterOn(flt) ? 'Try another word or clear the filter.' : 'Tap Add files, or scan a paper. Pictures you keep in your papers show here too.'];

  return (
    <View>
      {/* Header with round buttons; the search bar opens from the search button */}
      {isHome ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
          <RoundBtn k="back" label="Back" onPress={() => { if (onExit) onExit(); }} />
          <Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 28, fontWeight: '800' }}>Browse</Text>
          <RoundBtn k="newfile" label="New text file" onPress={() => { hap(); setEd({ id: 0, name: '', text: '', first: '', bad: '' }); }} />
          <RoundBtn k="gear" label="Files settings" onPress={() => { hap(); if (onSettings) onSettings(); }} />
        </View>
      ) : null}
      {isHome || sOpen || searching ? <View style={{ marginTop: isHome ? 18 : 12 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or words inside" autoFocus={!isHome && sOpen && !searching} /></View> : null}
      {searching && indexing > 0 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>{'Reading the words of ' + indexing + (indexing === 1 ? ' file' : ' files') + ' on this phone…'}</Text> : null}
      {searching ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>PDF files are found by name. Their inside words are not read.</Text> : null}
      {msg && !fd ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>{msg}</Text> : null}

      <Soft off={isHome} key={isHome ? 'home' : sec + '|' + folder}>{isHome ? (
        <View>


          {(() => {
            const DOCK = ['word', 'sheet', 'slide', 'text']; const cnt = (f: (r: FileRec) => boolean) => lib.filter(f).length;
            const cats = [
              { s: 'k:image', t: 'Pictures', c: '#3b82f6', g: 'image', n: cnt((r) => r.kind === 'image') },
              { s: 'k:pdf', t: 'PDFs', c: '#ef4444', g: 'pdf', n: cnt((r) => r.kind === 'pdf') },
              { s: 'g:doc', t: 'Documents', c: '#22c55e', g: 'text', n: cnt((r) => DOCK.includes(r.kind)) },
              { s: 'k:scan', t: 'Scans', c: '#f59e0b', g: 'scan', n: cnt((r) => r.kind === 'scan') },
              { s: 'k:zip', t: 'ZIPs', c: '#f97316', g: 'zip', n: cnt((r) => r.kind === 'zip') },
              { s: 'k:other', t: 'Other', c: '#8b5cf6', g: 'clip', n: cnt((r) => r.kind === 'other') },
            ];
            const mods = MODS.map((m) => ({ m, n: lib.filter((r) => (m.k === 'docs' ? r.mod === 'docs' || (r.src === 'doc' && !r.mod) : r.mod === m.k)).length })).filter((x) => x.n > 0);
            const lockedN = lib.filter((r) => LOCKED.has(r.uri)).length; const favN = lib.filter((r) => r.fav).length;
            const Row2 = ({ k, t, g, c, n, last, onPress }: { k: string; t: string; g: string; c: string; n: string; last?: boolean; onPress: () => void }) => (
              <Pressable key={k} onPress={onPress} accessibilityLabel={'Open ' + t} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, borderTopWidth: k === 'first' ? 0 : 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
                  <GTile c={c} g={g} s={32} /><Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800' }}>{t}</Text><Text style={{ color: dim, fontSize: 12.5, fontWeight: '700' }}>{n}</Text><Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 20 }}>›</Text>
                </View>
              </Pressable>
            );
            return (
              <>
                <Soft delay={180}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}><Text style={{ ...LAB, flex: 1 }}>BROWSE BY TYPE</Text><SeeAll t={'All files · ' + lib.length} onPress={() => go('all')} /></View>
                <View onLayout={(e) => setTileW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                  {tileW ? cats.map((x) => (
                    <Pressable key={x.s} onPress={() => go(x.s)} accessibilityLabel={'Open ' + x.t} style={({ pressed }) => ({ width: Math.floor((tileW - 20) / 3), transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                      <View style={{ height: 82, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.07)', opacity: x.n ? 1 : 0.6 }}>
                        <GTile c={x.c} g={x.g} s={34} /><Text numberOfLines={1} style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{x.t}</Text>
                        <Text style={{ position: 'absolute', right: 8, top: 5, color: dim, fontSize: 10.5, fontWeight: '800' }}>{x.n || ''}</Text>
                      </View>
                    </Pressable>
                  )) : null}
                </View>
                {!lib.length ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>No files yet. Add files, scan pages or choose from your gallery. They are sorted for you.</Text> : null}
                </Soft>

                {mods.length ? (
                  <Soft delay={240}>
                  <View>
                    <Text style={{ ...LAB, marginTop: 20 }}>BY MODULE</Text>
                    <View style={{ marginTop: 10, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' }}>
                      {mods.map(({ m, n }, i) => (
                        <Pressable key={m.k} onPress={() => go('m:' + m.k)} accessibilityLabel={'Open ' + m.n} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 56, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
                            <QTile g={m.icon} s={36} /><Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800' }}>{m.n}</Text><Text style={{ color: dim, fontSize: 12.5, fontWeight: '700' }}>{n + (n === 1 ? ' file' : ' files')}</Text><Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 20 }}>›</Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                    <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>These fill in by themselves from the pictures you add in each module. Files only lists them. They stay where the module keeps them.</Text>
                  </View>
                  </Soft>
                ) : null}

                <Soft delay={300}>
                <Text style={{ ...LAB, marginTop: 20 }}>PERSONAL</Text>
                <View style={{ marginTop: 10, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' }}>
                  <Row2 k="first" t="My folders" g="folder" c="#f5b301" n={String(folders.length)} onPress={() => go('folders')} />
                  <Row2 k="fav" t="Favorites" g="star" c="#f5b301" n={String(favN)} onPress={() => go('fav')} />
                </View>
                </Soft>

                <Soft delay={360}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}><Text style={{ ...LAB, flex: 1 }}>LOCATION</Text><Pressable onPress={() => { hap(); scanDups(); }} accessibilityLabel="Clean up, find copies" hitSlop={8}><Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>Clean up</Text></Pressable></View>
                <View style={{ marginTop: 10, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' }}>
                  <Row2 k="first" t="In this app" g="app" c="#5b7cfa" n={lib.length + (lib.length === 1 ? ' file' : ' files') + ' · ' + bytesText(b)} onPress={() => go('all')} />
                  <Row2 k="lock" t="Locked" g="lock" c="#3b82f6" n={String(lockedN)} onPress={() => go('locked')} />
                  <Row2 k="hid" t="Hidden" g="eye" c="#8b5cf6" n={String(hiddenAll.length)} onPress={openHidden} />
                  <Row2 k="bin" t="Recently deleted" g="trash" c="#ef4444" n={String(bin.length)} onPress={() => go('bin')} />
                  <Row2 k="bk" last t="Back up everything" g="zip" c="#8ea8ff" n="One ZIP" onPress={startBackup} />
                </View>
                </Soft>
              </>
            );
          })()}

          <Soft delay={420}>
          <View style={BOX}>
            <Text style={LAB}>STORAGE</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>{bytesText(b)}</Text><Text style={{ color: dim, fontSize: 12.5 }}>{'used by ' + lib.length + (lib.length === 1 ? ' file' : ' files')}</Text></View>
            {free ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 2 }}>{bytesText(free.free) + ' free on this phone'}</Text> : null}
            {b > 0 ? <View style={{ flexDirection: 'row', height: 10, borderRadius: 6, overflow: 'hidden', marginTop: 12, backgroundColor: 'rgba(255,255,255,.1)' }}>{a.map((u) => <View key={u.kind} style={{ flex: Math.max(u.bytes, 1), backgroundColor: kindMeta(u.kind).c }} />)}</View> : null}
            {a.map((u) => <View key={u.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: kindMeta(u.kind).c }} /><Text style={{ flex: 1, color: W, fontSize: 12.5, fontWeight: '700' }}>{kindMeta(u.kind).plural}</Text><Text style={{ color: dim, fontSize: 12 }}>{u.n + ' · ' + bytesText(u.bytes)}</Text></View>)}
            <View style={{ marginTop: 14 }}><Btn label="Find copies of the same file" onPress={scanDups} /></View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Files with the same content are found by comparing them on your phone. Nothing is uploaded.</Text>
          </View>
          </Soft>
          <Soft delay={480}>
          <Note title="THIS PHONE ONLY" text="Files are kept on this phone only. They are not synced or uploaded. The pictures inside your papers keep working as before." />
          </Soft>
        </View>
      ) : (
        <View>
          {/* A section: back, title, then the list */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <RoundBtn k="back" label={'Back to ' + (msub ? (modMeta(modSec) || { n: 'Files' }).n : sec === 'folders' && folder ? 'Folders' : 'Files')} onPress={back} />
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 20, fontWeight: '800' }}>{title}</Text></View>
            {view === 1 && curFolder ? <Pressable onPress={() => setFd({ id: curFolder.id, name: curFolder.name })} accessibilityLabel="Rename folder"><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>Rename</Text></Pressable> : null}
            {view === 1 && curFolder ? <Pressable onPress={() => delFolder(curFolder)} accessibilityLabel="Delete folder"><Text style={{ color: '#ffb3c6', fontSize: 13, fontWeight: '800' }}>Delete</Text></Pressable> : null}
            {!(view === 1 && curFolder) ? <RoundBtn k="search" label="Search" on={sOpen || searching} onPress={() => { hap(); if (sOpen || searching) { setSOpen(false); setQ(''); } else setSOpen(true); }} /> : null}
            {!inFolders && !(view === 1 && curFolder) ? <RoundBtn k="filter" label="Filter and sort" dot={filterOn(flt)} onPress={() => { hap(); setFsheet(true); }} /> : null}
          </View>

          {modSec && (modSec === 'vehicle' || modSec === 'collection') ? (
            <Text numberOfLines={1} style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>{'Files  ›  ' + (modMeta(modSec) || { n: '' }).n + (msub ? '  ›  ' + subName(modSec, msub) : '')}</Text>
          ) : null}
          {subs.length && !msub && !q.trim() ? (
            <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {subs.map((x) => (
                <Pressable key={x.k} onPress={() => { setMsub(x.k); setSelMode(false); setSel([]); }} accessibilityLabel={'Open ' + x.n} style={({ pressed }) => ({ width: '48%' as any, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <View style={{ padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,210,74,.18)', borderWidth: 1, borderColor: 'rgba(255,210,74,.5)' }}><FileGlyph kind="folder" s={20} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{x.n}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>{x.c + (x.c === 1 ? ' file' : ' files')}</Text></View>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}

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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
                <Text style={{ color: dim, fontSize: 14, fontWeight: '700', flex: 1 }}>{selMode ? sel.length + ' selected' : shown.length + (shown.length === 1 ? ' file' : ' files')}</Text>
                <Pressable onPress={() => { hap(); setSelMode(!selMode); setSel([]); }} accessibilityLabel={selMode ? 'Cancel selecting' : 'Select files'} hitSlop={8}><Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>{selMode ? 'Cancel' : 'Select'}</Text></Pressable>
                <Pressable onPress={() => { hap(); setFsheet(true); }} accessibilityLabel="Sort" hitSlop={8}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{'\u21C5 ' + (by === 'name' ? 'Name' : by === 'size' ? 'Size' : 'Date')}</Text></Pressable>
                <RoundBtn k={grid ? 'list' : 'grid'} label={grid ? 'List view' : 'Grid view'} onPress={() => { hap(); setGrid(!grid); }} />
              </View>
              {(sec.startsWith('m:') || (view === 1 && curFolder)) && shown.length && !selMode ? <View style={{ marginTop: 10 }}><Btn label={'Zip these ' + shown.length + (shown.length === 1 ? ' file' : ' files')} onPress={() => startZip(shown.map((x) => x.r), curFolder ? curFolder.name : msub ? subName(modSec, msub) : (modMeta(sec.slice(2)) || { n: 'Files' }).n)} /></View> : null}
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
                    {view !== 3 ? <Btn flex label="Zip" disabled={!sel.length} onPress={() => startZip(selRecs, curFolder ? curFolder.name : sec.startsWith('m:') ? (modMeta(sec.slice(2)) || { n: 'Files' }).n : 'Files')} /> : null}
                    <Btn flex danger label={view === 3 ? 'Delete permanently' : 'Delete'} disabled={!sel.length} onPress={() => (view === 3 ? forever(selRecs) : trash(selRecs))} />
                  </View>
                </View>
              ) : null}

              {shown.length ? (grid
                ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>{shown.map((x) => <Tile key={x.r.id} r={x.r} />)}</View>
                : <View style={{ marginTop: 6 }}><View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.12)' }}>{shown.map((x) => <Row key={x.r.id} r={x.r} hit={x.hit} />)}</View></View>)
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
              <Btn label="Open a ZIP" onPress={() => { onMenuClose(); openZipFromPhone(); }} />
              <Btn label="New text file" onPress={() => { onMenuClose(); setEd({ id: 0, name: '', text: '', first: '', bad: '' }); }} />
              <Btn label="Scan pages" onPress={() => { onMenuClose(); get('scan'); }} />
              <Btn label="Scan from gallery" onPress={() => { onMenuClose(); fromGallery(); }} />
              <Btn label="New folder" onPress={() => { onMenuClose(); setSec('folders'); setFolder(0); setMsg(''); setFd({ id: 0, name: '' }); }} />
            </View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12 }}>A file you add here stays in Files. To save a paper with its number and expiry date, use Home.</Text>
          </View>
        </Sheet>
      ) : null}

      {pop && files.find((f) => f.id === pop) ? (() => { const r = files.find((f) => f.id === pop)!; return <ActionSheet head={r.name} sub={bytesText(r.size) + ' · ' + dateText(r.at) + (r.mod && modMeta(r.mod) ? ' · ' + modMeta(r.mod)!.n : '')} badge={<Badge r={r} w={42} h={52} />} actions={menuFor(r)} onClose={() => setPop(0)} />; })() : null}

      {bk ? (
        <CardPop title="Back up everything" g="zip" onClose={() => { if (busy) stopBk.current = true; else setBk(null); }}>
          <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 12 }}>{bk.recs.length + ' files · about ' + bytesText(bk.size) + '. Each module and folder becomes a folder in one ZIP. To bring it back on a new phone, use Open a ZIP and keep the folders.'}</Text>
          <View style={{ marginTop: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', gap: 4 }}>
            {bk.groups.map((g) => <View key={g.n} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text numberOfLines={1} style={{ color: W, fontSize: 12.5, flex: 1 }}>{g.n}</Text><Text style={{ color: dim, fontSize: 12.5 }}>{g.c}</Text></View>)}
          </View>
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>The ZIP is not locked with a password, so keep it somewhere safe.</Text>
          {bk.left ? <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 6 }}>{bk.left + (bk.left === 1 ? ' file of a locked paper was left out.' : ' files of locked papers were left out.')}</Text> : null}
          {msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', lineHeight: 17, marginTop: 8 }}>{msg}</Text> : null}
          {busy ? <View style={{ marginTop: 12, gap: 8 }}><Text style={{ color: W, fontSize: 13 }}>{busy}</Text><Btn label="Cancel" onPress={() => { stopBk.current = true; }} /></View>
            : <View style={{ marginTop: 12, gap: 8 }}><Btn main label="Save to my phone" onPress={() => doBackup('save')} /><Btn label="Share…" onPress={() => doBackup('share')} /></View>}
        </CardPop>
      ) : null}

      {zp ? (
        <CardPop title="Make a ZIP" g="zip" onClose={() => setZp(null)}>
          <Text style={{ ...LAB, marginTop: 14 }}>NAME</Text>
          <Inp style={{ marginTop: 6 }} value={zp.name} onChangeText={(x: string) => setZp({ ...zp, name: x })} placeholder="ZIP name" maxLength={60} />
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>{zp.recs.length + (zp.recs.length === 1 ? ' file' : ' files') + ' · about ' + bytesText(zp.recs.reduce((a, r) => a + r.size, 0)) + '. The ZIP is not locked with a password, so keep it somewhere safe.'}</Text>
          {zp.left ? <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 6 }}>{zp.left + (zp.left === 1 ? ' file of a locked paper was left out.' : ' files of locked papers were left out.')}</Text> : null}
          <View style={{ marginTop: 12, gap: 8 }}><Btn main label="Save to my phone" disabled={!!busy || !cleanName(zp.name)} onPress={() => doZip('save')} /><Btn label="Share…" disabled={!!busy || !cleanName(zp.name)} onPress={() => doZip('share')} /></View>
        </CardPop>
      ) : null}

      {ex ? (
        <CardPop title="Extract ZIP" g="zip" onClose={() => setEx(null)}>
          <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 12 }}><Text style={{ color: W, fontWeight: '800' }}>{ex.name}</Text>{' has ' + ex.entries.filter((e) => e.safe).length + ' files (' + bytesText(ex.entries.reduce((a, e) => a + e.size, 0)) + '):'}</Text>
          <View style={{ marginTop: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', gap: 3 }}>
            {ex.entries.filter((e) => e.safe).slice(0, 6).map((e, i) => <Text key={i} numberOfLines={1} style={{ color: W, fontSize: 12.5 }}>{e.safe}</Text>)}
            {ex.entries.filter((e) => e.safe).length > 6 ? <Text style={{ color: dim, fontSize: 12 }}>{'and ' + (ex.entries.filter((e) => e.safe).length - 6) + ' more'}</Text> : null}
          </View>
          {ex.entries.some((e) => e.safe && entryGroup(e.name)) ? (
            <Pressable onPress={() => setEx({ ...ex, keep: !ex.keep })} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: ex.keep ? '#6ee7b7' : 'rgba(255,255,255,.4)', backgroundColor: ex.keep ? 'rgba(110,231,183,.2)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{ex.keep ? <FileGlyph kind="check" s={14} /> : null}</View>
              <Text style={{ flex: 1, color: W, fontSize: 13 }}>Keep the folders from this ZIP</Text>
            </Pressable>
          ) : null}
          {ex.keep && ex.entries.some((e) => e.safe && entryGroup(e.name)) ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Each folder in the ZIP becomes a folder in Files. Folders that already exist get a number after the name.</Text> : <><Text style={{ ...LAB, marginTop: 14 }}>EXTRACT INTO A NEW FOLDER</Text>
          <Inp style={{ marginTop: 6 }} value={ex.folder} onChangeText={(x: string) => setEx({ ...ex, folder: x })} placeholder="Folder name" maxLength={40} /></>}
          {ex.entries.some((e) => !e.safe) ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{ex.entries.filter((e) => !e.safe).length + ' items are skipped: folders, system files, or names that could write outside the new folder.'}</Text> : <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Names that could write outside the new folder are always skipped.</Text>}
          <View style={{ marginTop: 12 }}><Btn main label={'Extract ' + ex.entries.filter((e) => e.safe).length + (ex.entries.filter((e) => e.safe).length === 1 ? ' file' : ' files')} disabled={!!busy || !ex.entries.some((e) => e.safe) || (!(ex.keep && ex.entries.some((e) => e.safe && entryGroup(e.name))) && !cleanFolder(ex.folder))} onPress={doExtract} /></View>
        </CardPop>
      ) : null}

      {rn ? (
        <Sheet title="Rename file" onClose={() => setRn(null)}>
          <View style={BOX}>
            <Text style={LAB}>FILE NAME</Text>
            <Inp style={{ marginTop: 8 }} value={rn.name} onChangeText={(x: string) => setRn({ ...rn, name: x, bad: '' })} placeholder="File name" maxLength={80} />
            {rn.ext ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>{'It stays a .' + rn.ext + ' file.'}</Text> : null}
            {rn.bad ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{rn.bad}</Text> : null}
          </View>
          <View style={{ marginTop: 14 }}><Btn main label="Save name" onPress={saveRename} /></View>
        </Sheet>
      ) : null}

      {/* Detail */}
      {cur ? <Detail r={cur} mods={modOf(cur)} docs={docs} folders={folders} pg={pg} setPg={setPg} qk={qk}
        onClose={() => setOpen(0)} onOpenDoc={(id) => { setOpen(0); onOpenDoc(id); }}
        onRename={(n) => upd([cur.id], (x) => ({ ...x, name: n }))} onFav={() => { hap(); upd([cur.id], (x) => ({ ...x, fav: !x.fav })); }} onHide={() => { hap(); const h = !cur.hid; upd([cur.id], (x) => ({ ...x, hid: h })); if (h) setOpen(0); }}
        onMove={() => setMove([cur.id])} onTrash={() => trash([cur])} onForever={() => forever([cur])} onRestore={() => restore([cur])}
        onCopy={async () => { setBusy('Making a copy…'); try { const c = ref.current; const e = cur.kind === 'scan' ? '' : extOf(cur.name); const nm = (e ? cur.name.slice(0, -(e.length + 1)) : cur.name) + ' copy' + (e ? '.' + e : ''); const rec = await copyFile(cur, c.next, nm); commit({ ...ref.current, files: [rec, ...ref.current.files], next: c.next + 1 }); setMsg('A separate copy was made: "' + nm + '".'); } catch (e) { setMsg('Could not make a copy.'); } setBusy(''); setOpen(0); }}
        onDownload={async () => { const s = await saveToPhone(cur); setMsg(s === 'ok' ? 'Saved in the folder you chose.' : s === 'share' ? '' : s === 'big' ? 'This file is over 40 MB. Use Share instead.' : s === 'fail' ? 'Could not save the file.' : ''); if (s === 'share' && !(await shareFile(cur))) setMsg('Sharing is not available here.'); }}
        onEdit={() => openEdit(cur)} onShare={async () => { if (cur.kind === 'scan') setAsk({ r: cur, name: cur.name }); else if (!(await shareFile(cur))) setMsg('Sharing works in the Android app.'); }}
        onOutside={async () => { if (!(await openOutside(cur))) setMsg('Opening with another app works in the Android app.'); }}
        onZip={() => startZip([cur], cur.name)} onScan={get} onFromGallery={fromGallery} pgMove={pgMove} pgTurn={pgTurn} pgDel={pgDel} msg={msg} /> : null}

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
            {/^Making the PDF/.test(busy) ? <View style={{ width: '100%', maxWidth: 420 }}><PlainWork label={busy} /></View> : <View style={{ paddingVertical: 22, paddingHorizontal: 28, borderRadius: 22, backgroundColor: '#241338', borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" size="large" /><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{busy}</Text></View>}
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

// ---- One file: preview and everything you can do with it ----
function Detail(p: {
  r: FileRec; mods: ModItem[]; docs: Doc[]; folders: { id: number; name: string }[]; pg: number; setPg: (n: number) => void; qk: ScanQ; msg: string;
  onClose: () => void; onOpenDoc: (id: number) => void; onRename: (n: string) => void; onFav: () => void; onHide: () => void; onMove: () => void; onTrash: () => void; onForever: () => void; onRestore: () => void;
  onEdit: () => void; onCopy: () => void; onDownload: () => void; onShare: () => void; onOutside: () => void; onZip: () => void; onScan: (how: 'scan' | 'gallery', addTo?: number) => void; onFromGallery: (addTo?: number) => void;
  pgMove: (r: FileRec, d: number) => void; pgTurn: (r: FileRec) => void; pgDel: (r: FileRec) => void;
}) {
  const { r } = p; const deleted = !!r.del; const how = viewHere(r);
  const keepExt = r.kind === 'scan' ? '' : extOf(r.name); const baseOf = (n: string) => (keepExt ? n.slice(0, -(keepExt.length + 1)) : n);
  const [nm, setNm] = useState(baseOf(r.name)); const [bad, setBad] = useState(''); const [content, setContent] = useState<Content | null>(null); const [readMsg, setReadMsg] = useState(''); const [reading, setReading] = useState(false); const [bigPic, setBigPic] = useState('');
  useEffect(() => { setNm(baseOf(r.name)); setContent(null); setReadMsg(''); }, [r.id, r.at]);
  const used = usedBy(r, p.docs); const pages = r.pages && r.pages.length ? r.pages : [r.uri]; const folder = p.folders.find((f) => f.id === r.folder);
  const save = () => { const n = cleanName(nm); if (!n) { setBad('Not valid. Type a name for the file.'); return; } setBad(''); p.onRename(n + (keepExt ? '.' + keepExt : '')); };
  const readHere = async () => { setReading(true); setReadMsg(''); const c = await readContent(r); setReading(false); if (c) setContent(c); else setReadMsg(Platform.OS === 'web' ? 'Reading files here works in the Android app.' : 'This file could not be read here. Use "Open with another app".'); };
  const [det, setDet] = useState(false); const [ren, setRen] = useState(false); const { width: winW } = useWindowDimensions();
  const auto = !!how && how !== 'image' && r.size <= 2 * 1024 * 1024;
  useEffect(() => { if (auto && !deleted) readHere(); }, [r.id, r.at]);
  const mod0 = p.mods.length ? modMeta(p.mods[0].mod) : undefined;
  const close = () => setDet(false);
  const Kv = ({ k, v }: { k: string; v: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: dim, fontSize: 14 }}>{k}</Text><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '700', flexShrink: 1 }}>{v}</Text></View>;
  const Act = ({ g, t, onPress, danger, last }: { g: string; t: string; onPress: () => void; danger?: boolean; last?: boolean }) => (
    <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel={t}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: 'rgba(255,255,255,.1)' }}>
        <FileGlyph kind={g} s={20} color={danger ? '#ffb3c6' : '#fff'} />
        <Text style={{ flex: 1, color: danger ? '#ffb3c6' : W, fontSize: 14.5, fontWeight: '700' }}>{t}</Text>
        <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 18 }}>{'›'}</Text>
      </View>
    </Pressable>
  );
  const card = { borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.06)', paddingHorizontal: 14 } as const;
  const bar = deleted
    ? [{ k: 'clock', label: 'Restore', onPress: p.onRestore }, { k: 'trash', label: 'Delete permanently', onPress: p.onForever, danger: true }, { k: 'info', label: 'Details', onPress: () => setDet(true) }]
    : [{ k: 'share', label: 'Share', onPress: p.onShare }, canEdit(r) ? { k: 'pencil', label: 'Edit', onPress: p.onEdit } : { k: 'star', label: r.fav ? 'Favorited' : 'Favorite', onPress: p.onFav, on: !!r.fav }, { k: 'open', label: 'Open with', onPress: p.onOutside }, { k: 'info', label: 'Details', onPress: () => setDet(true) }];
  return (
    <Sheet round title={r.name} sub={kindMeta(r.kind).n + ' · ' + bytesText(r.size) + ' · ' + dateText(r.at)} onClose={p.onClose} footer={<ActionBar items={bar} />}>
      {how === 'image' ? (
        <View style={{ marginTop: 12 }}>
          <View style={{ alignItems: 'center' }}><Thumb uri={pages[Math.min(p.pg, pages.length - 1)]} w={Math.min(330, Math.round(winW - 36))} h={Math.round(Math.min(330, winW - 36) * 1.3)} n={pages.length > 1 ? Math.min(p.pg, pages.length - 1) + 1 : undefined} onPress={() => setBigPic(pages[Math.min(p.pg, pages.length - 1)])} /></View>
          <Text style={{ color: dim, fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>Tap the picture to zoom</Text>
          {pages.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }}>{pages.map((u, i) => <Thumb key={u + i} uri={u} w={54} h={72} n={i + 1} on={i === p.pg} onPress={() => p.setPg(i)} />)}</ScrollView> : null}
          {mod0 ? <View style={{ alignItems: 'center', marginTop: 12 }}><View style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.12)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{'Used in ' + mod0.n + ' · ' + p.mods[0].title}</Text></View></View> : null}
        </View>
      ) : content ? (
        <View style={{ ...card, marginTop: 12, paddingVertical: 14 }}>
          {content.kind === 'text'
            ? <Text selectable style={{ color: W, fontSize: 14, lineHeight: 21 }}>{content.text}</Text>
            : content.sheets.map((sh, i) => (
              <View key={i} style={{ marginTop: i ? 14 : 0 }}>
                <Text style={LAB}>{sh.name.toUpperCase()}</Text>
                <ScrollView horizontal nestedScrollEnabled style={{ marginTop: 8 }}><View>
                  {sh.rows.slice(0, 100).map((row, ri) => <View key={ri} style={{ flexDirection: 'row' }}>{row.slice(0, 12).map((c, ci) => <View key={ci} style={{ width: 112, padding: 6, borderWidth: 0.5, borderColor: 'rgba(255,255,255,.2)', backgroundColor: ri === 0 ? 'rgba(255,255,255,.1)' : 'transparent' }}><Text numberOfLines={2} style={{ color: W, fontSize: 11.5, fontWeight: ri === 0 ? '800' : '500' }}>{String(c)}</Text></View>)}</View>)}
                </View></ScrollView>
                {sh.rows.length > 100 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Showing the first 100 rows.</Text> : null}
              </View>
            ))}
        </View>
      ) : (
        <View style={{ ...card, marginTop: 12, alignItems: 'center', paddingVertical: 22 }}>
          <Badge r={r} w={96} h={120} />
          <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 10 }}>{kindMeta(r.kind).n + ' file'}</Text>
          <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4, textAlign: 'center' }}>{reading ? 'Reading the file…' : how ? 'Tap Read here to see it in My Life, or open it with another app.' : r.kind === 'pdf' ? 'PDF files open with your PDF viewer.' : 'This file opens with another app on your phone.'}</Text>
          {!deleted && how && !reading ? <View style={{ marginTop: 14, alignSelf: 'stretch' }}><Btn main label={readMsg ? 'Try again' : 'Read here'} onPress={readHere} /></View> : null}
          {!deleted ? <View style={{ marginTop: 10, alignSelf: 'stretch' }}><Btn main={!how} label={r.kind === 'pdf' ? 'Open with PDF viewer' : 'Open with another app'} onPress={p.onOutside} /></View> : null}
        </View>
      )}
      {readMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>{readMsg}</Text> : null}
      {p.msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 10 }}>{p.msg}</Text> : null}

      {det ? (
        <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
          <Pressable onPress={close} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.6)', justifyContent: 'flex-end' }}>
            <Pressable onPress={() => {}} style={{ maxHeight: '88%', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#1c2458', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.25)', overflow: 'hidden' }}>
              <LinearGradient colors={['#3d3290', '#2b3580', '#1b4d6c']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
              <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 44, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.35)' }} /></View>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 34 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.12)' }}>
                  <Badge r={r} w={46} h={58} />
                  <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 16, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{kindMeta(r.kind).n + ' · ' + bytesText(r.size)}</Text></View>
                  <RoundBtn k="back" label="Close details" onPress={close} />
                </View>

                <Text style={{ ...LAB, marginTop: 16 }}>DETAILS</Text>
                <View style={{ ...card, marginTop: 8 }}>
                  <Kv k="Type" v={kindMeta(r.kind).n} /><Kv k="Size" v={bytesText(r.size)} /><Kv k="Added" v={dateText(r.at)} />
                  {folder ? <Kv k="Folder" v={folder.name} /> : null}
                  {deleted ? <Kv k="In Recently deleted" v={daysLeftIn(r) + (daysLeftIn(r) === 1 ? ' day left' : ' days left')} /> : null}
                </View>

                <Text style={{ ...LAB, marginTop: 16 }}>USED IN</Text>
                {used.map((d) => (
                  <Pressable key={d.id} onPress={() => { close(); p.onOpenDoc(d.id); }} accessibilityLabel={'Open ' + d.title} style={{ marginTop: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
                      <QTile g="id" s={38} />
                      <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: dim, fontSize: 12 }}>My Documents</Text></View>
                      <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 18 }}>{'›'}</Text>
                    </View>
                  </Pressable>
                ))}
                {p.mods.map((m, i) => { const mm = modMeta(m.mod); return (
                  <View key={i} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)' }}>
                    <QTile g={mm ? mm.icon : 'folder'} s={38} />
                    <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{mm ? mm.n : 'A module'}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 12 }}>{m.title + (m.sub ? ' · ' + m.sub : '')}</Text></View>
                  </View>
                ); })}
                {!used.length && !p.mods.length ? <Text style={{ color: dim, fontSize: 13, marginTop: 8, lineHeight: 18 }}>Nothing uses this file yet. AI Studio can still use it.</Text> : null}
                {p.mods.length ? <Text style={{ color: dim, fontSize: 12, marginTop: 8, lineHeight: 17 }}>To remove it, change or remove the picture in that module first.</Text> : null}

                {!deleted && r.kind === 'scan' ? (
                  <>
                    <Text style={{ ...LAB, marginTop: 16 }}>{pages.length + (pages.length === 1 ? ' PAGE' : ' PAGES')}</Text>
                    <View style={{ ...card, paddingVertical: 12, marginTop: 8 }}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Btn flex label="Earlier" disabled={p.pg < 1} onPress={() => p.pgMove(r, -1)} />
                        <Btn flex label="Later" disabled={p.pg >= pages.length - 1} onPress={() => p.pgMove(r, 1)} />
                        <Btn flex label="Turn" disabled={Platform.OS === 'web'} onPress={() => p.pgTurn(r)} />
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                        <Btn flex label="Add by scan" onPress={() => { close(); p.onScan('scan', r.id); }} />
                        <Btn flex label="Add from gallery" onPress={() => { close(); p.onFromGallery(r.id); }} />
                      </View>
                      <View style={{ marginTop: 8 }}><Btn danger label="Delete this page" onPress={() => p.pgDel(r)} /></View>
                    </View>
                  </>
                ) : null}

                {!deleted ? (
                  <>
                    <Text style={{ ...LAB, marginTop: 16 }}>MANAGE</Text>
                    <View style={{ ...card, marginTop: 8 }}>
                      <Act g="pencil" t="Rename" onPress={() => setRen(!ren)} />
                      {ren ? (
                        <View style={{ paddingBottom: 12 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <View style={{ flex: 1 }}><Inp value={nm} onChangeText={(x: string) => { setNm(x); setBad(''); }} placeholder="File name" maxLength={80} /></View>
                            {keepExt ? <Text style={{ color: dim, fontSize: 14, fontWeight: '700' }}>{'.' + keepExt}</Text> : null}
                          </View>
                          {bad ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 6 }}>{bad}</Text> : null}
                          <View style={{ marginTop: 10 }}><Btn main label="Save name" disabled={nm.trim() === baseOf(r.name)} onPress={() => { save(); setRen(false); }} /></View>
                        </View>
                      ) : null}
                      <Act g="star" t={r.fav ? 'Remove from favorites' : 'Add to favorites'} onPress={p.onFav} />
                      <Act g="eye" t={r.hid ? 'Unhide file' : 'Hide file'} onPress={() => { close(); p.onHide(); }} />
                      <Act g="folder" t="Move to folder" onPress={() => { close(); p.onMove(); }} />
                      <Act g="copy" t="Make a copy" onPress={() => { close(); p.onCopy(); }} />
                      {r.kind !== 'scan' ? <Act g="zip" t="Zip this file" onPress={() => { close(); p.onZip(); }} /> : null}
                      {r.kind !== 'scan' ? <Act g="save" t="Save to my phone" onPress={() => { close(); p.onDownload(); }} last /> : <Act g="share" t="Make PDF and share" onPress={() => { close(); p.onShare(); }} last />}
                    </View>
                    <View style={{ ...card, marginTop: 12, borderColor: 'rgba(255,120,150,.4)' }}>
                      <Act g="trash" t="Delete" danger last onPress={() => { close(); p.onTrash(); }} />
                    </View>
                    <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>{'Save to my phone puts a copy in a folder you choose' + (Platform.OS === 'android' ? '.' : ' (here it opens the share list).') + ' Make a copy keeps another one inside My Life.'}</Text>
                  </>
                ) : null}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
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
