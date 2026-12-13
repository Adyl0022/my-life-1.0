import { readWithAi, aiReadNote, askAiNotice } from '../lib/aiRead';
import { freeUse, freeBack, useFreeGate, FREE_PER_MONTH } from '../lib/freeUse';
import { usePro } from '../lib/pro';
import { openPaywall, ProTag } from '../components/Paywall';
import { useStored } from '../lib/store';
import { EMPTY_FILES, live, readableFile, wordsOfFile, kindMeta, type FileStore, type FileRec } from '../lib/files';
import Svg, { Path } from 'react-native-svg';
import { setOnline, onlineOn } from '../lib/onlineAi';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Modal, ActivityIndicator, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { Inp } from './Ui';
import { Lab } from './ColUi';
import { KbScroll } from './KbScroll';
import { SearchField } from './Shine';
import { LineIcon } from './LineIcon';
import { Chevron } from './Chevron';
import { findCat, catKeyOf, maskNum, type Cat } from '../lib/docCats';
import { askText, findAll, keyDetails, diffText, snippetFor, summarize, overviewLine, unsupported, detectLang } from '../lib/docAi';
import { SmartChatSheet } from './SmartChatSheet';
import { BizCardSheet } from './BizCard';
import { BizDocsSheet } from './BizDocs';
import { StampSheet } from './StampSheet';
import { PaySlipsSheet } from './PaySlips';
import { QrSheet } from './QrSheet';
import { LettersSheet } from './Letters';
import { AgreementsSheet } from './Agreements';
import { CvSheet } from './Cv';
import { PassportSheet } from './PassportPhoto';
import { IdCopySheet } from './IdCopy';
import { AskDocuments } from './AskDocuments';
import { AskDocsCard } from './AskDocsHero';
import { Detected } from './Detected';
import { holdAnim } from '../lib/liveGate';
import { copyText } from './DocShare';
import { PdfToolsSheet, StartAgain, ToolTags, TagLegend, TOOL_TAGS } from './PdfTools';
import { Tile } from './ColUi';
import { PlainWork } from './LiveWork';
import { LockSheet } from './LockFiles';
import { HideInfoSheet } from './HideInfo';
import { PdfIcon, Notice } from './PdfIcons';
import * as PT from '../lib/pdfTools';
import { tidyTemp } from '../lib/storage';
import type { PdfOut } from '../lib/pdfTools';
import { XLANGS, flagOf, xlOk, xlText, useLangPacks } from '../lib/xlate';
import { smartRaw, smartReady, smartOk, gemmaOk, smartModelName } from '../lib/llm';
import type { Doc } from '../lib/documents';
import { RecordPage } from './RecordHubUi';
import { ToolAbout, AI_ABOUT } from './ToolAbout';
import * as Haptics from '../lib/haptics';
import { scanDocument, docFromGallery } from '../lib/photo';
import { scanPhoto } from '../lib/documents';
import { Platform, Animated, Easing, LayoutAnimation } from 'react-native';

const dim = 'rgba(255,255,255,.62)';
const box = { marginTop: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

function Shell({ title, sub, onClose, again, children }: { title: string; sub: string; onClose: () => void; again?: () => void; children: React.ReactNode }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title={title} sub={sub} onBack={onClose} still right={again ? <StartAgain onPress={again} /> : undefined}><ToolAbout what={AI_ABOUT[title]} />{children}</RecordPage>
    </Modal>
  );
}

/** Lets the boxes below slide to their new place slowly when the choice changes, instead of jumping. */
const softLayout = () => { try { LayoutAnimation.configureNext({ duration: 420, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } }); } catch (e) { /* ignore */ } };
function Go({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 14, opacity: disabled ? 0.5 : 1 }}>
      <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
    </Pressable>
  );
}

type Src = { add: (cam: boolean, max: number, sel: number[], setSel: (x: number[]) => void) => void; busy: boolean; msg: string };

/** One numbered step, so every tool reads the same way: choose, set, make, result. */
function Step({ n, title, children, tone }: { n: number | string; title: string; children: React.ReactNode; tone?: string }) {
  return (
    <View style={{ ...box, marginTop: 12, borderColor: tone || 'rgba(255,255,255,.2)', backgroundColor: tone ? tone + '1f' : 'rgba(255,255,255,.06)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: tone ? tone + '55' : 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{n}</Text></View>
        <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}
/** What was done, line by line. Each line appears one after the other, with a small spinner that turns into a tick, so the answer is seen being made. */
function Proc({ rows }: { rows: string[] }) {
  return (
    <View style={{ marginBottom: 4 }}>
      {rows.map((r, i) => <ProcRow key={i} text={r} i={i} />)}
    </View>
  );
}
function ProcRow({ text, i }: { text: string; i: number }) {
  const a = React.useRef(new Animated.Value(0)).current; const t = React.useRef(new Animated.Value(0)).current; const [ok, setOk] = React.useState(false);
  React.useEffect(() => {
    const d = 120 + i * 520;
    Animated.sequence([Animated.delay(d), Animated.timing(a, { toValue: 1, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: true })]).start();
    const k = setTimeout(() => { setOk(true); Animated.spring(t, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start(); }, d + 620);
    return () => clearTimeout(k);
  }, []);
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 5, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
      <Animated.View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: ok ? 'rgba(94,231,181,.25)' : 'rgba(183,148,255,.22)', borderWidth: 1, borderColor: ok ? '#5ee7b5' : '#b794ff', alignItems: 'center', justifyContent: 'center', marginTop: 1, transform: [{ scale: ok ? t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) : 1 }] }}>
        <Text style={{ color: ok ? '#5ee7b5' : '#b794ff', fontSize: 11, fontWeight: '900' }}>{ok ? '✓' : '…'}</Text>
      </Animated.View>
      <Text style={{ flex: 1, color: W, fontSize: 13.5, lineHeight: 19 }}>{text}</Text>
    </Animated.View>
  );
}
/** Shows its content softly after a pause, so a result builds up part by part. */
function Rise({ delay, children }: { delay: number; children: React.ReactNode }) {
  const a = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => { Animated.sequence([Animated.delay(delay), Animated.timing(a, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true })]).start(); }, []);
  return <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}
const Chip = ({ on, label, onPress, c = '#8ea8ff', tag }: { on: boolean; label: string; onPress: () => void; c?: string; tag?: boolean }) => (
  <Pressable onPress={() => { light(); onPress(); }} accessibilityLabel={label}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: on ? c : 'rgba(255,255,255,.14)', backgroundColor: on ? c + '55' : 'rgba(255,255,255,.08)' }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{label}</Text>{tag ? <View style={{ marginLeft: 7 }}><ProTag s={9.5} /></View> : null}</View></View></Pressable>
);
const nWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const nLines = (t: string) => t.split(/\n/).filter((x) => x.trim()).length;
const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');

const Row = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ width: 104, color: dim, fontSize: 12.5 }}>{k}</Text><Text style={{ flex: 1, color: warn ? '#ffd593' : W, fontSize: 13.5, fontWeight: '700' }}>{v}</Text></View>
);

/** One found detail: a small label above, the value below, with a coloured bar. Neat and easy to read. */
const Detail = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
    <View style={{ width: 3, borderRadius: 2, backgroundColor: warn ? '#ffd593' : '#5ee7b5' }} />
    <View style={{ flex: 1 }}>
      <Text style={{ color: dim, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1 }}>{k.toUpperCase()}</Text>
      <Text selectable style={{ color: warn ? '#ffd593' : W, fontSize: 16, fontWeight: '800', marginTop: 3, lineHeight: 22 }}>{v}</Text>
    </View>
  </View>
);

type Tool = '' | 'pdfsign' | 'payslip' | 'stamp' | 'letters' | 'agreement' | 'cv' | 'idcopy' | 'passport' | 'qr' | 'askdocs' | 'search' | 'summary' | 'details' | 'ask' | 'compare' | 'translate' | 'read' | 'hide' | 'export' | 'pdf' | 'card' | 'fileinfo' | 'lock' | 'lockpic' | 'lockword' | 'lockxls' | 'lockppt' | 'lockzip' | 'lockml' | 'locktxt' | 'lockhub' | 'unlock' | 'unlockpdf' | 'unlockzip' | 'unlockml' | 'bizdocs';
const LANGS = [{ code: 'en', name: 'English', flag: '' }, { code: 'ms', name: 'Bahasa Malaysia', flag: '' }, ...XLANGS.map((x) => ({ code: x.code, name: x.name, flag: flagOf(x.code) }))];
const capFor = () => { const n = smartModelName(); return /0\.5B/.test(n) ? 1100 : /1\.5B/.test(n) ? 1700 : 5000; };
const TOOLS: { k: Tool; name: string; sub: string; icon: string; c: string; g: string; custom?: boolean; mark?: string }[] = [
  { k: 'askdocs', name: 'Ask Documents', sub: 'Ask, or tell it what to do', icon: 'spark', c: '#2dd4bf', g: 'UNDERSTAND', custom: true },
  { k: 'summary', name: 'Summary', sub: 'Main points of a paper', icon: 'wand', c: '#f472b6', g: 'UNDERSTAND' },
  { k: 'ask', name: 'Ask a paper', sub: 'Find and highlight words', icon: 'spark', c: '#a78bfa', g: 'UNDERSTAND' },
  { k: 'details', name: 'Key details', sub: 'Dates, amounts, contacts', icon: 'permit', c: '#fbbf24', g: 'UNDERSTAND' },
  { k: 'search', name: 'Search papers', sub: 'Find a word you saved', icon: 'search', c: '#22d3ee', g: 'UNDERSTAND' },
  { k: 'compare', name: 'Compare papers', sub: 'Same and different', icon: 'cal', c: '#fb923c', g: 'UNDERSTAND' },
  { k: 'fileinfo', name: 'File info', sub: 'Details and safety check', icon: 'info', c: '#9d7bff', g: 'UNDERSTAND', custom: true },
  { k: 'bizdocs', name: 'Receipts & Invoices', sub: 'Receipt, invoice, quotation', icon: 'receipt', c: '#1aa36f', g: 'CREATE', custom: true },
  { k: 'payslip', name: 'Pay slip', sub: 'Salary, earnings, deductions', icon: 'payslip', c: '#e0662b', g: 'CREATE', custom: true },
  { k: 'stamp', name: 'Company stamp', sub: 'Seal, business, status', icon: 'stamp', c: '#3b5bdb', g: 'CREATE', custom: true },
  { k: 'letters', name: 'Letters', sub: 'Resign, leave, complaint', icon: 'letter', c: '#7a5af8', g: 'CREATE', custom: true },
  { k: 'agreement', name: 'Agreement', sub: 'Debt and loan', icon: 'agreement', c: '#b8860b', g: 'CREATE', custom: true },
  { k: 'cv', name: 'CV', sub: 'Resume, one clean page', icon: 'cv', c: '#2f7d6d', g: 'CREATE', custom: true },
  { k: 'passport', name: 'Passport photo', sub: 'Cut to size, print copies', icon: 'crop', c: '#0a7ea4', g: 'CREATE', custom: true },
  { k: 'idcopy', name: 'ID copy', sub: 'IC front and back, one page', icon: 'idphoto', c: '#2563a8', g: 'CREATE', custom: true },
  { k: 'qr', name: 'QR code', sub: 'Link, Wi-Fi, contact', icon: 'qr', c: '#0e8f8f', g: 'CREATE', custom: true },
  { k: 'translate', name: 'Translate a paper', sub: 'On this phone', icon: 'swap', c: '#2dd4bf', g: 'LANGUAGE' },
  { k: 'card', name: 'Business card', sub: 'Save a card as a contact', icon: 'card', c: '#f59e0b', g: 'CAPTURE', custom: true },
  { k: 'hide', name: 'Hide sensitive info', sub: 'Cover private numbers', icon: 'hide', c: '#60a5fa', g: 'PROTECT', custom: true },
  { k: 'pdf', name: 'PDF Tools', sub: '23 tools for PDF files', icon: 'tool', c: '#f2594a', g: 'EXPORT' },
  { k: 'export', name: 'Export words', sub: 'Words of a scan', icon: 'export', c: '#4ade80', g: 'EXPORT', custom: true },
  { k: 'lockhub', name: 'Lock and Unlock', sub: 'Protect a file or open one', icon: 'lock', c: '#3f7cf0', g: 'LOCK & UNLOCK', custom: true },
  { k: 'lock', name: 'Lock a PDF', sub: 'Password on a PDF', icon: 'lock', c: '#3f7cf0', mark: 'lk-pdf', g: 'LOCK', custom: true },
  { k: 'lockpic', name: 'Lock a picture', sub: 'Password on a photo', icon: 'lock', c: '#7c6cf0', mark: 'lk-pic', g: 'LOCK', custom: true },
  { k: 'lockword', name: 'Lock a Word file', sub: 'Keeps the layout', icon: 'lock', c: '#4a86e8', mark: 'lk-word', g: 'LOCK', custom: true },
  { k: 'lockxls', name: 'Lock an Excel file', sub: 'Keeps the sheets', icon: 'lock', c: '#34b37a', mark: 'lk-xls', g: 'LOCK', custom: true },
  { k: 'lockppt', name: 'Lock a PowerPoint', sub: 'Keeps the slides', icon: 'lock', c: '#e8734a', mark: 'lk-ppt', g: 'LOCK', custom: true },
  { k: 'locktxt', name: 'Lock a text file', sub: 'Notes and plain text', icon: 'lock', c: '#5aa9c9', mark: 'lk-txt', g: 'LOCK', custom: true },
  { k: 'lockzip', name: 'Lock into a ZIP', sub: 'Opens in any ZIP app', icon: 'lock', c: '#d9a62e', mark: 'lk-zip', g: 'LOCK', custom: true },
  { k: 'lockml', name: 'My Life 1.0 lock', sub: 'Any file, strongest', icon: 'lock', c: '#b07cf0', mark: 'lk-ml', g: 'LOCK', custom: true },
  { k: 'unlock', name: 'Unlock any file', sub: 'PDF, ZIP, Word, Excel, picture', icon: 'unlock', c: '#2f9fe8', mark: 'ul-any', g: 'UNLOCK', custom: true },
  { k: 'unlockpdf', name: 'Unlock a PDF', sub: 'Open a locked PDF', icon: 'unlock', c: '#3f7cf0', mark: 'ul-pdf', g: 'UNLOCK', custom: true },
  { k: 'unlockzip', name: 'Unlock a ZIP', sub: 'Open a locked ZIP', icon: 'unlock', c: '#d9a62e', mark: 'ul-zip', g: 'UNLOCK', custom: true },
  { k: 'unlockml', name: 'Unlock My Life 1.0', sub: 'Word, Excel, PowerPoint, picture', icon: 'unlock', c: '#b07cf0', mark: 'ul-ml', g: 'UNLOCK', custom: true },
];
/** Tools only for subscribers in the Play edition. Ask Documents has no PRO tag on its big card (the owner's choice) but still opens the unlock sheet. */
const FULL_LOCK: string[] = ['askdocs', 'fileinfo', 'stamp', 'qr'];
const TGROUPS = ['UNDERSTAND', 'CREATE', 'LANGUAGE', 'CAPTURE', 'PROTECT', 'EXPORT', 'LOCK & UNLOCK'];
/** Cuts long words into parts the phone voice can read one after the other. */

/** Shows that the AI is working: a light band sweeps across the button and three dots pulse, so the screen never looks frozen. */
function Working({ on, label }: { on: boolean; label: string }) {
  const v = React.useRef(new Animated.Value(0)).current; const d = React.useRef(new Animated.Value(0)).current; const [w, setW] = React.useState(0);
  React.useEffect(() => {
    if (!on) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }));
    const b = Animated.loop(Animated.timing(d, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true }));
    a.start(); b.start(); return () => { a.stop(); b.stop(); v.setValue(0); d.setValue(0); };
  }, [on]);
  const dot = (k: number) => <Animated.View key={k} style={{ width: 6, height: 6, borderRadius: 3, marginLeft: 5, backgroundColor: '#fff', opacity: d.interpolate({ inputRange: [0, k / 3, (k + 1) / 3, 1], outputRange: k === 0 ? [1, 1, 0.3, 0.3] : [0.3, 1, 0.3, 0.3] }) }} />;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', height: '100%' }}>
      {on && w ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 90, left: 0, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-90, w] }) }, { skewX: '-18deg' }] }}><LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.32)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} /></Animated.View> : null}
      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{label}</Text>
      {on ? <View style={{ flexDirection: 'row', marginLeft: 6 }}>{[0, 1, 2].map(dot)}</View> : null}
    </View>
  );
}

/** AI Studio, part 2: tools that work on the papers you already saved. Plain rules on this phone, no chat AI and nothing sent online. */
// A quiet line at the end of the Understand list: how many free tries are left this month and when they come back.
// It sits with the tools it is about, instead of a badge beside the heading, and only offers Pro once the tries are used up.
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function FreeTries({ left }: { left: number }) {
  const n = new Date(); const back = '1 ' + MON3[(n.getMonth() + 1) % 12];
  const none = left <= 0;
  return (
    <Pressable onPress={none ? () => { light(); openPaywall(); } : undefined} disabled={!none} accessibilityLabel={none ? 'No free tries left this month. See Pro' : left + ' of ' + FREE_PER_MONTH + ' free tries left this month'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.09)', backgroundColor: 'rgba(255,255,255,.03)' }}>
        <View style={{ flexDirection: 'row', gap: 5, width: 42, justifyContent: 'center' }}>
          {Array.from({ length: FREE_PER_MONTH }, (_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i < left ? '#5ee7df' : 'transparent', borderWidth: 1, borderColor: i < left ? '#5ee7df' : 'rgba(255,255,255,.35)' }} />)}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: 'rgba(255,255,255,.88)', fontSize: 13, fontWeight: '700' }}>{none ? 'No free tries left this month' : left + ' of ' + FREE_PER_MONTH + ' free tries left this month'}</Text>
          <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, marginTop: 2 }}>{none ? 'They come back on ' + back + '. Pro has no limit.' : 'Resets on ' + back + '.'}</Text>
        </View>
        {none ? <Text style={{ color: '#5ee7df', fontSize: 12.5, fontWeight: '800' }}>See Pro</Text> : null}
      </View>
    </Pressable>
  );
}

export function DocTools({ docs: docs0, cats, otx: otx0, onOpen, howto }: { docs: Doc[]; cats: Cat[]; otx: Record<string, string>; onOpen: (d: Doc) => void; howto?: React.ReactNode }) {
  const pro = usePro(); const fg = useFreeGate(openPaywall);
  const [pdfStamp, setPdfStamp] = useState(''); const [pdfQr, setPdfQr] = useState<{ text: string; color: string } | undefined>(undefined); const [qrPdfOpen, setQrPdfOpen] = useState(false);
  const [hub, setHub] = useState<'' | 'home' | 'lock' | 'unlock'>(''); const [tool, setTool] = useState<Tool>(''); const [q, setQ] = useState(''); const [sel, setSel] = useState<number[]>([]); const [ans, setAns] = useState<null | ReturnType<typeof findAll>>(null);
  const [asked, setAsked] = useState(''); const [cmp, setCmp] = useState(false);
  const [ai, setAi] = useState<null | { text: string; cut: boolean; bad: string[]; none?: string }>(null); const [aiBusy, setAiBusy] = useState(false); const [aiLang, setAiLang] = useState<'English' | 'Bahasa Malaysia'>('English');
  const [from, setFrom] = useState('en'); const [to, setTo] = useState('ms'); const [tr, setTr] = useState(''); const [trBusy, setTrBusy] = useState(false); const [trMsg, setTrMsg] = useState(''); const packs = useLangPacks();
  const [xf, setXf] = useState<'txt' | 'doc'>('txt'); const [xo, setXo] = useState<PdfOut | null>(null); const [xmsg, setXmsg] = useState('');
  const [showSaved, setSaved] = useState(false); const [done, setDone] = useState(false); const [sumMode, setSumMode] = useState<'rules' | 'ai'>('rules'); const aiMode = sumMode === 'ai' && pro; // the AI summary belongs to the subscription
  const [pasteOpen, setPasteOpen] = useState(false); const [pasteV, setPasteV] = useState(''); const [pasteErr, setPasteErr] = useState(false);
  const [fresh, setFresh] = useState<{ id: number; text: string; title: string; uri?: string }[]>([]); const [rdBusy, setRdBusy] = useState(0); const [rdMsg, setRdMsg] = useState(''); const [sb, setSb] = useState(false); const [smsg, setSmsg] = useState('');
  // Only papers that were just snapped or uploaded, and saved papers that already have words, are shown here.
  const docs = useMemo(() => [...fresh.map((x) => ({ id: x.id, title: x.title, type: 'other', cat: '', number: '', expiry: '' }) as unknown as Doc), ...docs0.filter((d) => otx0 && otx0[String(d.id)])], [fresh, docs0, otx0]);
  const otx = useMemo(() => { const o: Record<string, string> = { ...(otx0 || {}) }; fresh.forEach((x) => { o[String(x.id)] = x.text; }); return o; }, [fresh, otx0]);
  const [fstore] = useStored<FileStore>('ml_files', EMPTY_FILES); const [ftext, setFtext] = useStored<Record<string, string>>('ml_filetext', {});
  const fileList = useMemo(() => live(fstore || EMPTY_FILES).filter(readableFile), [fstore]);
  const [showFiles, setShowFiles] = useState(false); const [fBusy, setFBusy] = useState(0);
  const pickFile = async (r: FileRec, max: number, sel: number[], setSel: (x: number[]) => void) => {
    if (fBusy) return; setFBusy(r.id); setSmsg('');
    try {
      let t = (ftext && ftext[String(r.id)]) || '';
      if (!t.trim()) { t = await wordsOfFile(r); if (t.trim()) setFtext({ ...(ftext || {}), [String(r.id)]: t }); }
      if (!t.trim()) setSmsg(r.kind === 'pdf' ? 'No words were found in this PDF. It may be a scan with more than 10 pages, or pictures only.' : 'No words were found in this file.');
      else { const id = -(Date.now() % 1000000000) - 1; setFresh((p) => [{ id, text: t, title: r.name, uri: r.kind === 'image' || r.kind === 'scan' ? ((r.pages && r.pages[0]) || r.uri) : undefined }, ...p]); setShowFiles(false); softLayout(); setSel(max === 1 ? [id] : [...sel, id]); setDone(false); }
    } catch (e) { setSmsg('Could not read that file. Please try again.'); }
    setFBusy(0);
  };
  const src: Src = { busy: sb, msg: smsg, add: async (cam, max, sel, setSel) => {
    setSmsg('');
    try {
      const uri = cam ? await scanDocument() : await docFromGallery();
      if (uri) {
        setSb(true);
        const text = Platform.OS === 'web' ? null : await scanPhoto(uri, undefined, true); await holdAnim(6200);
        if (text === null) setSmsg('This phone cannot read words from a photo.');
        else if (!text.trim()) setSmsg('No words were found in that photo. Try a clearer, brighter photo.');
        else { const id = -(Date.now() % 1000000000) - 1; const t = new Date(); const h = t.getHours() % 12 || 12; const title = (cam ? 'Snap' : 'Photo') + ' · ' + h + ':' + String(t.getMinutes()).padStart(2, '0') + (t.getHours() < 12 ? ' AM' : ' PM'); setFresh((p) => [{ id, text, title, uri }, ...p]); setSel(max === 1 ? [id] : sel.length >= max ? [...sel.slice(1), id] : [...sel, id]); }
      }
    } catch (e) { setSmsg('Could not read that photo. Please try again.'); }
    setSb(false);
  } };
  const words = (d: Doc) => (otx && otx[String(d.id)]) || '';
  const editWords = (d: Doc | undefined) => (d && d.id < 0 ? (t: string) => { setFresh((p) => p.map((x) => (x.id === d.id ? { ...x, text: t } : x))); setDone(false); setCmp(false); setAi(null); setTr(''); setAns(null); setXo(null); } : undefined);
  const open = (t: Tool) => { if (!pro && FULL_LOCK.includes(t)) { light(); openPaywall(); return; } light(); setTool(t); setQ(''); setSel([]); setAns(null); setAsked(''); setCmp(false); setAi(null); setTr(''); setTrMsg(''); setXo(null); setXmsg(''); setSaved(false); setDone(false); setSumMode('rules'); setFresh([]); setShowFiles(false); setSmsg(''); setXo(null); };
  useEffect(() => () => { tidyTemp(); }, []);
  const dirtyD = !!(q || sel.length || ans || ai || tr || xo || cmp || done || fresh.length || showFiles);
  const close = () => { fg.refresh(); setTool(''); setTimeout(() => { tidyTemp(); }, 150000); tidyTemp(); };
  const found = useMemo(() => {
    const n = q.trim().toLowerCase(); if (!n) return [];
    return docs.map((d) => ({ d, inWords: snippetFor(words(d), q), inTitle: (d.title + ' ' + (d.number || '')).toLowerCase().includes(n) })).filter((x) => x.inWords || x.inTitle);
  }, [docs, q, otx]);
  // Searching also looks inside the Files. Their words are read once, only while this tool is open, and kept for next time.
  const [fIdx, setFIdx] = useState(0);
  useEffect(() => {
    if (tool !== 'search' || !q.trim()) return; let off = false;
    (async () => {
      const todo = fileList.filter((r) => !((ftext || {})[String(r.id)] !== undefined)).slice(0, 25); if (!todo.length) return; setFIdx(todo.length); let next = { ...(ftext || {}) };
      for (let i = 0; i < todo.length; i++) { if (off) return; const t = await wordsOfFile(todo[i]); if (off) return; next = { ...next, [String(todo[i].id)]: t }; setFtext(next); setFIdx(todo.length - i - 1); }
    })();
    return () => { off = true; };
  }, [tool, q.trim() ? 1 : 0, fileList.length]);
  const fileHits = useMemo(() => { const n = q.trim().toLowerCase(); if (!n) return []; return fileList.map((r) => ({ r, snip: snippetFor((ftext || {})[String(r.id)] || '', q), inName: r.name.toLowerCase().includes(n) })).filter((x) => x.snip || x.inName); }, [fileList, ftext, q]);
  const one = docs.find((d) => d.id === sel[0]); const two = docs.find((d) => d.id === sel[1]);
  const diff = cmp && one && two && words(one) && words(two) ? diffText(words(one), words(two)) : null;
  // A paper just scanned has no category and the list may not hold the catch-all one, so this always gives something to draw.
  const catOf = (d: Doc): Cat => (d.id < 0 ? ({ key: 'x', name: 'Paper', c: '#8ea8ff', icon: 'permit' } as unknown as Cat) : findCat(cats, catKeyOf(d))) || cats[0] || ({ key: 'x', name: 'Paper', c: '#8ea8ff', icon: 'permit' } as unknown as Cat);
  const field = (d: Doc) => { const c = catOf(d); return { Category: c.name, Title: d.title, Number: d.number ? maskNum(d.number) : '—', 'End date': d.expiry || '—' }; };
  const wcount = docs0.filter((d) => otx0 && otx0[String(d.id)]).length;
  const [dlAi, setDlAi] = useState(false);
  const aiState = !(smartOk || gemmaOk) ? 'This phone cannot run the AI model.' : !smartReady() ? 'The AI model is not on this phone yet.' : '';
  const writeAi = async (d: Doc) => {
    if (!pro) { openPaywall(); return; }
    const full = words(d); const cap = capFor(); const cut = full.length > cap; setAiBusy(true); setAi(null);
    const sys = 'You write short summaries of documents. Use ONLY facts that are written in the text. Do not add, guess or explain anything else. Write 3 to 5 short sentences in ' + aiLang + '. Copy numbers, dates and names exactly as written. If the text is unclear, say so.';
    let r = ''; try { r = await smartRaw('Text:\n"' + '""\n' + full.slice(0, cap) + '\n"' + '""\nSummary:', sys); } catch (e) { r = ''; }
    r = r.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim();
    setAi(r ? { text: r, cut, bad: unsupported(r, full) } : { text: '', cut, bad: [], none: 'The AI model did not give an answer. Try again.' }); setAiBusy(false);
  };
  const need = [from, to].filter((c) => c !== 'en' && packs.have.indexOf(c) < 0);
  const lname = (c: string) => (LANGS.find((x) => x.code === c) || { name: c }).name;
  const runTr = async (d: Doc) => {
    if (!(await freeUse())) return;
    setTrBusy(true); setTr(''); setTrMsg('');
    try { const out = await xlText(words(d), from, to); setTr(out); } catch (e) { freeBack(); setTrMsg('Could not translate. Please try again.'); }
    setTrBusy(false);
  };

  // Step 1 of every tool: snap or upload a paper, then see the file that was read.
  const paper = (n: number, title: string, max: number, onPick: (x: number[]) => void) => {
    const chosen = sel.map((id) => docs.find((d) => d.id === id)).filter(Boolean) as Doc[];
    const saved = docs.filter((d) => d.id > 0); const full = chosen.length >= max;
    const set = (x: number[]) => { setSel(x); setDone(false); setSaved(false); onPick(x); };
    return (
      <Step n={n} title={title}>
        {chosen.map((d) => { const c = catOf(d); const w = words(d); return (
          <View key={d.id} style={{ padding: 12, borderRadius: 16, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(94,231,181,.1)', marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={d.id < 0 ? 'permit' : c.icon} c={d.id < 0 ? '#fff' : c.c} size={21} /></View>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: '#5ee7b5', fontSize: 11.5, marginTop: 2 }}>{plural(nWords(w), 'word')} · {plural(nLines(w), 'line')} read</Text></View>
              <Pressable onPress={() => { light(); set(sel.filter((x) => x !== d.id)); }} accessibilityLabel={'Change ' + d.title}><Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>Change</Text></Pressable>
            </View>
            <Detected text={w} label="WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={d.id < 0 ? (t) => { setFresh((p) => p.map((x) => (x.id === d.id ? { ...x, text: t } : x))); setDone(false); setAi(null); setTr(''); setAns(null); setXo(null); } : undefined} />
            {(() => { const fr = fresh.find((x) => x.id === d.id); if (!fr || !fr.uri) return null;
              const msgHere = rdMsg.startsWith(d.id + '|') ? rdMsg.slice(String(d.id).length + 1) : '';
              const run = () => { if (rdBusy) return; if (!pro) { openPaywall(); return; } if (!onlineOn()) { if (rdMsg !== d.id + '|off') { softLayout(); setRdMsg(d.id + '|off'); } return; } askAiNotice().then((ok) => { if (!ok) return; light(); softLayout(); setRdBusy(d.id); setRdMsg(''); readWithAi(fr.uri as string).then((r) => { if ('text' in r) setFresh((p) => p.map((x) => (x.id === d.id ? { ...x, text: r.text } : x))); else setRdMsg(d.id + '|' + (r.why === 'off' ? 'off' : aiReadNote(r.why, (r as any).dbg))); softLayout(); setRdBusy(0); }); }); };
              return (
              <View style={{ marginTop: 14, borderRadius: 20, shadowColor: '#8a7bff', shadowOpacity: Platform.OS === 'ios' ? 0.45 : 0, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } }}>
              <LinearGradient colors={['#7c9cff', '#b794ff', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 1.5 }}>
              <View style={{ borderRadius: 18.5, overflow: 'hidden', backgroundColor: '#25276a' }}>
                <LinearGradient colors={['rgba(124,156,255,.34)', 'rgba(183,148,255,.18)', 'rgba(94,231,223,.12)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                <View style={{ padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M12 2 C12.8 7.5 16.5 11.2 22 12 C16.5 12.8 12.8 16.5 12 22 C11.2 16.5 7.5 12.8 2 12 C7.5 11.2 11.2 7.5 12 2 Z" fill="#fff" /></Svg></LinearGradient>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>Read with AI</Text><View style={{ paddingVertical: 2, paddingHorizontal: 8, borderRadius: 999, borderWidth: 1, borderColor: '#8fe9e2', backgroundColor: 'rgba(94,231,223,.16)' }}><Text style={{ color: '#8fe9e2', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>AI</Text></View>{!pro ? <ProTag /> : null}</View>
                    <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 3 }}>For handwriting and unclear words</Text>
                  </View>
                </View>
                <Pressable disabled={rdBusy === d.id} onPress={run} accessibilityLabel="Read with AI" style={({ pressed }) => ({ marginTop: 14, opacity: rdBusy === d.id ? 0.75 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                  <LinearGradient colors={['#7c9cff', '#9a8cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 15, overflow: 'hidden' }}><Working on={rdBusy === d.id} label={rdBusy === d.id ? 'Reading your paper' : '✦  Read with AI'} /></LinearGradient>
                </Pressable>
                {rdBusy === d.id ? <PlainWork label="Reading your paper with AI…" /> : null}
                {msgHere === 'off' ? (
                  <View style={{ marginTop: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,213,147,.6)', backgroundColor: 'rgba(255,213,147,.12)' }}>
                    <Text style={{ color: '#ffd593', fontSize: 12.5, lineHeight: 18 }}>Online AI is off. Turn it on to use Read with AI. You can switch it off again in Settings, Language and AI.</Text>
                    <Pressable onPress={() => { light(); setOnline(true); run(); }} accessibilityLabel="Turn on Online AI" style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}><View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: '#ffd593', backgroundColor: 'rgba(255,213,147,.2)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>Turn on Online AI and read</Text></View></Pressable>
                  </View>
                ) : msgHere ? <Text style={{ color: '#ffd593', fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>{msgHere}</Text> : null}
                <Text style={{ color: dim, fontSize: 11.5, lineHeight: 17, marginTop: 12 }}>The photo is sent over the internet to Online AI and may go to a Google service. Do not use it for ID cards or other private papers. AI can make mistakes, so check the words.</Text>
                </View>
              </View>
              </LinearGradient>
              </View>
            ); })()}
          </View>
        ); })}
        {!full ? (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[['Snap a paper', true], ['Upload a photo', false]].map(([nm, cam]) => (
                <Pressable key={nm as string} onPress={() => src.add(!!cam, max, sel, set)} disabled={src.busy} accessibilityLabel={nm as string} style={({ pressed }) => ({ flex: 1, opacity: src.busy ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <View style={{ height: 76, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.6)', backgroundColor: 'rgba(142,168,255,.1)', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <LineIcon name={(cam ? 'camera' : 'photo') as any} c="#fff" size={22} /><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{nm as string}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
            {fileList.length ? (
              <>
                <Pressable onPress={() => { light(); softLayout(); setShowFiles(!showFiles); }} accessibilityLabel="Choose from Files" style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <View style={{ height: 52, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.6)', backgroundColor: 'rgba(142,168,255,.1)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}>
                    <LineIcon name={'permit' as any} c="#fff" size={20} /><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{showFiles ? 'Hide your Files' : 'Choose from Files'}</Text>
                  </View>
                </Pressable>
                {showFiles ? (
                  <View style={{ marginTop: 6 }}>
                    {fileList.slice(0, 60).map((r) => { const km = kindMeta(r.kind); return (
                      <Pressable key={r.id} onPress={() => pickFile(r, max, sel, set)} disabled={!!fBusy} accessibilityLabel={r.name}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.18)', backgroundColor: 'rgba(255,255,255,.05)', opacity: fBusy && fBusy !== r.id ? 0.5 : 1 }}>
                          <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: km.c + '33', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 9.5, fontWeight: '800' }}>{km.n.slice(0, 4).toUpperCase()}</Text></View>
                          <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11, marginTop: 1 }}>{fBusy === r.id ? 'Reading the words…' : km.n}</Text></View>
                          {fBusy === r.id ? <ActivityIndicator color="#b794ff" /> : null}
                        </View>
                      </Pressable>
                    ); })}
                  </View>
                ) : null}
              </>
            ) : null}
            <Pressable onPress={() => { light(); softLayout(); setPasteOpen(!pasteOpen); setPasteErr(false); }} accessibilityLabel="Type or paste text" style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <View style={{ height: 52, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.6)', backgroundColor: 'rgba(142,168,255,.1)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}>
                <LineIcon name={'warranty' as any} c="#fff" size={20} /><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{pasteOpen ? 'Close the text box' : 'Type or paste text'}</Text>
              </View>
            </Pressable>
            {pasteOpen ? (
              <View style={{ marginTop: 10 }}>
                <TextInput value={pasteV} onChangeText={(v) => { setPasteV(v); if (pasteErr) setPasteErr(false); }} multiline autoCorrect={false} autoCapitalize="none" spellCheck={false} placeholder="Type or paste your text here. Spaces, indents, commas, full stops and new lines stay exactly as you write them." placeholderTextColor="rgba(255,255,255,.4)" style={{ color: '#fff', fontSize: 13, lineHeight: 19, minHeight: 130, maxHeight: 300, textAlignVertical: 'top', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: pasteErr ? '#ff8fab' : 'rgba(142,168,255,.7)', backgroundColor: 'rgba(255,255,255,.07)' }} />
                {pasteErr ? <Text style={{ color: '#ff8fab', fontSize: 12.5, marginTop: 6 }}>Not valid. Type or paste some words first.</Text> : <Text style={{ color: dim, fontSize: 11.5, lineHeight: 17, marginTop: 6 }}>The text stays on this phone and is not saved.</Text>}
                <Pressable onPress={() => { if (!pasteV.trim()) { setPasteErr(true); return; } light(); softLayout(); const id = -(Date.now() % 1000000000) - 1; const t = new Date(); const h = t.getHours() % 12 || 12; const title = 'Text · ' + h + ':' + String(t.getMinutes()).padStart(2, '0') + (t.getHours() < 12 ? ' AM' : ' PM'); const text = pasteV.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/^\s*\n/, '').replace(/\s+$/, ''); setFresh((p) => [{ id, text, title }, ...p]); set(max === 1 ? [id] : sel.length >= max ? [...sel.slice(1), id] : [...sel, id]); setPasteV(''); setPasteOpen(false); }} accessibilityLabel="Use this text" style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                  <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>Use this text</Text></LinearGradient>
                </Pressable>
              </View>
            ) : null}
            {src.busy ? <PlainWork label="Reading the words on this phone…" /> : null}
            {src.msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{src.msg}</Text> : null}
            {saved.length ? (
              <>
                <Pressable onPress={() => { light(); setSaved(!showSaved); }} accessibilityLabel="Use a saved paper" style={{ marginTop: 12 }}><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>{showSaved ? 'Hide saved papers' : 'Or use a saved paper (' + saved.length + ')'}</Text></Pressable>
                {showSaved ? saved.filter((d) => !sel.includes(d.id)).map((d) => { const c = catOf(d); return (
                  <Pressable key={d.id} onPress={() => { light(); set(max === 1 ? [d.id] : [...sel, d.id]); }} accessibilityLabel={d.title}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.18)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                      <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.c + '22', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={19} /></View>
                      <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: dim, fontSize: 11, marginTop: 1 }}>{c.name}</Text></View>
                    </View>
                  </Pressable>
                ); }) : null}
              </>
            ) : null}
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The words are read on this phone only and are not saved. To keep a paper, add it in Documents. Papers in your Files can be read too.</Text>
          </>
        ) : null}
      </Step>
    );
  };

  return (
    <>
      <AskDocsCard onPress={() => open('askdocs')} pro={!pro} />
      {howto}
      {TGROUPS.map((g) => (
        <View key={g}>
          <Lab t={g} />
          <View style={{ borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.07)', overflow: 'hidden' }}>
            {TOOLS.filter((t) => t.g === g && t.k !== 'askdocs').map((t, ix) => (
              <Pressable key={t.k} onPress={() => (t.k === 'lockhub' ? (light(), setHub('home')) : open(t.k))} accessibilityLabel={t.name} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, paddingHorizontal: 14, borderTopWidth: ix ? 1 : 0, borderTopColor: 'rgba(255,255,255,.09)' }}>
                  <View style={{ width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: t.c + 'aa', backgroundColor: t.c + '30', alignItems: 'center', justifyContent: 'center' }}>{t.custom ? <PdfIcon k={t.icon} size={25} /> : <LineIcon name={t.icon as any} c="#fff" size={22} />}</View>
                  <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text numberOfLines={1} style={{ flexShrink: 1, color: W, fontSize: 15, fontWeight: '800' }}>{t.name}</Text>{!pro && FULL_LOCK.includes(t.k) ? <ProTag s={9} /> : null}</View><Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 2 }}>{t.sub}</Text></View>
                  <ToolTags tags={TOOL_TAGS[t.k]} />
                  <Chevron dir="right" />
                </View>
              </Pressable>
            ))}
            {g === 'UNDERSTAND' && !pro && fg.left != null ? <FreeTries left={fg.left} /> : null}
          </View>
        </View>
      ))}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{wcount ? wcount + (wcount === 1 ? ' paper has' : ' papers have') + ' words saved on this phone.' : 'No words saved yet. Open a tool, scan or upload a paper there, and its words are kept on this phone only.'}</Text>

      <SmartChatSheet visible={dlAi && pro} onClose={() => setDlAi(false)} />
      {hub ? (() => {
        const hubG = hub === 'unlock' ? 'UNLOCK' : 'LOCK';
        const home = hub === 'home';
        const cards = [{ k: 'lock' as const, g: 'LOCK', title: 'Lock a file', sub: 'Put a password on a file so only you can open it. Good for private papers and anything you share.', c: '#3f7cf0', ic: 'lock', kinds: ['PDF', 'Picture', 'Text', 'Word', 'Excel', 'PowerPoint', 'ZIP', 'My Life 1.0 lock'] }, { k: 'unlock' as const, g: 'UNLOCK', title: 'Unlock a file', sub: 'Open a file that has a password, and get a new copy with no password.', c: '#2f9fe8', ic: 'unlock', kinds: ['PDF', 'ZIP', 'My Life 1.0 lock', 'Any file'] }];
        return (
          <Modal animationType="slide" onRequestClose={() => (home ? setHub('') : setHub('home'))} statusBarTranslucent>
            <RecordPage title={home ? 'Lock and Unlock' : hub === 'lock' ? 'Lock a file' : 'Unlock a file'} sub={home ? 'Protect a file or open one' : 'Choose the kind of file'} onBack={() => (home ? setHub('') : setHub('home'))} still>
              {home ? (
                <View>
                  <ToolAbout what={['Put a password on a file, or open a file that has one.', 'Everything is done on this phone. Choose Lock or Unlock to see the tools.']} />
                  {cards.map((c) => (
                    <Pressable key={c.k} onPress={() => { light(); setHub(c.k); }} accessibilityLabel={c.title} style={({ pressed }) => ({ marginTop: 16, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                      <View style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: c.c + '88', shadowColor: c.c, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
                        <LinearGradient colors={['rgba(255,255,255,.14)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                        <LinearGradient colors={[c.c + '66', c.c + '10', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                        <View pointerEvents="none" style={{ position: 'absolute', right: -22, bottom: -26, opacity: 0.1 }}><PdfIcon k={c.ic} size={190} /></View>
                        <View style={{ padding: 18 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                            <Tile icon={'gadget' as any} c={c.c} size={60} breathe node={<PdfIcon k={c.ic} size={34} />} />
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: W, fontSize: 21, fontWeight: '800' }}>{c.title}</Text>
                              <View style={{ alignSelf: 'flex-start', marginTop: 5, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c.c + '33', borderWidth: 1, borderColor: c.c + '88' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '800' }}>{TOOLS.filter((t) => t.g === c.g).length} tools</Text></View>
                            </View>
                            <Chevron dir="right" />
                          </View>
                          <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 13.5, lineHeight: 20, marginTop: 14 }}>{c.sub}</Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 }}>
                            {c.kinds.map((k) => (<View key={k} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '700' }}>{k}</Text></View>))}
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View>
                  <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginBottom: 12 }}>{hub === 'lock' ? 'Pick the kind of file you want to protect. Each tool explains what it does.' : 'Pick the kind of lock your file has. If you are not sure, choose Unlock any file.'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
                    {TOOLS.filter((t) => t.g === hubG).map((t, i, arr) => (
                      <Pressable key={t.k} onPress={() => open(t.k)} accessibilityLabel={t.name} style={({ pressed }) => ({ width: arr.length % 2 === 1 && i === arr.length - 1 ? '100%' : '48.5%', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                        <View style={{ height: 132, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 7, shadowOffset: { width: 0, height: 5 } }}>
                          <LinearGradient colors={['rgba(255,255,255,.13)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                          <LinearGradient colors={[t.c + '59', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                          <View pointerEvents="none" style={{ position: 'absolute', right: -14, bottom: -14, opacity: 0.08 }}><PdfIcon k={t.mark || t.icon} size={96} /></View>
                          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
                            <Tile icon={'gadget' as any} c={t.c} size={46} breathe node={<PdfIcon k={t.icon} size={28} />} />
                            <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flexShrink: 1, color: W, fontSize: 15.5, fontWeight: '800' }}>{t.name}</Text>{!pro && FULL_LOCK.includes(t.k) ? <ProTag s={9} /> : null}</View><Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 2 }}>{t.sub}</Text></View>
                          </View>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </RecordPage>
          </Modal>
        );
      })() : null}
      {tool === 'card' ? <BizCardSheet onClose={close} /> : null}
      {tool === 'bizdocs' ? <BizDocsSheet onClose={close} /> : null}
      {tool === 'payslip' ? <PaySlipsSheet onClose={close} /> : null}
      {tool === 'stamp' ? <StampSheet onClose={close} onStampPdf={(id: string) => { setPdfStamp(id); setPdfQr(undefined); setTool('pdfsign'); }} /> : null}
      {tool === 'pdfsign' ? <PdfToolsSheet start="sign" stampCo={pdfStamp} qr={pdfQr} docs={docs0} otx={otx0 || {}} onClose={close} /> : null}
      {tool === 'letters' ? <LettersSheet onClose={close} /> : null}
      {tool === 'agreement' ? <AgreementsSheet onClose={close} /> : null}
      {tool === 'cv' ? <CvSheet onClose={close} /> : null}
      {tool === 'idcopy' ? <IdCopySheet onClose={close} /> : null}
      {tool === 'askdocs' ? <AskDocuments onClose={close} docs={docs0} otx={otx0 || {}} files={fileList} onTool={(k) => { if (!pro && FULL_LOCK.includes(k)) { openPaywall(); return; } setTool(k as Tool); }} /> : null}
      {tool === 'passport' ? <PassportSheet onClose={close} /> : null}
      {tool === 'qr' ? <QrSheet onClose={close} onPutOnPdf={(text: string, color: string) => { setPdfQr({ text, color }); setQrPdfOpen(true); }} /> : null}
      {tool === 'qr' && qrPdfOpen ? <PdfToolsSheet start="sign" qr={pdfQr} docs={docs0} otx={otx0 || {}} onClose={() => setQrPdfOpen(false)} /> : null}
      {tool === 'hide' ? <HideInfoSheet docs={docs0} onClose={close} /> : null}
      {tool.startsWith('unlock') ? <LockSheet mode="unlock" variant={({ unlock: 'any', unlockpdf: 'updf', unlockzip: 'uzip', unlockml: 'uml' } as any)[tool]} onClose={close} /> : null}
      {tool.startsWith('lock') ? <LockSheet mode="lock" variant={({ lock: 'pdf', lockpic: 'image', lockword: 'word', lockxls: 'sheet', lockppt: 'slide', lockzip: 'zip', lockml: 'mylife', locktxt: 'text' } as any)[tool]} onClose={close} /> : null}
      {tool === 'pdf' ? <PdfToolsSheet docs={docs0} otx={otx0 || {}} onClose={close} /> : null}
      {tool === 'fileinfo' ? <PdfToolsSheet start="info" docs={docs0} otx={otx0 || {}} onClose={close} /> : null}



      {tool === 'export' ? (
        <Shell title="Export words" sub="Save the words of a paper as a file" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          <Notice title="Have a PDF file?" text="This tool is for the words of a paper you snapped or uploaded here. For a PDF file that keeps its layout, use PDF to Word in PDF Tools." />
          {paper(1, 'Choose your paper', 1, () => { setXo(null); setXmsg(''); })}
          {one && words(one) ? (
            <>
              <Step n={2} title="File type">
                <View style={{ flexDirection: 'row', gap: 8 }}>{([['Text file', 'txt'], ['Word file', 'doc']] as const).map(([nm, v]) => <Chip key={v} on={xf === v} label={nm} onPress={() => { setXf(v); setXo(null); }} />)}</View>
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{xf === 'doc' ? 'The Word file opens in Word and Google Docs. It holds the plain words only, not the layout of the paper.' : 'A plain text file with every word.'}</Text>
              </Step>
              <Step n={3} title="Make the file">
                <Go label="Make the file" onPress={async () => { light(); setXmsg(''); setXo(null); if (!(await freeUse())) return; try { setXo(await PT.saveText(one.title, words(one), xf)); } catch (e) { freeBack(); setXmsg('Could not make the file on this device.'); } }} />
                {xmsg ? <Notice kind="error" title="Could not finish" text={xmsg} /> : null}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The file holds every word, including private numbers. Use Hide sensitive info first if you need to hide them.</Text>
              </Step>
              {xo ? (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read ' + plural(nWords(words(one)), 'word') + ' from the paper', 'Put them in a ' + (xf === 'doc' ? 'Word file' : 'text file')]} />
                  <Rise delay={1700}><Detected text={words(one)} label="BEFORE · WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={editWords(one)} /></Rise>
                  <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{xo.label} · {PT.sizeText(xo.bytes)}</Text>
                  <Go label="Share the file" onPress={async () => { light(); if (!(await PT.sharePdf(xo))) setXmsg('Could not open sharing on this phone.'); }} />
                </Step>
              ) : null}
            </>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'summary' ? (
        <Shell title="Summary" sub="Main points from the words of a paper" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          {paper(1, 'Choose your paper', 1, () => { setAi(null); })}
          {one && words(one) ? (
            <>
              <Step n={2} title="How to make it">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Chip on={!aiMode} label="Main lines" onPress={() => { if (!aiMode) return; softLayout(); setSumMode('rules'); setDone(false); setAi(null); }} />
                  <Chip on={aiMode} tag={!pro} label="Simple words (AI)" onPress={() => { if (!pro) { openPaywall(); return; } if (aiMode) return; softLayout(); setSumMode('ai'); setDone(false); setAi(null); }} />
                </View>
                {aiMode ? (
                  <>
                    <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14, marginBottom: 8 }}>LANGUAGE</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>{(['English', 'Bahasa Malaysia'] as const).map((l) => <Chip key={l} on={aiLang === l} label={l} onPress={() => setAiLang(l)} />)}</View>
                  </>
                ) : null}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{!aiMode ? 'Picks the most important lines by simple rules. Every line is copied from the paper, so nothing is made up. Works on every phone.' : 'An AI model on this phone rewrites the paper in simple words. It only works if you downloaded the AI model in My Life Assistant. Nothing is sent online.'}</Text>
              </Step>
              <Step n={3} title="Make the summary">
                {aiMode && aiState ? (<View><Text style={{ color: '#ffd593', fontSize: 12.5, lineHeight: 18 }}>{aiState}</Text>{smartOk || gemmaOk ? <Go label="Download the AI model" onPress={() => { if (!pro) { openPaywall(); return; } if (dlAi) return; light(); setDlAi(true); }} /> : null}{smartOk || gemmaOk ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>The model is saved on this phone once. It opens the same download page as My Life Assistant, where you can see the size first.</Text> : null}</View>) : <Go label={aiBusy ? 'The AI model is writing…' : 'Make the summary'} disabled={aiBusy} onPress={async () => { light(); if (aiMode) { writeAi(one); return; } if (!(await freeUse())) return; setDone(true); }} />}
                {aiBusy ? <PlainWork label="The AI model is writing the summary…" /> : null}
              </Step>
              {!aiMode && done ? (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read ' + plural(nWords(words(one)), 'word') + ' in ' + plural(nLines(words(one)), 'line'), 'Scored each line by how important it looks', 'Picked the best lines']} />
                  <Detected text={words(one)} label="BEFORE · WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={editWords(one)} />
                  <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14, marginBottom: 6 }}>AFTER · SUMMARY</Text>
                  <Text style={{ color: W, fontSize: 14.5, fontWeight: '800', lineHeight: 21 }}>{overviewLine(one.id < 0 ? one.title : catOf(one).name, words(one))}</Text>
                  {summarize(words(one), 4).map((l, i) => <Text key={i} style={{ color: dim, fontSize: 13, marginTop: 8, lineHeight: 19 }}>• {l}</Text>)}
                </Step>
              ) : null}
              {aiMode && ai ? (
                ai.none ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 12 }}>{ai.none}</Text> : (
                  <Step n="✓" title="Result" tone="#5ee7b5">
                    <Proc rows={['Sent the words to the AI model on this phone', 'Checked every figure against the paper']} />
                    <Detected text={words(one)} label="BEFORE · WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={editWords(one)} />
                    <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14, marginBottom: 6 }}>AFTER · SUMMARY</Text>
                    <Text style={{ color: W, fontSize: 14, lineHeight: 21 }}>{ai.text}</Text>
                    {ai.bad.length ? <Text style={{ color: '#ff9aa9', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>These figures are not in the paper: {ai.bad.join(', ')}. Do not trust them.</Text> : <Text style={{ color: '#5ee7b5', fontSize: 12, marginTop: 10 }}>Every figure in this text is also in the paper.</Text>}
                    {ai.cut ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Only the first part of a long paper was used.</Text> : null}
                    <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>An AI model can make mistakes. Please check it against the paper.</Text>
                  </Step>
                )
              ) : null}
            </>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'translate' ? (
        <Shell title="Translate a paper" sub="Done on this phone" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          {paper(1, 'Choose your paper', 1, (x) => { setTr(''); const d = docs.find((y) => y.id === x[0]); if (d && words(d)) { const l = detectLang(words(d)); setFrom(l); if (l === to) setTo(l === 'en' ? 'ms' : 'en'); } })}
          {!xlOk ? <Notice title="Translation is not available" text="This device cannot translate papers." /> : one && words(one) ? (
            <>
              <Step n={2} title="Languages">
                {([['FROM', from, setFrom], ['TO', to, setTo]] as const).map(([lb, cur, set], i) => (
                  <View key={lb}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: i ? 14 : 0, marginBottom: 8 }}>{lb}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {LANGS.map((l) => <Chip key={l.code} c="#7df0c6" on={cur === l.code} label={(l.flag ? l.flag + ' ' : '') + l.name + (l.code !== 'en' && packs.ready(l.code) ? '  ✓' : '')} onPress={() => { set(l.code); setTr(''); }} />)}
                  </View></View>
                ))}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Google's on-phone translator is used. A tick means that language is already on your phone. The first time you use a language it downloads a pack of about 30 MB, so you need internet once. After that it works offline.</Text>
              </Step>
              <Step n={3} title="Translate">
                {from === to ? <Text style={{ color: '#ffd593', fontSize: 12.5 }}>Choose two different languages.</Text> : (
                  <View>
                    {[from, to].filter((c, k, a) => c !== 'en' && a.indexOf(c) === k).map((c) => (packs.ready(c) ? (
                      <View key={c} style={{ ...box, marginTop: 0, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: 'rgba(94,231,181,.5)', backgroundColor: 'rgba(94,231,181,.1)' }}>
                        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(94,231,181,.25)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#5ee7b5', fontSize: 14, fontWeight: '800' }}>✓</Text></View>
                        <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{lname(c) + ' pack is on your phone'}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>Works without internet</Text></View>
                      </View>
                    ) : (
                      <Pressable key={c} onPress={async () => { light(); setTrMsg(''); const ok = await packs.get(c); if (!ok) setTrMsg('Could not download. Check your internet and try again.'); }} disabled={!!packs.busy} accessibilityLabel={'Get ' + lname(c)} style={{ marginBottom: 8, opacity: packs.busy && packs.busy !== c ? 0.5 : 1 }}>
                        <View style={{ ...box, marginTop: 0, flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: '#8ea8ff', backgroundColor: 'rgba(142,168,255,.16)' }}>
                          <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.3)', alignItems: 'center', justifyContent: 'center' }}>{packs.busy === c ? <ActivityIndicator size="small" color="#fff" /> : <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>↓</Text>}</View>
                          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{packs.busy === c ? 'Downloading ' + lname(c) + ' pack…' : 'Download the ' + lname(c) + ' pack'}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>{packs.busy === c ? 'Keep the internet on' : 'About 30 MB, once. Needs internet'}</Text></View>
                        </View>
                      </Pressable>
                    )))}
                    <Go label={trBusy ? 'Translating…' : need.length ? 'Download the pack first' : 'Translate'} disabled={trBusy || need.length > 0} onPress={() => { light(); runTr(one); }} />
                    {trBusy ? <PlainWork label="Translating your paper…" /> : null}
                  </View>
                )}
                {trMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10 }}>{trMsg}</Text> : null}
              </Step>
              {tr ? (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read ' + plural(nWords(words(one)), 'word'), lname(from) + ' to ' + lname(to), 'Translated on this phone']} />
                  <Detected text={words(one)} label={'BEFORE · WORDS FOUND ON YOUR PAPER (' + lname(from).toUpperCase() + ')'} soft={softLayout} onSave={editWords(one)} />
                  <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14 }}>{'AFTER · ' + lname(to).toUpperCase()}</Text>
                  <Text style={{ color: W, fontSize: 14, marginTop: 8, lineHeight: 21 }}>{tr}</Text>
                  <Pressable onPress={async () => { light(); setTrMsg((await copyText(tr)) ? 'Copied. It clears from the clipboard after 1 minute.' : 'Could not copy.'); }} accessibilityLabel="Copy translation" style={{ marginTop: 12 }}><View style={{ height: 42, borderRadius: 14, backgroundColor: 'rgba(142,168,255,.3)', borderWidth: 1, borderColor: '#8ea8ff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Copy translation</Text></View></Pressable>
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Machine translation can be wrong, so check important details. It is not saved.</Text>
                </Step>
              ) : null}
            </>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'search' ? (
        <Shell title="Search inside papers" sub="Names, numbers and saved words" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          <View style={{ marginTop: 16 }}><SearchField value={q} onChangeText={setQ} placeholder="Search words in your papers…" /></View>
          {q.trim() && !found.length && !fileHits.length && !fIdx ? <Text style={{ color: dim, fontSize: 13.5, marginTop: 16 }}>Nothing found for “{q.trim()}”.</Text> : null}
          {fIdx ? <PlainWork label="Reading the words in your Files…" /> : null}
          {found.map(({ d, inWords, inTitle }) => (
            <Pressable key={d.id} onPress={() => { if (d.id < 0) return; close(); onOpen(d); }} accessibilityLabel={'Open ' + d.title}>
              <View style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 2 }}>{catOf(d).name}{inTitle ? ' · in the title' : ''}</Text>{inWords ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>“{inWords}”</Text> : null}</View>
            </Pressable>
          ))}
          {fileHits.length ? <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 18 }}>IN YOUR FILES</Text> : null}
          {fileHits.map(({ r, snip, inName }) => { const km = kindMeta(r.kind); return (
            <View key={r.id} style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 2 }}>{km.n}{inName ? ' · in the name' : ''}</Text>{snip ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>{snip}</Text> : null}</View>
          ); })}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Papers with saved words and the words inside your Files (PDF, Word, text and more) can be searched. The search stays on this phone.</Text>
        </Shell>
      ) : null}

      {tool === 'details' ? (
        <Shell title="Key details" sub="Found by simple rules, not by AI" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          {paper(1, 'Choose your paper', 1, () => {})}
          {one ? (
            <>
              <Step n={2} title="Find the details">
                <Go label="Find the details" onPress={async () => { light(); if (!(await freeUse())) return; setDone(true); }} />
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Looks for dates, amounts, emails and phone numbers in the words. This is not a written summary.</Text>
              </Step>
              {done ? (() => { const kd = keyDetails(words(one)); return (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read ' + plural(nWords(words(one)), 'word'), 'Looked for dates, amounts, emails and phone numbers', 'Found ' + kd.length + (kd.length === 1 ? ' detail' : ' details')]} />
                  <Detected text={words(one)} label="BEFORE · WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={editWords(one)} />
                  <Rise delay={2100}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 4 }}>THE DETAILS</Text>
                  <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{one.title}</Text></Rise>
                  {one.id > 0 ? <Rise delay={2400}><Detail k="Category" v={catOf(one).name} /></Rise> : null}
                  {one.number ? <Rise delay={2600}><Detail k="Number" v={maskNum(one.number)} /></Rise> : null}
                  {one.expiry ? <Rise delay={2800}><Detail k="End date" v={one.expiry} /></Rise> : null}
                  {kd.length ? kd.map((x, i) => <Rise key={i} delay={3000 + i * 260}><Detail k={x.label} v={x.value} /></Rise>) : <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>No dates, amounts or contacts were found in the words.</Text>}
                  <Rise delay={3300}><Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Please check them against the paper.</Text></Rise>
                </Step>
              ); })() : null}
            </>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'ask' ? (
        <Shell title="Ask a paper" sub="Find a word, see every place it is" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          {paper(1, 'Choose your paper', 1, () => setAns(null))}
          {one && words(one) ? (
            <>
              <Step n={2} title="Your question">
                <Inp value={q} onChangeText={(v: string) => { setQ(v); setAns(null); }} placeholder="e.g. When does it end?" />
              </Step>
              <Step n={3} title="Find the answer">
                <Go label="Find it" disabled={!q.trim()} onPress={async () => { light(); if (!(await freeUse())) return; setAsked(q.trim()); setAns(findAll(words(one), q)); }} />
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Finds every place your words appear in the paper, highlights them, and shows how many times and on which line. It works the same for a photo, an upload or typed text. It does not understand the paper or make up answers.</Text>
              </Step>
              {ans ? (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read your question: “' + asked + '”', 'Looked through ' + plural(nLines(words(one)), 'line'), ans.total ? 'Found ' + plural(ans.total, 'place') + ' on ' + plural(ans.lines.length, 'line') : 'No line matched']} />
                  <Detected text={words(one)} label="BEFORE · WORDS FOUND ON YOUR PAPER" soft={softLayout} onSave={editWords(one)} />
                  {ans.total ? (
                    <>
                      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14, marginBottom: 6 }}>AFTER · WHERE YOUR WORDS ARE</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {ans.words.map((x) => (
                          <View key={x.w} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: x.count ? 'rgba(255,213,147,.6)' : 'rgba(255,255,255,.2)', backgroundColor: x.count ? 'rgba(255,213,147,.14)' : 'rgba(255,255,255,.05)' }}>
                            <Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{x.w}</Text>
                            <Text style={{ color: dim, fontSize: 11, marginTop: 1 }}>{plural(x.len, 'letter') + ' · ' + (x.count ? 'found ' + plural(x.count, 'time') : 'not found')}</Text>
                          </View>))}
                      </View>
                      {ans.lines.slice(0, 25).map((l) => (
                        <View key={l.no} style={{ marginTop: 8, padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                          <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', marginBottom: 5 }}>{'Line ' + l.no + ' · ' + plural(l.count, 'match')}</Text>
                          <Text style={{ color: W, fontSize: 14, lineHeight: 21 }}>
                            {(() => { const out: React.ReactNode[] = []; let at = 0; l.marks.forEach((mk, i) => { if (mk[0] > at) out.push(l.text.slice(at, mk[0])); out.push(<Text key={i} style={{ backgroundColor: 'rgba(255,213,147,.4)', color: '#fff', fontWeight: '800' }}>{l.text.slice(mk[0], mk[1])}</Text>); at = mk[1]; }); if (at < l.text.length) out.push(l.text.slice(at)); return out; })()}
                          </Text>
                        </View>))}
                      {ans.lines.length > 25 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Showing the first 25 lines of {ans.lines.length}.</Text> : null}
                    </>
                  ) : <Text style={{ color: '#ffd593', fontSize: 13, lineHeight: 19, marginTop: 10 }}>I could not find that in this paper. Try other words, or check that the words were read correctly.</Text>}
                </Step>
              ) : null}
            </>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'compare' ? (
        <Shell title="Compare two papers" sub="Choose two papers" onClose={close} again={dirtyD ? () => open(tool) : undefined}>
          {paper(1, sel.length === 1 ? 'Choose the second paper' : 'Choose two papers', 2, () => {})}
          {sel.length >= 2 && one && two ? (
            <>
              <Step n={2} title="Compare them"><Go label="Compare" onPress={async () => { light(); if (!(await freeUse())) return; setCmp(true); setDone(true); }} /></Step>
              {cmp ? (
                <Step n="✓" title="Result" tone="#5ee7b5">
                  <Proc rows={['Read both papers', 'Compared the details side by side', diff ? 'Compared ' + plural(nLines(words(one)), 'line') + ' with ' + plural(nLines(words(two)), 'line') : 'Words are not saved for both, so only the details were compared']} />
                  <Detected text={words(one)} label={'BEFORE · WORDS FOUND ON ' + one.title.toUpperCase()} soft={softLayout} onSave={editWords(one)} />
                  <Detected text={words(two)} label={'BEFORE · WORDS FOUND ON ' + two.title.toUpperCase()} soft={softLayout} onSave={editWords(two)} />
                  <View style={{ marginTop: 4 }}>
                    {(Object.keys(field(one)) as (keyof ReturnType<typeof field>)[]).map((k) => { const a = field(one)[k], b = field(two)[k]; const same = a === b; return (
                      <View key={k} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: dim, fontSize: 11.5 }}>{k}{same ? ' · same' : ' · different'}</Text><Text style={{ color: same ? W : '#ffd593', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{a}</Text>{same ? null : <Text style={{ color: '#5ee7df', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{b}</Text>}</View>
                    ); })}
                  </View>
                  {diff ? (
                    <View style={{ marginTop: 12 }}>
                      <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{diff.pct}% of the lines are the same</Text>
                      <Text style={{ color: dim, fontSize: 12.5, marginTop: 3 }}>{diff.same} lines match · {diff.onlyA.length} only in the first · {diff.onlyB.length} only in the second</Text>
                      {diff.onlyA.slice(0, 12).map((l, i) => <Text key={'a' + i} style={{ color: '#ffd593', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>First only: {l}</Text>)}
                      {diff.onlyB.slice(0, 12).map((l, i) => <Text key={'b' + i} style={{ color: '#5ee7df', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>Second only: {l}</Text>)}
                      {diff.onlyA.length > 12 || diff.onlyB.length > 12 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Only the first 12 lines of each are shown.</Text> : null}
                    </View>
                  ) : null}
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Lines are compared as written, so a small reading mistake counts as a difference. Numbers stay hidden.</Text>
                </Step>
              ) : null}
            </>
          ) : null}
        </Shell>
      ) : null}
    </>
  );
}
