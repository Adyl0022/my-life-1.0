import React, { useState } from 'react';
import { View, Modal, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { Lab } from './ColUi';
import { KbScroll } from './KbScroll';
import { EqPills } from './TabSlide';
import { confirmDelete } from '../lib/dialog';
import { pickPages } from '../lib/photo';
import { pickPdfs, pdfProblem, readB64, mergeB64, extractB64, tidyB64, pageCountB64, parseRanges, picturesToPdf, savePdf, sharePdf, wordsToPdf, sizeText, QUALITY, type PdfPick, type PdfOut, type Q } from '../lib/pdfTools';
import type { Doc } from '../lib/documents';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const box = { marginTop: 10, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const TABS = ['Merge', 'Split', 'Compress', 'Convert'];

function Btn({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  const t = <Text style={{ color: W, fontSize: primary ? 16 : 14, fontWeight: '800' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: primary ? 14 : 10, opacity: disabled ? 0.5 : 1 }}>
      {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>{t}</LinearGradient>
        : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}>{t}</View>}
    </Pressable>
  );
}
const Note = ({ t, warn }: { t: string; warn?: boolean }) => <Text style={{ color: warn ? '#ffd593' : dim, fontSize: warn ? 12.5 : 11.5, fontWeight: warn ? '700' : '400', marginTop: 10, lineHeight: warn ? 18 : 16 }}>{t}</Text>;

/** AI Studio, part 4: merge, split, compress and convert PDFs on the phone. */
export function PdfToolsSheet({ docs, otx, onClose }: { docs: Doc[]; otx: Record<string, string>; onClose: () => void }) {
  const [tab, setTab] = useState(0); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [out, setOut] = useState<null | (PdfOut & { before?: number })>(null);
  const [files, setFiles] = useState<PdfPick[]>([]); const [one, setOne] = useState<PdfPick | null>(null); const [n, setN] = useState(0); const [rng, setRng] = useState(''); const [rngErr, setRngErr] = useState('');
  const [pics, setPics] = useState<string[]>([]); const [q, setQ] = useState<Q>('medium'); const [conv, setConv] = useState<'pics' | 'words'>('pics'); const [wd, setWd] = useState(0);
  const web = Platform.OS === 'web';
  const reset = () => { setMsg(''); setOut(null); };
  const withDocs = docs.filter((d) => otx && otx[String(d.id)]);

  const run = async (label: string, f: () => Promise<PdfOut & { before?: number }>) => {
    setBusy(label); setMsg(''); setOut(null);
    try { setOut(await f()); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }
    catch (e: any) { setMsg(e && e.message === 'pages' ? 'The result would have too many pages.' : e && e.message === 'web' ? 'Making PDFs works in the Android app.' : 'Could not make the PDF. Please try again.'); }
    setBusy('');
  };
  const addPdfs = async (multi: boolean) => {
    reset(); let got: PdfPick[] = []; try { got = await pickPdfs(multi); } catch (e) { setMsg('Could not open the file picker.'); return; }
    const ok: PdfPick[] = []; for (const p of got) { const pr = await pdfProblem(p); if (pr) setMsg(pr); else ok.push(p); }
    return ok;
  };
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= files.length) return; const a = [...files]; [a[i], a[j]] = [a[j], a[i]]; setFiles(a); };

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#1b0f26' }}>
        <LinearGradient colors={['#1b0f26', '#2c1340', '#10244a']} locations={[0, 0.48, 1]} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <KbScroll contentContainerStyle={{ padding: 20, paddingTop: 52, paddingBottom: 60 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></View></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>PDF Tools</Text><Text style={{ color: dim, fontSize: 12 }}>Made on this phone, nothing is uploaded</Text></View>
          </View>
          <View style={{ marginTop: 16 }}><EqPills tabs={TABS} index={tab} onChange={(i: number) => { setTab(i); reset(); }} colors={['#8ea8ff', '#b794ff']} fontSize={12.5} /></View>
          {web ? <Note warn t="PDF tools work in the Android app." /> : null}

          {tab === 0 ? (
            <>
              <Lab t="PUT PDF FILES TOGETHER" />
              {files.map((f, i) => (
                <View key={f.uri + i} style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{i + 1}. {f.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{sizeText(f.size)}</Text></View>
                  <Pressable onPress={() => { light(); move(i, -1); }} accessibilityLabel="Move up"><Text style={{ color: i ? W : dim, fontSize: 20, paddingHorizontal: 6 }}>↑</Text></Pressable>
                  <Pressable onPress={() => { light(); move(i, 1); }} accessibilityLabel="Move down"><Text style={{ color: i < files.length - 1 ? W : dim, fontSize: 20, paddingHorizontal: 6 }}>↓</Text></Pressable>
                  <Pressable onPress={() => confirmDelete('this file', () => { setFiles(files.filter((_, j) => j !== i)); reset(); }, { title: 'Remove this file?', yes: 'Remove' })} accessibilityLabel={'Remove ' + f.name}><Text style={{ color: '#ff9aa9', fontSize: 20, paddingHorizontal: 6 }}>×</Text></Pressable>
                </View>
              ))}
              <Btn label={files.length ? 'Add more PDF files' : 'Choose PDF files'} primary={false} disabled={web || !!busy} onPress={async () => { const ok = await addPdfs(true); if (ok && ok.length) setFiles([...files, ...ok]); }} />
              <Btn label="Merge into one PDF" disabled={web || files.length < 2 || !!busy} onPress={() => run('Merging…', async () => { const list: string[] = []; for (const f of files) list.push(await readB64(f.uri)); const r = await mergeB64(list); return savePdf(r.b64, r.pages); })} />
              {files.length === 1 ? <Note t="Choose at least two files." /> : null}
              <Note t="The files are joined in the order shown. Use the arrows to change the order." />
            </>
          ) : null}

          {tab === 1 ? (
            <>
              <Lab t="KEEP ONLY SOME PAGES" />
              {one ? <View style={box}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{one.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{n} {n === 1 ? 'page' : 'pages'} · {sizeText(one.size)}</Text></View> : null}
              <Btn label={one ? 'Choose another PDF' : 'Choose a PDF'} primary={false} disabled={web || !!busy} onPress={async () => { const ok = await addPdfs(false); if (ok && ok[0]) { setOne(ok[0]); try { setN(await pageCountB64(await readB64(ok[0].uri))); } catch (e) { setN(0); } setRng(''); setRngErr(''); } }} />
              {one && n ? (
                <>
                  <Lab t="PAGES TO KEEP" />
                  <Inp value={rng} onChangeText={(v: string) => { setRng(v); setRngErr(''); reset(); }} placeholder="e.g. 1-3, 5" />
                  {rngErr ? <Note warn t={rngErr} /> : null}
                  <Btn label="Make a new PDF" disabled={web || !!busy} onPress={() => { const r = parseRanges(rng, n); if (typeof r === 'string') { setRngErr(r); return; } run('Making the PDF…', async () => { const e = await extractB64(await readB64(one.uri), r); return savePdf(e.b64, e.pages); }); }} />
                </>
              ) : null}
              <Note t="The new PDF holds only the pages you list, in the order they are in the original. The original is not changed." />
            </>
          ) : null}

          {tab === 2 ? (
            <>
              <Lab t="MAKE A SMALLER FILE" />
              <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>From pictures (works best)</Text>
              <Note t="Turn scans or photos into a smaller PDF. Pick how sharp it should stay." />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {QUALITY.map((x) => (<Pressable key={x.k} onPress={() => { light(); setQ(x.k); }} accessibilityLabel={x.name}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: q === x.k ? '#8ea8ff' : 'rgba(255,255,255,.14)', backgroundColor: q === x.k ? 'rgba(142,168,255,.35)' : 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{x.name}</Text></View></Pressable>))}
              </View>
              <Btn label={pics.length ? 'Choose other pictures (' + pics.length + ' now)' : 'Choose pictures'} primary={false} disabled={web || !!busy} onPress={async () => { reset(); try { setPics(await pickPages()); } catch (e) { setMsg('Could not open the pictures.'); } }} />
              <Btn label="Make a smaller PDF" disabled={web || !pics.length || !!busy} onPress={() => run('Shrinking…', async () => { const FS = await import('expo-file-system/legacy'); let before = 0; for (const p of pics) { const i: any = await FS.getInfoAsync(p); before += Number(i && i.size) || 0; } const r = await picturesToPdf(pics, q); const o = await savePdf(r.b64, r.pages); return { ...o, before }; })} />
              <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 22 }} />
              <Text style={{ color: W, fontSize: 14.5, fontWeight: '800', marginTop: 18 }}>From a PDF (limited)</Text>
              <Note t="This saves the PDF again in a tidier way and removes its author and title. Pictures inside it are not shrunk, so a scanned PDF may stay about the same size." />
              <Btn label="Choose a PDF and tidy it" primary={false} disabled={web || !!busy} onPress={async () => { const ok = await addPdfs(false); if (ok && ok[0]) { const f = ok[0]; run('Working…', async () => { const r = await tidyB64(await readB64(f.uri)); const o = await savePdf(r.b64, r.pages); return { ...o, before: f.size }; }); } }} />
            </>
          ) : null}

          {tab === 3 ? (
            <>
              <Lab t="MAKE A PDF FROM" />
              <EqPills tabs={['Pictures', 'Saved words']} index={conv === 'pics' ? 0 : 1} onChange={(i: number) => { setConv(i ? 'words' : 'pics'); reset(); }} colors={['#7df0c6', '#8ea8ff']} fontSize={12.5} />
              {conv === 'pics' ? (
                <>
                  <Btn label={pics.length ? 'Choose other pictures (' + pics.length + ' now)' : 'Choose pictures'} primary={false} disabled={web || !!busy} onPress={async () => { reset(); try { setPics(await pickPages()); } catch (e) { setMsg('Could not open the pictures.'); } }} />
                  <Btn label="Make a PDF" disabled={web || !pics.length || !!busy} onPress={() => run('Making the PDF…', async () => { const r = await picturesToPdf(pics, 'high'); return savePdf(r.b64, r.pages); })} />
                  <Note t="Each picture becomes one page, in the order you chose." />
                </>
              ) : withDocs.length ? (
                <>
                  <Lab t="CHOOSE A PAPER" />
                  {withDocs.map((d) => (<Pressable key={d.id} onPress={() => { light(); setWd(d.id); reset(); }} accessibilityLabel={d.title}><View style={{ ...box, marginTop: 8, borderColor: wd === d.id ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: wd === d.id ? 'rgba(142,168,255,.2)' : 'rgba(255,255,255,.06)' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{d.title}</Text></View></Pressable>))}
                  <Btn label="Make a PDF of the words" disabled={web || !wd || !!busy} onPress={() => run('Making the PDF…', async () => { const d = docs.find((x) => x.id === wd)!; return wordsToPdf(d.title, otx[String(d.id)] || ''); })} />
                </>
              ) : <Note warn t="No words are saved yet. Scan a paper in AI Studio first." />}
              <Note t="Turning a PDF into Word, Excel or pictures needs a PDF reader that is not on this phone yet, so it is not offered." />
            </>
          ) : null}

          {busy ? <View style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" /><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{busy}</Text></View> : null}
          {msg ? <Note warn t={msg} /> : null}
          {out ? (
            <View style={{ ...box, borderColor: '#5ee7b5' }}>
              <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{out.pages} {out.pages === 1 ? 'page' : 'pages'} · {sizeText(out.bytes)}</Text>
              {out.before ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4 }}>{out.bytes < out.before ? 'Before ' + sizeText(out.before) + ', now ' + Math.round((1 - out.bytes / out.before) * 100) + '% smaller.' : 'Before ' + sizeText(out.before) + '. It did not get smaller. Try the pictures way or a smaller quality.'}</Text> : null}
              <Btn label="Share the PDF" onPress={async () => { light(); if (!(await sharePdf(out))) setMsg('Could not open sharing on this phone.'); }} />
              <Note t="The file is named Document-my-life-export and kept only in this phone's temporary space until you share or save it." />
            </View>
          ) : null}
        </KbScroll>
      </View>
    </Modal>
  );
}
