import React, { useState } from 'react';
import { View, Modal, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { SafeImage } from './SafeImage';
import { LineIcon } from './LineIcon';
import { PdfIcon, WarnIcon } from './PdfIcons';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { confirmDelete } from '../lib/dialog';
import { pickPages } from '../lib/photo';
import * as P from '../lib/pdfTools';
import type { PdfPick, PdfOut, Q, Corner, NumPos } from '../lib/pdfTools';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Out = PdfOut & { before?: number };
type Tool = { k: string; name: string; sub: string; icon: string; c: string; c2: string; group: string };
const TOOLS: Tool[] = [
  { k: 'merge', name: 'Merge PDF', sub: 'Join files into one', icon: 'merge', c: '#3f63f0', c2: '#1b2a8c', group: 'ORGANIZE' },
  { k: 'extract', name: 'Extract pages', sub: 'Keep chosen pages', icon: 'extract', c: '#8556ff', c2: '#3f1fa3', group: 'ORGANIZE' },
  { k: 'remove', name: 'Remove pages', sub: 'Take pages out', icon: 'remove', c: '#ee4a74', c2: '#8f1c48', group: 'ORGANIZE' },
  { k: 'rotate', name: 'Rotate pages', sub: 'Turn pages around', icon: 'rotate', c: '#10b0bd', c2: '#0a5a6e', group: 'ORGANIZE' },
  { k: 'compress', name: 'Compress', sub: 'Make the file smaller', icon: 'compress', c: '#17c291', c2: '#0a6a52', group: 'OPTIMIZE' },
  { k: 'pics', name: 'Pictures to PDF', sub: 'One picture per page', icon: 'pics', c: '#fba81a', c2: '#a85b00', group: 'CONVERT' },
  { k: 'words', name: 'Words to PDF', sub: 'Saved words of a paper', icon: 'words', c: '#fa6f1a', c2: '#9e3a08', group: 'CONVERT' },
  { k: 'numbers', name: 'Page numbers', sub: 'Number every page', icon: 'numbers', c: '#3aa0f5', c2: '#1b60b0', group: 'EDIT' },
  { k: 'mark', name: 'Watermark', sub: 'Text across every page', icon: 'mark', c: '#bb55ff', c2: '#6c20b4', group: 'EDIT' },
  { k: 'crop', name: 'Crop margins', sub: 'Trim the edges', icon: 'crop', c: '#18b8cf', c2: '#0b6f8c', group: 'EDIT' },
  { k: 'sign', name: 'Sign or stamp', sub: 'Put a picture on a page', icon: 'sign', c: '#3fbd56', c2: '#1f6e34', group: 'EDIT' },
  { k: 'info', name: 'File info', sub: 'Title, author and more', icon: 'info', c: '#fdc928', c2: '#b27f00', group: 'EDIT' },
];
const GROUPS = ['ORGANIZE', 'OPTIMIZE', 'CONVERT', 'EDIT'];
const card = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;

function Btn({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const t = <Text style={{ color: W, fontSize: primary ? 16 : 14, fontWeight: '800' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
      {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>{t}</LinearGradient>
        : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}>{t}</View>}
    </Pressable>
  );
}
const Note = ({ t, warn }: { t: string; warn?: boolean }) => warn
  ? <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,184,77,.55)', backgroundColor: 'rgba(255,184,77,.14)' }}><WarnIcon size={24} /><Text style={{ flex: 1, color: '#ffd593', fontSize: 12.5, fontWeight: '700', lineHeight: 18 }}>{t}</Text></View>
  : <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{t}</Text>;
/** One numbered step, so every tool reads the same way: choose, set, make. */
function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={{ ...card, marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{n}</Text></View>
        <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}
function Chips<T extends string | number>({ items, value, onChange }: { items: { k: T; name: string }[]; value: T; onChange: (k: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((x) => (<Pressable key={String(x.k)} onPress={() => { light(); onChange(x.k); }} accessibilityLabel={x.name}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: value === x.k ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: value === x.k ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x.name}</Text></View></Pressable>))}
    </View>
  );
}
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (<View style={{ marginTop: 12 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>{label}</Text>{children}</View>);
function Pick({ icon, title, sub, onPress, disabled }: { icon: string; title: string; sub?: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={title} style={{ opacity: disabled ? 0.5 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.55)', backgroundColor: 'rgba(142,168,255,.08)' }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={icon as any} c="#fff" size={21} /></View>
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{title}</Text>{sub ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{sub}</Text> : null}</View>
        <Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>{disabled ? '' : 'Choose'}</Text>
      </View>
    </Pressable>
  );
}
const num = (v: string, lo: number, hi: number) => /^\d{1,4}$/.test(v.trim()) && +v >= lo && +v <= hi;

/** AI Studio, part 4: PDF tools made on the phone. */
export function PdfToolsSheet({ docs, otx, onClose }: { docs: Doc[]; otx: Record<string, string>; onClose: () => void }) {
  const [tool, setTool] = useState(''); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [out, setOut] = useState<Out | null>(null);
  const [files, setFiles] = useState<PdfPick[]>([]); const [file, setFile] = useState<PdfPick | null>(null); const [n, setN] = useState(0);
  const [rng, setRng] = useState(''); const [err, setErr] = useState('');
  const [pics, setPics] = useState<string[]>([]); const [q, setQ] = useState<Q>('medium'); const [cmode, setCmode] = useState(0); const [wd, setWd] = useState(0);
  const [deg, setDeg] = useState<90 | 180 | 270>(90); const [allp, setAllp] = useState(0);
  const [npos, setNpos] = useState<NumPos>('center'); const [nstart, setNstart] = useState('1'); const [ntot, setNtot] = useState(0);
  const [wm, setWm] = useState('CONFIDENTIAL'); const [wop, setWop] = useState(0.25); const [cp, setCp] = useState(5);
  const [sig, setSig] = useState(''); const [spage, setSpage] = useState('1'); const [scorner, setScorner] = useState<Corner>('br'); const [ssize, setSsize] = useState(25);
  const [meta, setMeta] = useState<P.Meta>({ title: '', author: '', subject: '', keywords: '' });
  const web = Platform.OS === 'web'; const withDocs = docs.filter((d) => otx && otx[String(d.id)]); const cur = TOOLS.find((t) => t.k === tool);

  const reset = () => { setMsg(''); setOut(null); setErr(''); };
  const open = (k: string) => { light(); setTool(k); setFile(null); setN(0); setFiles([]); setRng(''); reset(); setPics([]); setWd(0); setSig(''); };
  const back = () => { if (tool) { setTool(''); reset(); } else onClose(); };
  const run = async (label: string, f: () => Promise<Out>) => {
    setBusy(label); setMsg(''); setOut(null); setErr('');
    try { setOut(await f()); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }
    catch (e: any) { const m = String((e && e.message) || ''); setMsg(m === 'pages' ? 'The result would have too many pages.' : m === 'web' ? 'Making PDFs is not available on this device.' : m === 'latin' ? 'The watermark can only use letters, numbers and common signs (no Chinese, Arabic and similar writing).' : m === 'none' ? 'That would leave no pages.' : 'Could not make the PDF. Please try again.'); }
    setBusy('');
  };
  const choose = async (multi: boolean): Promise<PdfPick[]> => {
    reset(); let got: PdfPick[] = []; try { got = await P.pickPdfs(multi); } catch (e) { setMsg('Could not open the file picker.'); return []; }
    const ok: PdfPick[] = []; for (const p of got) { const pr = await P.pdfProblem(p); if (pr) setMsg(pr); else ok.push(p); } return ok;
  };
  const choose1 = async () => { const ok = await choose(false); if (ok[0]) { setFile(ok[0]); try { const b = await P.readB64(ok[0].uri); setN(await P.pageCountB64(b)); if (tool === 'info') setMeta(await P.readMetaB64(b)); } catch (e) { setN(0); } setRng(''); } };
  const pickPics = async () => { reset(); try { setPics(await pickPages()); } catch (e) { setMsg('Could not open the pictures.'); } };
  const one = async (f: (b: string) => Promise<{ b64: string; pages: number }>) => { const r = await f(await P.readB64(file!.uri)); return P.savePdf(r.b64, r.pages); };
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= files.length) return; const a = [...files]; [a[i], a[j]] = [a[j], a[i]]; setFiles(a); };

  const fileStep = (title = 'Choose a PDF') => (
    <Step n={1} title={title}>
      <Pick icon="permit" title={file ? file.name : 'Choose a PDF file'} sub={file ? n + (n === 1 ? ' page' : ' pages') + ' · ' + P.sizeText(file.size) : 'Up to ' + P.MAX_PDF_MB + ' MB'} disabled={web || !!busy} onPress={choose1} />
    </Step>
  );
  const make = (n2: number, label: string, onPress: () => void, disabled: boolean) => (<Step n={n2} title="Make it"><Btn label={label} disabled={web || !!busy || disabled} onPress={onPress} />{msg && !out ? <Note warn t={msg} /> : null}</Step>);
  const ready = !!file && n > 0;

  let body: React.ReactNode = null;
  if (!tool) {
    body = (
      <>
        {web ? <Note warn t="PDF tools are not available on this device." /> : null}
        {GROUPS.map((g) => (
          <View key={g}>
            <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 20, marginBottom: 10 }}>{g}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
              {TOOLS.filter((t) => t.group === g).map((t) => (
                <Pressable key={t.k} onPress={() => open(t.k)} accessibilityLabel={t.name} style={({ pressed }) => ({ width: '48.5%', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <View style={{ height: 122, borderRadius: 24, borderWidth: 1.2, borderColor: t.c + 'cc', overflow: 'hidden', padding: 13, justifyContent: 'space-between' }}>
                    <LinearGradient colors={[t.c + 'e6', t.c2 + 'f2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,14,40,.18)' }} />
                    <LinearGradient colors={['rgba(255,255,255,.12)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 56 }} />
                    <View pointerEvents="none" style={{ position: 'absolute', right: -14, bottom: -14, opacity: 0.16 }}><PdfIcon k={t.icon} size={96} /></View>
                    <View style={{ width: 46, height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.5)', backgroundColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center' }}><PdfIcon k={t.icon} size={30} /></View>
                    <View><Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{t.name}</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.85)', fontSize: 11, marginTop: 2 }}>{t.sub}</Text></View>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Note t="Everything is made on this phone and nothing is uploaded. Locking or unlocking a PDF with a password, and turning a PDF into Word, Excel or pictures, need tools this phone does not have, so they are not offered." />
      </>
    );
  } else if (tool === 'merge') {
    body = (
      <>
        <Step n={1} title="Choose the PDF files">
          {files.map((f, i) => (
            <View key={f.uri + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{i + 1}. {f.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{P.sizeText(f.size)}</Text></View>
              <Pressable onPress={() => { light(); move(i, -1); }} accessibilityLabel="Move up"><Text style={{ color: i ? W : dim, fontSize: 20, paddingHorizontal: 6 }}>↑</Text></Pressable>
              <Pressable onPress={() => { light(); move(i, 1); }} accessibilityLabel="Move down"><Text style={{ color: i < files.length - 1 ? W : dim, fontSize: 20, paddingHorizontal: 6 }}>↓</Text></Pressable>
              <Pressable onPress={() => confirmDelete('this file', () => { setFiles(files.filter((_, j) => j !== i)); reset(); }, { title: 'Remove this file?', yes: 'Remove' })} accessibilityLabel={'Remove ' + f.name}><Text style={{ color: '#ff9aa9', fontSize: 20, paddingHorizontal: 6 }}>×</Text></Pressable>
            </View>
          ))}
          <View style={{ marginTop: files.length ? 12 : 0 }}><Pick icon="permit" title={files.length ? 'Add more PDF files' : 'Choose PDF files'} sub="Joined in the order shown" disabled={web || !!busy} onPress={async () => { const ok = await choose(true); if (ok.length) setFiles([...files, ...ok]); }} /></View>
        </Step>
        {make(2, 'Merge into one PDF', () => run('Merging…', async () => { const list: string[] = []; for (const f of files) list.push(await P.readB64(f.uri)); const r = await P.mergeB64(list); return P.savePdf(r.b64, r.pages); }), files.length < 2)}
        {files.length === 1 ? <Note t="Choose at least two files." /> : null}
      </>
    );
  } else if (tool === 'extract' || tool === 'remove') {
    const rm = tool === 'remove';
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title={rm ? 'Pages to remove' : 'Pages to keep'}>
            <Inp value={rng} onChangeText={(v: string) => { setRng(v); setErr(''); reset(); }} placeholder="e.g. 1-3, 5" />
            {err ? <Note warn t={err} /> : <Note t={rm ? 'Type the pages to take out. The others stay.' : 'Type the pages to keep. They are put in the order you type, so 3, 1 puts page 3 first.'} />}
          </Step>
        ) : null}
        {ready ? make(3, rm ? 'Remove the pages' : 'Make a new PDF', () => { const r = P.parseRanges(rng, n); if (typeof r === 'string') { setErr(r); return; } const keep = rm ? P.keepPages(r, n) : r; if (!keep.length) { setMsg('That would leave no pages.'); return; } run('Making the PDF…', () => one((b) => P.extractB64(b, keep))); }, false) : null}
        <Note t="The original file is not changed." />
      </>
    );
  } else if (tool === 'rotate') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="How to turn it">
            <Chips items={[{ k: 90 as const, name: '90° right' }, { k: 180 as const, name: 'Upside down' }, { k: 270 as const, name: '90° left' }]} value={deg} onChange={setDeg} />
            <Field label="WHICH PAGES"><EqPills tabs={['All pages', 'Some pages']} index={allp} onChange={(i: number) => { setAllp(i); setErr(''); }} colors={['#8ea8ff', '#b794ff']} fontSize={12.5} /></Field>
            {allp ? <Field label="PAGES"><Inp value={rng} onChangeText={(v: string) => { setRng(v); setErr(''); }} placeholder="e.g. 2, 4-5" />{err ? <Note warn t={err} /> : null}</Field> : null}
          </Step>
        ) : null}
        {ready ? make(3, 'Rotate', () => { let pg: number[] | 'all' = 'all'; if (allp) { const r = P.parseRanges(rng, n); if (typeof r === 'string') { setErr(r); return; } pg = r; } run('Turning the pages…', () => one((b) => P.rotateB64(b, deg, pg))); }, false) : null}
      </>
    );
  } else if (tool === 'compress') {
    body = (
      <>
        <View><EqPills tabs={['From pictures', 'From a PDF']} index={cmode} onChange={(i: number) => { setCmode(i); reset(); }} colors={['#7df0c6', '#8ea8ff']} fontSize={12.5} /></View>
        {cmode === 0 ? (
          <>
            <Step n={1} title="Choose the pictures"><Pick icon="photo" title={pics.length ? pics.length + (pics.length === 1 ? ' picture chosen' : ' pictures chosen') : 'Choose pictures'} sub="Scans or photos of your pages" disabled={web || !!busy} onPress={pickPics} /></Step>
            <Step n={2} title="How sharp should it stay?"><Chips items={P.QUALITY.map((x) => ({ k: x.k, name: x.name }))} value={q} onChange={setQ} /></Step>
            {make(3, 'Make a smaller PDF', () => run('Shrinking…', async () => { const FS = await import('expo-file-system/legacy'); let before = 0; for (const p of pics) { const i: any = await FS.getInfoAsync(p); before += Number(i && i.size) || 0; } const r = await P.picturesToPdf(pics, q); return { ...(await P.savePdf(r.b64, r.pages)), before }; }), !pics.length)}
          </>
        ) : (
          <>
            {fileStep()}
            <Note t="This saves the PDF again in a tidier way and removes its author and title. Pictures inside it are not shrunk, so a scanned PDF may stay about the same size. For a big saving, use the pictures way." />
            {ready ? make(2, 'Tidy the PDF', () => run('Working…', async () => { const r = await P.tidyB64(await P.readB64(file!.uri)); return { ...(await P.savePdf(r.b64, r.pages)), before: file!.size }; }), false) : null}
          </>
        )}
      </>
    );
  } else if (tool === 'pics') {
    body = (
      <>
        <Step n={1} title="Choose the pictures">
          <Pick icon="photo" title={pics.length ? pics.length + (pics.length === 1 ? ' picture chosen' : ' pictures chosen') : 'Choose pictures'} sub="Each picture becomes one page" disabled={web || !!busy} onPress={pickPics} />
          {pics.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{pics.slice(0, 8).map((u, i) => (<SafeImage key={u + i} source={{ uri: u }} style={{ width: 54, height: 72, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />))}</View> : null}
        </Step>
        {make(2, 'Make a PDF', () => run('Making the PDF…', async () => { const r = await P.picturesToPdf(pics, 'high'); return P.savePdf(r.b64, r.pages); }), !pics.length)}
      </>
    );
  } else if (tool === 'words') {
    body = withDocs.length ? (
      <>
        <Step n={1} title="Choose a paper">
          {withDocs.map((d) => (<Pressable key={d.id} onPress={() => { light(); setWd(d.id); reset(); }} accessibilityLabel={d.title}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: wd === d.id ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: wd === d.id ? 'rgba(142,168,255,.25)' : 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text></View></Pressable>))}
        </Step>
        {make(2, 'Make a PDF of the words', () => run('Making the PDF…', async () => { const d = docs.find((x) => x.id === wd)!; return P.wordsToPdf(d.title, otx[String(d.id)] || ''); }), !wd)}
      </>
    ) : <Note warn t="No words are saved yet. Scan a paper in AI Studio first." />;
  } else if (tool === 'numbers') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="Where and from which number">
            <Chips items={[{ k: 'left' as const, name: 'Left' }, { k: 'center' as const, name: 'Middle' }, { k: 'right' as const, name: 'Right' }]} value={npos} onChange={setNpos} />
            <Field label="FIRST PAGE NUMBER"><Inp value={nstart} onChangeText={(v: string) => { setNstart(v); setErr(''); }} placeholder="1" keyboardType="number-pad" />{err ? <Note warn t={err} /> : null}</Field>
            <Field label="STYLE"><EqPills tabs={['1, 2, 3', '1 / 3']} index={ntot} onChange={setNtot} colors={['#8ea8ff', '#b794ff']} fontSize={12.5} /></Field>
          </Step>
        ) : null}
        {ready ? make(3, 'Add page numbers', () => { if (!num(nstart, 1, 9999)) { setErr('Not valid number. Use 1 to 9999.'); return; } run('Numbering…', () => one((b) => P.numbersB64(b, { pos: npos, start: +nstart, ofTotal: !!ntot }))); }, false) : null}
      </>
    );
  } else if (tool === 'mark') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="The watermark">
            <Field label="TEXT"><Inp value={wm} onChangeText={(v: string) => { setWm(v.slice(0, 24)); setErr(''); }} placeholder="e.g. COPY" autoCapitalize="characters" />{err ? <Note warn t={err} /> : null}</Field>
            <Field label="HOW STRONG"><Chips items={[{ k: 0.15, name: 'Light' }, { k: 0.25, name: 'Medium' }, { k: 0.45, name: 'Strong' }]} value={wop} onChange={setWop} /></Field>
          </Step>
        ) : null}
        {ready ? make(3, 'Add the watermark', () => { if (!wm.trim()) { setErr('Type the words to show.'); return; } run('Adding…', () => one((b) => P.watermarkB64(b, wm.trim(), wop))); }, false) : null}
      </>
    );
  } else if (tool === 'crop') {
    body = (
      <>
        {fileStep()}
        {ready ? (<Step n={2} title="How much to trim from each edge"><Chips items={[{ k: 3, name: 'A little' }, { k: 5, name: 'Some' }, { k: 8, name: 'More' }, { k: 12, name: 'A lot' }]} value={cp} onChange={setCp} /><Note t="The same amount is trimmed from all four sides of every page. Nothing is deleted from the file, the edges are only hidden." /></Step>) : null}
        {ready ? make(3, 'Crop the pages', () => run('Cropping…', () => one((b) => P.cropB64(b, cp))), false) : null}
      </>
    );
  } else if (tool === 'sign') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <>
            <Step n={2} title="Choose the picture">
              <Pick icon="photo" title={sig ? 'Picture chosen' : 'Choose a picture'} sub="A signature, stamp or logo. A picture with a clear background looks best." disabled={!!busy} onPress={async () => { reset(); try { const g = await pickPages(); if (g[0]) setSig(g[0]); } catch (e) { setMsg('Could not open the picture.'); } }} />
              {sig ? <View style={{ marginTop: 12 }}><SafeImage source={{ uri: sig }} style={{ width: 120, height: 64, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.9)' }} resizeMode="contain" /></View> : null}
            </Step>
            <Step n={3} title="Where to put it">
              <Field label="PAGE"><Inp value={spage} onChangeText={(v: string) => { setSpage(v); setErr(''); }} placeholder="1" keyboardType="number-pad" />{err ? <Note warn t={err} /> : null}</Field>
              <Field label="CORNER"><Chips items={[{ k: 'tl' as const, name: 'Top left' }, { k: 'tr' as const, name: 'Top right' }, { k: 'bl' as const, name: 'Bottom left' }, { k: 'br' as const, name: 'Bottom right' }]} value={scorner} onChange={setScorner} /></Field>
              <Field label="SIZE"><Chips items={[{ k: 15, name: 'Small' }, { k: 25, name: 'Medium' }, { k: 40, name: 'Large' }]} value={ssize} onChange={setSsize} /></Field>
            </Step>
            {make(4, 'Put it on the page', () => { if (!num(spage, 1, n)) { setErr('Not valid number. This PDF has ' + n + (n === 1 ? ' page.' : ' pages.')); return; } run('Adding…', async () => { const M = await import('expo-image-manipulator'); const ref = await M.ImageManipulator.manipulate(sig).resize({ width: 800 }).renderAsync(); const o = await ref.saveAsync({ format: M.SaveFormat.PNG }); const img = { b64: await P.readB64(o.uri), png: true }; return one((b) => P.stampB64(b, img, { page: +spage, corner: scorner, widthPct: ssize })); }); }, !sig)}
            <Note t="This puts a picture on the page. It is not a legally certified digital signature." />
          </>
        ) : null}
      </>
    );
  } else if (tool === 'info') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="The file's details">
            {([['TITLE', 'title'], ['AUTHOR', 'author'], ['SUBJECT', 'subject'], ['KEYWORDS (SEPARATE WITH COMMAS)', 'keywords']] as const).map(([l, k]) => (<Field key={k} label={l}><Inp value={meta[k]} onChangeText={(v: string) => { setMeta({ ...meta, [k]: v }); reset(); }} placeholder="Empty" /></Field>))}
            <Note t="These are stored inside the file and show in other PDF apps. Empty them to remove the details." />
          </Step>
        ) : null}
        {ready ? make(3, 'Save the details', () => run('Saving…', () => one((b) => P.writeMetaB64(b, meta))), false) : null}
      </>
    );
  }

  return (
    <Modal animationType="slide" onRequestClose={back} statusBarTranslucent>
      <RecordPage title={cur ? cur.name : 'PDF Tools'} sub={cur ? cur.sub : 'Made on this phone, nothing is uploaded'} onBack={back} still>
          {body}
          {busy ? <View style={{ ...card, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" /><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{busy}</Text></View> : null}
          {out ? (
            <View style={{ ...card, marginTop: 12, borderColor: '#5ee7b5' }}>
              <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{out.pages} {out.pages === 1 ? 'page' : 'pages'} · {P.sizeText(out.bytes)}</Text>
              {out.before ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{out.bytes < out.before ? 'Before ' + P.sizeText(out.before) + ', now ' + Math.round((1 - out.bytes / out.before) * 100) + '% smaller.' : 'Before ' + P.sizeText(out.before) + '. It did not get smaller. Try the pictures way or a lower quality.'}</Text> : null}
              <Btn label="Share the PDF" onPress={async () => { light(); if (!(await P.sharePdf(out))) setMsg('Could not open sharing on this phone.'); }} />
              <Note t="The file is named Document-my-life-export and stays in this phone's temporary space until you share or save it." />
              {msg ? <Note warn t={msg} /> : null}
            </View>
          ) : null}
      </RecordPage>
    </Modal>
  );
}
