import React, { useMemo, useState } from 'react';
import { View, Modal } from 'react-native';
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
import { askText, keyDetails, diffText, snippetFor, summarize, overviewLine, unsupported, detectLang } from '../lib/docAi';
import { copyText } from './DocShare';
import { PdfToolsSheet } from './PdfTools';
import { HideInfoSheet } from './HideInfo';
import { PdfIcon, Notice } from './PdfIcons';
import * as PT from '../lib/pdfTools';
import type { PdfOut } from '../lib/pdfTools';
import { XLANGS, flagOf, xlOk, xlText, useLangPacks } from '../lib/xlate';
import { smartRaw, smartReady, smartOk, gemmaOk, smartModelName } from '../lib/llm';
import type { Doc } from '../lib/documents';
import { RecordPage } from './RecordHubUi';
import * as Haptics from '../lib/haptics';
import { scanDocument, docFromGallery } from '../lib/photo';
import { scanPhoto } from '../lib/documents';
import { Platform } from 'react-native';

const dim = 'rgba(255,255,255,.62)';
const box = { marginTop: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

function Shell({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title={title} sub={sub} onBack={onClose} still>{children}</RecordPage>
    </Modal>
  );
}

function Go({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 14, opacity: disabled ? 0.5 : 1 }}>
      <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
    </Pressable>
  );
}

type Src = { add: (cam: boolean, max: number, sel: number[], setSel: (x: number[]) => void) => void; busy: boolean; msg: string };
/** A list of papers to choose from. `max` is how many can be chosen at once. */
function Pick({ docs, cats, otx, sel, setSel, max, src }: { docs: Doc[]; cats: Cat[]; otx: Record<string, string>; sel: number[]; setSel: (x: number[]) => void; max: number; src: Src }) {
  return (
    <View style={{ marginTop: 6 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[['Snap a paper', true], ['Upload a photo', false]].map(([n, cam]) => (
          <Pressable key={n as string} onPress={() => src.add(!!cam, max, sel, setSel)} disabled={src.busy} accessibilityLabel={n as string} style={({ pressed }) => ({ flex: 1, opacity: src.busy ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
            <View style={{ height: 52, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(142,168,255,.7)', backgroundColor: 'rgba(142,168,255,.16)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{n as string}</Text></View>
          </Pressable>
        ))}
      </View>
      {src.busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Reading the words…</Text> : null}
      {src.msg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{src.msg}</Text> : null}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>The words are read on this phone only and are not saved. To keep a paper, add it in Documents.</Text>
      {docs.length ? <Text style={{ color: dim, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginTop: 16 }}>OR USE A SAVED PAPER</Text> : <Text style={{ color: dim, fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>No saved paper has words yet. Snap or upload one above to begin.</Text>}
      {docs.map((d) => {
        const on = sel.includes(d.id); const c = findCat(cats, catKeyOf(d)); const has = !!(otx && otx[String(d.id)]);
        return (
          <Pressable key={d.id} onPress={() => { light(); setSel(on ? sel.filter((x) => x !== d.id) : max === 1 ? [d.id] : sel.length >= max ? [...sel.slice(1), d.id] : [...sel, d.id]); }} accessibilityLabel={d.title}>
            <View style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(142,168,255,.2)' : 'rgba(255,255,255,.06)' }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.c + '22', borderWidth: 1, borderColor: c.c + '66', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={c.icon} c={c.c} size={21} /></View>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: has ? '#5ee7b5' : dim, fontSize: 11.5, marginTop: 2 }}>{c.name} · {has ? 'Words saved' : 'No words saved'}</Text></View>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.35)', backgroundColor: on ? '#8ea8ff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '900' }}>✓</Text> : null}</View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const Row = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ width: 104, color: dim, fontSize: 12.5 }}>{k}</Text><Text style={{ flex: 1, color: warn ? '#ffd593' : W, fontSize: 13.5, fontWeight: '700' }}>{v}</Text></View>
);

type Tool = '' | 'search' | 'summary' | 'details' | 'ask' | 'compare' | 'translate' | 'read' | 'hide' | 'export' | 'pdf';
const LANGS = [{ code: 'en', name: 'English', flag: '' }, { code: 'ms', name: 'Bahasa Malaysia', flag: '' }, ...XLANGS.map((x) => ({ code: x.code, name: x.name, flag: flagOf(x.code) }))];
const capFor = () => { const n = smartModelName(); return /0\.5B/.test(n) ? 1100 : /1\.5B/.test(n) ? 1700 : 5000; };
const TOOLS: { k: Tool; name: string; sub: string; icon: string; c: string; g: string; custom?: boolean }[] = [
  { k: 'summary', name: 'Summary', sub: 'Main points of a paper', icon: 'wand', c: '#f472b6', g: 'UNDERSTAND' },
  { k: 'ask', name: 'Ask a paper', sub: 'Quotes matching lines', icon: 'spark', c: '#a78bfa', g: 'UNDERSTAND' },
  { k: 'details', name: 'Key details', sub: 'Dates, amounts, contacts', icon: 'permit', c: '#fbbf24', g: 'UNDERSTAND' },
  { k: 'search', name: 'Search papers', sub: 'Find a word you saved', icon: 'search', c: '#22d3ee', g: 'UNDERSTAND' },
  { k: 'compare', name: 'Compare papers', sub: 'Same and different', icon: 'cal', c: '#fb923c', g: 'UNDERSTAND' },
  { k: 'translate', name: 'Translate a paper', sub: 'On this phone', icon: 'swap', c: '#2dd4bf', g: 'LANGUAGE' },
  { k: 'read', name: 'Read aloud', sub: 'The phone reads it out', icon: 'speak', c: '#818cf8', g: 'LANGUAGE', custom: true },
  { k: 'hide', name: 'Hide sensitive info', sub: 'Cover private numbers', icon: 'hide', c: '#60a5fa', g: 'PROTECT', custom: true },
  { k: 'pdf', name: 'PDF Tools', sub: '25 tools for PDF files', icon: 'tool', c: '#f2594a', g: 'EXPORT' },
  { k: 'export', name: 'Export words', sub: 'Words of a scan', icon: 'export', c: '#4ade80', g: 'EXPORT', custom: true },
];
const TGROUPS = ['UNDERSTAND', 'LANGUAGE', 'PROTECT', 'EXPORT'];
/** Cuts long words into parts the phone voice can read one after the other. */
const chunkText = (t: string, max = 3000) => { const out: string[] = []; let cur = ''; (t.match(/[^.!?\n]+[.!?\n]*\s*/g) || [t]).forEach((x) => { if ((cur + x).length > max && cur) { out.push(cur); cur = x; } else cur += x; }); if (cur) out.push(cur); return out.flatMap((c) => (c.length > max ? c.match(new RegExp('.{1,' + max + '}', 'g')) || [] : [c])); };
const VOICE: Record<string, string> = { en: 'en-US', ms: 'ms-MY', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', hi: 'hi-IN', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', id: 'id-ID', th: 'th-TH', ar: 'ar-SA' };

/** AI Studio, part 2: tools that work on the papers you already saved. Plain rules on this phone, no chat AI and nothing sent online. */
export function DocTools({ docs: docs0, cats, otx: otx0, onOpen }: { docs: Doc[]; cats: Cat[]; otx: Record<string, string>; onOpen: (d: Doc) => void }) {
  const [tool, setTool] = useState<Tool>(''); const [q, setQ] = useState(''); const [sel, setSel] = useState<number[]>([]); const [ans, setAns] = useState<null | ReturnType<typeof askText>>(null);
  const [asked, setAsked] = useState(''); const [cmp, setCmp] = useState(false);
  const [ai, setAi] = useState<null | { text: string; cut: boolean; bad: string[]; none?: string }>(null); const [aiBusy, setAiBusy] = useState(false); const [aiLang, setAiLang] = useState<'English' | 'Bahasa Malaysia'>('English');
  const [from, setFrom] = useState('en'); const [to, setTo] = useState('ms'); const [tr, setTr] = useState(''); const [trBusy, setTrBusy] = useState(false); const [trMsg, setTrMsg] = useState(''); const packs = useLangPacks();
  const [spk, setSpk] = useState(false); const [spkMsg, setSpkMsg] = useState(''); const [rate, setRate] = useState(1); const [xf, setXf] = useState<'txt' | 'doc'>('txt'); const [xo, setXo] = useState<PdfOut | null>(null); const [xmsg, setXmsg] = useState('');
  const [fresh, setFresh] = useState<{ id: number; text: string; title: string }[]>([]); const [sb, setSb] = useState(false); const [smsg, setSmsg] = useState('');
  // Only papers that were just snapped or uploaded, and saved papers that already have words, are shown here.
  const docs = useMemo(() => [...fresh.map((x) => ({ id: x.id, title: x.title, type: 'other', cat: '', number: '', expiry: '' }) as unknown as Doc), ...docs0.filter((d) => otx0 && otx0[String(d.id)])], [fresh, docs0, otx0]);
  const otx = useMemo(() => { const o: Record<string, string> = { ...(otx0 || {}) }; fresh.forEach((x) => { o[String(x.id)] = x.text; }); return o; }, [fresh, otx0]);
  const src: Src = { busy: sb, msg: smsg, add: async (cam, max, sel, setSel) => {
    setSmsg(''); setSb(true);
    try {
      const uri = cam ? await scanDocument() : await docFromGallery();
      if (uri) {
        const text = Platform.OS === 'web' ? null : await scanPhoto(uri);
        if (text === null) setSmsg('This phone cannot read words from a photo.');
        else if (!text.trim()) setSmsg('No words were found in that photo. Try a clearer, brighter photo.');
        else { const id = -(Date.now() % 1000000000) - 1; const t = new Date(); const h = t.getHours() % 12 || 12; const title = (cam ? 'Snap' : 'Photo') + ' · ' + h + ':' + String(t.getMinutes()).padStart(2, '0') + (t.getHours() < 12 ? ' AM' : ' PM'); setFresh((p) => [{ id, text, title }, ...p]); setSel(max === 1 ? [id] : sel.length >= max ? [...sel.slice(1), id] : [...sel, id]); }
      }
    } catch (e) { setSmsg('Could not read that photo. Please try again.'); }
    setSb(false);
  } };
  const words = (d: Doc) => (otx && otx[String(d.id)]) || '';
  const open = (t: Tool) => { light(); setTool(t); setQ(''); setSel([]); setAns(null); setAsked(''); setCmp(false); setAi(null); setTr(''); setTrMsg(''); setSpkMsg(''); setXo(null); setXmsg(''); };
  const stopSpeak = async () => { try { const S = await import('expo-speech'); S.stop(); } catch (e) { /* nothing is playing */ } setSpk(false); };
  const close = () => { stopSpeak(); setTool(''); };
  const startSpeak = async (d: Doc) => {
    setSpkMsg(''); const text = words(d);
    try { const S = await import('expo-speech'); const lang = VOICE[detectLang(text)] || detectLang(text); const parts = chunkText(text); setSpk(true);
      parts.forEach((c, i) => S.speak(c, { language: lang, rate, onDone: i === parts.length - 1 ? () => setSpk(false) : undefined, onStopped: () => setSpk(false), onError: () => { setSpk(false); setSpkMsg('This phone has no voice for this language.'); } }));
    } catch (e) { setSpk(false); setSpkMsg('This device cannot read aloud.'); }
  };
  const found = useMemo(() => {
    const n = q.trim().toLowerCase(); if (!n) return [];
    return docs.map((d) => ({ d, inWords: snippetFor(words(d), q), inTitle: (d.title + ' ' + (d.number || '')).toLowerCase().includes(n) })).filter((x) => x.inWords || x.inTitle);
  }, [docs, q, otx]);
  const one = docs.find((d) => d.id === sel[0]); const two = docs.find((d) => d.id === sel[1]);
  const diff = cmp && one && two && words(one) && words(two) ? diffText(words(one), words(two)) : null;
  const field = (d: Doc) => { const c = findCat(cats, catKeyOf(d)); return { Category: c.name, Title: d.title, Number: d.number ? maskNum(d.number) : '—', 'End date': d.expiry || '—' }; };
  const wcount = docs0.filter((d) => otx0 && otx0[String(d.id)]).length;
  const aiState = !(smartOk || gemmaOk) ? 'This phone cannot run the AI model.' : !smartReady() ? 'The AI model is not on this phone yet. Download it in My Life Assistant first, then come back.' : '';
  const writeAi = async (d: Doc) => {
    const full = words(d); const cap = capFor(); const cut = full.length > cap; setAiBusy(true); setAi(null);
    const sys = 'You write short summaries of documents. Use ONLY facts that are written in the text. Do not add, guess or explain anything else. Write 3 to 5 short sentences in ' + aiLang + '. Copy numbers, dates and names exactly as written. If the text is unclear, say so.';
    let r = ''; try { r = await smartRaw('Text:\n"' + '""\n' + full.slice(0, cap) + '\n"' + '""\nSummary:', sys); } catch (e) { r = ''; }
    r = r.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim();
    setAi(r ? { text: r, cut, bad: unsupported(r, full) } : { text: '', cut, bad: [], none: 'The AI model did not give an answer. Try again.' }); setAiBusy(false);
  };
  const need = [from, to].filter((c) => c !== 'en' && packs.have.indexOf(c) < 0);
  const lname = (c: string) => (LANGS.find((x) => x.code === c) || { name: c }).name;
  const runTr = async (d: Doc) => {
    setTrBusy(true); setTr(''); setTrMsg('');
    try { const out = await xlText(words(d), from, to); setTr(out); } catch (e) { setTrMsg('Could not translate. Please try again.'); }
    setTrBusy(false);
  };

  return (
    <>
      {TGROUPS.map((g) => (
        <View key={g}>
          <Lab t={g} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            {TOOLS.filter((t) => t.g === g).map((t) => (
              <Pressable key={t.k} onPress={() => open(t.k)} accessibilityLabel={t.name} style={({ pressed }) => ({ width: '48.5%', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                <View style={{ height: 112, borderRadius: 22, borderWidth: 1, borderColor: t.c + '66', backgroundColor: 'rgba(28,24,70,.6)', overflow: 'hidden', padding: 12, justifyContent: 'space-between' }}>
                  <LinearGradient colors={[t.c + '44', t.c + '10', 'rgba(255,255,255,.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                  <View style={{ width: 38, height: 38, borderRadius: 13, borderWidth: 1, borderColor: t.c + 'aa', backgroundColor: t.c + '30', alignItems: 'center', justifyContent: 'center' }}>{t.custom ? <PdfIcon k={t.icon} size={24} /> : <LineIcon name={t.icon as any} c="#fff" size={21} />}</View>
                  <View><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{t.name}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 11, marginTop: 2 }}>{t.sub}</Text></View>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{wcount ? wcount + (wcount === 1 ? ' paper has' : ' papers have') + ' words saved on this phone.' : 'No words saved yet. Scan or upload a paper above and its words are kept on this phone only.'}</Text>

      {tool === 'hide' ? <HideInfoSheet docs={docs0} onClose={close} /> : null}

      {tool === 'read' ? (
        <Shell title="Read aloud" sub="The phone reads a paper to you" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { stopSpeak(); setSel(x); setSpkMsg(''); }} max={1} />
          {one ? (
            words(one) ? (
              <>
                <Lab t="SPEED" />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {([['Slow', 0.8], ['Normal', 1], ['Fast', 1.25]] as const).map(([n, v]) => (<Pressable key={n} onPress={() => { light(); setRate(v); if (spk) stopSpeak(); }} accessibilityLabel={n}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: rate === v ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: rate === v ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n}</Text></View></Pressable>))}
                </View>
                <Go label={spk ? 'Stop' : 'Read aloud'} onPress={() => { light(); if (spk) stopSpeak(); else startSpeak(one); }} />
                {spkMsg ? <Notice kind="error" title="Could not read aloud" text={spkMsg} /> : null}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The voice of this phone is used, so nothing is sent online. The language is guessed from the words. If it sounds wrong, change the voice in your phone's settings.</Text>
              </>
            ) : <Text style={{ color: dim, fontSize: 13, marginTop: 14, lineHeight: 19 }}>No words are saved for this paper yet. Scan it in AI Studio first.</Text>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'export' ? (
        <Shell title="Export words" sub="Save the words of a paper as a file" onClose={close}>
          <Notice title="Have a PDF file?" text="This tool is for the words of a paper you scanned or uploaded here. For a PDF file that keeps its layout, use PDF to Word in PDF Tools." />
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setXo(null); setXmsg(''); }} max={1} />
          {one ? (
            words(one) ? (
              <>
                <Lab t="FORMAT" />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {([['Text file', 'txt'], ['Word file', 'doc']] as const).map(([n, v]) => (<Pressable key={v} onPress={() => { light(); setXf(v); setXo(null); }} accessibilityLabel={n}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: xf === v ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: xf === v ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n}</Text></View></Pressable>))}
                </View>
                <Go label="Make the file" onPress={async () => { light(); setXmsg(''); setXo(null); try { setXo(await PT.saveText(one.title, words(one), xf)); } catch (e) { setXmsg('Could not make the file on this device.'); } }} />
                {xmsg ? <Notice kind="error" title="Could not finish" text={xmsg} /> : null}
                {xo ? (
                  <View style={{ ...box, marginTop: 12, borderColor: '#5ee7b5' }}>
                    <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
                    <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{xo.label} · {PT.sizeText(xo.bytes)}</Text>
                    <Go label="Share the file" onPress={async () => { light(); if (!(await PT.sharePdf(xo))) setXmsg('Could not open sharing on this phone.'); }} />
                  </View>
                ) : null}
                <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>{xf === 'doc' ? 'The Word file opens in Word and Google Docs. It holds the plain words only, not the layout of the paper. ' : ''}The file holds every word, including private numbers. Use Hide sensitive info first if you need to hide them.</Text>
              </>
            ) : <Text style={{ color: dim, fontSize: 13, marginTop: 14, lineHeight: 19 }}>No words are saved for this paper yet. Scan it in AI Studio first.</Text>
          ) : null}
        </Shell>
      ) : null}

      {tool === 'pdf' ? <PdfToolsSheet docs={docs0} otx={otx0 || {}} onClose={close} /> : null}

      {tool === 'summary' ? (
        <Shell title="Summary" sub="Main points from the words of a paper" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setAi(null); }} max={1} />
          {one ? (
            words(one) ? (
              <>
                <View style={{ ...box, marginTop: 16 }}>
                  <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>THE MAIN POINTS</Text>
                  <Text style={{ color: W, fontSize: 14.5, fontWeight: '800', marginTop: 6, lineHeight: 21 }}>{overviewLine(findCat(cats, catKeyOf(one)).name, words(one))}</Text>
                  {summarize(words(one), 4).map((l, i) => <Text key={i} style={{ color: dim, fontSize: 13, marginTop: 8, lineHeight: 19 }}>• {l}</Text>)}
                  <Text style={{ color: dim, fontSize: 11, marginTop: 10, lineHeight: 15 }}>Picked by simple rules. Every line is copied from the paper, so nothing is made up.</Text>
                </View>
                <Lab t="WRITE IT IN SIMPLE WORDS (AI)" />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['English', 'Bahasa Malaysia'] as const).map((l) => (<Pressable key={l} onPress={() => { light(); setAiLang(l); }} accessibilityLabel={l}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: aiLang === l ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: aiLang === l ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{l}</Text></View></Pressable>))}
                </View>
                {aiState ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{aiState}</Text> : <Go label={aiBusy ? 'The AI model is writing…' : 'Write with the AI model'} disabled={aiBusy} onPress={() => { light(); writeAi(one); }} />}
                {ai ? (
                  ai.none ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 12 }}>{ai.none}</Text> : (
                    <View style={{ ...box, marginTop: 12 }}>
                      <Text style={{ color: '#ffd593', fontSize: 11, fontWeight: '800', letterSpacing: 1.1 }}>WRITTEN BY AN AI MODEL ON YOUR PHONE</Text>
                      <Text style={{ color: W, fontSize: 14, marginTop: 8, lineHeight: 21 }}>{ai.text}</Text>
                      {ai.bad.length ? <Text style={{ color: '#ff9aa9', fontSize: 12.5, fontWeight: '700', marginTop: 10, lineHeight: 18 }}>These figures are not in the paper: {ai.bad.join(', ')}. Do not trust them.</Text> : <Text style={{ color: '#5ee7b5', fontSize: 12, marginTop: 10 }}>Every figure in this text is also in the paper.</Text>}
                      {ai.cut ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Only the first part of a long paper was used.</Text> : null}
                      <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>An AI model can make mistakes. Please check it against the paper.</Text>
                    </View>
                  )
                ) : null}
              </>
            ) : <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>No words are saved for this paper. Scan it in AI Studio first.</Text>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>The main points work on every phone. The AI rewrite only works if you downloaded the AI model in My Life Assistant. It runs on this phone and nothing is sent online.</Text>
        </Shell>
      ) : null}

      {tool === 'translate' ? (
        <Shell title="Translate a paper" sub="Done on this phone" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setTr(''); const d = docs.find((y) => y.id === x[0]); if (d && words(d)) { const l = detectLang(words(d)); setFrom(l); if (l === to) setTo(l === 'en' ? 'ms' : 'en'); } }} max={1} />
          {!xlOk ? <Notice title="Translation is not available" text="This device cannot translate papers." /> : one ? (
            words(one) ? (
              <>
                {([['FROM', from, setFrom], ['TO', to, setTo]] as const).map(([lb, cur, set]) => (
                  <View key={lb}><Lab t={lb} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {LANGS.map((l) => (<Pressable key={l.code} onPress={() => { light(); set(l.code); setTr(''); }} accessibilityLabel={lb + ' ' + l.name}><View style={{ paddingVertical: 8, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: cur === l.code ? '#7df0c6' : 'rgba(255,255,255,.14)', backgroundColor: cur === l.code ? 'rgba(125,240,198,.28)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{l.flag ? l.flag + ' ' : ''}{l.name}</Text></View></Pressable>))}
                  </View></View>
                ))}
                {from === to ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 12 }}>Choose two different languages.</Text> : need.length ? (
                  <View style={{ marginTop: 12 }}>{need.map((c) => (
                    <Pressable key={c} onPress={async () => { light(); setTrMsg(''); const ok = await packs.get(c); if (!ok) setTrMsg('Could not download. Check your internet and try again.'); }} disabled={!!packs.busy} accessibilityLabel={'Get ' + lname(c)}><View style={{ ...box, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{packs.busy === c ? 'Downloading ' + lname(c) + '…' : 'Get the ' + lname(c) + ' pack'}</Text><Text style={{ color: dim, fontSize: 11.5 }}>about 30 MB, once</Text></View></Pressable>
                  ))}</View>
                ) : <Go label={trBusy ? 'Translating…' : 'Translate'} disabled={trBusy} onPress={() => { light(); runTr(one); }} />}
                {trMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10 }}>{trMsg}</Text> : null}
                {tr ? (
                  <View style={{ ...box, marginTop: 12 }}>
                    <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{lname(to).toUpperCase()}</Text>
                    <Text style={{ color: W, fontSize: 14, marginTop: 8, lineHeight: 21 }}>{tr}</Text>
                    <Pressable onPress={async () => { light(); setTrMsg((await copyText(tr)) ? 'Copied. It clears from the clipboard after 1 minute.' : 'Could not copy.'); }} accessibilityLabel="Copy translation" style={{ marginTop: 12 }}><View style={{ height: 42, borderRadius: 14, backgroundColor: 'rgba(142,168,255,.3)', borderWidth: 1, borderColor: '#8ea8ff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Copy translation</Text></View></Pressable>
                  </View>
                ) : null}
              </>
            ) : <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 14, lineHeight: 18 }}>No words are saved for this paper. Scan it in AI Studio first.</Text>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Translation is done by Google's on-phone translator. The first time you use a language it downloads a pack of about 30 MB, so you need internet once. After that it works offline. Your words are never sent online and the translation is not saved. Machine translation can be wrong, so check important details.</Text>
        </Shell>
      ) : null}

      {tool === 'search' ? (
        <Shell title="Search inside papers" sub="Names, numbers and saved words" onClose={close}>
          <View style={{ marginTop: 16 }}><SearchField value={q} onChangeText={setQ} placeholder="Search words in your papers…" /></View>
          {q.trim() && !found.length ? <Text style={{ color: dim, fontSize: 13.5, marginTop: 16 }}>Nothing found for “{q.trim()}”.</Text> : null}
          {found.map(({ d, inWords, inTitle }) => (
            <Pressable key={d.id} onPress={() => { if (d.id < 0) return; close(); onOpen(d); }} accessibilityLabel={'Open ' + d.title}>
              <View style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{d.title}</Text><Text style={{ color: '#8fe9e2', fontSize: 11.5, marginTop: 2 }}>{findCat(cats, catKeyOf(d)).name}{inTitle ? ' · in the title' : ''}</Text>{inWords ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>“{inWords}”</Text> : null}</View>
            </Pressable>
          ))}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Only papers scanned in AI Studio have words to search. The search stays on this phone.</Text>
        </Shell>
      ) : null}

      {tool === 'details' ? (
        <Shell title="Key details" sub="Found by simple rules, not by AI" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={setSel} max={1} />
          {one ? (
            <View style={{ ...box, marginTop: 16 }}>
              <Text style={{ color: W, fontSize: 16, fontWeight: '800', marginBottom: 6 }}>{one.title}</Text>
              <Row k="Category" v={findCat(cats, catKeyOf(one)).name} />
              {one.number ? <Row k="Number" v={maskNum(one.number)} /> : null}
              {one.expiry ? <Row k="End date" v={one.expiry} /> : null}
              {words(one) ? keyDetails(words(one)).map((x, i) => <Row key={i} k={x.label} v={x.value} />) : <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>No words are saved for this paper, so only the details you typed are shown. Scan it in AI Studio to find more.</Text>}
            </View>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>These are not a written summary. They are dates, amounts, emails and phone numbers picked out of the words. Please check them against the paper. A written summary needs a language model and comes in a later update.</Text>
        </Shell>
      ) : null}

      {tool === 'ask' ? (
        <Shell title="Ask a paper" sub="Search that quotes the paper, not a chat AI" onClose={close}>
          <Lab t="CHOOSE A PAPER" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setAns(null); }} max={1} />
          <Lab t="YOUR QUESTION" />
          <Inp value={q} onChangeText={(v: string) => { setQ(v); setAns(null); }} placeholder="e.g. When does it end?" />
          <Go label="Find it" disabled={!one || !q.trim()} onPress={() => { light(); setAsked(q.trim()); setAns(one && words(one) ? askText(words(one), q) : []); }} />
          {ans && one ? (
            !words(one) ? <Text style={{ color: '#ffd593', fontSize: 13, marginTop: 14, lineHeight: 19 }}>No words are saved for this paper. Scan it in AI Studio first.</Text>
            : ans.length ? (
              <View style={{ marginTop: 6 }}><Lab t={'FOUND IN ' + one.title.toUpperCase()} />{ans.map((p, i) => (<View key={i} style={box}><Text style={{ color: W, fontSize: 14, lineHeight: 20 }}>“{p.text}”</Text><Text style={{ color: dim, fontSize: 11, marginTop: 6 }}>Matches {p.hits} of your words</Text></View>))}</View>
            ) : <View style={box}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>I could not find that in this paper.</Text><Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>No line mentions “{asked}”. Try other words, or check that the words were read correctly.</Text></View>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>This looks for your words in the saved text and shows the lines it finds. It does not understand the paper or make up answers.</Text>
        </Shell>
      ) : null}

      {tool === 'compare' ? (
        <Shell title="Compare two papers" sub="Choose two papers" onClose={close}>
          <Lab t="CHOOSE TWO PAPERS" />
          <Pick src={src} docs={docs} cats={cats} otx={otx} sel={sel} setSel={(x) => { setSel(x); setCmp(false); }} max={2} />
          <Go label="Compare" disabled={sel.length < 2} onPress={() => { light(); setCmp(true); }} />
          {cmp && one && two ? (
            <>
              <Lab t="DETAILS" />
              <View style={box}>
                {(Object.keys(field(one)) as (keyof ReturnType<typeof field>)[]).map((k) => { const a = field(one)[k], b = field(two)[k]; const same = a === b; return (
                  <View key={k} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: dim, fontSize: 11.5 }}>{k}{same ? ' · same' : ' · different'}</Text><Text style={{ color: same ? W : '#ffd593', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{a}</Text>{same ? null : <Text style={{ color: '#5ee7df', fontSize: 13.5, fontWeight: '700', marginTop: 2 }}>{b}</Text>}</View>
                ); })}
              </View>
              <Lab t="WORDS" />
              {diff ? (
                <View style={box}>
                  <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{diff.pct}% of the lines are the same</Text>
                  <Text style={{ color: dim, fontSize: 12.5, marginTop: 3 }}>{diff.same} lines match · {diff.onlyA.length} only in the first · {diff.onlyB.length} only in the second</Text>
                  {diff.onlyA.slice(0, 12).map((l, i) => <Text key={'a' + i} style={{ color: '#ffd593', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>First only: {l}</Text>)}
                  {diff.onlyB.slice(0, 12).map((l, i) => <Text key={'b' + i} style={{ color: '#5ee7df', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>Second only: {l}</Text>)}
                  {diff.onlyA.length > 12 || diff.onlyB.length > 12 ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Only the first 12 lines of each are shown.</Text> : null}
                </View>
              ) : <Text style={{ color: '#ffd593', fontSize: 12.5, lineHeight: 18 }}>Words are not saved for both papers, so only the details are compared. Scan both in AI Studio to compare the words too.</Text>}
            </>
          ) : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 14, lineHeight: 16 }}>Lines are compared as written, so a small reading mistake counts as a difference. Numbers stay hidden.</Text>
        </Shell>
      ) : null}
    </>
  );
}
