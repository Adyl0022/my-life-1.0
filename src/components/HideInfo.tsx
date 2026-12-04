import React, { useRef, useState } from 'react';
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
  const [capt, setCapt] = useState(false); const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [out, setOut] = useState(''); const ref = useRef<any>(null);
  const web = Platform.OS === 'web';
  const shots = docs.flatMap((d) => ((d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : []) as string[]).map((u) => ({ u, t: d.title }))).slice(0, 12);

  const choose = async (u: string) => {
    light(); setUri(u); setOut(''); setMsg(''); setBoxes([]); setSel([]); setSize(null); setBusy('Reading the words…');
    try {
      const sz: { w: number; h: number } = await new Promise((res, rej) => Image.getSize(u, (w, h) => res({ w, h }), rej)); setSize(sz);
      const b = await scanBoxes(u, 'Latin');
      if (!b) setMsg('The words could not be read on this device.'); else if (!b.length) setMsg('No words were found in this picture.'); else { setBoxes(b); setSel(sensitiveBoxes(b)); }
    } catch (e) { setMsg('Could not open this picture.'); }
    setBusy('');
  };
  const toggle = (i: number) => { light(); setOut(''); setSel(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]); };
  const k = size ? Math.min(1, MAXPX / Math.max(size.w, size.h)) : 1; const sc = size ? cw / size.w : 1;
  const make = async () => {
    if (!size || web) return; setBusy('Painting over…'); setMsg(''); setOut(''); setCapt(true); await new Promise((r) => setTimeout(r, 160));
    try { const VS = await import('react-native-view-shot'); const f = await VS.captureRef(ref.current, { format: 'jpg', quality: 0.92, result: 'tmpfile', width: Math.round(size.w * k), height: Math.round(size.h * k) });
      const FS = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + '.jpg'; await FS.deleteAsync(to, { idempotent: true }); await FS.copyAsync({ from: f, to }); setOut(to);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch (e) { setMsg('Could not make the picture. Please try again.'); }
    setCapt(false); setBusy('');
  };
  const sharePic = async () => { try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) { setMsg('Sharing is not available on this phone.'); return; } await SH.shareAsync(out, { mimeType: 'image/jpeg', dialogTitle: 'Document-my-life-export' }); } catch (e) { setMsg('Could not open sharing on this phone.'); } };
  const sharePdf = async () => { try { const r = await P.picturesToPdf([out], 'high'); const o = await P.savePdf(r.b64, r.pages); if (!(await P.sharePdf(o))) setMsg('Could not open sharing on this phone.'); } catch (e) { setMsg('Could not make the PDF.'); } };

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
        </Step>
        {busy ? <View style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" /><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{busy}</Text></View> : null}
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
              <Text style={{ color: dim, fontSize: 12.5 }}>{sel.length} {sel.length === 1 ? 'word' : 'words'} will be hidden.</Text>
              <Btn label="Paint over and save" disabled={web || !!busy || !sel.length} onPress={make} />
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>The black paint becomes part of the new picture, so it cannot be taken off. Your original is not changed.</Text>
            </Step>
          </>
        ) : null}
        {out ? (
          <View style={{ ...card, borderColor: '#5ee7b5' }}>
            <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
            <SafeImage source={{ uri: out }} style={{ width: cw, height: size ? size.h * sc : 200, marginTop: 10, borderRadius: 10, alignSelf: 'center' }} resizeMode="stretch" />
            <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>Look at it once more before you share.</Text>
            <Btn label="Share as a picture" onPress={sharePic} />
            <Btn label="Share as a PDF" primary={false} onPress={sharePdf} />
            {msg ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
          </View>
        ) : null}
      </RecordPage>
    </Modal>
  );
}
