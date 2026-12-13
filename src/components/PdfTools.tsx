import { holdAnim } from '../lib/liveGate';
import { freeUse, freeBack } from '../lib/freeUse';
import { usePro } from '../lib/pro';
import { openPaywall } from '../components/Paywall';
import React, { useState } from 'react';
import { TurnIcon } from './TurnIcon';
import { View, Modal, Platform, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { SafeImage } from './SafeImage';
import { Tile } from './ColUi';
import { MoveBtn } from './MoveBtn';
import { ToolAbout, PDF_ABOUT } from './ToolAbout';
import { copyText } from './DocShare';
import { WordToPdfSheet } from './WordToPdf';
import { LineIcon } from './LineIcon';
import { PdfIcon, Notice } from './PdfIcons';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { FileCheck, PdfSafety } from './FileCheck';
import { confirmDelete } from '../lib/dialog';
import { pickPages, scanPages } from '../lib/photo';
import { ocrOnPhone, MAX_OCR_PAGES } from '../lib/pdfOcr';
import { usePageBg } from '../lib/usePageBg';
import { picturesOnPhone, picturesOnPhoneOk, MAX_PICTURE_PAGES } from '../lib/pdfPictures';
import * as P from '../lib/pdfTools';
import type { PdfPick, PdfOut, Q, Corner, NumPos } from '../lib/pdfTools';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';
import { useStored } from '../lib/store';
import { PlainWork, Rise, failWork } from './LiveWork';
import { SignPad } from './SignPad';
import { DragPlace, DragPad, type At } from './DragPlace';
import { DragList } from './DragList';
import { CropPad, type Margins } from './CropPad';
import { clearBackground } from '../lib/sigImage';
import { stampToPng, stampPngOk } from '../lib/stampPng';
import { qrToPng } from '../lib/qrPng';
import { useCompany } from '../lib/useCompany';
import { useMySign } from '../lib/mySign';
import { stampReady, mergeStamp } from '../lib/stamp';
import { EMPTY_FILES, live, readableFile, wordsOfFile, kindMeta, kindOf, pickFiles, type FileStore, type FileRec } from '../lib/files';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Out = PdfOut & { before?: number; parts?: PdfOut[] };
type Tool = { k: string; name: string; sub: string; icon: string; c: string; c2: string; group: string };
const TOOLS: Tool[] = [
  { k: 'word2pdf', name: 'Word to PDF', sub: 'On this phone or online', icon: 'words', c: '#e5405e', c2: '#8a1c3a', group: 'CONVERT' },
  { k: 'toword', name: 'PDF to Word', sub: 'Keeps the layout', icon: 'toword', c: '#f2594a', c2: '#9a2a1f', group: 'CONVERT' },
  { k: 'pics', name: 'Pictures to PDF', sub: 'One picture per page', icon: 'pics', c: '#e5405e', c2: '#8a1c3a', group: 'CONVERT' },
  { k: 'toexcel', name: 'PDF to Excel', sub: 'Tables into cells', icon: 'toexcel', c: '#f2594a', c2: '#9a2a1f', group: 'CONVERT' },
  { k: 'topics', name: 'PDF to pictures', sub: 'One picture per page', icon: 'topics', c: '#e5405e', c2: '#8a1c3a', group: 'CONVERT' },
  { k: 'toppt', name: 'PDF to PowerPoint', sub: 'Each page a slide', icon: 'toppt', c: '#f2594a', c2: '#9a2a1f', group: 'CONVERT' },
  { k: 'words', name: 'Text to PDF', sub: 'Words only, plain layout', icon: 'words', c: '#e5405e', c2: '#8a1c3a', group: 'CONVERT' },
  { k: 'ocr', name: 'Make searchable', sub: 'Words of a scan', icon: 'ocr', c: '#f2594a', c2: '#9a2a1f', group: 'CONVERT' },
  { k: 'compress', name: 'Compress', sub: 'Make the file smaller', icon: 'compress', c: '#17c291', c2: '#0a6a52', group: 'OPTIMIZE' },
  { k: 'size', name: 'Page size', sub: 'A4, Letter and more', icon: 'size', c: '#2fbf6b', c2: '#146b38', group: 'OPTIMIZE' },
  { k: 'zip', name: 'Make a ZIP', sub: 'Pack files into one', icon: 'zip', c: '#22b8a0', c2: '#0f6b5e', group: 'OPTIMIZE' },
  { k: 'merge', name: 'Merge PDF', sub: 'Join files into one', icon: 'merge', c: '#f59e0b', c2: '#a35a00', group: 'ORGANIZE' },
  { k: 'split', name: 'Split PDF', sub: 'Make several files', icon: 'split', c: '#f97316', c2: '#9a3412', group: 'ORGANIZE' },
  { k: 'extract', name: 'Extract pages', sub: 'Keep chosen pages', icon: 'extract', c: '#f59e0b', c2: '#a35a00', group: 'ORGANIZE' },
  { k: 'remove', name: 'Remove pages', sub: 'Take pages out', icon: 'remove', c: '#f97316', c2: '#9a3412', group: 'ORGANIZE' },
  { k: 'rotate', name: 'Rotate pages', sub: 'Turn pages around', icon: 'rotate', c: '#f59e0b', c2: '#a35a00', group: 'ORGANIZE' },
  { k: 'organize', name: 'Organize pages', sub: 'Move, copy, add blank', icon: 'organize', c: '#f97316', c2: '#9a3412', group: 'ORGANIZE' },
  { k: 'sign', name: 'Sign or stamp', sub: 'Picture on a page', icon: 'sign', c: '#a855f7', c2: '#5a1f9e', group: 'EDIT' },
  { k: 'form', name: 'Fill form', sub: 'Fill in a form', icon: 'form', c: '#7f5af0', c2: '#3b2a96', group: 'EDIT' },
  { k: 'numbers', name: 'Page numbers', sub: 'Number every page', icon: 'numbers', c: '#9b59ff', c2: '#4a1fa0', group: 'EDIT' },
  { k: 'mark', name: 'Watermark', sub: 'Words on every page', icon: 'mark', c: '#b44cff', c2: '#6a1fb0', group: 'EDIT' },
  { k: 'crop', name: 'Crop margins', sub: 'Trim the edges', icon: 'crop', c: '#8a6bff', c2: '#3d2a9e', group: 'EDIT' },
  { k: 'headfoot', name: 'Header and footer', sub: 'Text top and bottom', icon: 'headfoot', c: '#c056e8', c2: '#7a1f9e', group: 'EDIT' },
  { k: 'info', name: 'File info', sub: 'Details and safety', icon: 'info', c: '#9d7bff', c2: '#4b34a8', group: 'EDIT' },
];
const GROUPS = ['CONVERT', 'OPTIMIZE', 'ORGANIZE', 'EDIT'];
const card = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;

export function Btn({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const t = <Text style={{ color: W, fontSize: primary ? 16 : 14, fontWeight: '800' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
      {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>{t}</LinearGradient>
        : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}>{t}</View>}
    </Pressable>
  );
}
/** Small labels that show a tool can use Adobe online or the AI model. */
export const TOOL_TAGS: Record<string, ('Adobe' | 'AI')[]> = { toword: ['Adobe'], toexcel: ['Adobe'], toppt: ['Adobe'], topics: ['Adobe'], ocr: ['Adobe'], word2pdf: ['Adobe'], pdf: ['Adobe'], askdocs: ['AI', 'Adobe'], summary: ['AI'], translate: ['AI'], ask: ['AI'], details: ['AI'], compare: ['AI'] };
export function ToolTags({ tags }: { tags?: ('Adobe' | 'AI')[] }) {
  if (!tags || !tags.length) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {tags.map((g) => (
        <View key={g} style={{ paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999, borderWidth: 1, borderColor: g === 'AI' ? 'rgba(201,179,255,.7)' : 'rgba(255,140,140,.7)', backgroundColor: g === 'AI' ? 'rgba(183,148,255,.25)' : 'rgba(242,89,74,.25)' }}>
          <Text style={{ color: g === 'AI' ? '#d9c8ff' : '#ffc2bd', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 }}>{g}</Text>
        </View>
      ))}
    </View>
  );
}
export const TagLegend = () => <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 17, marginTop: 12 }}>A tool with Adobe can also be done online with Adobe, for a closer match. A tool with AI can use the AI model.</Text>;

/** Puts the tool back to how it was before anything was chosen. */
export function StartAgain({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }} accessibilityLabel="Start again" style={{ alignItems: 'center', width: 52 }}>
      <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(94,231,223,.2)', borderWidth: 1.2, borderColor: 'rgba(143,233,226,.75)', alignItems: 'center', justifyContent: 'center' }}>
        <TurnIcon dir="left" size={22} />
      </View>
      <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '700', marginTop: 3 }}>Clear</Text>
    </Pressable>
  );
}
export const Note = ({ t, warn }: { t: string; warn?: boolean }) => warn
  ? <Notice kind="error" title="Could not finish" text={t} />
  : <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{t}</Text>;
/** One numbered step, so every tool reads the same way: choose, set, make. */
export function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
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
export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (<View style={{ marginTop: 12 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>{label}</Text>{children}</View>);
function DragPlaceHF({ aspect, hh, hf, hhAt, hfAt, setHh, setHf }: { aspect: number; hh: string; hf: string; hhAt: At; hfAt: At; setHh: (a: At) => void; setHf: (a: At) => void }) {
  const [w, setW] = useState(280); const W = Math.min(w, 330); const H = Math.round(W / (aspect || 0.707));
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
      {hh ? <View style={{ marginBottom: 10 }}><Text style={{ color: dim, fontSize: 11, fontWeight: '700', marginBottom: 4 }}>HEADER</Text><DragPad aspect={aspect} at={hhAt} fw={0.4} fh={0.04} onAt={setHh} label="Page 1"><Text numberOfLines={1} style={{ color: '#26307a', fontSize: 10, fontWeight: '700' }}>{hh}</Text></DragPad></View> : null}
      {hf ? <View><Text style={{ color: dim, fontSize: 11, fontWeight: '700', marginBottom: 4 }}>FOOTER</Text><DragPad aspect={aspect} at={hfAt} fw={0.4} fh={0.04} onAt={setHf} label="Page 1"><Text numberOfLines={1} style={{ color: '#26307a', fontSize: 10, fontWeight: '700' }}>{hf}</Text></DragPad></View> : null}
    </View>
  );
}
export function Pick({ icon, title, sub, onPress, disabled }: { icon: string; title: string; sub?: string; onPress: () => void; disabled?: boolean }) {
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
type SItem = { pic: string; page: string; corner: Corner; size: number; at: At; pa: number; pg: number; err: string };
const mkItem = (size: number): SItem => ({ pic: '', page: '1', corner: 'br', size, at: { x: 0.62, y: 0.88 }, pa: 2, pg: 0.707, err: '' });
const num = (v: string, lo: number, hi: number) => /^\d{1,4}$/.test(v.trim()) && +v >= lo && +v <= hi;

/** AI Studio, part 4: PDF tools made on the phone. */
export function PdfToolsSheet({ docs, otx, onClose, start, stampCo, qr }: { docs: Doc[]; otx: Record<string, string>; onClose: () => void; start?: string; stampCo?: string; qr?: { text: string; color: string } }) {
  const [tool, setTool] = useState(start || ''); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [out, setOut] = useState<Out | null>(null);
  const [files, setFiles] = useState<PdfPick[]>([]); const [file, setFile] = useState<PdfPick | null>(null); const [n, setN] = useState(0);
  const [rng, setRng] = useState(''); const [err, setErr] = useState('');
  const [pics, setPics] = useState<string[]>([]); const [q, setQ] = useState<Q>('medium'); const [cmode, setCmode] = useState(0); const [wd, setWd] = useState(0);
  const [deg, setDeg] = useState<90 | 180 | 270>(90); const [allp, setAllp] = useState(0);
  const [npos, setNpos] = useState<NumPos>('center'); const [nstart, setNstart] = useState('1'); const [ntot, setNtot] = useState(0);
  const [wm, setWm] = useState('CONFIDENTIAL'); const [wop, setWop] = useState(0.25); const [cp, setCp] = useState(5);
  const [pgAsp, setPgAsp] = useState(0.707);
  const corner = (c: Corner, wp: number, pa: number, asp: number): At => { const fw = wp / 100; const fh = (fw / pa) * asp; const mx = 0.04, my = 0.04; return { x: c === 'tl' || c === 'bl' ? mx : Math.max(0, 1 - fw - mx), y: c === 'tl' || c === 'tr' ? my : Math.max(0, 1 - fh - my) }; };
  const [pnAt, setPnAt] = useState<At>({ x: 0.43, y: 0.93 }); const [wmAt, setWmAt] = useState<At>({ x: 0.25, y: 0.46 }); const [hhAt, setHhAt] = useState<At>({ x: 0.3, y: 0.04 }); const [hfAt, setHfAt] = useState<At>({ x: 0.3, y: 0.93 });
  const [cm, setCm] = useState<Margins>({ l: 0.05, t: 0.05, r: 0.05, b: 0.05 });
  const [tText, setTText] = useState(''); const [tSize, setTSize] = useState(14); const [tPage, setTPage] = useState('1'); const [tAt, setTAt] = useState<At>({ x: 0.3, y: 0.45 }); const [ord, setOrd] = useState<number[]>([]);
  const ctr = (a: At, fw: number, fh: number) => ({ x: a.x + fw / 2, y: a.y + fh / 2 });
  const [showPad, setShowPad] = useState(false); const [sigBusy, setSigBusy] = useState(false);
  // The company stamps and signatures saved in My Life, so they can be put on a PDF without drawing or photographing them again.
  const [, , cos] = useCompany(); const mySign = useMySign();
  const myStamps = cos.list.map((c) => ({ id: c.id, name: c.name, def: cos.profileOf(c.id).stamp })).filter((x) => stampReady(x.def));
  const sigOf = (): string => mySign.sign;
  const useStamp = async (id: string) => {
    const x = myStamps.find((y) => y.id === id); if (!x) return;
    if (!stampPngOk()) { setMsg('Putting your stamp on a PDF needs the Android app.'); return; }
    reset(); setSigBusy(true); try { upd('stamp', { pic: await stampToPng(mergeStamp(x.def)), err: '' }); setSmode((m) => m || 'stamp'); } catch (e) { setMsg('Could not make the stamp picture. Please try again.'); } setSigBusy(false);
  };
  const useSaved = () => { const u = sigOf(); if (u) { reset(); upd('sign', { pic: u, err: '' }); } };
  const autoDone = React.useRef(false); const qrDone = React.useRef(false);
  React.useEffect(() => { if (qr && qr.text && start === 'sign' && !qrDone.current) { qrDone.current = true; if (!stampPngOk()) { setMsg('Putting a QR code on a PDF needs the Android app.'); return; } setSigBusy(true); qrToPng(qr.text, qr.color).then((u) => { if (u) { reset(); upd('stamp', { pic: u, err: '' }); setSmode((m) => m || 'stamp'); } else setMsg('This QR code is too long. Make it shorter.'); }).catch(() => setMsg('Could not make the QR picture. Please try again.')).then(() => setSigBusy(false)); } }, [qr && qr.text]);
  React.useEffect(() => { if (stampCo && start === 'sign' && !autoDone.current && cos.ready && myStamps.some((y) => y.id === stampCo)) { autoDone.current = true; useStamp(stampCo); } }, [stampCo, cos.ready, myStamps.length]);
  // Sign or stamp: what to put on the PDF (the signature, the stamp, or both). Each one has its own picture, page, place and size.
  const [smode, setSmode] = useState<'' | 'sign' | 'stamp' | 'both'>('');
  const [sgn, setSgn] = useState<SItem>(mkItem(20)); const [stp, setStp] = useState<SItem>(mkItem(25));
  const upd = (k: 'sign' | 'stamp', p: Partial<SItem>) => (k === 'sign' ? setSgn : setStp)((x) => ({ ...x, ...p }));
  const itemOf = (k: 'sign' | 'stamp') => (k === 'sign' ? sgn : stp);
  const want: ('sign' | 'stamp')[] = smode === 'sign' ? ['sign'] : smode === 'stamp' ? ['stamp'] : smode === 'both' ? ['sign', 'stamp'] : [];
  const itemAsp = (it: SItem, k: 'sign' | 'stamp', on: boolean) => {
    React.useEffect(() => { if (!it.pic) return; let ok = true; Image.getSize(it.pic, (w, h) => { if (ok && w && h) upd(k, { pa: w / h }); }, () => {}); return () => { ok = false; }; }, [it.pic]);
    React.useEffect(() => { if (!on || !file) return; let ok = true; (async () => { try { const pg = +it.page; const z = await P.pageSizeB64(await P.readB64(file.uri), pg >= 1 ? pg : 1); if (ok && z.w && z.h) upd(k, { pg: z.w / z.h }); } catch (e) { /* keep the last shape */ } })(); return () => { ok = false; }; }, [on, file, it.page]);
  };
  itemAsp(sgn, 'sign', tool === 'sign' && (smode === 'sign' || smode === 'both')); itemAsp(stp, 'stamp', tool === 'sign' && (smode === 'stamp' || smode === 'both'));
  const [sev, setSev] = useState(1); const [oop, setOop] = useState<P.OrgOp | 'drag'>('drag'); const [oa, setOa] = useState(''); const [ob, setOb] = useState('');
  const [psz, setPsz] = useState<P.PageSize>('a4'); const [pmg, setPmg] = useState(18); const [hh, setHh] = useState(''); const [hf, setHf] = useState(''); const [hpos, setHpos] = useState<NumPos>('center');
  const [ff, setFf] = useState<P.FormField[] | null>(null); const [fv, setFv] = useState<Record<string, string>>({});
  const [safeFor, setSafeFor] = useState(''); const [fpBusy, setFpBusy] = useState(false);
  const pro = usePro(); const [locked, setLocked] = useState(false); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [zf, setZf] = useState<PdfPick[]>([]);
  const padTool = tool === 'form' || tool === 'mark' || tool === 'numbers';
  const padPage = tool === 'form' ? +tPage : 1;
  const padBg = usePageBg(file ? file.uri : undefined, padPage, padTool && !!file && !locked);
  const bgS = usePageBg(file ? file.uri : undefined, +sgn.page >= 1 ? +sgn.page : 1, tool === 'sign' && (smode === 'sign' || smode === 'both') && !!file && !locked && !!sgn.pic);
  const bgT = usePageBg(file ? file.uri : undefined, +stp.page >= 1 ? +stp.page : 1, tool === 'sign' && (smode === 'stamp' || smode === 'both') && !!file && !locked && !!stp.pic);
  const [imode, setImode] = useState(0);
  const [okSend, setOkSend] = useState(false); const [pfmt, setPfmt] = useState<'jpeg' | 'png'>('jpeg'); const [olang, setOlang] = useState('en-US'); const [omode, setOmode] = useState(0); const [meta, setMeta] = useState<P.Meta>({ title: '', author: '', subject: '', keywords: '' }); const [meta0, setMeta0] = useState<P.Meta>({ title: '', author: '', subject: '', keywords: '' }); const [editMeta, setEditMeta] = useState(false); const [pinfo, setPinfo] = useState<P.PdfInfo | null>(null); const [more, setMore] = useState(false); const [fp, setFp] = useState(''); const [cpd, setCpd] = useState('');
  const [fst] = useStored<FileStore>('ml_files', EMPTY_FILES); const [ftx, setFtx] = useStored<Record<string, string>>('ml_filetext', {});
  const wfiles = live(fst || EMPTY_FILES).filter(readableFile);
  React.useEffect(() => { if (!['numbers', 'mark', 'crop', 'headfoot', 'form'].includes(tool) || !file) return; let on = true; (async () => { try { const pg = tool === 'form' ? +tPage : 1; const z = await P.pageSizeB64(await P.readB64(file.uri), pg >= 1 ? pg : 1); if (on && z.w && z.h) setPgAsp(z.w / z.h); } catch (e) { /* keep the last shape */ } })(); return () => { on = false; }; }, [tool, file, tPage]);
  React.useEffect(() => { if (tool === 'organize' && n) setOrd(Array.from({ length: n }, (_, i) => i + 1)); }, [tool, n, file]);
  const [wfile, setWfile] = useState<{ id: number; title: string; text: string } | null>(null); const [wfBusy, setWfBusy] = useState(0); const [wfMsg, setWfMsg] = useState('');
  const web = Platform.OS === 'web'; const withDocs = docs.filter((d) => otx && otx[String(d.id)]); const cur = TOOLS.find((t) => t.k === tool);

  const reset = () => { setMsg(''); setOut(null); setErr(''); };
  const wipe = () => { setFile(null); setN(0); setFiles([]); setRng(''); reset(); setPics([]); setWd(0); setWfile(null); setWfMsg(''); setWfBusy(0); setSgn(mkItem(20)); setStp(mkItem(25)); setSmode(''); setFf(null); setFv({}); setOa(''); setOb(''); setLocked(false); setPw(''); setPw2(''); setZf([]); setOkSend(false); };
  const open = (k: string) => { light(); setTool(k); wipe(); };
  // Jump to another tool with the same file already chosen.
  const goTool = async (k: string) => { light(); const f0 = file, n0 = n, l0 = locked; open(k); setFile(f0); setN(n0); setLocked(l0); if (k === 'form' && f0 && !l0) { try { const b = await P.readB64(f0.uri); const ff0 = await P.formFieldsB64(b); setFf(ff0); const v: Record<string, string> = {}; ff0.forEach((x) => { v[x.name] = x.value; }); setFv(v); } catch (e) { setFf([]); } } };
  const back = () => { if (tool && tool !== start) { setTool(''); wipe(); } else { wipe(); onClose(); } };
  const run = async (label: string, f: () => Promise<Out>) => {
    // Make a ZIP and Sign or stamp are two of the tools that share the 3 free tries a month. The basic PDF tools stay free.
    if ((tool === 'zip' || tool === 'sign') && !(await freeUse())) return;
    setBusy(label); setMsg(''); setOut(null); setErr('');
    try { const o0 = await f(); await holdAnim(); setOut(o0); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }
    catch (e: any) { if (tool === 'zip' || tool === 'sign') freeBack(); const m = String((e && e.message) || ''); if (m === 'paywall') { setMsg('Online (Adobe) is part of the yearly subscription.'); return; } if (m === 'password' && tool === 'unlock') await failWork(1, 'The password is not correct.'); setMsg(m === 'pages' && tool === 'topics' ? 'On this phone it works for up to ' + MAX_PICTURE_PAGES + ' pages at a time. Use Extract pages first, or choose Online.' : m === 'password' && tool === 'topics' ? 'This PDF is locked. Use Unlock PDF first.' : m === 'notpdf' && tool === 'topics' ? 'This file could not be opened as a PDF.' : m === 'pages' && tool === 'ocr' ? 'On this phone it works for up to ' + MAX_OCR_PAGES + ' pages at a time. Use Extract pages first, or choose Online.' : m === 'pages' ? 'The result would have too many pages.' : m === 'web' ? 'Making PDFs is not available on this device.' : m === 'nowords' ? 'This PDF has no words to read, so it may be a scan. Use Make searchable first, or choose Online (Adobe).' : /is encrypted|EncryptedPDF/i.test(m) ? 'This PDF is locked. Use Unlock PDF first.' : m === 'password' ? 'The password is not correct.' : m === 'open' ? 'Could not open this file.' : m === 'parts' ? 'That would make more than ' + P.MAX_PARTS + ' files. Choose bigger groups.' : m === 'latin' ? 'This tool can only write letters, numbers and common signs (no Chinese, Arabic and similar writing).' : m === 'hastext' ? 'This PDF already has its own words that you can select and search, so it does not need this. Make searchable is for PDFs that are only pictures of a paper.' : m === 'notscan' ? 'This PDF is not a simple scan, so the phone cannot take the pictures out of it. Choose Online instead.' : m === 'nowords' ? 'No words were found on the pages. Try a clearer scan, or choose Online.' : m === 'none' ? 'That would leave no pages.' : m === 'login' ? 'Log in first. This tool needs your My Life 1.0 account.' : m === 'offline' ? 'Could not reach the internet. Check your connection and try again.' : m === 'user_limit' ? 'You have used all your conversions for today. Try again tomorrow.' : m === 'global_limit' ? 'This tool has reached its limit for this month. Please try again next month.' : m === 'big' ? 'This file is bigger than ' + P.MAX_CONVERT_MB + ' MB. Choose a smaller one.' : m === 'notpdf' ? 'This file is not a PDF.' : m === 'busy' ? 'The conversion did not work this time. Please try again later.' : 'Could not make the PDF. Please try again.'); }
    setBusy('');
  };
  const [fpl, setFpl] = useState(0);
  const filePdfs = live(fst || EMPTY_FILES).filter((r) => r.kind === 'pdf');
  const choose = async (multi: boolean, preset?: PdfPick[]): Promise<PdfPick[]> => {
    reset(); let got: PdfPick[] = preset || []; if (!preset) try { got = await P.pickPdfs(multi); } catch (e) { setMsg('Could not open the file picker.'); return []; }
    const ok: PdfPick[] = []; for (const p of got) { const pr = await P.pdfProblem(p); if (pr) setMsg(pr); else ok.push(p); } return ok;
  };
  const choose1 = async (preset?: PdfPick[]) => { const ok = await choose(false, Array.isArray(preset) ? preset : undefined); if (ok[0]) { setFile(ok[0]); setLocked(false); setN(0); try { const b = await P.readB64(ok[0].uri); if (await P.isLockedB64(b)) { setLocked(true); setRng(''); return; } setN(await P.pageCountB64(b)); if (tool === 'toword' || tool === 'toexcel' || tool === 'toppt') { setPinfo(null); try { setPinfo(await P.readInfoB64(b)); } catch (e5) { setPinfo(null); } }
 if (tool === 'info') { const m0 = await P.readMetaB64(b); setMeta(m0); setMeta0(m0); setEditMeta(false); setMore(false); setFp(''); setCpd(''); try { setPinfo(await P.readInfoB64(b)); } catch (e3) { setPinfo(null); } } if (tool === 'form') { try { const f = await P.formFieldsB64(b); setFf(f); const v: Record<string, string> = {}; f.forEach((x) => { v[x.name] = x.value; }); setFv(v); } catch (e2) { setFf([]); } } } catch (e) { setN(0); } setRng(''); } };
  const scanPics = async () => { reset(); try { const g = await scanPages(30 - pics.length); if (g.length) setPics([...pics, ...g].slice(0, 30)); } catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings to scan.' : 'Could not open the scanner.'); } };
  const pickPics = async () => { reset(); try { setPics(await pickPages()); } catch (e) { setMsg('Could not open the pictures.'); } };
  const convertOne = async (f: P.ConvertTo) => { if (!pro) { openPaywall(); throw new Error('paywall'); } return P.convertOnline(await P.readB64(file!.uri), f, olang); };
  const one = async (f: (b: string) => Promise<{ b64: string; pages: number }>) => { const r = await f(await P.readB64(file!.uri)); return P.savePdf(r.b64, r.pages); };
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= files.length) return; const a = [...files]; [a[i], a[j]] = [a[j], a[i]]; setFiles(a); };

  const fileList = (mode: number, onPick: (r: FileRec) => void, list: FileRec[] = filePdfs, what = 'PDF') => (
    <View style={{ marginTop: 10 }}>
      <Pick icon="permit" title={fpl === mode ? 'Hide your Files' : 'Choose from Files'} sub={list.length ? list.length + (list.length === 1 ? ' ' + what + ' in your Files' : ' ' + what + 's in your Files') : 'No ' + what + ' in your Files yet'} disabled={web || !!busy || !list.length} onPress={() => { light(); setFpl(fpl === mode ? 0 : mode); }} />
      {fpl === mode ? list.slice(0, 60).map((r) => (
        <Pressable key={r.id} onPress={() => onPick(r)} accessibilityLabel={r.name}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{P.sizeText(r.size)}</Text></View></Pressable>
      )) : null}
    </View>
  );
  const fileStep = (title = 'Choose a PDF') => (
    <>
      <Step n={1} title={title}>
        <Pick icon="permit" title={file ? file.name : 'Choose a PDF file'} sub={file ? (locked ? 'Locked with a password · ' : n + (n === 1 ? ' page · ' : ' pages · ')) + P.sizeText(file.size) : 'Up to ' + P.MAX_PDF_MB + ' MB'} disabled={web || !!busy} onPress={() => choose1()} />
        {fileList(1, (r) => { setFpl(0); choose1([{ uri: r.uri, name: r.name, size: r.size }]); })}
      </Step>
      {file && locked && tool !== 'unlock' ? <Notice title="This PDF is locked" text="Open Lock & Unlock in AI Studio, choose Unlock a file, then try again." /> : null}
      {file && !locked && n > 0 && tool === 'unlock' ? <Notice title="This PDF is not locked" text="It has no password to remove." /> : null}
    </>
  );
  const make = (n2: number, label: string, onPress: () => void, disabled: boolean) => (<Step n={n2} title="Make it"><Btn label={label} disabled={web || !!busy || disabled} onPress={onPress} />{msg && !out ? <Note warn t={msg} /> : null}</Step>);
  const ready = !!file && (tool === 'unlock' ? locked : n > 0);

  let body: React.ReactNode = null;
  if (!tool) {
    body = (
      <>
        <TagLegend />
        {GROUPS.map((g) => (
          <View key={g}>
            <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 20, marginBottom: 10 }}>{g}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
              {TOOLS.filter((t) => t.group === g && t.k !== 'info').map((t, i, arr) => (
                <Pressable key={t.k} onPress={() => open(t.k)} accessibilityLabel={t.name} style={({ pressed }) => ({ width: arr.length % 2 === 1 && i === arr.length - 1 ? '100%' : '48.5%', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <View style={{ height: 126, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 7, shadowOffset: { width: 0, height: 5 } }}>
                    <LinearGradient colors={['rgba(255,255,255,.13)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                    <LinearGradient colors={[t.c + '59', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                    <View pointerEvents="none" style={{ position: 'absolute', right: -14, bottom: -14, opacity: 0.08 }}><PdfIcon k={t.icon} size={96} /></View>
                    <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 10 }}><ToolTags tags={TOOL_TAGS[t.k]} /></View>
                    <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
                      <Tile icon={'gadget' as any} c={t.c} size={46} breathe node={<PdfIcon k={t.icon} size={28} />} />
                      <View><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{t.name}</Text><Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 1 }}>{t.sub}</Text></View>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Note t="Everything is made on this phone and nothing is uploaded, except PDF to Word, Excel, PowerPoint and pictures, and Make searchable when you choose Online. Those send the file online to be converted, and ask you first." />
      </>
    );
  } else if (tool === 'merge') {
    body = (
      <>
        <Step n={1} title="Choose the PDF files">
          {files.length ? <DragList items={files.map((f, i) => ({ key: f.uri + i, title: (i + 1) + '. ' + f.name, sub: P.sizeText(f.size) }))} onMove={(a, b) => { light(); const arr = [...files]; const [x] = arr.splice(a, 1); arr.splice(b, 0, x); setFiles(arr); reset(); }} onRemove={(i) => confirmDelete('this file', () => { setFiles(files.filter((_, j) => j !== i)); reset(); }, { title: 'Remove this file?', yes: 'Remove' })} /> : null}
          {files.length > 1 ? <Note t="You can drag. Hold the three lines on the left of a file and move it up or down to change the order. The arrows do the same, one step at a time." /> : null}
          <View style={{ marginTop: files.length ? 12 : 0 }}><Pick icon="permit" title={files.length ? 'Add more PDF files' : 'Choose PDF files'} sub="Joined in the order shown" disabled={web || !!busy} onPress={async () => { const ok = await choose(true); if (ok.length) setFiles([...files, ...ok]); }} /></View>
          {fileList(2, async (r) => { const ok = await choose(true, [{ uri: r.uri, name: r.name, size: r.size }]); if (ok.length) setFiles([...files, ...ok]); })}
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
            <Inp value={rng} onChangeText={(v: string) => { setRng(cleanPageRange(v)); setErr(''); reset(); }} placeholder="For example 1-3, 5" maxLength={60} />
            {err ? <Note warn t={err} /> : <Note t={rm ? 'Type the page numbers you want to take out, with a comma between them. For example 2, 3 takes out page 2 and page 3. A range like 2-5 takes out pages 2 to 5. All the other pages stay.' : 'Type the page numbers you want to keep, with a comma between them. For example 1, 4 keeps page 1 and page 4. A range like 2-5 keeps pages 2 to 5. The pages come out in the order you type them, so 4, 1 puts page 4 first.'} />}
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
            {allp ? <Field label="PAGES"><Inp value={rng} onChangeText={(v: string) => { setRng(cleanPageRange(v)); setErr(''); }} placeholder="e.g. 2, 4-5" maxLength={60} />{err ? <Note warn t={err} /> : null}</Field> : null}
          </Step>
        ) : null}
        {ready ? make(3, 'Rotate', () => { let pg: number[] | 'all' = 'all'; if (allp) { const r = P.parseRanges(rng, n); if (typeof r === 'string') { setErr(r); return; } pg = r; } run('Turning the pages…', () => one((b) => P.rotateB64(b, deg, pg))); }, false) : null}
      </>
    );
  } else if (tool === 'compress') {
    body = (
      <>
        <View style={{ marginTop: 14, marginBottom: 4 }}><EqPills tabs={['From pictures', 'From a PDF']} index={cmode} onChange={(i: number) => { setCmode(i); reset(); }} colors={['#7df0c6', '#8ea8ff']} fontSize={12.5} /></View>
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
          {fileList(3, (r) => { setFpl(0); reset(); setPics([...pics, ...((r.pages && r.pages.length ? r.pages : [r.uri]))].slice(0, 30)); }, live(fst || EMPTY_FILES).filter((r) => r.kind === 'image' || r.kind === 'scan'), 'picture')}
          <View style={{ marginTop: 10 }}><Pick icon="scan" title="Scan pages with the camera" sub="Several pages in a row, with filters" disabled={web || !!busy} onPress={scanPics} /></View>
          {pics.length ? <View style={{ marginTop: 12 }}><DragList rowH={64} items={pics.map((u, i) => ({ key: u + i, title: 'Page ' + (i + 1), thumb: u }))} onMove={(a, b) => { light(); const arr = [...pics]; const [x] = arr.splice(a, 1); arr.splice(b, 0, x); setPics(arr); reset(); }} onRemove={(i) => confirmDelete('this picture', () => { setPics(pics.filter((_, j) => j !== i)); reset(); }, { title: 'Remove this picture?', yes: 'Remove' })} /></View> : null}
          {pics.length > 1 ? <Note t="You can drag. Hold the three lines on the left of a picture and move it up or down to choose which page it becomes. The arrows do the same, one step at a time." /> : null}
        </Step>
        {make(2, 'Make a PDF', () => run('Making the PDF…', async () => { const r = await P.picturesToPdf(pics, 'high'); return P.savePdf(r.b64, r.pages); }), !pics.length)}
      </>
    );
  } else if (tool === 'words') {
    body = true ? (
      <>
        <Step n={1} title="Choose a paper or a file">
          {withDocs.map((d) => (<Pressable key={d.id} onPress={() => { light(); setWd(d.id); setWfile(null); reset(); }} accessibilityLabel={d.title}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: wd === d.id && !wfile ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: wd === d.id && !wfile ? 'rgba(142,168,255,.25)' : 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text></View></Pressable>))}
          <View style={{ marginTop: 10 }}><Pick icon="permit" title="Choose a file from your phone" sub="A PDF, Word, text, sheet, slide or picture" disabled={web || !!wfBusy} onPress={async () => {
            light(); setWfMsg('');
            try { const g = await pickFiles(); if (!g.length) return; const a = g[0]; setWfBusy(-1);
              const rec: FileRec = { id: -1, name: a.name, kind: kindOf(a.name), mime: a.mime, uri: a.uri, size: a.size, at: Date.now(), src: 'upload' };
              if (!readableFile(rec)) setWfMsg('This kind of file has no words to read.'); else { const t = await wordsOfFile(rec); if (!t.trim()) setWfMsg('No words were found in this file.'); else { setWfile({ id: -1, title: a.name.replace(/\.[A-Za-z0-9]{1,5}$/, ''), text: t }); setWd(0); reset(); } } } catch (e) { setWfMsg('Could not read that file.'); }
            setWfBusy(0); }} /></View>
          {wfBusy === -1 ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>Reading the words…</Text> : null}
          {wfile && wfile.id === -1 ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginTop: 8 }}>Chosen: {wfile.title}</Text> : null}
          {wfiles.length ? <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14 }}>FROM YOUR FILES</Text> : null}
          {wfiles.slice(0, 40).map((r) => { const on = !!wfile && wfile.id === r.id; return (
            <Pressable key={'f' + r.id} disabled={!!wfBusy} accessibilityLabel={r.name} onPress={async () => {
              light(); setWfMsg(''); setWfBusy(r.id);
              try { let t = (ftx && ftx[String(r.id)]) || ''; if (!t.trim()) { t = await wordsOfFile(r); if (t.trim()) setFtx({ ...(ftx || {}), [String(r.id)]: t }); }
                if (!t.trim()) setWfMsg('No words were found in this file.'); else { setWfile({ id: r.id, title: r.name.replace(/\.[A-Za-z0-9]{1,5}$/, ''), text: t }); setWd(0); reset(); } } catch (e) { setWfMsg('Could not read that file.'); }
              setWfBusy(0); }}>
              <View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: on ? 'rgba(142,168,255,.25)' : 'rgba(255,255,255,.05)', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11, marginTop: 1 }}>{wfBusy === r.id ? 'Reading the words…' : kindMeta(r.kind).n}</Text></View>
              </View>
            </Pressable>); })}
          {wfMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10 }}>{wfMsg}</Text> : null}
        </Step>
        {make(2, 'Make a PDF of the words', () => run('Making the PDF…', async () => { if (wfile) return P.wordsToPdf(wfile.title, wfile.text); const d = docs.find((x) => x.id === wd)!; return P.wordsToPdf(d.title, otx[String(d.id)] || ''); }), !wd && !wfile)}
      </>
    ) : <Notice title="No saved words yet" text="This tool turns the saved words of a paper into a PDF. No paper has saved words yet. In AI Studio, scan or upload a paper and its words are saved, then come back here." />;
  } else if (tool === 'numbers') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="Where and from which number">
            <Field label="DRAG THE NUMBER WHERE YOU WANT IT">
              <DragPad bg={padBg} aspect={pgAsp} at={pnAt} fw={0.14} fh={0.045} onAt={setPnAt} label="Page 1"><Text style={{ color: '#26307a', fontSize: 12, fontWeight: '800' }}>{nstart || '1'}</Text></DragPad>
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>You can drag. Hold the number and move it on the page. It is put in the same place on every page.</Text>
            </Field>
            <Field label="OR JUMP TO"><Chips items={[{ k: 'left' as const, name: 'Left' }, { k: 'center' as const, name: 'Middle' }, { k: 'right' as const, name: 'Right' }]} value={npos} onChange={(k: NumPos) => { setNpos(k); setPnAt({ x: k === 'left' ? 0.04 : k === 'right' ? 0.82 : 0.43, y: pnAt.y }); }} /></Field>
            <Field label="FIRST PAGE NUMBER"><Inp value={nstart} onChangeText={(v: string) => { setNstart(cleanPageNo(v)); setErr(''); }} placeholder="1" keyboardType="number-pad" maxLength={4} />{err ? <Note warn t={err} /> : null}</Field>
            <Field label="STYLE"><EqPills tabs={['1, 2, 3', '1 / 3']} index={ntot} onChange={setNtot} colors={['#8ea8ff', '#b794ff']} fontSize={12.5} /></Field>
          </Step>
        ) : null}
        {ready ? make(3, 'Add page numbers', () => { if (!num(nstart, 1, 9999)) { setErr('Not valid number. Use 1 to 9999.'); return; } run('Numbering…', () => one((b) => P.numbersB64(b, { pos: npos, start: +nstart, ofTotal: !!ntot, c: ctr(pnAt, 0.14, 0.045) }))); }, false) : null}
      </>
    );
  } else if (tool === 'mark') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="The watermark">
            <Field label="TEXT"><Inp value={wm} onChangeText={(v: string) => { setWm(v.slice(0, 24)); setErr(''); }} placeholder="e.g. COPY" autoCapitalize="characters" />{err ? <Note warn t={err} /> : null}</Field>
            <Field label="DRAG IT WHERE YOU WANT IT">
              <DragPad bg={padBg} aspect={pgAsp} at={wmAt} fw={0.5} fh={0.09} onAt={setWmAt} label="Page 1"><Text numberOfLines={1} style={{ color: 'rgba(60,70,130,.7)', fontSize: 14, fontWeight: '800' }}>{wm || 'Your words'}</Text></DragPad>
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>You can drag. Hold the words and move them on the page. On the PDF they are turned slanted, in the same place on every page.</Text>
            </Field>
            <Field label="HOW STRONG"><Chips items={[{ k: 0.15, name: 'Light' }, { k: 0.25, name: 'Medium' }, { k: 0.45, name: 'Strong' }]} value={wop} onChange={setWop} /></Field>
          </Step>
        ) : null}
        {ready ? make(3, 'Add the watermark', () => { if (!wm.trim()) { setErr('Type the words to show.'); return; } run('Adding…', () => one((b) => P.watermarkB64(b, wm.trim(), wop, ctr(wmAt, 0.5, 0.09)))); }, false) : null}
      </>
    );
  } else if (tool === 'crop') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="Drag the edges to trim">
            <CropPad aspect={pgAsp} m={cm} onM={(x) => { setCm(x); reset(); }} label="Page 1" />
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>You can drag. Hold a blue bar on the left, right, top or bottom and move it inward. The dark part is trimmed away.</Text>
            <Field label="OR THE SAME ON ALL SIDES"><Chips items={[{ k: 3, name: 'A little' }, { k: 5, name: 'Some' }, { k: 8, name: 'More' }, { k: 12, name: 'A lot' }]} value={cp} onChange={(v: number) => { setCp(v); setCm({ l: v / 100, t: v / 100, r: v / 100, b: v / 100 }); reset(); }} /></Field>
            <Note t="The trim is applied to every page, in the same place. Nothing is deleted from the file, the edges are only hidden." />
          </Step>
        ) : null}
        {ready ? make(3, 'Crop the pages', () => run('Cropping…', () => one((b) => P.cropB64(b, cm))), false) : null}
      </>
    );
  } else if (tool === 'sign') {
    const pickPhotoFor = async (k: 'sign' | 'stamp') => {
      reset(); setSigBusy(true);
      try {
        const g = await pickPages();
        if (g[0]) {
          const M = await import('expo-image-manipulator'); const ref = await M.ImageManipulator.manipulate(g[0]).resize({ width: 700 }).renderAsync(); const o = await ref.saveAsync({ format: M.SaveFormat.PNG });
          const clean = clearBackground(await P.readB64(o.uri)); const FS: any = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + k + '-' + Date.now() + '.png';
          await FS.writeAsStringAsync(to, clean, { encoding: 'base64' }); upd(k, { pic: to, err: '' });
        }
      } catch (e) { setMsg('Could not open the picture.'); }
      setSigBusy(false);
    };
    const modeCard = (k: 'sign' | 'stamp' | 'both', icon: string, title: string, sub: string) => {
      const on = smode === k;
      return (
        <Pressable key={k} onPress={() => { setSmode(k); reset(); }} accessibilityLabel={title} style={{ marginTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.18)', backgroundColor: on ? 'rgba(143,233,226,.12)' : 'rgba(255,255,255,.05)' }}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={icon as any} c="#fff" size={21} /></View>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{title}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{sub}</Text></View>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#8fe9e2' }} /> : null}</View>
          </View>
        </Pressable>
      );
    };
    const itemStep = (k: 'sign' | 'stamp', no: number) => {
      const it = itemOf(k); const isS = k === 'sign'; const bg = isS ? bgS : bgT; const pg = +it.page >= 1 ? +it.page : 1; const other = isS ? stp : sgn; const ghost = smode === 'both' && other.pic && +other.page === +it.page ? other : null;
      return (
        <Step n={no} title={isS ? 'Your signature' : 'Your stamp'}>
          {!it.pic ? (
            <>
              <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18 }}>{sigBusy ? 'Getting your picture ready…' : isS ? 'How do you want to add your signature?' : 'Which stamp do you want to use?'}</Text>
              <View style={{ height: 8 }} />
              {isS ? (
                <>
                  <Pick icon="photo" title="Sign with your finger" sub="Draw it in a box. It is made into a see-through picture." disabled={!!busy || sigBusy} onPress={() => { reset(); setShowPad(true); }} />
                  <View style={{ height: 8 }} />
                  <Pick icon="photo" title="Choose a photo of your signature" sub="The paper behind it is removed, so only the ink is put on the PDF." disabled={!!busy || sigBusy} onPress={() => pickPhotoFor('sign')} />
                  {sigOf() ? <View style={{ marginTop: 8 }}><Pick icon="agreement" title="My saved signature" sub="The signature you drew in Receipts, Pay slip or Letters." disabled={!!busy || sigBusy} onPress={useSaved} /></View> : null}
                </>
              ) : (
                <>
                  {myStamps.map((x) => (<View key={x.id} style={{ marginBottom: 8 }}><Pick icon="certificate" title={myStamps.length > 1 ? 'Stamp: ' + (x.name || 'My company') : 'My company stamp'} sub="Saved in My Life. You can drag it anywhere on the page." disabled={!!busy || sigBusy} onPress={() => useStamp(x.id)} /></View>))}
                  <Pick icon="photo" title="Choose a photo of a stamp or logo" sub="The paper behind it is removed, so only the ink is put on the PDF." disabled={!!busy || sigBusy} onPress={() => pickPhotoFor('stamp')} />
                </>
              )}
              {isS && showPad ? <SignPad onClose={() => setShowPad(false)} onDone={(u) => { upd('sign', { pic: u, err: '' }); setShowPad(false); }} /> : null}
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <SafeImage source={{ uri: it.pic }} style={{ width: 120, height: 64, borderRadius: 10, backgroundColor: '#f4f5fb' }} resizeMode="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16 }}>The light box is only here so you can see it. On the PDF there is no box.</Text>
                  <Pressable onPress={() => upd(k, { pic: '', err: '' })} accessibilityLabel={'Change the ' + (isS ? 'signature' : 'stamp') + ' picture'} hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 8, height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>Change picture</Text></Pressable>
                </View>
              </View>
              <Field label="PAGE"><Inp value={it.page} onChangeText={(v: string) => upd(k, { page: cleanPageNo(v), err: '' })} placeholder="1" keyboardType="number-pad" maxLength={4} />{it.err ? <Note warn t={it.err} /> : null}</Field>
              <Field label="DRAG IT WHERE YOU WANT IT">
                <DragPlace bg={bg} aspect={it.pg} pic={it.pic} picAspect={it.pa} widthPct={it.size} at={it.at} onAt={(a) => upd(k, { at: a })} label={'Page ' + pg} ghosts={ghost ? [{ pic: ghost.pic, picAspect: ghost.pa, widthPct: ghost.size, at: ghost.at }] : undefined} />
                <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{(ghost ? 'The faded picture is your ' + (isS ? 'stamp' : 'signature') + '. It is only here to show where it is, so they do not cover each other. ' : '') + 'Hold the picture and move it. ' + (bg ? 'This is the real page, with lines that divide it in three, so you can find the bottom or the middle.' : 'The white box is the page, with lines that divide it in three, so you can find the bottom or the middle. The page words are not drawn here.')}</Text>
              </Field>
              <Field label="OR JUMP TO A CORNER"><Chips items={[{ k: 'tl' as const, name: 'Top left' }, { k: 'tr' as const, name: 'Top right' }, { k: 'bl' as const, name: 'Bottom left' }, { k: 'br' as const, name: 'Bottom right' }]} value={it.corner} onChange={(c: Corner) => upd(k, { corner: c, at: corner(c, it.size, it.pa, it.pg) })} /></Field>
              <Field label="SIZE"><Chips items={[{ k: 15, name: 'Small' }, { k: 25, name: 'Medium' }, { k: 40, name: 'Large' }]} value={it.size} onChange={(v: number) => { const fh = (v / 100 / it.pa) * it.pg; upd(k, { size: v, at: { x: Math.min(it.at.x, Math.max(0, 1 - v / 100)), y: Math.min(it.at.y, Math.max(0, 1 - fh)) } }); }} /></Field>
            </>
          )}
        </Step>
      );
    };
    const missing = !smode ? 'choose what to put on the PDF' : want.filter((k) => !itemOf(k).pic).map((k) => (k === 'sign' ? 'add your signature' : 'add your stamp')).join(' and ');
    const same = smode === 'both' && sgn.pic && stp.pic && +sgn.page === +stp.page;
    body = (
      <>
        {fileStep()}
        {ready ? (
          <>
            <Step n={2} title="What do you want to put on it?">
              {modeCard('sign', 'agreement', 'Signature only', 'Your handwritten signature, on its own.')}
              {modeCard('stamp', 'certificate', 'Stamp only', 'Your company stamp or a logo, on its own.')}
              {modeCard('both', 'photo', 'Signature and stamp', 'Both on the same PDF. You set each one in its own step.')}
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>You can change this at any time. Pictures you already chose are kept.</Text>
            </Step>
            {want.map((k, i) => <React.Fragment key={k}>{itemStep(k, 3 + i)}</React.Fragment>)}
            {same ? <Note t={'The signature and the stamp are both on page ' + (+sgn.page) + '. Drag them so they do not cover each other.'} /> : null}
            {smode && missing ? <Note t={'Still to do: ' + missing + '.'} /> : null}
            {make(3 + want.length, smode === 'both' ? 'Put both on the PDF' : 'Put it on the PDF', () => {
              let bad = false; want.forEach((k) => { const it = itemOf(k); if (!num(it.page, 1, n)) { bad = true; upd(k, { err: 'Not valid number. This PDF has ' + n + (n === 1 ? ' page.' : ' pages.') }); } }); if (bad) return;
              const items = want.map(itemOf);
              run('Adding…', async () => { const M = await import('expo-image-manipulator'); let b = await P.readB64(file!.uri); let pages = n; for (const it of items) { const ref = await M.ImageManipulator.manipulate(it.pic).resize({ width: 800 }).renderAsync(); const o = await ref.saveAsync({ format: M.SaveFormat.PNG }); const img = { b64: await P.readB64(o.uri), png: true }; const r = await P.stampB64(b, img, { page: +it.page, corner: it.corner, widthPct: it.size, at: it.at }); b = r.b64; pages = r.pages; } return P.savePdf(b, pages); });
            }, !smode || want.some((k) => !itemOf(k).pic))}
            <Note t="This puts a picture on the page. It is not a legally certified digital signature." />
          </>
        ) : null}
      </>
    );
  } else if (tool === 'split') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="How to split">
            <Chips items={[{ k: 1, name: 'Every page' }, { k: 2, name: 'Every 2 pages' }, { k: 5, name: 'Every 5 pages' }, { k: 0, name: 'My own groups' }]} value={sev} onChange={(k) => { setSev(k); setErr(''); reset(); }} />
            {sev === 0 ? <Field label="PAGES FOR EACH FILE"><Inp value={rng} onChangeText={(v: string) => { setRng(cleanPageRange(v)); setErr(''); }} placeholder="e.g. 1-3, 4-6, 7" maxLength={60} />{err ? <Note warn t={err} /> : <Note t="Each part between commas becomes its own file." />}</Field>
              : <Note t={n + (n === 1 ? ' page makes ' : ' pages make ') + P.groupsEvery(n, sev).length + (P.groupsEvery(n, sev).length === 1 ? ' file.' : ' files.')} />}
          </Step>
        ) : null}
        {ready ? make(3, 'Split the PDF', () => {
          let g: number[][]; if (sev === 0) { const r = P.groupsFromText(rng, n); if (typeof r === 'string') { setErr(r); return; } g = r; } else g = P.groupsEvery(n, sev);
          if (g.length > P.MAX_PARTS) { setMsg('That would make ' + g.length + ' files. The most is ' + P.MAX_PARTS + '. Choose bigger groups.'); return; }
          run('Splitting…', async () => { const res = await P.splitB64(await P.readB64(file!.uri), g); const parts: PdfOut[] = []; for (let i = 0; i < res.length; i++) parts.push(await P.savePdf(res[i].b64, res[i].pages, '-part-' + (i + 1))); return { ...parts[0], parts }; });
        }, false) : null}
        <Note t="The original file is not changed." />
      </>
    );
  } else if (tool === 'organize') {
    const lab = oop === 'move' ? 'PAGE TO MOVE' : oop === 'copy' ? 'PAGE TO COPY' : 'ADD AFTER PAGE (0 = AT THE START)';
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="What to do">
            <Chips items={[{ k: 'drag' as const, name: 'Drag pages' }, { k: 'move' as const, name: 'Move a page' }, { k: 'copy' as const, name: 'Copy a page' }, { k: 'blank' as const, name: 'Add blank page' }, { k: 'reverse' as const, name: 'Reverse order' }]} value={oop} onChange={(k) => { setOop(k); setErr(''); reset(); }} />
            {oop === 'drag' ? (
              <View style={{ marginTop: 10 }}>
                <DragList items={ord.map((pg, i) => ({ key: 'p' + pg, title: 'Page ' + pg, sub: pg !== i + 1 ? 'Now in place ' + (i + 1) : undefined }))} onMove={(a, b) => { light(); const arr = [...ord]; const [x] = arr.splice(a, 1); arr.splice(b, 0, x); setOrd(arr); reset(); }} rowH={54} />
                <Note t="You can drag. Hold the three lines on the left of a page and move it up or down. The arrows do the same, one step at a time. The pages are saved in the order you see." />
              </View>
            ) : null}
            {oop !== 'reverse' && oop !== 'drag' ? <Field label={lab}><Inp value={oa} onChangeText={(v: string) => { setOa(cleanPageNo(v)); setErr(''); }} placeholder="e.g. 2" keyboardType="number-pad" maxLength={4} /></Field> : null}
            {oop === 'move' ? <Field label="MOVE IT TO POSITION"><Inp value={ob} onChangeText={(v: string) => { setOb(cleanPageNo(v)); setErr(''); }} placeholder="e.g. 5" keyboardType="number-pad" maxLength={4} /></Field> : null}
            {oop === 'drag' ? null : err ? <Note warn t={err} /> : <Note t={oop === 'reverse' ? 'The last page becomes the first.' : oop === 'move' ? 'The page goes to that place and the others shift.' : oop === 'copy' ? 'The copy is put right after the page.' : 'A blank page the same size is added.'} />}
          </Step>
        ) : null}
        {ready ? make(3, 'Make a new PDF', () => {
          if (oop === 'drag') { run('Making the PDF…', () => one((b) => P.arrangeB64(b, ord))); return; }
          const bad = 'Not valid number. This PDF has ' + n + (n === 1 ? ' page.' : ' pages.');
          if (oop === 'move' && (!num(oa, 1, n) || !num(ob, 1, n))) { setErr(bad); return; }
          if (oop === 'copy' && !num(oa, 1, n)) { setErr(bad); return; }
          if (oop === 'blank' && !num(oa, 0, n)) { setErr('Not valid number. Use 0 to ' + n + '.'); return; }
          const order = P.orderFor(oop as P.OrgOp, n, +oa, +ob); run('Making the PDF…', () => one((b) => P.arrangeB64(b, order)));
        }, false) : null}
        <Note t="The original file is not changed." />
      </>
    );
  } else if (tool === 'size') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="Page size">
            <Chips items={P.SIZES.map((x) => ({ k: x.k, name: x.name }))} value={psz} onChange={setPsz} />
            <Field label="SPACE AROUND THE PAGE"><Chips items={[{ k: 0, name: 'None' }, { k: 18, name: 'Small' }, { k: 36, name: 'Medium' }]} value={pmg} onChange={setPmg} /></Field>
            <Note t="Each page is fitted whole inside the new size. Wide pages stay wide. Nothing is cut off." />
          </Step>
        ) : null}
        {ready ? make(3, 'Change the page size', () => run('Resizing…', () => one((b) => P.resizeB64(b, psz, pmg))), false) : null}
      </>
    );
  } else if (tool === 'headfoot') {
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title="The text">
            <Field label="HEADER (TOP OF EVERY PAGE)"><Inp value={hh} onChangeText={(v: string) => { setHh(v.slice(0, 80)); setErr(''); }} placeholder="Empty" /></Field>
            <Field label="FOOTER (BOTTOM OF EVERY PAGE)"><Inp value={hf} onChangeText={(v: string) => { setHf(v.slice(0, 80)); setErr(''); }} placeholder="Empty" /></Field>
            {hh.trim() || hf.trim() ? (
              <Field label="DRAG THEM WHERE YOU WANT THEM">
                <DragPlaceHF aspect={pgAsp} hh={hh.trim()} hf={hf.trim()} hhAt={hhAt} hfAt={hfAt} setHh={setHhAt} setHf={setHfAt} />
                <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>You can drag. Hold the header or the footer and move it on the page. Drag one at a time. It is put in the same place on every page.</Text>
              </Field>
            ) : null}
            <Field label="OR JUMP TO"><Chips items={[{ k: 'left' as const, name: 'Left' }, { k: 'center' as const, name: 'Middle' }, { k: 'right' as const, name: 'Right' }]} value={hpos} onChange={(k: NumPos) => { setHpos(k); const x = k === 'left' ? 0.06 : k === 'right' ? 0.54 : 0.3; setHhAt({ x, y: hhAt.y }); setHfAt({ x, y: hfAt.y }); }} /></Field>
            {err ? <Note warn t={err} /> : <Note t="Letters, numbers and common signs only." />}
          </Step>
        ) : null}
        {ready ? make(3, 'Add the text', () => { if (!hh.trim() && !hf.trim()) { setErr('Type a header or a footer.'); return; } run('Adding…', () => one((b) => P.headFootB64(b, { header: hh.trim(), footer: hf.trim(), pos: hpos, hc: ctr(hhAt, 0.4, 0.04), fc: ctr(hfAt, 0.4, 0.04) }))); }, false) : null}
      </>
    );
  } else if (tool === 'form') {
    body = (
      <>
        {fileStep('Choose a form')}
        {ready && ff && !ff.length ? <Notice title="No fill-in boxes" text="This PDF has no boxes to fill. You can still type your own words anywhere on a page, below." /> : null}
        {ready && ff && ff.length ? (
          <Step n={2} title="Fill the boxes">
            {ff.map((f) => (
              <Field key={f.name} label={f.name.toUpperCase().slice(0, 40)}>
                {f.kind === 'text' ? <Inp value={fv[f.name] || ''} onChangeText={(v: string) => { setFv({ ...fv, [f.name]: v }); reset(); }} placeholder="Empty" />
                  : <Chips items={f.options.map((o) => ({ k: o, name: o }))} value={fv[f.name] || ''} onChange={(k) => { setFv({ ...fv, [f.name]: k }); reset(); }} />}
              </Field>
            ))}
            <Note t={'Up to ' + P.MAX_FIELDS + ' boxes are shown. Typing uses letters, numbers and common signs only.'} />
          </Step>
        ) : null}
        {ready && ff && ff.length ? make(3, 'Save the filled form', () => run('Saving…', () => one((b) => P.fillFormB64(b, fv))), false) : null}
        {ready && ff ? (
          <>
            <Step n={ff.length ? 4 : 2} title="Type your own words on a page">
              <Field label="YOUR WORDS"><Inp value={tText} onChangeText={(v: string) => { setTText(v.slice(0, 80)); setErr(''); reset(); }} placeholder="For example a name, a date or a tick" />{err ? <Note warn t={err} /> : null}</Field>
              <Field label="PAGE"><Inp value={tPage} onChangeText={(v: string) => { setTPage(cleanPageNo(v)); setErr(''); }} placeholder="1" keyboardType="number-pad" maxLength={4} /></Field>
              <Field label="SIZE"><Chips items={[{ k: 11, name: 'Small' }, { k: 14, name: 'Medium' }, { k: 20, name: 'Large' }]} value={tSize} onChange={setTSize} /></Field>
              {tText.trim() ? (
                <Field label="DRAG IT WHERE YOU WANT IT">
                  <DragPad bg={padBg} aspect={pgAsp} at={tAt} fw={Math.min(0.9, Math.max(0.08, tText.length * tSize * 0.0017))} fh={tSize * 0.0034} onAt={setTAt} label={'Page ' + (+tPage >= 1 ? +tPage : 1)}><Text numberOfLines={1} style={{ color: '#111845', fontSize: 11, fontWeight: '700' }}>{tText}</Text></DragPad>
                  <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>You can drag. Hold your words and move them on the page. The box shows about where they land.</Text>
                </Field>
              ) : null}
            </Step>
            {make(ff.length ? 5 : 3, 'Add the words', () => { if (!tText.trim()) { setErr('Type the words to put on the page.'); return; } if (!num(tPage, 1, n)) { setErr('Not valid number. This PDF has ' + n + (n === 1 ? ' page.' : ' pages.')); return; } const fw = Math.min(0.9, Math.max(0.08, tText.length * tSize * 0.0017)); const fh = tSize * 0.0034; run('Adding…', () => one((b) => P.addTextB64(b, { page: +tPage, text: tText.trim(), size: tSize, c: ctr(tAt, fw, fh) }))); }, false)}
          </>
        ) : null}
      </>
    );
  } else if (tool === 'lock' || tool === 'unlock') {
    const lk = tool === 'lock';
    body = (
      <>
        {fileStep()}
        {ready ? (
          <Step n={2} title={lk ? 'Choose a password' : 'Type the password'}>
            <Field label="PASSWORD"><Inp value={pw} onChangeText={(v: string) => { setPw(v); setErr(''); reset(); }} placeholder={lk ? 'At least 4 characters' : 'Password of this file'} secureTextEntry autoCapitalize="none" /></Field>
            {lk ? <Field label="TYPE IT AGAIN"><Inp value={pw2} onChangeText={(v: string) => { setPw2(v); setErr(''); }} placeholder="Same password" secureTextEntry autoCapitalize="none" /></Field> : null}
            {err ? <Note warn t={err} /> : <Note t={lk ? 'Remember it. It cannot be recovered, and it is not saved anywhere. The file opens in any PDF app with this password.' : 'Only unlock files you have the right to open. The new file has no password.'} />}
          </Step>
        ) : null}
        {ready ? make(3, lk ? 'Lock the PDF' : 'Unlock the PDF', () => {
          if (lk) { if (pw.length < 4) { setErr('Not valid password. Use at least 4 characters.'); return; } if (pw !== pw2) { setErr('The two passwords do not match.'); return; } run('Locking…', () => one((b) => P.lockB64(b, pw))); }
          else { if (!pw) { setErr('Type the password.'); return; } run('Unlocking…', () => one((b) => P.unlockB64(b, pw))); }
        }, false) : null}
        <Note t={lk ? 'The original file is not changed.' : 'Forms and bookmarks may not be kept in the new file. The original is not changed.'} />
      </>
    );
  } else if (tool === 'zip') {
    const tot = zf.reduce((a, f) => a + f.size, 0);
    body = (
      <>
        <Step n={1} title="Choose the files">
          {zf.map((f, i) => (
            <View key={f.uri + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{f.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{P.sizeText(f.size)}</Text></View>
              <Pressable onPress={() => confirmDelete('this file', () => { setZf(zf.filter((_, j) => j !== i)); reset(); }, { title: 'Remove this file?', yes: 'Remove' })} accessibilityLabel={'Remove ' + f.name}><Text style={{ color: '#ff9aa9', fontSize: 20, paddingHorizontal: 6 }}>×</Text></Pressable>
            </View>
          ))}
          <View style={{ marginTop: zf.length ? 12 : 0 }}><Pick icon="permit" title={zf.length ? 'Add more files from your phone' : 'Choose files from your phone'} sub={zf.length ? zf.length + (zf.length === 1 ? ' file · ' : ' files · ') + P.sizeText(tot) : 'Any kind of file, up to ' + P.MAX_ZIP_MB + ' MB in all'} disabled={web || !!busy} onPress={async () => { reset(); try { const got = await P.pickAnyFiles(); if (got.length) setZf([...zf, ...got]); } catch (e) { setMsg('Could not open the file picker.'); } }} /></View>
          {fileList(4, (r) => { setFpl(0); reset(); if (!zf.some((x) => x.uri === r.uri)) setZf([...zf, { uri: r.uri, name: r.name, size: r.size }]); }, live(fst || EMPTY_FILES).filter((r) => !r.del && r.kind !== 'scan'), 'file')}
        </Step>
        {make(2, 'Make a ZIP file', () => { if (tot > P.MAX_ZIP_MB * 1048576) { setMsg('The files are more than ' + P.MAX_ZIP_MB + ' MB in all. Choose fewer files.'); return; }
          run('Packing…', async () => { const items: { name: string; b64: string }[] = []; for (const f of zf) items.push({ name: f.name, b64: await P.readB64(f.uri) }); const o = await P.saveFile(await P.zipB64(items), '.zip', 'application/zip', zf.length + (zf.length === 1 ? ' file' : ' files') + ' in one ZIP'); return o; }); }, !zf.length)}
        <Note t="The files are packed as they are, nothing is changed." />
      </>
    );
  } else if (tool === 'toword' || tool === 'toexcel' || tool === 'toppt' || tool === 'topics' || tool === 'ocr') {
    const fmt: P.ConvertTo = tool === 'toword' ? 'docx' : tool === 'toexcel' ? 'xlsx' : tool === 'toppt' ? 'pptx' : tool === 'topics' ? pfmt : 'ocr';
    const what = tool === 'toword' ? 'Word file' : tool === 'toexcel' ? 'Excel file' : tool === 'toppt' ? 'PowerPoint file' : tool === 'topics' ? 'pictures' : 'searchable PDF';
    const mine = tool === 'toword' || tool === 'toexcel' || tool === 'toppt'; const picPhone = tool === 'topics' && picturesOnPhoneOk(); const phoneMode = (mine || picPhone) && omode === 0;
    const big = !!file && file.size > (phoneMode ? P.MAX_PHONE_PDF_MB : P.MAX_CONVERT_MB) * 1048576;
    const hint = tool === 'toword' ? 'Works best on PDFs made from a document. A scan is read by the phone, so check the words. ' : tool === 'toexcel' ? 'Works best on PDFs with tables. ' : tool === 'toppt' ? 'Each page becomes a slide. ' : tool === 'topics' ? 'You get one picture for each page, packed in one ZIP file. ' : 'Use it for a scanned PDF, so you can search and copy its words. The pages look the same. ';
    body = (
      <>
        {fileStep()}
        {(tool === 'toword' || tool === 'toexcel' || tool === 'toppt') && file && !locked && pinfo ? (pinfo!.kind === 'text' || pinfo!.kind === 'mixed' ? (
          <View style={{ marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(94,231,181,.12)' }}><Text style={{ color: '#5ee7b5', fontSize: 14.5, fontWeight: '800' }}>✓ This PDF has words</Text><Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>It can be converted.</Text></View>
        ) : (
          <View style={{ marginTop: 12, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: '#ffb36b', backgroundColor: 'rgba(255,179,107,.12)' }}>
            <Text style={{ color: '#ffb36b', fontSize: 14.5, fontWeight: '800' }}>This PDF is a scan</Text>
            {omode === 0 ? (
              <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>It is only pictures of pages. On this phone its words are read from the pages like a photo, so check them afterwards. Pictures and drawings are not kept.</Text>
            ) : (
              <>
                <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>It is only pictures of pages, with no words inside, so there is nothing to turn into {tool === 'toword' ? 'Word' : tool === 'toexcel' ? 'Excel' : 'slides'}. Do this first:</Text>
                <Btn label="1. Make searchable" primary={false} onPress={() => goTool('ocr')} />
                <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>It reads the words and makes a new PDF. Then choose that new PDF here. If you only need the words, open AI Studio and use Export words.</Text>
              </>
            )}
          </View>
        )) : null}
        {big ? <Notice title="This file is too big" text={'This choice takes files up to ' + (phoneMode ? P.MAX_PHONE_PDF_MB : P.MAX_CONVERT_MB) + ' MB.'} /> : null}
        {ready && !big && picPhone ? (
          <Step n={2} title="Where to make it">
            <EqPills tabs={['On this phone', pro ? 'Online (Adobe)' : 'Online · PRO']} index={omode} onChange={(i: number) => { if (i === 1 && !pro) { openPaywall(); return; } setOmode(i); reset(); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
            <Note t={omode === 0 ? 'Nothing leaves this phone, and there is no daily limit. Works on any PDF, up to ' + MAX_PICTURE_PAGES + ' pages and ' + P.MAX_PHONE_PDF_MB + ' MB.' : 'Sent online to Adobe. The file leaves this phone, and Adobe has a limit each day.'} />
          </Step>
        ) : null}
        {ready && !big && mine ? (
          <Step n={2} title="Where to make it">
            <EqPills tabs={['On this phone', pro ? 'Online (Adobe)' : 'Online · PRO']} index={omode} onChange={(i: number) => { if (i === 1 && !pro) { openPaywall(); return; } setOmode(i); reset(); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
            <Note t={omode === 0 ? 'Nothing leaves this phone, and there is no daily limit. It rebuilds the words, headings' + (tool === 'toexcel' ? ' and tables' : tool === 'toppt' ? ' and points' : ', lists and tables') + ' from the PDF, so the result is less exact than Adobe: fonts, colours, pictures and complex layouts are not kept. Works only on PDFs that have words, up to ' + P.MAX_PHONE_PDF_MB + ' MB.' : 'Sent online to Adobe. A closer match to the original, but the file leaves this phone. Adobe has a limit, so each person can convert only a few files a day. Up to ' + P.MAX_CONVERT_MB + ' MB.'} />
          </Step>
        ) : null}
        {ready && !big && tool === 'ocr' ? (
          <Step n={2} title="Where to read it">
            <EqPills tabs={['On this phone', pro ? 'Online (Adobe)' : 'Online · PRO']} index={omode} onChange={(i: number) => { if (i === 1 && !pro) { openPaywall(); return; } setOmode(i); reset(); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
            <Note t={omode === 0 ? 'Nothing leaves this phone. Works for scans with one picture on each page, up to ' + MAX_OCR_PAGES + ' pages. It reads Latin letters, so English, Malay and many other languages.' : 'Sent online to Adobe. Works on more kinds of scans and other languages, but the file leaves this phone.'} />
          </Step>
        ) : null}
        {ready && !big && (tool === 'topics' || (tool === 'ocr' && omode === 1)) ? (
          <Step n={tool === 'ocr' || picPhone ? 3 : 2} title={tool === 'topics' ? 'Picture type' : 'Language of the words'}>
            {tool === 'topics' ? <Chips items={[{ k: 'jpeg' as const, name: 'JPG' }, { k: 'png' as const, name: 'PNG' }]} value={pfmt} onChange={(v: 'jpeg' | 'png') => { setPfmt(v); reset(); }} />
              : <Chips items={P.OCR_LANGS.map((x) => ({ k: x.k, name: x.name }))} value={olang} onChange={(v: string) => { setOlang(v); reset(); }} />}
            {tool === 'ocr' && omode === 1 ? <Note t="Other languages may not be read well." /> : null}
          </Step>
        ) : null}
        {ready && !big && !(tool === 'ocr' && omode === 0) && !phoneMode ? (
          <Step n={tool === 'ocr' ? 4 : tool === 'topics' ? (picPhone ? 4 : 3) : mine ? 3 : 2} title="Before you start">
            <Notice title="This file goes online" text={'To make the ' + what + ', the PDF is sent over the internet to Adobe, through our server. It is used only for this and is not kept. Do not use it for papers you do not want to leave this phone.'} />
            <Pressable onPress={() => { light(); setOkSend(!okSend); reset(); }} accessibilityLabel="I agree to send this file" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: okSend ? '#8ea8ff' : 'rgba(255,255,255,.4)', backgroundColor: okSend ? '#8ea8ff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{okSend ? <Text style={{ color: '#0b1430', fontSize: 15, fontWeight: '900' }}>✓</Text> : null}</View>
              <Text style={{ color: W, fontSize: 13.5, flex: 1, lineHeight: 19 }}>I agree to send this file online to be converted</Text>
            </Pressable>
          </Step>
        ) : null}
        {ready && !big ? (tool === 'ocr' && omode === 0 ? make(3, 'Make the searchable PDF', () => run('Reading page 1…', async () => ocrOnPhone(await P.readB64(file!.uri), (d, t) => setBusy('Reading page ' + Math.min(d + 1, t) + ' of ' + t + '…'))), false) : tool === 'topics' && phoneMode ? make(4, 'Make the pictures', () => run('Drawing page 1…', async () => picturesOnPhone(file!.uri, pfmt, (d, t) => setBusy('Drawing page ' + Math.min(d + 1, t) + ' of ' + t + '…'))), false) : phoneMode ? make(3, 'Make the ' + what, () => run('Making the ' + what + '…', async () => { const C = await import('../lib/pdfConvert'); const o = await C.convertOnPhone(await P.readB64(file!.uri), fmt as 'docx' | 'xlsx' | 'pptx', (d, t) => setBusy('Reading page ' + Math.min(d + 1, t) + ' of ' + t + '…')); return P.saveFile(o.b64, o.ext, o.mime, o.scanned ? what + ', read from ' + (o.scanned === 1 ? 'a scanned page' : o.scanned + ' scanned pages') + '. Check the words' : what); }), false) : make(tool === 'ocr' ? 5 : tool === 'topics' ? (picPhone ? 5 : 4) : mine ? 4 : 3, 'Make the ' + what, () => run('Working… this can take a minute', async () => convertOne(fmt)), !okSend)) : null}
        <Note t={hint + ((mine || picPhone) && phoneMode ? 'The original is not changed.' : 'Adobe has a limit, so each person can convert a few files a day. The original is not changed.')} />
      </>
    );
  } else if (tool === 'info') {
    body = (
      <>
        <View style={{ marginTop: 14, marginBottom: 4 }}><EqPills tabs={['PDF', 'Other file']} index={imode} onChange={setImode} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
        {imode === 1 ? <FileCheck /> : (
      <>
        {fileStep()}
        {ready && (locked || !file || safeFor === file.uri) ? (
          <Step n={2} title="About this file">
            <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 18, marginBottom: 6 }}>Read on this phone. Nothing is sent anywhere and nothing is changed.</Text>
            {(() => {
              const nm = (file && file.name) || ''; const mb = (v: number) => (v >= 1048576 ? (v / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(v / 1024)) + ' KB');
              const I = pinfo; const none = (v: string) => v || 'Not set';
              const kindTxt = !I ? '' : I.kind === 'text' ? 'Has words you can select and search.' : I.kind === 'scan' ? 'Looks like a scan: only pictures of pages, no words you can select.' : I.kind === 'mixed' ? 'Pictures of pages with words added behind them (a searchable scan).' : 'No words or pictures found. The pages may be blank.';
              const kindCol = !I ? '#8ea8ff' : I.kind === 'scan' ? '#ffb36b' : I.kind === 'empty' ? '#ff8fab' : '#5ee7b5';
              const kindName = !I ? '' : I.kind === 'text' ? 'Text PDF' : I.kind === 'scan' ? 'Scan' : I.kind === 'mixed' ? 'Searchable scan' : 'Empty';
              const heavy = I && I.perPage.length ? I.perPage.reduce((m, q, ix) => (q.imgBytes > m.b ? { b: q.imgBytes, i: ix } : m), { b: 0, i: -1 }) : { b: 0, i: -1 };
              const turned = I ? I.perPage.filter((q) => q.turned).length : 0;
              const groups: [string, [string, string][]][] = [
                ['THE FILE', [['Name', nm || 'Not known'], ['Size', file ? P.sizeText(file.size) : 'Not known'], ['Pages', I ? String(I.pages) : String(n)], ...(file && n ? [['Average per page', mb(file.size / n)] as [string, string]] : []), ['PDF version', I && I.version ? I.version : 'Not known']]],
                ...(I ? [
                  ['THE PAGES', [['Page size', I.sizeName], ['Size in millimetres', I.sizeMm], ['Direction', I.orient], ['Turned pages', turned ? turned + ' (set to turn when opened)' : 'None'], ['Form boxes', I.formBoxes ? I.formBoxes + ' to fill in' : 'None']]] as [string, [string, string][]],
                  ['INSIDE THE FILE', [['Pictures', I.images ? I.images + ' · ' + mb(I.imgBytes) : 'None'], ['Heaviest page', heavy.i >= 0 ? 'Page ' + (heavy.i + 1) + ' · ' + mb(heavy.b) : 'Not known'], ['Fonts', I.fonts.length ? String(I.fonts.length) : 'None'], ['Links', I.links ? String(I.links) : 'None'], ['Attached files', I.attachments ? String(I.attachments) : 'None'], ['Bookmarks', I.bookmarks ? 'Yes' : 'None']]] as [string, [string, string][]],
                  ['SECURITY', [['Password', 'None'], ['Digital signature', I.signed ? 'Yes, signed' : 'None']]] as [string, [string, string][]],
                  ['MADE', [['Created', none(I.created)], ['Last changed', none(I.changed)], ['Made with', none(I.creator || I.producer)], ['Turned into PDF by', none(I.producer)]]] as [string, [string, string][]],
                  ['READERS AND LANGUAGE', [['Language', none(I.lang)], ['Made for screen readers', I.tagged ? 'Yes' : 'No']]] as [string, [string, string][]],
                ] : []),
                ['LABELS INSIDE THE FILE', [['Title', none(meta0.title)], ['Author', none(meta0.author)], ['Subject', none(meta0.subject)], ['Keywords', none(meta0.keywords)]]],
              ];
              const dimv = (v: string) => v === 'Not set' || v === 'None' || v === 'Not known' || v === 'No';
              const row = (l: string, v: string, i2: number) => (
                <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 8, borderTopWidth: i2 ? 1 : 0, borderTopColor: 'rgba(255,255,255,.08)', marginTop: i2 ? 0 : 4 }}>
                  <Text style={{ color: dim, fontSize: 13 }}>{l}</Text>
                  <Text numberOfLines={3} selectable style={{ flex: 1, textAlign: 'right', color: dimv(v) ? 'rgba(255,255,255,.4)' : W, fontSize: 13, fontWeight: '700' }}>{v}</Text>
                </View>
              );
              const box = (g: string, kids: React.ReactNode) => (
                <View key={g} style={{ marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>
                  <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>{g}</Text>{kids}
                </View>
              );
              // What to do next, worked out from what was found.
              const tips: { k: string; t: string; why: string }[] = [];
              if (I && I.kind === 'scan') tips.push({ k: 'ocr', t: 'Make searchable', why: 'It is a scan, so its words cannot be searched yet.' });
              if (file && file.size > 5 * 1048576) tips.push({ k: 'compress', t: 'Compress', why: 'The file is ' + P.sizeText(file.size) + '. A smaller file is easier to send.' });
              if (I && I.formBoxes) tips.push({ k: 'form', t: 'Fill form', why: 'It has ' + I.formBoxes + ' boxes you can fill in.' });
              if (I && I.pages >= 6) tips.push({ k: 'split', t: 'Split PDF', why: 'It has ' + I.pages + ' pages. Send only the part you need.' });
              if (turned) tips.push({ k: 'rotate', t: 'Rotate pages', why: turned + (turned === 1 ? ' page is' : ' pages are') + ' set to turn. Check they open the right way up.' });
              if (I && (I.sizeName.indexOf('Mixed') === 0 || I.orient === 'Mixed')) tips.push({ k: 'size', t: 'Page size', why: 'The pages are not all the same size or direction.' });
              const text = [file ? file.name : '', ...groups.map(([g, rows]) => g + '\n' + rows.map(([l, v]) => l + ': ' + v).join('\n')), I && I.fonts.length ? 'FONTS\n' + I.fonts.map((f) => f.name + (f.embedded ? '' : ' (not stored in the file)')).join('\n') : '', fp ? 'FINGERPRINT (SHA-256)\n' + fp : ''].filter(Boolean).join('\n\n');
              return (
                <>
                  {I ? (
                    <View style={{ marginTop: 6, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: kindCol, backgroundColor: kindCol + '1f' }}>
                      <Text style={{ color: kindCol, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>WHAT KIND OF PDF</Text>
                      <Text style={{ color: kindCol, fontSize: 18, fontWeight: '800', marginTop: 2 }}>{kindName}</Text>
                      <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>{kindTxt}</Text>
                    </View>
                  ) : null}
                  {groups.map(([g, rows]) => box(g, rows.map(([l, v], i2) => row(l, v, i2))))}
                  {I ? (
                    <View style={{ marginTop: 10 }}>
                      <Pressable onPress={() => { light(); setMore(!more); }} accessibilityLabel={more ? 'Hide more details' : 'Show more details'}><View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.07)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{more ? 'Hide more details' : 'More details: fonts and each page'}</Text></View></Pressable>
                      {more ? (
                        <>
                          {box('FONTS', I.fonts.length ? I.fonts.map((f, i2) => row(f.name, f.embedded ? 'Stored in the file' : 'Not stored', i2)) : row('Fonts', 'None', 0))}
                          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>A font that is not stored in the file can look different on another phone.</Text>
                          {box('EACH PAGE', I.perPage.slice(0, 60).map((q, i2) => row('Page ' + (i2 + 1), q.size + ' · ' + q.orient + (q.turned ? ' · turned ' + q.turned + '°' : '') + (q.imgBytes ? ' · ' + mb(q.imgBytes) : ''), i2)))}
                          {I.perPage.length > 60 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>The first 60 pages are shown.</Text> : null}
                          {I.lang ? null : <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>No language is set in the file, so a screen reader has to guess.</Text>}
                        </>
                      ) : null}
                    </View>
                  ) : null}
                  {box('FINGERPRINT', (
                    <View style={{ paddingBottom: 8 }}>
                      <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 6 }}>A code worked out from the whole file. If two files have the same code, they are exactly the same file. Good for checking a file was not changed.</Text>
                      {fp ? <Text selectable style={{ color: W, fontSize: 12, fontWeight: '700', marginTop: 8, letterSpacing: 0.3 }}>{fp}</Text> : <Btn label={fpBusy ? 'Working…' : 'Work out the fingerprint'} primary={false} disabled={!!busy || fpBusy || !file} onPress={async () => { if (!file) return; setFpBusy(true); try { setFp(await P.fingerprintB64(await P.readB64(file.uri))); } catch (e4) { setMsg('Could not work out the fingerprint.'); } setFpBusy(false); }} />}
                    </View>
                  ))}
                  {tips.length ? (
                    <View style={{ marginTop: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(142,168,255,.5)', backgroundColor: 'rgba(142,168,255,.1)' }}>
                      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 }}>WHAT YOU COULD DO NEXT</Text>
                      {tips.slice(0, 4).map((t, i2) => (
                        <Pressable key={t.k} onPress={() => goTool(t.k)} accessibilityLabel={'Open ' + t.t}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: i2 ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)', marginTop: i2 ? 0 : 4 }}>
                            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{t.t}</Text><Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 1 }}>{t.why}</Text></View>
                            <Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>Open</Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                  <Btn label={cpd || 'Copy these details'} primary={false} onPress={async () => { const ok = await copyText(text); setCpd(ok ? 'Copied. It clears from the clipboard after 1 minute.' : 'Could not copy.'); }} />
                </>
              );
            })()}
            {!editMeta ? <Btn label="Change these details" primary={false} onPress={() => setEditMeta(true)} /> : null}
          </Step>
        ) : null}
        {ready && file && !locked ? <PdfSafety uri={file.uri} name={file.name} size={file.size} n={3} onDone={setSafeFor} /> : null}
        {ready && editMeta ? (
          <Step n={5} title="Change the details">
            {([['TITLE', 'title', 'Example: Bank statement, November', 'The name other apps show for this file.'], ['AUTHOR', 'author', 'Who made the file', 'Empty it to take your name off before you share the file.'], ['SUBJECT', 'subject', 'What the file is about', 'One short line about what is inside.'], ['KEYWORDS (SEPARATE WITH COMMAS)', 'keywords', 'Example: bank, statement, 2026', 'Words that help a search find this file.']] as const).map(([l, k2, ph, why]) => (<Field key={k2} label={l}><Inp value={meta[k2]} onChangeText={(v: string) => { setMeta({ ...meta, [k2]: v }); reset(); }} placeholder={ph} /><Text style={{ color: dim, fontSize: 11.5, marginTop: 5, lineHeight: 16 }}>{why}</Text></Field>))}
            <Note t="A box you leave empty is removed from the file." />
          </Step>
        ) : null}
        {ready && editMeta ? make(6, 'Save the details', () => run('Saving…', () => one((b) => P.writeMetaB64(b, meta))), false) : null}
      </>
        )}
      </>
    );
  }

  if (tool === 'word2pdf') return <WordToPdfSheet onClose={back} />;

  return (
    <Modal animationType="slide" onRequestClose={back} statusBarTranslucent>
      <RecordPage title={cur ? cur.name : 'PDF Tools'} sub={cur ? cur.sub : 'Made on this phone'} onBack={back} still right={cur && !busy && (file || files.length || pics.length || out || msg || err || wfile || zf.length) ? <StartAgain onPress={wipe} /> : undefined}>
          {cur ? <ToolAbout what={PDF_ABOUT[cur.k]} /> : null}
          {body}
          {busy ? <PlainWork label={busy} /> : null}
          {out ? (
            <View style={{ ...card, marginTop: 12, borderColor: '#5ee7b5', backgroundColor: 'rgba(94,231,181,.12)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(94,231,181,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>✓</Text></View>
                <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Result</Text>
              </View>
              {[file ? 'Read ' + (file.name || 'your file') : files.length ? 'Read ' + files.length + (files.length === 1 ? ' file' : ' files') : 'Read what you chose', (cur ? cur.name : 'The tool') + ' was done on this phone', out.parts ? 'Made ' + out.parts.length + (out.parts.length === 1 ? ' file' : ' files') : 'Made ' + (out.label ? out.label : out.pages + (out.pages === 1 ? ' page' : ' pages')) + ' · ' + P.sizeText(out.bytes)].map((r, i) => (
                <Rise key={i} delay={150 + i * 450}><View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 4 }}>
                  <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(94,231,181,.25)', borderWidth: 1, borderColor: '#5ee7b5', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}><Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '900' }}>✓</Text></View>
                  <Text style={{ flex: 1, color: W, fontSize: 13.5, lineHeight: 19 }}>{r}</Text>
                </View></Rise>
              ))}
              {out.parts ? (
                <>
                  <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{out.parts.length} {out.parts.length === 1 ? 'file' : 'files'}</Text>
                  {out.parts.map((pt, i) => (
                    <View key={pt.uri} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)', marginTop: i ? 0 : 8 }}>
                      <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Part {i + 1}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 1 }}>{pt.pages} {pt.pages === 1 ? 'page' : 'pages'} · {P.sizeText(pt.bytes)}</Text></View>
                      <Pressable onPress={async () => { light(); if (!(await P.sharePdf(pt))) setMsg('Could not open sharing on this phone.'); }} accessibilityLabel={'Share part ' + (i + 1)}><View style={{ paddingVertical: 8, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(142,168,255,.6)', backgroundColor: 'rgba(142,168,255,.2)' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>Share</Text></View></Pressable>
                    </View>
                  ))}
                  <Btn label="Share all as one ZIP" primary={false} onPress={async () => { light(); try { const items: { name: string; b64: string }[] = []; for (let i = 0; i < out.parts!.length; i++) items.push({ name: 'Part ' + (i + 1) + '.pdf', b64: await P.readB64(out.parts![i].uri) }); const z = await P.saveFile(await P.zipB64(items), '.zip', 'application/zip', ''); if (!(await P.sharePdf(z))) setMsg('Could not open sharing on this phone.'); } catch (e) { setMsg('Could not make the ZIP.'); } }} />
                </>
              ) : (
                <>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{out.label ? out.label : out.pages + (out.pages === 1 ? ' page' : ' pages')} · {P.sizeText(out.bytes)}</Text>
              {out.before ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{out.bytes < out.before ? 'Before ' + P.sizeText(out.before) + ', now ' + Math.round((1 - out.bytes / out.before) * 100) + '% smaller.' : 'Before ' + P.sizeText(out.before) + '. It did not get smaller. Try the pictures way or a lower quality.'}</Text> : null}
                  <Btn label={out.mime === 'application/zip' ? 'Share the ZIP' : out.mime && out.mime !== 'application/pdf' ? 'Share the file' : 'Share the PDF'} onPress={async () => { light(); if (!(await P.sharePdf(out))) setMsg('Could not open sharing on this phone.'); }} />
                </>
              )}
              <Note t="The file is named Document-my-life-export and stays in this phone's temporary space until you share or save it." />
              {msg ? <Note warn t={msg} /> : null}
            </View>
          ) : null}
      </RecordPage>
    </Modal>
  );
}
