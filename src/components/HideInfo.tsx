import { holdAnim } from '../lib/liveGate';
import { freeUse, freeBack } from '../lib/freeUse';
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, Image, Platform, ActivityIndicator, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { SafeImage } from './SafeImage';
import { LineIcon } from './LineIcon';
import { W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { Notice } from './PdfIcons';
import { pickPages } from '../lib/photo';
import { scanBoxes, sensitiveBoxes, type Box } from '../lib/docAi';
import { pdfHideWords } from '../lib/pdfWords';
import { PlainWork } from './LiveWork';
import { Detected } from './Detected';
import { fileStamp } from '../lib/exporter';
import * as P from '../lib/pdfTools';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const card = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
const MAXPX = 2000;

function Btn({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const t = <Text style={{ color: W, fontSize: primary ? 16 : 14, fontWeight: '800' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
      {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>{t}</LinearGradient>
        : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}>{t}</View>}
    </Pressable>
  );
}
const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <View style={card}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{n}</Text></View>
      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
    </View>
    {children}
  </View>
);

/** Protect: paint over private words (numbers, e-mail, links) on a picture before it is shared. The paint is part of the new picture, so it cannot be taken off. */
export function HideInfoSheet({ docs, onClose }: { docs: Doc[]; onClose: () => void }) {
  const { width } = useWindowDimensions(); const cw = Math.min(width - 40 - 28, 460);
  const [uri, setUri] = useState(''); const [size, setSize] = useState<{ w: number; h: number } | null>(null); const [boxes, setBoxes] = useState<Box[]>([]); const [sel, setSel] = useState<number[]>([]);
  const [capt, setCapt] = useState(false); const [busy, setBusy] = useState(''); const [reading, setReading] = useState(false); const [msg, setMsg] = useState(''); const [out, setOut] = useState(''); const ref = useRef<any>(null);
  const web = Platform.OS === 'web';
  const [pdfShots, setPdfShots] = useState<string[]>([]); const [kept, setKept] = useState<string[]>([]);
  const [tx, setTx] = useState<{ b64: string; name: string; words: string[] } | null>(null); const [txSel, setTxSel] = useState<string[]>([]); const [txAll, setTxAll] = useState(false); const [txOut, setTxOut] = useState<P.PdfOut | null>(null); const [txN, setTxN] = useState(0);
  const guess = (words: string[]): string[] => { const bx: Box[] = words.map((t, i) => ({ text: t, left: (i % 8) * 100, top: Math.floor(i / 8) * 20, width: 90, height: 14 })); return sensitiveBoxes(bx).map((i) => words[i]); };
  const [gone, setGone] = useState<string[]>([]);
  const shots0 = docs.flatMap((d) => ((d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : []) as string[]).map((u) => ({ u, t: d.title }))).slice(0, 12);
  useEffect(() => { let live = true; (async () => { if (Platform.OS === 'web') return; try { const FS: any = await import('expo-file-system/legacy'); const miss: string[] = []; for (const x of shots0) { if (x.u.indexOf('file:') !== 0) continue; try { const i = await FS.getInfoAsync(x.u); if (!i.exists) miss.push(x.u); } catch (e) { /* keep it */ } } if (live) setGone(miss); } catch (e) { /* keep all */ } })(); return () => { live = false; }; }, [docs.length]);
  const shots = pdfShots.length ? pdfShots.map((u, i) => ({ u, t: 'Page ' + (i + 1) })) : shots0.filter((x) => !gone.includes(x.u));

  const choose = async (u: string) => {
    light(); setUri(u); setOut(''); setMsg(''); setBoxes([]); setSel([]); setSize(null); setReading(true);
    try {
      const sz: { w: number; h: number } = await new Promise((res, rej) => Image.getSize(u, (w, h) => res({ w, h }), rej)); setSize(sz);
      const b = await scanBoxes(u, 'Latin');
      if (!b) setMsg('The words could not be read on this device.'); else if (!b.length) setMsg('No words were found in this picture.'); else { setBoxes(b); setSel(sensitiveBoxes(b)); }
    } catch (e) { setMsg('Could not open this picture.'); }
    setReading(false);
  };
  const toggle = (i: number) => { light(); setOut(''); setSel(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]); };
  const k = size ? Math.min(1, MAXPX / Math.max(size.w, size.h)) : 1; const sc = size ? cw / size.w : 1;
  const make = async () => {
    if (!size || web) return; if (!(await freeUse())) return; let made = ''; setBusy('Painting over…'); setMsg(''); setOut(''); setCapt(true); await new Promise((r) => setTimeout(r, 160));
    try { const VS = await import('react-native-view-shot'); const f = await VS.captureRef(ref.current, { format: 'jpg', quality: 0.92, result: 'tmpfile', width: Math.round(size.w * k), height: Math.round(size.h * k) });
      const FS = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + '-' + Date.now() + '.jpg'; await FS.deleteAsync(to, { idempotent: true }); await FS.copyAsync({ from: f, to }); made = to;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch (e) { freeBack(); setMsg('Could not make the picture. Please try again.'); }
    await holdAnim(); if (made) setOut(made); setCapt(false); setBusy('');
  };
  const sharePic = async () => { try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) { setMsg('Sharing is not available on this phone.'); return; } await SH.shareAsync(out, { mimeType: 'image/jpeg', dialogTitle: 'Document-my-life-export' }); } catch (e) { setMsg('Could not open sharing on this phone.'); } };
  const sharePdf = async () => { try { const r = await P.picturesToPdf([out], 'high'); const o = await P.savePdf(r.b64, r.pages); if (!(await P.sharePdf(o))) setMsg('Could not open sharing on this phone.'); } catch (e) { setMsg('Could not make the PDF.'); } };
  const choosePdf = async () => {
    light(); setMsg('');
    try {
      const got = await P.pickPdfs(false); if (!got[0]) return; const pr = await P.pdfProblem(got[0]); if (pr) { setMsg(pr); return; }
      setBusy('Opening the pages…'); const b64 = await P.readB64(got[0].uri); const { pagePictures } = await import('../lib/pdfOcr');
      setTx(null); setTxOut(null);
      let pics: string[] = [];
      try { pics = await pagePictures(b64, 12); }
      catch (e0: any) {
        const m0 = String((e0 && e0.message) || '');
        if (m0 === 'hastext' || m0 === 'notscan') {
          const r = await pdfHideWords(b64, null); const uniq = Array.from(new Set(r.tokens));
          if (uniq.length >= 3) { setPdfShots([]); setKept([]); setUri(''); setOut(''); setBoxes([]); setSel([]); setSize(null); const g = guess(uniq); setTx({ b64, name: got[0].name, words: uniq }); setTxSel(g); setTxAll(false); setBusy(''); return; }
        }
        throw e0;
      }
      setPdfShots(pics); setKept([]); setUri(''); setOut(''); setBoxes([]); setSel([]); setSize(null);
    } catch (e: any) { const m = String((e && e.message) || ''); setMsg(m === 'pages' ? 'This PDF has ' + ((e && e.n) || 'more than 12') + ' pages, and this tool takes up to 12. Use Extract pages in PDF Tools first.' : m === 'hastext' || m === 'notscan' ? 'No words could be read in this PDF. If it is a picture of a paper, take a photo of the page and choose the photo instead.' : 'Could not open this PDF.'); }
    setBusy('');
  };
  const keepPage = () => { if (!out) return; light(); setKept([...kept, out]); setOut(''); setUri(''); setBoxes([]); setSel([]); setSize(null); setMsg(''); };
  const shareKept = async () => { try { const r = await P.picturesToPdf(kept, 'high'); const o = await P.savePdf(r.b64, r.pages); if (!(await P.sharePdf(o))) setMsg('Could not open sharing on this phone.'); } catch (e) { setMsg('Could not make the PDF.'); } };

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Hide sensitive info" sub="Paint over private words before you share" onBack={onClose} still>
        {web ? <Notice title="Hide sensitive info is not available" text="This device cannot read the words in a picture." /> : null}
        <Step n={1} title="Choose a picture">
          {shots.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {shots.map((s, i) => (
                <Pressable key={s.u + i} onPress={() => choose(s.u)} disabled={web || !!busy} accessibilityLabel={'Choose ' + s.t}>
                  <View style={{ width: 70 }}>
                    <SafeImage source={{ uri: s.u }} style={{ width: 70, height: 92, borderRadius: 12, borderWidth: 2, borderColor: s.u === uri ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.1)' }} resizeMode="cover" />
                    <Text numberOfLines={1} style={{ color: dim, fontSize: 10.5, marginTop: 4 }}>{s.t}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18 }}>No pictures saved with your papers yet.</Text>}
          <Pressable onPress={async () => { light(); try { const g = await pickPages(); if (g[0]) choose(g[0]); } catch (e) { setMsg('Could not open the pictures.'); } }} disabled={web || !!busy} accessibilityLabel="Choose another picture" style={{ marginTop: 14, opacity: web ? 0.5 : 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.55)', backgroundColor: 'rgba(142,168,255,.08)' }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="photo" c="#fff" size={21} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Choose another picture</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>From your phone's pictures</Text></View>
            </View>
          </Pressable>
          <Pressable onPress={choosePdf} disabled={web || !!busy} accessibilityLabel="Choose a PDF" style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.55)', backgroundColor: 'rgba(142,168,255,.08)' }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="permit" c="#fff" size={21} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{pdfShots.length || tx ? 'Choose another PDF' : 'Choose a PDF'}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{pdfShots.length ? pdfShots.length + ' pages. Paint each page, then make one PDF.' : 'Up to 12 pages, one picture on each page'}</Text></View>
            </View>
          </Pressable>
        </Step>
        {busy ? <PlainWork label={busy} /> : null}
        {reading ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingHorizontal: 4 }}><ActivityIndicator color="#8fe9e2" /><Text style={{ color: dim, fontSize: 13 }}>Reading the words on this picture…</Text></View> : null}
        {msg && !out ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
        {size && boxes.length ? (
          <>
            <Step n={2} title="Tap the words to hide">
              <View ref={ref} collapsable={false} style={{ width: cw, height: size.h * sc, alignSelf: 'center', overflow: 'hidden', backgroundColor: '#fff' }}>
                <SafeImage source={{ uri }} style={{ width: cw, height: size.h * sc }} resizeMode="stretch" />
                {boxes.map((b, i) => { const on = sel.includes(i); return (
                  <Pressable key={i} onPress={() => toggle(i)} accessibilityLabel={(on ? 'Hidden: ' : 'Visible: ') + b.text} style={{ position: 'absolute', left: b.left * sc - 2, top: b.top * sc - 2, width: b.width * sc + 4, height: b.height * sc + 4, borderWidth: on || capt ? 0 : 1, borderColor: 'rgba(255,214,102,.9)', backgroundColor: on ? '#000' : capt ? 'transparent' : 'rgba(255,214,102,.12)' }} />
                ); })}
              </View>
              <Text style={{ color: dim, fontSize: 12, marginTop: 10, lineHeight: 17 }}>Black = will be hidden. Yellow outline = will stay. Numbers, e-mail addresses and links are chosen for you. Check every word, because the reader can miss some.</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Btn label="Hide all numbers" primary={false} onPress={() => { light(); setOut(''); setSel(sensitiveBoxes(boxes)); }} /></View>
                <View style={{ flex: 1 }}><Btn label="Show all" primary={false} onPress={() => { light(); setOut(''); setSel([]); }} /></View>
              </View>
            </Step>
            <Step n={3} title="Make it">
              <Detected text={boxes.map((b) => b.text).join(' ')} label="BEFORE · WORDS FOUND IN THE PICTURE" />
              <Detected text={boxes.map((b, i) => (sel.includes(i) ? '█'.repeat(Math.min(8, Math.max(3, b.text.length))) : b.text)).join(' ')} label="AFTER · WHAT STAYS VISIBLE" />
              <Text style={{ color: dim, fontSize: 12.5 }}>{sel.length} {sel.length === 1 ? 'word' : 'words'} will be hidden.</Text>
              <Btn label="Paint over and save" disabled={web || !!busy || (!sel.length && !pdfShots.length)} onPress={make} />
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The black paint becomes part of the new picture, so it cannot be taken off. Your original is not changed.</Text>
            </Step>
          </>
        ) : null}
        {tx ? (
          <>
            <Step n={2} title="Tap the words to hide">
              <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginBottom: 10 }}>{tx.name} is made of text. The words you choose are taken out of the PDF itself, so nobody can select or copy them. The spot is left blank. Numbers, e-mail addresses and links are chosen for you. Check every word.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {(txAll ? tx.words : tx.words.filter((w) => txSel.includes(w) || guess(tx.words).includes(w))).slice(0, 400).map((w) => { const on = txSel.includes(w); return (
                  <Pressable key={w} onPress={() => { light(); setTxOut(null); setTxSel(on ? txSel.filter((x) => x !== w) : [...txSel, w]); }} accessibilityLabel={(on ? 'Hidden: ' : 'Visible: ') + w}>
                    <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: on ? '#ff8aa0' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(255,138,160,.22)' : 'rgba(255,255,255,.06)' }}>
                      <Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{w}</Text>
                    </View>
                  </Pressable>); })}
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Btn label={txAll ? 'Show private ones only' : 'Show all words'} primary={false} onPress={() => { light(); setTxAll(!txAll); }} /></View>
                <View style={{ flex: 1 }}><Btn label="Hide all numbers" primary={false} onPress={() => { light(); setTxOut(null); setTxSel(guess(tx.words)); }} /></View>
              </View>
            </Step>
            <Step n={3} title="Make it">
              <Text style={{ color: dim, fontSize: 12.5 }}>{txSel.length} {txSel.length === 1 ? 'word' : 'words'} will be hidden.</Text>
              <Btn label="Hide and save the PDF" disabled={web || !!busy || !txSel.length} onPress={async () => {
                let tmade: any = null; let thid = 0; setBusy('Taking the words out…'); setMsg(''); setTxOut(null);
                try { const r = await pdfHideWords(tx.b64, txSel); if (!r.b64) setMsg('Those words were not found on the pages.'); else { const doc = await (await import('pdf-lib')).PDFDocument.load(r.b64); const o = await P.savePdf(r.b64, doc.getPageCount(), '-hidden'); tmade = o; thid = r.hidden; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); } } catch (e) { setMsg('Could not make the PDF. Please try again.'); }
                await holdAnim(); if (tmade) { setTxOut(tmade); setTxN(thid); } setBusy(''); }} />
              {msg && !txOut ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Only words that are text can be taken out. A picture inside the PDF stays as it is. Your original is not changed.</Text>
            </Step>
            {txOut ? (
              <View style={{ ...card, borderColor: '#5ee7b5' }}>
                <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
                <Text style={{ color: W, fontSize: 14.5, fontWeight: '800', marginTop: 6 }}>The words are taken out of the PDF</Text>
                <Text style={{ color: dim, fontSize: 12, marginTop: 4, lineHeight: 17 }}>Open the PDF once more and look before you share.</Text>
                <Btn label="Share the PDF" onPress={async () => { if (!(await P.sharePdf(txOut))) setMsg('Could not open sharing on this phone.'); }} />
              </View>
            ) : null}
          </>
        ) : null}
        {out ? (
          <View style={{ ...card, borderColor: '#5ee7b5' }}>
            <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
            <SafeImage source={{ uri: out }} style={{ width: cw, height: size ? size.h * sc : 200, marginTop: 10, borderRadius: 10, alignSelf: 'center' }} resizeMode="stretch" />
            <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>Look at it once more before you share.</Text>
            {pdfShots.length ? <Btn label="Add this page to my PDF" onPress={keepPage} /> : null}
            <Btn label="Share as a picture" primary={!pdfShots.length} onPress={sharePic} />
            <Btn label="Share as a PDF" primary={false} onPress={sharePdf} />
            {msg ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
          </View>
        ) : null}
        {kept.length ? (
          <View style={{ ...card, borderColor: '#8ea8ff' }}>
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>MY PDF</Text>
            <Text style={{ color: W, fontSize: 14.5, fontWeight: '800', marginTop: 6 }}>{kept.length + (kept.length === 1 ? ' page is ready' : ' pages are ready') + (pdfShots.length ? ' of ' + pdfShots.length : '')}</Text>
            <Text style={{ color: dim, fontSize: 12, marginTop: 4, lineHeight: 17 }}>Pages you did not paint over are not in this PDF. Choose the next page above and paint it, or make the PDF now.</Text>
            <Btn label={'Share the PDF (' + kept.length + (kept.length === 1 ? ' page)' : ' pages)')} onPress={shareKept} />
            {msg && !out ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
          </View>
        ) : null}
      </RecordPage>
    </Modal>
  );
}
