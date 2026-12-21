// AI Studio > Ask Documents. One chat about the papers the person chose: ask questions, or tell it what to do with them (join, split, shrink, convert, read the words...).
// It uses the real tools of AI Studio (on this phone first). It only opens the papers chosen here, shows its plan before it does anything, and never changes or deletes the originals.
// The chat is not saved: closing this screen removes it.
import React, { useEffect, useRef, useState } from 'react';
import { View, Platform, Image, Animated, Easing, ScrollView, TextInput, Keyboard } from 'react-native';
import { Modal } from './AppModal';
import { SafeAreaView } from './SafeArea';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { router } from 'expo-router';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W, Sheet } from './Ui';
import { Glass } from './Glass';
import { Blob } from './Bg';
import { ShimmerText } from './LiveFx';
import { TOP } from '../lib/layout';
import { ToolGuide } from './ToolGuide';
import { Toggle } from './Toggle';
import { Act, box } from './PaySlipUi';
import { PopCard } from './PopCard';
import { SheetHead, FormScroll, BigBtn } from './TaskSheet';
import { AskDocsHero } from './AskDocsHero';
import { useReduceMotion } from './artMotion';
import { showAlert } from '../lib/dialog';
import { useStored } from '../lib/store';
import { EMPTY_FILES, pickFiles, uriList, type FileStore, type FileRec } from '../lib/files';
import { shareUri, pictureOf, imageOk } from '../lib/bizDocOut';
import type { Doc } from '../lib/documents';
import { readIntent, planIssue, ONLINE_STEPS, stepText, IDEAS, MAX_DOCS, type Step, type AskKind } from '../lib/askDocs';
import { srcFromFile, srcFromDoc, srcFromPicked, checkLocked, wordsOf, infoOf, runSteps, saveToFiles, answer, sizeText, tooBig, StepError, type Src, type Out, type TextCache } from '../lib/askDocsRun';
import { detectLang } from '../lib/docAi';
import { runTranslate } from '../lib/translateCmd';
import { onlineOn, useOnlineAi } from '../lib/onlineAi';
import { smartReady, smartModelName, useSmartChat } from '../lib/llm';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Msg = { id: number; me?: boolean; assist?: boolean; model?: string; text: string; refs?: { doc: string; snippet: string; page?: number }[]; warn?: string; weak?: string; via?: string; note?: string; plan?: { steps: Step[]; also?: AskKind; q: string; online: boolean }; outs?: (Out & { shot?: string; saved?: boolean })[]; opts?: { label: string; say: string }[]; tool?: { k: string; name: string }; wait?: boolean; type?: boolean; at?: string };
const BADGE: Record<string, string> = { pdf: 'PDF', word: 'DOC', image: 'IMG', scan: 'IMG', text: 'TXT' };
const badgeOf = (k: string) => BADGE[k] || 'FILE';
const SUG_ICON = ['text', 'convert', 'wand', 'search', 'merge', 'image'];

const STARS: [number, number, number, number][] = Array.from({ length: 34 }, (_, i) => [(i * 37 + 11) % 100, (i * 53 + 7) % 96, 0.6 + ((i * 7) % 6) / 10, 0.25 + ((i * 11) % 6) / 10]);
const stroke = { stroke: '#fff', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
// ---- small pieces of the chat look ----
/** The little picture beside every answer. It breathes while the assistant is working. */
function Avatar({ busy }: { busy?: boolean }) {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => {
    if (calm || !busy) { Animated.timing(v, { toValue: 0, duration: 400, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); return; }
    const a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])); a.start(); return () => a.stop();
  }, [busy, calm]);
  return (
    <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
      <LinearGradient colors={['#2dd4bf', '#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,.35)' }}>
        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><Path d="M7 3h7l4 4v14H7z" /><Path d="M10 12h5M10 16h5" /></Svg>
      </LinearGradient>
    </Animated.View>
  );
}
/** A message slides up and fades in when it arrives. */
function Enter({ me, children, fill }: { me?: boolean; children: React.ReactNode; fill?: boolean }) {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => { if (calm) { v.setValue(1); return; } Animated.timing(v, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={{ flex: fill ? 1 : undefined, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [me ? 18 : -18, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }}>{children}</Animated.View>;
}
/** The ideas bar fades in slowly when you tap the message box. */
function SoftFade({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current; const calm = useReduceMotion();
  useEffect(() => { if (calm) { v.setValue(1); return; } Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={{ opacity: v }}>{children}</Animated.View>;
}
function Dot({ i }: { i: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.delay(i * 150), Animated.timing(t, { toValue: 1, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(t, { toValue: 0, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: true }), Animated.delay((2 - i) * 150 + 200)])); l.start(); return () => l.stop(); }, []);
  return <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#8fe9e2', opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] }} />;
}
/** The answer writes itself out, a few letters at a time. Old messages show at once. */
function Typed({ text, run, onTick, onWrite }: { text: string; run: boolean; onTick: () => void; onWrite?: (b: boolean) => void }) {
  const calm = useReduceMotion(); const [n, setN] = useState(run && !calm ? 0 : text.length);
  const step = 1 + Math.floor(text.length / 500); // a long answer writes a little faster, so nobody waits too long
  useEffect(() => {
    if (!run || calm) { setN(text.length); return; }
    if (n >= text.length) { onWrite && onWrite(false); return; }
    onWrite && onWrite(true);
    const t = setTimeout(() => { setN((x) => Math.min(text.length, x + step)); onTick(); }, 30); return () => clearTimeout(t);
  }, [n, text, run, calm]);
  return <Text selectable style={{ color: W, fontSize: 14.5, lineHeight: 22 }}>{text.slice(0, n)}</Text>;
}
function Ico({ k, c = '#fff', s = 18 }: { k: string; c?: string; s?: number }) {
  const P: Record<string, React.ReactNode> = {
    text: <><Path d="M7 3h7l4 4v14H7z" /><Path d="M10 12h5M10 16h5" /></>,
    convert: <><Path d="M4 9a8 8 0 0113-3l3 3M20 15a8 8 0 01-13 3l-3-3" /><Path d="M20 4v5h-5M4 20v-5h5" /></>,
    wand: <><Path d="M5 19L17 7" /><Path d="M15 5l4 4M19 3v3M17.5 4.5h3M7 4v2M6 5h2" /></>,
    search: <><Circle cx="11" cy="11" r="6" /><Path d="M16 16l4.5 4.5" /></>,
    merge: <><Path d="M5 4h6v6H5zM13 14h6v6h-6z" /><Path d="M11 7h2a2 2 0 012 2v5" /></>,
    image: <><Path d="M4 5h16v14H4z" /><Circle cx="9" cy="10" r="1.6" /><Path d="M4 17l5-5 4 4 3-3 4 4" /></>,
    bulb: <><Path d="M9 18h6M10 21h4" /><Path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></>,
    list: <><Path d="M9 6h11M9 12h11M9 18h11" /><Path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></>,
    calendar: <><Path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /><Path d="M8 14h2M12 14h2M8 17h2" /></>,
    compare: <><Path d="M4 5h6v14H4zM14 5h6v14h-6z" /><Path d="M6.5 10h1M16.5 10h1M6.5 14h1M16.5 14h1" /></>,
    shrink: <><Path d="M4 4l6 6M10 5v5H5M20 4l-6 6M14 5v5h5M4 20l6-6M10 19v-5H5M20 20l-6-6M14 19v-5h5" /></>,
    split: <><Path d="M12 4v16" /><Path d="M5 6h4v12H5zM15 6h4v12h-4z" /></>,
    word: <><Path d="M7 3h7l4 4v14H7z" /><Path d="M9.5 12l1.2 5 1.3-4 1.3 4 1.2-5" /></>,
    money: <><Circle cx="12" cy="12" r="8.5" /><Path d="M14.5 9.2a2.6 2 0 00-2.5-1.4c-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2a2.6 2 0 01-2.5-1.4M12 6.5v1.3M12 16.2v1.3" /></>,
    phone: <Path d="M7 4h3l1.5 4-2 1.2a10 10 0 005.3 5.3L16 12.5l4 1.5v3a2 2 0 01-2 2A14 14 0 015 6a2 2 0 012-2z" />,
    info: <><Circle cx="12" cy="12" r="8.5" /><Path d="M12 11v5M12 7.8h.01" /></>,
    table: <Path d="M4 5h16v14H4zM4 10h16M4 15h16M10 5v14" />,
    slides: <Path d="M4 5h16v11H4zM12 16v4M8 20h8" />,
    rotate: <Path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5" />,
    remove: <Path d="M6 7h12M9 7V5h6v2M8 7l1 12h6l1-12" />,
    send: <Path d="M12 19V5M6 11l6-6 6 6" />,
    plus: <Path d="M12 5v14M5 12h14" />,
    check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  };
  return <Svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">{P[k]}</Svg>;
}
const Tag = ({ t, c }: { t: string; c: string }) => <View style={{ alignSelf: 'flex-start', paddingHorizontal: 9, height: 22, borderRadius: 11, backgroundColor: c + '26', borderWidth: 1, borderColor: c + '88', justifyContent: 'center' }}><Text style={{ color: c, fontSize: 11, fontWeight: '800' }}>{t}</Text></View>;

export function AskDocuments({ onClose, docs, otx, files, onTool }: { onClose: () => void; docs: Doc[]; otx: Record<string, string>; files: FileRec[]; onTool: (k: string) => void }) {
  const [srcs, setSrcs] = useState<Src[]>([]); const [pick, setPick] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]); const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [prog, setProg] = useState('');
  useEffect(() => { try { if (smartReady()) { import('../lib/llm').then((m) => m.smartWarm()).catch(() => {}); } } catch (e) {} }, []);
  useSmartChat(); const [aiOn] = useOnlineAi();
  const [online, setOnline] = useState(false);
  useEffect(() => { if (!aiOn && online) setOnline(false); }, [aiOn]); const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const seq = useRef(1); const sc = useRef<any>(null); const ocrTried = useRef(false);
  const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const add = (m: Omit<Msg, 'id'>) => { const id = seq.current++; setMsgs((x) => [...x, { at: clock(), ...m, id }]); return id; };
  const patch = (id: number, p: Partial<Msg>) => setMsgs((x) => x.map((m) => (m.id === id ? { ...m, ...p } : m)));
  const ai = (text: string, extra: Partial<Msg> = {}) => add({ text, type: true, ...extra });

  // ---- choosing the papers ----
  const addSrc = async (s: Src) => {
    if (srcs.length >= MAX_DOCS) { ai('You can use up to ' + MAX_DOCS + ' papers at a time. Remove one first.'); return; }
    if (srcs.some((x) => x.id === s.id)) return;
    const c = await checkLocked(s); setSrcs((x) => [...x, c]);
  };
  const drop = (id: string) => { hap(); setSrcs((x) => x.filter((s) => s.id !== id)); };
  const upload = async () => {
    try { const p = await pickFiles(); for (const f of p) await addSrc(await srcFromPicked(f)); } catch (e) { ai('Could not open that file. Please try again.'); }
  };

  // ---- the words of the papers ----
  // Words that were read once are kept on this phone for the next question (never for a locked paper), so asking again is quick.
  const [tcache, setTcache] = useStored<Record<string, { t: string; at: number }>>('ml_askdocs_text', {}); const tref = useRef(tcache); useEffect(() => { tref.current = tcache; }, [tcache]);
  const cache: TextCache = {
    get: (k) => (tref.current[k] ? tref.current[k].t : undefined),
    set: (k, t) => { const n = { ...tref.current, [k]: { t, at: Date.now() } }; Object.keys(n).sort((a, b) => n[b].at - n[a].at).slice(8).forEach((x) => { delete n[x]; }); tref.current = n; setTcache(n); },
  };
  const stopRef = useRef(false); const stopped = () => { if (stopRef.current) throw new Error('stop'); };
  const texts = async () => {
    const out: { name: string; text: string }[] = []; let i = 0;
    for (const s of srcs) {
      stopped(); const lead = 'Reading ' + s.name + (srcs.length > 1 ? ' (' + (++i) + ' of ' + srcs.length + ')' : ''); setProg(lead + '…'); let t = '';
      if (!s.locked && !tooBig(s)) { try { t = await wordsOf(s, { cache, onPage: (pg, tot) => { stopped(); setProg(lead + ' — page ' + pg + ' of ' + tot + '…'); } }); } catch (e) { if (stopRef.current) throw e; t = ''; } }
      out.push({ name: s.name, text: t });
    }
    stopped(); return out;
  };

  // ---- the person sends a line ----
  const send = async (line?: string) => {
    const text = (line ?? q).trim(); if (!text || busy) return; hap(); setQ(''); Keyboard.dismiss(); add({ me: true, text }); setBusy(true); stopRef.current = false;
    try {
      let lang = detectLang(text); let en = text;
      if (lang !== 'en' && lang !== 'ms' && Platform.OS !== 'web') {
        setProg('Translating your words on this phone…'); const t = await runTranslate(text, lang, 'en');
        if (t.ok) en = t.text; else { ai('I could not translate that. Download the language in "Chat in your language" (My Life Assistant), or ask in English or Malay.'); setBusy(false); setProg(''); return; }
      }
      let it = readIntent(en);
      // One or two words that mean nothing else are a word to look for in the papers (for example after "What do you want to find?").
      if (it.type === 'unknown' && srcs.length && en.split(/\s+/).length <= 3 && en.length <= 32) it = { type: 'ask', kind: 'find' } as any;
      const ms0 = lang === 'ms';
      if (it.type === 'chat') {
        const say: Record<string, [string, string]> = {
          hello: ['Hi! I can read the papers you choose: summarise, explain, find a word, answer a question, compare, join, split, shrink or turn them into PDF or Word. Tap the + button next to the message box to begin.', 'Hai! Saya boleh baca dokumen yang anda pilih: ringkaskan, terangkan, cari perkataan, jawab soalan, banding, gabung, pecah, kecilkan atau tukar kepada PDF atau Word. Tekan butang + di sebelah kotak mesej untuk mula.'],
          thanks: ['You are welcome! Ask me anything about your papers.', 'Sama-sama! Tanya apa-apa tentang dokumen anda.'],
          who: ['I am the document helper inside My Life. I only work with the papers you choose, on this phone. For anything else, ask My Life Assistant on the Dashboard.', 'Saya pembantu dokumen dalam My Life. Saya hanya bekerja dengan dokumen yang anda pilih, di telefon ini. Untuk perkara lain, tanya My Life Assistant di Dashboard.'],
          help: ['I can: summarise a paper, explain it in simple words, show the key details, find a word, answer questions like "when does it end?" or "how much is the deposit?", compare two papers, join or split PDFs, make a file smaller, copy the words out, or make a PDF or Word file. Add a paper, then tap an idea or type what you want.', 'Saya boleh: ringkaskan dokumen, terangkan dengan bahasa mudah, tunjuk butiran penting, cari perkataan, jawab soalan seperti "bila tamat?" atau "berapa deposit?", banding dua dokumen, gabung atau pecah PDF, kecilkan fail, salin tulisan, atau buat PDF atau Word. Tambah dokumen, kemudian tekan satu idea atau taip apa yang anda mahu.'],
        };
        ai(say[it.kind][ms0 ? 1 : 0], { via: 'chat' }); setBusy(false); setProg(''); return;
      }
      if (it.type === 'general' && !srcs.length) { ai(ms0 ? 'Soalan ini bukan tentang dokumen, jadi saya tak boleh jawab di sini. Untuk soalan umum seperti kesihatan, wang, solat atau jadual harian, tanya My Life Assistant di Dashboard.' : 'That is not about a paper, so I cannot answer it here. For general questions like health, money, prayer or your day, ask My Life Assistant on the Dashboard.', { assist: true, via: 'chat' }); setBusy(false); setProg(''); return; }
      const reply = async (t: string, extra: Partial<Msg> = {}) => { let x = t; if (lang !== 'en' && lang !== 'ms' && Platform.OS !== 'web') { const r = await runTranslate(t, 'en', lang); if (r.ok) x = r.text; } ai(x, extra); };
      if (it.type === 'unknown') await reply(lang === 'ms' ? 'Saya belum faham. Cuba contoh seperti: "ringkaskan dokumen ini", "gabungkan semua PDF", "buang halaman 2".' : 'I did not understand that. Try something like "summarise this document", "merge all the PDFs" or "remove page 2".');
      else if (it.type === 'clarify') ai(it.text, { opts: it.options });
      else if (it.type === 'create') ai(lang === 'ms' ? 'Untuk itu ada alat khas: ' + it.name + '. Buka sekarang?' : 'There is a tool for that: ' + it.name + '. Open it now?', { tool: { k: it.tool, name: it.name } });
      else if (it.type === 'act') {
        const iss = planIssue(it.steps, srcs.map(infoOf));
        if (!srcs.length) await reply(lang === 'ms' ? 'Pilih dokumen dahulu (butang + di sebelah kotak mesej).' : 'Choose the papers first (the + button next to the message box).');
        else if (iss) await reply(iss);
        else ai(lang === 'ms' ? 'Ini yang saya akan buat. Semak dulu, kemudian tekan Do it.' : 'Here is what I will do. Check it, then tap Do it.', { plan: { steps: it.steps, also: it.also, q: en, online: ONLINE_STEPS(it.steps) } });
      } else {
        if (!srcs.length) await reply(lang === 'ms' ? 'Pilih dokumen dahulu (butang + di sebelah kotak mesej).' : 'Choose the papers first (the + button next to the message box).');
        else {
          const tx = await texts(); setProg('Thinking…'); const wid = add({ text: '', wait: true, type: true });
          const a = await answer(it.type === 'ask' ? it.kind : 'ask', en, tx, { lang: lang === 'ms' ? 'ms' : 'en', online: online && onlineOn(), onPart: (p) => patch(wid, { text: p }) });
          let t = a.text; if (lang !== 'en' && lang !== 'ms' && Platform.OS !== 'web') { const r = await runTranslate(t, 'en', lang); if (r.ok) t = r.text; }
          const lk = ms0 ? 'Semak dokumen asal untuk tarikh, jumlah dan perkara undang-undang.' : 'Check the original paper for dates, amounts and legal matters.';
          const wk = a.weak ? (ms0 ? 'Sebahagian tulisan dalam dokumen ini tidak dapat dibaca dengan jelas, jadi jawapan mungkin salah. Fail atau gambar yang lebih jelas membantu.' : 'Some words in this paper could not be read well, so the answer may be wrong. A clearer file or photo helps.') : undefined;
          patch(wid, { text: t, wait: false, type: a.via !== 'phone', refs: a.refs, via: a.assist ? 'chat' : a.via, note: a.note, assist: a.assist, model: a.model, warn: lk, weak: wk });
          const big = srcs.filter((s) => tooBig(s));
          if (big.length) ai(ms0 ? big.map((s) => s.name).join(', ') + ' terlalu besar (lebih 25 MB) untuk dibaca di telefon ini. Cuba kecilkan dahulu (Make it smaller) atau pilih bahagian yang kecil.' : (big.length === 1 ? big[0].name + ' is too big' : big.length + ' papers are too big') + ' (over 25 MB) to read on this phone. Make it smaller first, or split it into parts.');
          else if (!tx.some((d) => d.text.trim()) && srcs.some((s) => s.fkind === 'pdf' && !s.locked) && !ocrTried.current) { ocrTried.current = true; ai('This PDF has no words in it, so it may be a scan. Say "make it searchable" and I will read the words on this phone.'); }
        }
      }
    } catch (e) { if (stopRef.current) ai('Stopped. Ask again when you are ready.'); else ai('Something went wrong. Please try again.'); }
    setBusy(false); setProg('');
  };

  // ---- doing a plan ----
  const doPlan = async (m: Msg) => {
    if (!m.plan || busy) return; const steps = m.plan.steps;
    const go = async () => {
      patch(m.id, { plan: undefined }); setBusy(true);
      try {
        let report = ''; if (steps.some((s) => s.act === 'report')) { const tx = await texts(); const a = await answer('summary', 'summary', tx, { lang: 'en', online: false }); report = a.text; }
        const outs = await runSteps(steps, srcs, setProg, report);
        const withShot: (Out & { shot?: string; saved?: boolean })[] = [];
        for (const o of outs) { let shot: string | undefined; if (/\.pdf$/i.test(o.uri) && imageOk()) { try { shot = await pictureOf(o.uri, 520, 'ask-prev-' + withShot.length); } catch (e) { /* no preview */ } } withShot.push({ ...o, shot }); }
        ai('Done. ' + (outs.length === 1 ? '' : outs.length + ' files made. ') + 'Your original papers are unchanged. Save a result in Files if you want to keep it.', { outs: withShot });
      } catch (e: any) { ai(e instanceof StepError ? e.msg : 'I could not finish this. Please try again, or use a smaller file.'); }
      setBusy(false); setProg('');
    };
    if (ONLINE_STEPS(steps)) showAlert('Send to online converter?', 'The PDF is sent to Adobe to be converted and is not kept after. Only do this for papers you are happy to send. You need to be signed in.', [{ text: 'Cancel', style: 'cancel', onPress: () => {} }, { text: 'Send and convert', onPress: go }]);
    else go();
  };
  const share = async (o: Out) => { const mime = /\.pdf$/i.test(o.uri) ? 'application/pdf' : o.mime || '*/*'; if (!(await shareUri(o.uri, mime, o.name))) ai('Sharing is not available on this phone.'); };
  const keep = async (m: Msg, i: number) => { try { setFst(await saveToFiles(m.outs![i], fst || EMPTY_FILES)); patch(m.id, { outs: m.outs!.map((x, j) => (j === i ? { ...x, saved: true } : x)) }); } catch (e) { ai('Could not save in Files. Please try again.'); } };
  const aiHelp = () => showAlert(smartReady() ? 'AI on this phone is on' : 'Turn on AI for smarter answers', smartReady()
    ? smartModelName() + ' helps here, privately on this phone. To also use Online AI, open My Life Assistant, tap Language and AI, then AI, and turn on Online AI.'
    : 'Right now answers use written rules on this phone, which always work. For smarter answers, open My Life Assistant, tap Language and AI, then AI, and either download Smart chat (works with no internet) or turn on Online AI. It then works here too.',
    [{ text: 'Not now', style: 'cancel', onPress: () => {} }, { text: 'Open My Life Assistant', tone: 'violet', onPress: () => { onClose(); setTimeout(() => router.push('/assistant'), 250); } }]);
  const toggleOnline = (v: boolean) => {
    if (!v) { setOnline(false); return; }
    if (!onlineOn()) { ai('Online AI is off. Turn it on in the AI settings first.'); return; }
    showAlert('Use Online AI in this chat?', 'Only the title, the headings and the passages of your papers that match your question are sent to the online AI, never the whole file or any picture. Do not use it for papers you want kept private.', [{ text: 'Cancel', style: 'cancel', onPress: () => {} }, { text: 'Use Online AI', onPress: () => setOnline(true) }]);
  };
  const clear = () => showAlert('Start again?', 'The chat and the chosen papers are removed from this screen. Your files are not touched.', [{ text: 'Cancel', style: 'cancel', onPress: () => {} }, { text: 'Start again', tone: 'violet', onPress: () => { setMsgs([]); setSrcs([]); setQ(''); setOnline(false); ocrTried.current = false; } }]);

  const used = new Set(srcs.map((s) => s.id));
  const docList = docs.filter((d) => uriList(d).length);
  const started = msgs.length > 0; const [more, setMore] = useState(false);
  const inp = useRef<any>(null); const [focus, setFocus] = useState(false);
  const [wr, setWr] = useState<Record<string, boolean>>({}); // answers that are still writing themselves out
  const scr = useRef<any>(null); const down = () => setTimeout(() => scr.current?.scrollToEnd?.({ animated: true }), 90);
  useEffect(() => { down(); }, [msgs.length, busy]);
  // The input bar rises above the keyboard, the same way it does in My Life Assistant.
  const panel = useRef<any>(null); const liftV = useRef(new Animated.Value(0)).current; const cur = useRef(0); const kbOpen = useRef(false);
  // Same as My Life Assistant: the bar moves to its place in one step with the keyboard, so it never floats above the bottom while the screen settles.
  const glide = (n: number, ms: number) => { liftV.stopAnimation(); if (ms <= 0) liftV.setValue(n); else Animated.timing(liftV, { toValue: n, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); };
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const id = liftV.addListener(({ value }) => { cur.current = value; });
    const fit = (top: number, h: number) => { if (panel.current && panel.current.measureInWindow) panel.current.measureInWindow((_x: number, y: number, _w: number, ph: number) => glide(Math.max(0, Math.round(y + ph + cur.current - top)), 0)); else glide(h, 0); };
    const subs = [
      Keyboard.addListener('keyboardDidShow', (e: any) => { const top = e.endCoordinates.screenY, h = e.endCoordinates.height; kbOpen.current = true; fit(top, h); setTimeout(() => { if (kbOpen.current) fit(top, h); }, 120); }),
      Keyboard.addListener('keyboardDidHide', () => { kbOpen.current = false; glide(0, 0); }),
    ];
    return () => { subs.forEach((x) => x.remove()); liftV.removeListener(id); };
  }, []);
  const tog = (s: Src) => { hap(); if (used.has(s.id)) setSrcs((x) => x.filter((y) => y.id !== s.id)); else addSrc(s); };
  const Row = ({ s }: { s: Src }) => { const on = used.has(s.id); return (
    <Pressable onPress={() => tog(s)} accessibilityLabel={(on ? 'Remove ' : 'Add ') + s.name}>
      <View style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, marginTop: 8, borderRadius: 16, borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.18)', backgroundColor: on ? 'rgba(45,212,191,.16)' : 'rgba(255,255,255,.07)' }}>
        <View style={{ width: 38, height: 30, borderRadius: 9, backgroundColor: 'rgba(124,156,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 10, fontWeight: '800' }}>{badgeOf(s.fkind)}</Text></View>
        <Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700' }}>{s.name}</Text>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.4)', backgroundColor: on ? '#2dd4bf' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Ico k="check" c="#0b2b33" s={14} /> : null}</View>
      </View>
    </Pressable>); };
  const status = srcs.length ? srcs.length + (srcs.length === 1 ? ' paper in use' : ' papers in use') : 'Add a paper to begin';
  const pill = (on: boolean, t: string, f: () => void) => (
    <Pressable key={t} onPress={f}>{on
      ? <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 6, paddingHorizontal: 9, borderRadius: 999 }}><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '800' }}>{t}</Text></LinearGradient>
      : <View style={{ paddingVertical: 6, paddingHorizontal: 9 }}><Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, fontWeight: '600' }}>{t}</Text></View>}</Pressable>);
  const card = (x: { t: string; say: string; icon: string; fill?: string }, i: number) => (
    <Enter key={x.t} fill><Pressable onPress={() => pickIdea(x)} accessibilityLabel={x.t} style={{ flex: 1 }}>
      <Glass radius={20} style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 6, minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 9 }}>
        <LinearGradient colors={i % 2 ? ['#2dd4bf', '#7c9cff'] : ['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}><Ico k={x.icon} s={22} /></LinearGradient>
        <Text numberOfLines={2} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 16, textAlign: 'center' }}>{x.t}</Text>
      </Glass>
    </Pressable></Enter>);
  const pickIdea = (x: { say: string; fill?: string }) => { hap(); if (x.fill) { setQ(x.fill); setTimeout(() => inp.current?.focus?.(), 60); } else send(x.say); };
  const rowOf = (a: number) => (<View key={a} style={{ flexDirection: 'row', gap: 10 }}>{IDEAS.slice(a, a + 3).map((x, j) => card(x, a + j))}</View>);
  const lastAi = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (!msgs[i].me) return msgs[i].id; return -1; })();
  return (
    <>
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0b1430' }}>
        <LinearGradient colors={['#0b1430', '#13234a', '#0b3546']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <Blob size={320} color="rgba(45,212,191,.22)" style={{ right: -100, top: -40 }} />
        <Blob size={340} color="rgba(124,156,255,.28)" style={{ left: -120, bottom: 80 }} />
        <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0 }}>
          {STARS.map((t, i) => <Circle key={i} cx={t[0] + '%'} cy={t[1] + '%'} r={t[2]} fill="#fff" opacity={t[3] * 0.8} />)}
        </Svg>
        <SafeAreaView style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 + TOP }}>
          {/* header: the same as My Life Assistant */}
          <LinearGradient colors={['rgba(11,20,48,0)', 'rgba(11,20,48,.96)', 'rgba(11,20,48,.96)']} locations={[0, 0.4, 1]} style={{ marginHorizontal: -20, marginTop: -28, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}>
            <Pressable onPress={onClose} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><View><Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" {...stroke} /></Svg></View></Glass></Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>Ask Documents</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: srcs.length ? '#34d399' : '#ffd37e' }} /><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 11 }} numberOfLines={1}>{status}</Text></View>
            </View>
            {onlineOn() ? <View style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.28)' }}>{pill(!online, 'Phone', () => toggleOnline(false))}{pill(online, 'Online AI', () => toggleOnline(true))}</View>
              : <Pressable onPress={() => { hap(); aiHelp(); }} accessibilityLabel={smartReady() ? 'AI on this phone is on' : 'Turn on AI'}><View style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: smartReady() ? 'rgba(143,233,226,.16)' : 'rgba(183,148,255,.22)', borderWidth: 1, borderColor: smartReady() ? 'rgba(143,233,226,.5)' : 'rgba(183,148,255,.55)' }}><Ico k="wand" s={14} /><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{smartReady() ? 'AI on' : 'Turn on AI'}</Text></View></Pressable>}
            {started || srcs.length ? <Pressable onPress={clear} disabled={busy} accessibilityLabel="Start again"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><View><Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5" {...stroke} /></Svg></View></Glass></Pressable> : null}
          </LinearGradient>

          <ScrollView ref={scr} style={{ flex: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 16, paddingTop: 12, flexGrow: started ? 0 : 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {!started && (
              <View style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ flex: 1, minHeight: 250, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', paddingBottom: 8 }}>
                  <AskDocsHero busy={busy} />
                  <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.5 }}>Ask Documents</Text>
                  <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 15, marginTop: 6, textAlign: 'center' }}>{'Ask anything.\nLet your document assistant help you.'}</Text>
                </View>
                <View style={{ alignSelf: 'stretch', gap: 10 }}>
                  {[0, 3].map(rowOf)}
                  <Pressable onPress={() => { hap(); setMore(!more); }} style={{ alignSelf: 'center', marginTop: 4, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ color: 'rgba(255,255,255,.88)', fontSize: 12.5, fontWeight: '700' }}>{more ? 'Show less' : 'More ideas'}</Text>
                    <Svg width={14} height={14} viewBox="0 0 24 24"><Path d={more ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} {...stroke} strokeWidth={2.4} /></Svg>
                  </Pressable>
                  {more ? (<View style={{ gap: 10 }}>{[6, 9, 12, 15, 18].map(rowOf)}
                    <ToolGuide what="Ask questions about your papers, or tell it what to do with them: summarise, explain, find, compare, join, split, shrink, turn into PDF or Word, or read the words. It uses the AI Studio tools on this phone. It only opens the papers you choose, and the chat is not saved." steps={['Tap the + button next to the message box and choose one or more.', 'Type what you want, or tap an idea.', 'For actions, check the plan and tap Do it.', 'Save a result in Files, or share it.']} />
                    <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, textAlign: 'center' }}>Everything is read and made on this phone. Only converting to Word, Excel or PowerPoint (Adobe) and Online AI send anything out, and only when you agree. Your originals are never changed. This chat is not saved.</Text></View>) : null}
                </View>
              </View>
            )}

            {msgs.map((m) => {
              const isAi = !m.me; const typing = !!m.wait && !m.text;
              return (
                <Enter key={m.id} me={m.me}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', justifyContent: m.me ? 'flex-end' : 'flex-start' }}>
                    {isAi ? <Avatar busy={typing || (busy && m.id === lastAi) || !!wr[m.id]} /> : null}
                    <View style={{ maxWidth: '84%', flexShrink: 1, alignItems: m.me ? 'flex-end' : 'flex-start' }}>
                      {m.me ? (
                        <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 13, paddingHorizontal: 16, borderRadius: 20, borderBottomRightRadius: 6 }}>
                          <Text selectable style={{ color: '#fff', fontSize: 14.5, lineHeight: 22 }}>{m.text}</Text>
                          <Text style={{ fontSize: 10, color: 'rgba(255,255,255,.6)', marginTop: 6, textAlign: 'right' }}>{m.at}</Text>
                        </LinearGradient>
                      ) : (
                        <Glass radius={20} style={{ paddingVertical: 13, paddingHorizontal: 16, borderBottomLeftRadius: 6, minWidth: typing ? 70 : 0 }}>
                          {typing ? <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', height: 22 }}><Dot i={0} /><Dot i={1} /><Dot i={2} /></View>
                            : m.wait ? <ShimmerText text={m.text} /> : <Typed text={m.text} run={!!m.type} onTick={down} onWrite={(b) => setWr((o) => (!!o[m.id] === b ? o : { ...o, [m.id]: b }))} />}
                          {m.refs && m.refs.length ? <View style={{ marginTop: 10, gap: 6 }}><Text style={{ color: dim, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 }}>FROM YOUR PAPERS</Text>{m.refs.slice(0, 3).map((r, i) => (
                            <View key={i} style={{ flexDirection: 'row', borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(45,212,191,.1)' }}><View style={{ width: 3, backgroundColor: '#2dd4bf' }} /><View style={{ flex: 1, padding: 9 }}><Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '800' }}>{r.doc}{r.page ? ' · page ' + r.page : ''}</Text><Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12, lineHeight: 17, marginTop: 1 }}>{r.snippet}</Text></View></View>))}</View> : null}
                          {m.via ? <View style={{ alignSelf: 'flex-start', maxWidth: '100%', marginTop: 8, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: m.via === 'online' ? 'rgba(183,148,255,.18)' : 'rgba(143,233,226,.14)', borderWidth: 1, borderColor: m.via === 'online' ? 'rgba(183,148,255,.45)' : 'rgba(143,233,226,.4)' }}><Text style={{ fontSize: 11, fontWeight: '700', color: m.via === 'online' ? '#d9c8ff' : '#8fe9e2' }}>{(m.via === 'online' ? '☁ Online AI · free model' : m.via === 'phone' ? '▣ AI on this phone' + (m.model ? ' · ' + m.model : '') : m.via === 'chat' ? '▣ Built-in reply on this phone' : '▣ Written rules on this phone · from your papers')}</Text></View> : null}
                          {m.via && m.via !== 'chat' ? <Text style={{ color: dim, fontSize: 11, lineHeight: 15, marginTop: 6 }}>{m.warn || 'It may be wrong. Check the original paper for dates, amounts and legal matters.'}</Text> : null}
                          {m.weak ? <Text style={{ color: '#ffd37e', fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>{m.weak}</Text> : null}
                          {m.note ? <Text style={{ color: '#ffd37e', fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>{m.note}</Text> : null}
                          {m.plan ? (
                            <View style={{ marginTop: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', backgroundColor: 'rgba(45,212,191,.08)', padding: 12 }}>
                              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginBottom: 2 }}>THE PLAN</Text>
                              {m.plan.steps.map((st, i) => (<View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 8 }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#2dd4bf', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0b2b33', fontSize: 12, fontWeight: '900' }}>{i + 1}</Text></View><Text style={{ flex: 1, color: W, fontSize: 14, lineHeight: 20 }}>{stepText(st)}</Text></View>))}
                              <Text style={{ color: m.plan.online ? '#ffd37e' : dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{m.plan.online ? 'This sends the PDF to Adobe. You will be asked first.' : 'Done on this phone. Your originals are not changed.'}</Text>
                              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                <Pressable onPress={() => { hap(); patch(m.id, { plan: undefined }); ai('Tell me what to change, for example another page range.'); }} disabled={busy} style={{ flex: 1 }}><View style={{ height: 38, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Change</Text></View></Pressable>
                                <Pressable onPress={() => doPlan(m)} disabled={busy} style={{ flex: 1.4, opacity: busy ? 0.5 : 1 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#06281c', fontSize: 13, fontWeight: '800' }}>Do it</Text></LinearGradient></Pressable>
                              </View>
                            </View>) : null}
                          {m.opts ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{m.opts.map((o) => (<Pressable key={o.label} onPress={() => { hap(); patch(m.id, { opts: undefined }); send(o.say); }} accessibilityLabel={o.label}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999 }}><Text style={{ color: '#04201f', fontSize: 13, fontWeight: '800' }}>{o.label}</Text></LinearGradient></Pressable>))}</View> : null}
                          {m.assist ? <Pressable onPress={() => { onClose(); setTimeout(() => router.push('/assistant'), 250); }} accessibilityLabel="Open My Life Assistant" style={{ marginTop: 10 }}><LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>Open My Life Assistant</Text></LinearGradient></Pressable> : null}
                          {m.tool ? <Pressable onPress={() => { const k = m.tool!.k; patch(m.id, { tool: undefined }); onTool(k); }} style={{ marginTop: 10 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#06281c', fontSize: 13, fontWeight: '800' }}>{'Open ' + m.tool.name}</Text></LinearGradient></Pressable> : null}
                          {m.outs ? m.outs.map((o, i) => (
                            <View key={i} style={{ marginTop: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(0,0,0,.2)', padding: 10 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <LinearGradient colors={['#ff8a5c', '#e0662b']} style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 10.5, fontWeight: '900' }}>{/\.(jpe?g|png)$/i.test(o.uri) ? 'IMG' : /\.txt$/i.test(o.uri) ? 'TXT' : /\.(docx|xlsx|pptx)$/i.test(o.uri) ? 'FILE' : 'PDF'}</Text></LinearGradient>
                                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{o.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>{o.label}{o.pages ? ' · ' + o.pages + (o.pages === 1 ? ' page' : ' pages') : ''} · {sizeText(o.bytes)}</Text></View>
                              </View>
                              {o.note ? <Text style={{ color: '#8fe9e2', fontSize: 12, marginTop: 8, lineHeight: 17 }}>{o.note}</Text> : null}
                              {o.shot ? <Image source={{ uri: o.shot }} style={{ width: '100%', aspectRatio: 0.72, backgroundColor: '#fff', borderRadius: 10, marginTop: 10 }} resizeMode="contain" /> : null}
                              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                                <Pressable onPress={() => share(o)} disabled={busy} style={{ flex: 1 }}><View style={{ height: 38, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Share</Text></View></Pressable>
                                <Pressable onPress={() => keep(m, i)} disabled={busy || !!o.saved} style={{ flex: 1.4, opacity: o.saved ? 0.6 : 1 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#06281c', fontSize: 13, fontWeight: '800' }}>{o.saved ? 'Saved in Files' : 'Save in Files'}</Text></LinearGradient></Pressable>
                              </View>
                            </View>)) : null}
                          {!typing ? <Text style={{ fontSize: 10, color: 'rgba(255,255,255,.55)', marginTop: 6, textAlign: 'right' }}>{m.at}</Text> : null}
                        </Glass>)}
                    </View>
                  </View>
                </Enter>);
            })}
            {busy && prog && msgs.length ? <Enter><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingLeft: 40 }}><Text style={{ color: dim, fontSize: 12.5, flexShrink: 1 }}>{prog}</Text><Pressable onPress={() => { hap(); stopRef.current = true; setProg('Stopping…'); }} style={{ paddingVertical: 4, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Stop</Text></Pressable></View></Enter> : null}
          </ScrollView>

          {/* the input bar: the papers in use and the + button live inside the message box, so nothing sits on top of the chat */}
          <Animated.View ref={panel} collapsable={false} style={{ marginHorizontal: -20, paddingBottom: 16, paddingTop: 10, marginBottom: liftV, backgroundColor: 'rgba(11,20,48,.94)' }}>
            {focus ? (
              <SoftFade>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ flexGrow: 0 }}>
                  {IDEAS.map((x) => (<Pressable key={x.t} onPress={() => pickIdea(x)} accessibilityLabel={x.t}><Glass radius={16} style={{ paddingVertical: 9, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Ico k={x.icon} s={15} /><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '600' }}>{x.t}</Text></Glass></Pressable>))}
                </ScrollView>
              </SoftFade>) : null}
            {srcs.some((s) => s.locked) ? <Text style={{ color: '#ffd37e', fontSize: 11.5, marginHorizontal: 26, marginBottom: 6 }}>A locked paper cannot be read. Unlock it first.</Text> : null}
            <Glass radius={26} style={{ marginHorizontal: 20, marginTop: focus ? 12 : 0, minHeight: 54, paddingLeft: 7, paddingRight: 6, paddingVertical: 7, gap: 6 }}>
              {srcs.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingLeft: 4, paddingRight: 8 }} style={{ flexGrow: 0 }}>
                  {srcs.map((s) => (
                    <View key={s.id} style={{ height: 32, maxWidth: 190, borderRadius: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: s.locked ? 'rgba(168,131,46,.35)' : 'rgba(124,156,255,.24)', borderWidth: 1, borderColor: s.locked ? 'rgba(255,211,126,.6)' : 'rgba(143,233,226,.4)' }}>
                      <Pressable onPress={() => { hap(); setPick(true); }} accessibilityLabel={'Change papers: ' + s.name} style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 10 }}>
                        <Text style={{ color: '#cfe0ff', fontSize: 9.5, fontWeight: '800' }}>{badgeOf(s.fkind)}</Text>
                        <Text numberOfLines={1} style={{ flexShrink: 1, color: W, fontSize: 12, fontWeight: '700' }}>{s.name}</Text>
                      </Pressable>
                      <Pressable onPress={() => { hap(); setSrcs((x) => x.filter((y) => y.id !== s.id)); }} accessibilityLabel={'Remove ' + s.name} hitSlop={6} style={{ width: 28, height: 32, alignItems: 'center', justifyContent: 'center' }}><Svg width={12} height={12} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" {...stroke} strokeWidth={2.6} /></Svg></Pressable>
                    </View>
                  ))}
                </ScrollView>) : null}
              {(() => {
                const stacked = focus || srcs.length > 0 || q.length > 0; // like the Claude app: one row at rest, then the words on top and the buttons underneath
                const plus = (
                  <Pressable onPress={() => { hap(); setPick(true); }} accessibilityLabel="Add papers">
                    {srcs.length
                      ? <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}><Ico k="plus" c="#fff" s={18} /></View>
                      : <LinearGradient colors={['#2dd4bf', '#7fe3ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><Ico k="plus" c="#0b2b33" s={18} /></LinearGradient>}
                  </Pressable>);
                const sendB = (
                  <Pressable onPress={() => send()} disabled={busy || !q.trim()} accessibilityLabel="Send" style={{ opacity: busy || !q.trim() ? 0.5 : 1 }}>
                    <LinearGradient colors={['#7c9cff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}><Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12h14M13 6l6 6-6 6" {...stroke} /></Svg></LinearGradient>
                  </Pressable>);
                return (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {stacked ? null : plus}
                      <TextInput ref={inp} value={q} onChangeText={setQ} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} placeholder={srcs.length ? 'Ask or tell me what to do…' : 'Tap + to add a paper, then ask…'} placeholderTextColor="rgba(255,255,255,.5)" multiline blurOnSubmit={false} textAlignVertical="center" accessibilityLabel="Your message" style={{ flex: 1, minWidth: 0, minHeight: 40, maxHeight: 120, paddingVertical: 8, paddingHorizontal: stacked ? 8 : 0, color: '#fff', fontSize: 15 }} />
                      {stacked ? null : sendB}
                    </View>
                    {stacked ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{plus}{sendB}</View> : null}
                  </>
                );
              })()}
            </Glass>
          </Animated.View>
        </SafeAreaView>
      </View>
    </Modal>
    {pick ? (
      <Sheet onClose={() => setPick(false)}>
        <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
          <SheetHead kind="add" title="Add papers" onClose={() => setPick(false)} />
          <FormScroll>
            <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 12 }}>Choose up to {MAX_DOCS}. Only the papers you tick are opened.</Text>
            {srcs.some((x) => x.from === 'upload') ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 14, marginLeft: 4 }}>Uploaded for this chat</Text> : null}
            {srcs.filter((x) => x.from === 'upload').map((x) => <Row key={x.id} s={x} />)}
            {docList.length ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 14, marginLeft: 4 }}>My Documents</Text> : null}
            {docList.map((d) => { const s = srcFromDoc(d, otx[String(d.id)] || ''); return <Row key={s.id} s={s} />; })}
            {files.length ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 14, marginLeft: 4 }}>Files</Text> : null}
            {files.map((r) => { const s = srcFromFile(r); return <Row key={s.id} s={s} />; })}
            {!docList.length && !files.length ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 14 }}>Nothing saved yet. Upload a file from your phone below.</Text> : null}
            <Pressable onPress={() => { hap(); upload(); }} accessibilityLabel="Upload from phone" style={{ marginTop: 14 }}>
              <View style={{ height: 48, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(143,233,226,.7)', backgroundColor: 'rgba(45,212,191,.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Ico k="plus" c="#8fe9e2" s={16} /><Text style={{ color: '#8fe9e2', fontSize: 14, fontWeight: '800' }}>Upload from phone</Text></View>
            </Pressable>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>An uploaded paper is only used in this chat. It is not saved in My Documents or Files.</Text>
          </FormScroll>
          <BigBtn t={srcs.length ? 'Done (' + srcs.length + ')' : 'Done'} onPress={() => setPick(false)} />
        </PopCard>
      </Sheet>) : null}
    </>
  );
}
