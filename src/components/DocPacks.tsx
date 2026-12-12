import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, ActivityIndicator, BackHandler } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { SearchField } from './Shine';
import { Inp, W } from './Ui';
import { EqPills } from './TabSlide';
import { LineIcon, type LineName } from './LineIcon';
import { Btn, Soft, BackChip, Sheet, CardPop, BOX, LAB, dim, FileGlyph } from './FilesUi';
import { useStored } from '../lib/store';
import { confirmDelete } from '../lib/dialog';
import * as Haptics from '../lib/haptics';
import { DOC_TYPES, statusOf, type Doc } from '../lib/documents';
import { makeZip } from '../lib/filesZip';
import { saveToPhone, shareFile, removeFromPhone, pickFiles, keepFile, md5Of, MAX_FILE_MB, EMPTY_FILES, type FileRec, type FileStore } from '../lib/files';
import { allCats, catKeyOf, EMPTY_CATS, type CatStore } from '../lib/docCats';
import { EMPTY_PACKS, MAX_PACK_NAME, addPack, editPack, dropPack, nameTaken, cleanPack, packPapers, packFiles, packSend, type Pack, type PackStore } from '../lib/packs';

type View_ = { v: 'list' } | { v: 'detail'; id: number } | { v: 'edit'; id: number };
const tapLight = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); } catch (e) { /* no haptics here */ } };
const typeOf = (d: Doc) => DOC_TYPES.find((t) => t.key === d.type) || DOC_TYPES[DOC_TYPES.length - 1];
const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);
const sizeText = (b: number) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
/** "3 papers and 2 files", leaving out whichever there is none of. */
const countText = (np: number, nf: number) => (np && nf ? plural(np, 'paper', 'papers') + ' and ' + plural(nf, 'file', 'files') : nf ? plural(nf, 'file', 'files') : plural(np, 'paper', 'papers'));

function PaperTile({ d }: { d: Doc }) {
  const t = typeOf(d);
  return <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.c + '22', borderWidth: 1, borderColor: t.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={t.e as LineName} c={t.c} size={21} /></View>;
}
function Chip({ text, warn }: { text: string; warn?: boolean }) {
  return <View style={{ paddingVertical: 4, paddingHorizontal: 9, borderRadius: 10, borderWidth: 1, borderColor: warn ? 'rgba(255,211,147,.5)' : 'rgba(255,255,255,.18)', backgroundColor: warn ? 'rgba(255,211,147,.12)' : 'rgba(255,255,255,.1)' }}><Text numberOfLines={1} style={{ color: warn ? '#ffd593' : W, fontSize: 11 }}>{text}</Text></View>;
}

/** Packs: papers you send again and again, saved as a list. Sending makes one ZIP of their pictures on this phone. */
export function DocPacks({ docs }: { docs: Doc[] }) {
  const [store, setStore] = useStored<PackStore>('ml_packs', EMPTY_PACKS);
  const [view, setView] = useState<View_>({ v: 'list' });
  const [how, setHow] = useState(false);          // the "How Packs work" card, folded away once there is a pack
  const [send, setSend] = useState<number>(0);    // pack id of the open Share popup
  const [rn, setRn] = useState<{ id: number; name: string; bad: string } | null>(null);
  const [name, setName] = useState(''); const [pick, setPick] = useState<number[]>([]); const [q, setQ] = useState(''); const [bad, setBad] = useState('');
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState('');
  const [tab, setTab] = useState(0); const [pickF, setPickF] = useState<number[]>([]); const [open, setOpen] = useState<Record<string, boolean>>({});
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const fref = useRef<FileStore>(fst); fref.current = (fst && fst.files ? fst : EMPTY_FILES);
  const [cs] = useStored<CatStore>('ml_doccats', EMPTY_CATS); const cats = allCats(cs);
  const allFiles = fref.current.files;
  const packs = store.packs;
  const cur = view.v === 'list' ? null : packs.find((p) => p.id === view.id) || null;
  const list = useMemoList(docs, q);

  // The phone's back button steps out of a pack before it leaves the Packs tab.
  useEffect(() => {
    if (view.v === 'list') return;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { setView(view.v === 'edit' && view.id ? { v: 'detail', id: view.id } : { v: 'list' }); return true; });
    return () => h.remove();
  }, [view]);

  const startEdit = (p: Pack | null) => { setName(p ? p.name : ''); setPick(p ? packPapers(p, docs).map((d) => d.id) : []); setPickF(p ? packFiles(p, allFiles).map((f) => f.id) : []); setTab(0); setOpen({}); setQ(''); setBad(''); setMsg(''); setView({ v: 'edit', id: p ? p.id : 0 }); };
  const saveEdit = () => {
    const id = view.v === 'edit' ? view.id : 0; const n = cleanPack(name);
    if (!n) { setBad('Give the pack a name.'); return; }
    if (nameTaken(store, n, id)) { setBad('A pack with this name already exists. Choose another name.'); return; }
    if (!pick.length && !pickF.length) { setBad('Choose at least one paper or file.'); return; }
    tapLight();
    if (id) { setStore(editPack(store, id, { name: n, docs: pick, files: pickF })); setView({ v: 'detail', id }); }
    else { const s = addPack(store, n, pick, Date.now(), pickF); setStore(s); setView({ v: 'detail', id: s.packs[0].id }); }
  };
  const removePaper = (p: Pack, d: Doc) => confirmDelete('paper', () => { setStore(editPack(store, p.id, { docs: p.docs.filter((x) => x !== d.id) })); }, { title: 'Remove this paper from the pack?', message: d.title + ' stays in Documents. Only the pack changes.', yes: 'Remove' });
  const removeFile = (p: Pack, f: FileRec) => confirmDelete('file', () => { setStore(editPack(store, p.id, { files: (p.files || []).filter((x) => x !== f.id) })); }, { title: 'Remove this file from the pack?', message: f.name + ' stays in Files. Only the pack changes.', yes: 'Remove' });
  // Choosing files from this phone: each is kept once in Files (a file that is already there is not copied again) and the pack keeps only its place in Files.
  const addPicked = async () => {
    setBad(''); setMsg('');
    try {
      const ps = await pickFiles(); if (!ps.length) return;
      setBusy('Adding ' + plural(ps.length, 'file', 'files') + '…');
      let c = fref.current; let added = 0, same = 0, big = 0; const ids: number[] = [];
      for (const pf of ps) {
        if (pf.size > MAX_FILE_MB * 1048576) { big++; continue; }
        const rec = await keepFile(pf, c.next);
        let twin: FileRec | null = null;
        const cand = c.files.filter((f) => f.kind !== 'scan' && rec.size > 0 && f.size === rec.size);
        if (cand.length) { const h = await md5Of(rec.uri); if (h) for (const f of cand) { if ((await md5Of(f.uri)) === h) { twin = f; break; } } }
        if (twin) { await removeFromPhone(rec); same++; ids.push(twin.id); if (twin.del) c = { ...c, files: c.files.map((f) => (f.id === twin!.id ? { ...f, del: undefined } : f)) }; continue; }
        c = { ...c, files: [rec, ...c.files], next: c.next + 1 }; added++; ids.push(rec.id);
      }
      fref.current = c; setFst(c); setPickF((cur) => Array.from(new Set([...cur, ...ids]))); setBusy('');
      const parts: string[] = [];
      if (added) parts.push(plural(added, 'file', 'files') + ' added to the pack and saved in Files.');
      if (same) parts.push(same === 1 ? '1 file was already in Files, so the pack uses that one.' : same + ' files were already in Files, so the pack uses those.');
      if (big) parts.push(plural(big, 'file is', 'files are') + ' over ' + MAX_FILE_MB + ' MB and could not be added.');
      setMsg(parts.join(' '));
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'web' ? 'Adding files works in the Android app.' : 'Could not add the file. Please try again.'); }
  };
  const deletePack = (p: Pack) => confirmDelete('pack', () => { setStore(dropPack(store, p.id)); setView({ v: 'list' }); }, { title: 'Delete the pack "' + p.name + '"?', message: 'Your papers stay in Documents. Only the pack is deleted.' });
  const saveName = () => {
    if (!rn) return; const n = cleanPack(rn.name);
    if (!n) { setRn({ ...rn, bad: 'Give the pack a name.' }); return; }
    if (nameTaken(store, n, rn.id)) { setRn({ ...rn, bad: 'A pack with this name already exists. Choose another name.' }); return; }
    setStore(editPack(store, rn.id, { name: n })); setRn(null);
  };

  // ---- Sending: one ZIP of the pictures, made on this phone ----
  const sp = packs.find((p) => p.id === send) || null; const sd = sp ? packSend(sp, docs, new Date(), allFiles) : null;
  const doSend = async (how2: 'save' | 'share') => {
    if (!sp || !sd || busy || !sd.recs.length) return;
    setBusy('Making the ZIP…'); setMsg('');
    try {
      const m = await makeZip(sd.recs, sp.name, (n, of) => setBusy('Making the ZIP… ' + n + ' of ' + of));
      const rec: FileRec = { id: -1, name: m.name, kind: 'zip', mime: 'application/zip', uri: m.uri, size: m.size, at: Date.now(), src: 'upload' };
      setBusy(''); setSend(0);
      if (how2 === 'save') {
        const r = await saveToPhone(rec);
        if (r === 'ok') setMsg('The ZIP "' + m.name + '" (' + plural(m.count, 'picture', 'pictures') + ') was saved in the folder you chose.');
        else if (r === 'fail') setMsg('Could not save the ZIP.');
        else if (!(await shareFile(rec))) setMsg(r === 'big' ? 'The ZIP is over 40 MB. Sharing is not available here.' : 'Sharing is not available here.');
        else if (r === 'big') setMsg('The ZIP is over 40 MB, so it was sent through Share instead.');
      } else if (!(await shareFile(rec))) setMsg('Sharing works in the Android app.');
      await removeFromPhone(rec);
    } catch (e: any) { setBusy(''); setMsg(e && e.message === 'web' ? 'ZIP files work in the Android app.' : e && e.message === 'big' ? 'These pictures are over 80 MB together. Take a paper out of the pack and try again.' : 'Could not make the ZIP. Please try again.'); }
  };

  // ---- Share popup, shared by the list and the pack page ----
  const popup = sp && sd ? (
    <CardPop title={'Share ' + sp.name} g="zip" onClose={() => { if (!busy) setSend(0); }}>
      <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 14, marginLeft: 4 }}>Goes into one ZIP</Text>
      {sd.recs.length ? (
        <View style={{ marginTop: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', gap: 4 }}>
          {sd.recs.slice(0, 6).map((r, i) => <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text numberOfLines={1} style={{ color: W, fontSize: 12.5, flex: 1 }}>{r.name}</Text>{r.pages && r.pages.length > 1 ? <Text style={{ color: dim, fontSize: 12.5 }}>{r.pages.length + ' pictures'}</Text> : null}</View>)}
          {sd.recs.length > 6 ? <Text style={{ color: dim, fontSize: 12 }}>{'and ' + (sd.recs.length - 6) + ' more'}</Text> : null}
        </View>
      ) : <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 8 }}>There is nothing to send yet.</Text>}
      {sd.recs.length ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 8 }}>{countText(sd.recs.length - sd.files, sd.files) + ' in total.'}</Text> : null}
      {sd.locked.length ? <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 8 }}>{(sd.locked.length === 1 ? '1 locked paper was' : sd.locked.length + ' locked papers were') + ' left out: ' + sd.locked.map((d) => d.title).join(', ') + '. A locked paper is never put in a ZIP.'}</Text> : null}
      {sd.noPic.length ? <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 8 }}>{(sd.noPic.length === 1 ? '1 paper has' : sd.noPic.length + ' papers have') + ' no picture, so there is nothing to send for: ' + sd.noPic.map((d) => d.title).join(', ') + '.'}</Text> : null}
      {sd.warn.map((w) => <Text key={w.id} style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 8 }}>{w.text + '. Check it before you send it.'}</Text>)}
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>The ZIP is not locked with a password, so keep it somewhere safe.</Text>
      {busy ? <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}><ActivityIndicator color="#8fe9e2" /><Text style={{ color: W, fontSize: 13 }}>{busy}</Text></View>
        : <View style={{ marginTop: 12, gap: 8 }}><Btn main label="Share" disabled={!sd.recs.length} onPress={() => doSend('share')} /><Btn label="Save to my phone" disabled={!sd.recs.length} onPress={() => doSend('save')} /></View>}
    </CardPop>
  ) : null;
  const note = msg ? <Soft><View style={{ ...BOX, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={{ flex: 1, color: W, fontSize: 12.5, lineHeight: 18 }}>{msg}</Text><Pressable onPress={() => setMsg('')} accessibilityLabel="Close message"><Text style={{ color: dim, fontSize: 18 }}>✕</Text></Pressable></View></Soft> : null;

  // ---- A pack: its papers ----
  if (view.v === 'detail' && cur) {
    const ps = packPapers(cur, docs); const fl = packFiles(cur, allFiles); const sd2 = packSend(cur, docs, new Date(), allFiles);
    return (
      <View>
        <Soft><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <BackChip label="Packs" onPress={() => setView({ v: 'list' })} />
          <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800' }}>{cur.name}</Text><Text style={{ color: dim, fontSize: 12 }}>{countText(ps.length, fl.length)}</Text></View>
        </View></Soft>
        {note}
        {ps.length || !fl.length ? <Soft delay={60}><Text style={{ ...LAB, marginTop: 18 }}>PAPERS IN THIS PACK</Text></Soft> : null}
        {ps.length ? ps.map((d, i) => { const st = statusOf(d); return (
          <Soft key={d.id} delay={90 + i * 50}><View style={{ marginTop: 8, padding: 11, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <PaperTile d={d} />
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text><Text numberOfLines={1} style={{ color: d.lock ? '#ffd593' : st.n != null && st.n <= 30 ? st.col : dim, fontSize: 11.5, marginTop: 2 }}>{d.lock ? 'Locked, not sent' : !d.photo && !(d.photos || []).length ? 'No picture' : st.txt}</Text></View>
            <Pressable onPress={() => removePaper(cur, d)} accessibilityLabel={'Remove ' + d.title + ' from the pack'} hitSlop={10}><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 14 }}>✕</Text></View></Pressable>
          </View></Soft>); })
          : fl.length ? null : <Soft delay={90}><View style={{ ...BOX, alignItems: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Nothing in this pack yet</Text><Text style={{ color: dim, fontSize: 12.5, textAlign: 'center', marginTop: 6, lineHeight: 18 }}>Tap "Add or remove" to choose the papers and files you want to send.</Text></View></Soft>}
        {fl.length ? <Soft delay={100}><Text style={{ ...LAB, marginTop: 18 }}>FILES FROM THIS PHONE</Text></Soft> : null}
        {fl.map((f, i) => (
          <Soft key={f.id} delay={120 + i * 40}><View style={{ marginTop: 8, padding: 11, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.18)', borderWidth: 1, borderColor: 'rgba(142,168,255,.5)', alignItems: 'center', justifyContent: 'center' }}><FileGlyph kind={f.kind} s={21} /></View>
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{f.name}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{sizeText(f.size)}</Text></View>
            <Pressable onPress={() => removeFile(cur, f)} accessibilityLabel={'Remove ' + f.name + ' from the pack'} hitSlop={10}><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 14 }}>✕</Text></View></Pressable>
          </View></Soft>))}
        <Soft delay={140}><View style={{ marginTop: 12 }}><Btn label="Add or remove" onPress={() => startEdit(cur)} /></View></Soft>
        <Soft delay={180}><Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>A pack keeps only the list. Your papers and files stay where they are, so nothing is copied.</Text></Soft>
        <Soft delay={220}><View style={{ marginTop: 14, gap: 8 }}>
          <Btn main label="Share as ZIP" disabled={!sd2.recs.length} onPress={() => { setMsg(''); setSend(cur.id); }} />
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn flex label="Rename" onPress={() => setRn({ id: cur.id, name: cur.name, bad: '' })} /><Btn flex danger label="Delete pack" onPress={() => deletePack(cur)} /></View>
        </View></Soft>
        {popup}
        {rn ? (
          <Sheet title="Rename pack" onClose={() => setRn(null)}>
            <View style={BOX}>
              <Text style={LAB}>PACK NAME</Text>
              <Inp style={{ marginTop: 8 }} value={rn.name} onChangeText={(x: string) => setRn({ ...rn, name: x, bad: '' })} placeholder="e.g. Loan pack" maxLength={MAX_PACK_NAME} />
              {rn.bad ? <Text style={{ color: '#ffb3c6', fontSize: 12, marginTop: 6 }}>{rn.bad}</Text> : null}
              <View style={{ marginTop: 12 }}><Btn main label="Save" onPress={saveName} /></View>
            </View>
          </Sheet>
        ) : null}
      </View>
    );
  }

  // ---- Choosing the papers of a pack ----
  if (view.v === 'edit') {
    const isNew = !view.id;
    // The papers shown under the category they belong to. A paper whose category is gone goes under Other papers.
    const known = new Set(cats.map((c) => c.key));
    const groups = cats.map((c) => ({ key: c.key, name: c.name, c: c.c, items: list.filter((d) => (known.has(catKeyOf(d)) ? catKeyOf(d) : 'otherpapers') === c.key) })).filter((g) => g.items.length);
    const chosenFiles = pickF.map((id) => allFiles.find((f) => f.id === id)).filter((f): f is FileRec => !!f && !f.del);
    return (
      <View>
        <Soft><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <BackChip label={isNew ? 'Packs' : 'Pack'} onPress={() => setView(isNew ? { v: 'list' } : { v: 'detail', id: view.id })} />
          <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 17, fontWeight: '800' }}>{isNew ? 'New pack' : 'Edit papers'}</Text><Text style={{ color: dim, fontSize: 12 }}>Choose the papers to put in it</Text></View>
        </View></Soft>
        <Soft delay={60}><View style={BOX}>
          <Text style={LAB}>PACK NAME</Text>
          <Inp style={{ marginTop: 8 }} value={name} onChangeText={(x: string) => { setName(x); setBad(''); }} placeholder="e.g. Loan pack" maxLength={MAX_PACK_NAME} />
          {bad ? <Text style={{ color: '#ffb3c6', fontSize: 12, marginTop: 6 }}>{bad}</Text> : null}
        </View></Soft>
        <Soft delay={110}><View style={{ marginTop: 16 }}><EqPills tabs={['My papers', 'Phone storage']} index={tab} onChange={(i: number) => { tapLight(); setTab(i); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View></Soft>
        {tab === 0 ? (
          <View>
            <Text style={{ ...LAB, marginTop: 16, marginBottom: 8 }}>{'PAPERS · ' + pick.length + ' CHOSEN'}</Text><SearchField value={q} onChangeText={setQ} placeholder="Search your papers" />
            {!docs.length ? <View style={{ ...BOX, alignItems: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>No papers yet</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 6, textAlign: 'center', lineHeight: 18 }}>Add a paper on the Home tab first, or use Phone storage to choose files from this phone.</Text></View>
              : !list.length ? <View style={{ ...BOX, alignItems: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>No paper found</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 6, textAlign: 'center' }}>Try another word.</Text></View>
              : groups.map((g) => {
                const ids = g.items.map((d) => d.id); const n = ids.filter((x) => pick.includes(x)).length; const all = n === ids.length; const shut = open[g.key] === false;
                return (
                  <View key={g.key} style={{ marginTop: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Pressable onPress={() => { tapLight(); setOpen({ ...open, [g.key]: shut }); }} accessibilityLabel={(shut ? 'Show ' : 'Hide ') + g.name} style={{ flex: 1, minWidth: 0 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: g.c }} />
                          <Text numberOfLines={1} style={{ flexShrink: 1, color: W, fontSize: 14.5, fontWeight: '800' }}>{g.name}</Text>
                          <Text style={{ color: dim, fontSize: 12 }}>{n + ' of ' + ids.length}</Text>
                          <Text style={{ color: dim, fontSize: 14 }}>{shut ? '›' : '⌄'}</Text>
                        </View>
                      </Pressable>
                      <Pressable onPress={() => { tapLight(); setBad(''); setPick(all ? pick.filter((x) => !ids.includes(x)) : Array.from(new Set([...pick, ...ids]))); }} accessibilityLabel={(all ? 'Clear ' : 'Select all in ') + g.name}>
                        <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: all ? 'rgba(143,233,226,.6)' : 'rgba(255,255,255,.3)', backgroundColor: all ? 'rgba(143,233,226,.14)' : 'transparent' }}><Text style={{ color: all ? '#8fe9e2' : W, fontSize: 12, fontWeight: '700' }}>{all ? 'Clear' : 'Select all'}</Text></View>
                      </Pressable>
                    </View>
                    {shut ? null : g.items.map((d) => { const on = pick.includes(d.id); return (
                      <Pressable key={d.id} onPress={() => { tapLight(); setBad(''); setPick(on ? pick.filter((x) => x !== d.id) : [...pick, d.id]); }} accessibilityLabel={(on ? 'Remove ' : 'Add ') + d.title} style={({ pressed }) => ({ marginTop: 8, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
                        <View style={{ padding: 11, borderRadius: 16, borderWidth: 1, borderColor: on ? 'rgba(143,233,226,.6)' : 'rgba(255,255,255,.16)', backgroundColor: on ? 'rgba(143,233,226,.1)' : 'rgba(255,255,255,.05)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <PaperTile d={d} />
                          <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text><Text numberOfLines={1} style={{ color: d.lock ? '#ffd593' : dim, fontSize: 11.5, marginTop: 2 }}>{typeOf(d).label + (d.lock ? ' · Locked, not sent' : '')}</Text></View>
                          <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.55)', backgroundColor: on ? 'rgba(143,233,226,.22)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <FileGlyph kind="check" s={15} color="#8fe9e2" /> : null}</View>
                        </View>
                      </Pressable>); })}
                  </View>);
              })}
          </View>
        ) : (
          <View>
            <View style={{ marginTop: 16 }}><Btn main label="Choose files from this phone" disabled={!!busy} onPress={addPicked} /></View>
            {busy ? <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}><ActivityIndicator color="#8fe9e2" /><Text style={{ color: W, fontSize: 13 }}>{busy}</Text></View> : null}
            {note}
            <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>Photos, PDFs and other files. Each one is saved once in Files on this phone, so nothing is stored twice. The pack keeps only its place.</Text>
            <Text style={{ ...LAB, marginTop: 18, marginBottom: 8 }}>{'FILES · ' + chosenFiles.length + ' ADDED'}</Text>
            {chosenFiles.length ? chosenFiles.map((f) => (
              <View key={f.id} style={{ marginTop: 8, padding: 11, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(143,233,226,.6)', backgroundColor: 'rgba(143,233,226,.1)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.18)', borderWidth: 1, borderColor: 'rgba(142,168,255,.5)', alignItems: 'center', justifyContent: 'center' }}><FileGlyph kind={f.kind} s={21} /></View>
                <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{f.name}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{sizeText(f.size)}</Text></View>
                <Pressable onPress={() => { tapLight(); setPickF(pickF.filter((x) => x !== f.id)); }} accessibilityLabel={'Remove ' + f.name} hitSlop={10}><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 14 }}>✕</Text></View></Pressable>
              </View>))
              : <View style={{ ...BOX, alignItems: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>No files added</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 6, textAlign: 'center', lineHeight: 18 }}>Tap the button above and choose files from this phone.</Text></View>}
          </View>
        )}
        <View style={{ marginTop: 14 }}><Btn main label={(isNew ? 'Create pack · ' : 'Save changes · ') + countText(pick.length, pickF.length)} onPress={saveEdit} /></View>
      </View>
    );
  }

  // ---- The list of packs ----
  const explain = (
    <View style={{ ...BOX, marginTop: 14 }}>
      <Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>What are Packs?</Text>
      <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>A pack is a saved list of papers that someone keeps asking you for, like a bank for a loan or an embassy for a visa. Make it once, then send it in one tap.</Text>
      {([['Choose papers', 'Pick the papers the bank, embassy or office asks for, or add files from Phone storage.'], ['Name the pack', 'For example Loan pack or Visa pack.'], ['Share as ZIP', 'One tap puts their pictures in a single ZIP to send or save.']] as const).map((x, i) => (
        <View key={x[0]} style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', borderWidth: 1, borderColor: 'rgba(142,168,255,.6)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{i + 1}</Text></View>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{x[0]}</Text><Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 1 }}>{x[1]}</Text></View>
        </View>))}
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12 }}>A pack keeps only the list. Your papers and files stay where they are, so nothing is copied or uploaded. Packs stay on this phone. Locked papers are never put in a ZIP.</Text>
    </View>
  );
  return (
    <View>
      <Soft><View style={{ marginTop: 14 }}><Btn main label="New pack" onPress={() => startEdit(null)} /></View></Soft>
      {note}
      {!packs.length ? <Soft delay={70}>{explain}</Soft> : (
        <Soft delay={70}>
          <Pressable onPress={() => { tapLight(); setHow(!how); }} accessibilityLabel="How Packs work" style={({ pressed }) => ({ marginTop: 12, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
              <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '800' }}>How Packs work</Text><Text style={{ color: '#8fe9e2', fontSize: 18, fontWeight: '800' }}>{how ? '−' : '+'}</Text>
            </View>
          </Pressable>
          {how ? explain : null}
        </Soft>
      )}
      {packs.map((p, i) => {
        const ps = packPapers(p, docs); const fl3 = packFiles(p, allFiles); const sd3 = packSend(p, docs, new Date(), allFiles);
        return (
          <Soft key={p.id} delay={110 + Math.min(i, 6) * 60}>
            <Pressable onPress={() => { setMsg(''); setView({ v: 'detail', id: p.id }); }} accessibilityLabel={'Open ' + p.name} style={({ pressed }) => ({ marginTop: 12, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
              <View style={{ padding: 14, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(142,168,255,.25)', borderWidth: 1, borderColor: 'rgba(142,168,255,.6)', alignItems: 'center', justifyContent: 'center' }}><FileGlyph kind="pack" s={24} /></View>
                  <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{p.name}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{ps.length || fl3.length ? countText(ps.length, fl3.length) : 'Nothing in it yet'}</Text></View>
                  <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
                </View>
                {ps.length || fl3.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {[...ps.map((d) => ({ id: 'd' + d.id, t: d.title, w: sd3.warn.some((w) => w.id === d.id) })), ...fl3.map((f) => ({ id: 'f' + f.id, t: f.name, w: false }))].slice(0, 3).map((x) => <Chip key={x.id} text={x.t} warn={x.w} />)}
                  {ps.length + fl3.length > 3 ? <Chip text={'and ' + (ps.length + fl3.length - 3) + ' more'} /> : null}
                </View> : null}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <Btn flex label="Open" onPress={() => { setMsg(''); setView({ v: 'detail', id: p.id }); }} />
                  <Btn flex main label="Share" disabled={!sd3.recs.length} onPress={() => { setMsg(''); setSend(p.id); }} />
                </View>
              </View>
            </Pressable>
          </Soft>
        );
      })}
      {popup}
    </View>
  );
}

// The papers shown in the chooser: by name or type, locked ones included (they are marked and never sent).
function useMemoList(docs: Doc[], q: string): Doc[] {
  return useMemo(() => { const w = q.trim().toLowerCase(); return docs.filter((d) => !w || (d.title || '').toLowerCase().includes(w) || typeOf(d).label.toLowerCase().includes(w)).sort((a, b) => (a.title || '').localeCompare(b.title || '')); }, [docs, q]);
}
