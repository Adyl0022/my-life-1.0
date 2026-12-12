// AI Studio > CREATE > ID copy. Front and back of an IC or card on one A4 page with a "for this use only" band. Nothing is saved or sent.
import { freeUse, freeBack } from '../lib/freeUse';
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, Platform, Image } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { EqPills } from './TabSlide';
import { Toggle } from './Toggle';
import { confirmDelete } from '../lib/dialog';
import { Act, box, AgainBtn } from './PaySlipUi';
import { useStored } from '../lib/store';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { makePdf, pageOne, previewPage, shareUri, keepInFiles, imageOk } from '../lib/bizDocOut';
import { ID_KINDS, DEFAULT_MARK, MARK_COLORS, MARK_PLACES, MARK_STRENGTH, BAND_ANGLE, kindOfId, idSlots, idIssues, renderIdCopy, idFileName, bandGeo, PAGE, type Mark, type Slot } from '../lib/idCopy';
import { startRect, rectPx, rectAspect, type Rect } from '../lib/cropFree';
import { CropScreen, type CropPic } from './CropScreen';
import { turnPic } from '../lib/cropTurn';
import { autoTrim } from '../lib/edgeTrim';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
type Pic = CropPic;

/** One side of the card as it will be used: the cut part, with buttons to choose, take or crop again. */
function Side({ label, pic, onPick, onCrop, onScan }: { label: string; pic: Pic | null; onPick: (cam: boolean) => void; onCrop: () => void; onScan: (() => void) | null }) {
  const a = pic ? rectAspect(pic.r, pic.w, pic.h) : 1.586; let FW = 250, FH = Math.round(FW / a); if (FH > 220) { FH = 220; FW = Math.round(FH * a); }
  const sc = pic ? FW / (pic.r.w * pic.w) : 1;
  return (
    <View style={{ ...box, padding: 14, alignItems: 'center', marginTop: 12 }}>
      <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', alignSelf: 'flex-start', marginBottom: 10 }}>{label}</Text>
      <View style={{ width: pic ? FW : 250, height: pic ? FH : 120, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.1)', borderRadius: 6, alignItems: 'center', justifyContent: 'center' }}>
        {pic ? <Image source={{ uri: pic.uri }} style={{ position: 'absolute', width: pic.w * sc, height: pic.h * sc, left: -pic.r.x * pic.w * sc, top: -pic.r.y * pic.h * sc }} /> : <Text style={{ color: dim, fontSize: 12.5, textAlign: 'center', paddingHorizontal: 16 }}>No photo yet</Text>}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12, width: '100%' }}><Act label={pic ? 'Choose another' : 'Choose a photo'} primary onPress={() => onPick(false)} busy={false} /><Act label="Take a photo" onPress={() => onPick(true)} busy={false} /></View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, width: '100%' }}>{onScan ? <Act label="Auto scanner" onPress={onScan} busy={false} /> : null}{pic ? <Act label="Crop again" onPress={onCrop} busy={false} /> : null}</View>
    </View>
  );
}

/** One picture at a time through the phone's page maker. Two at once can make both fail, so the next waits for the one before. */
let chain: Promise<unknown> = Promise.resolve();
const inLine = <T,>(f: () => Promise<T>): Promise<T> => { const r = chain.then(f, f); chain = r.catch(() => {}); return r; };

/** Backup preview, drawn right here in the app (no page maker needed): the same places and the same band as the real page, a little simpler. */
function QuickPage({ slots, pics, mark }: { slots: Slot[]; pics: (Pic | null)[]; mark: Mark }) {
  const [wpx, setWpx] = useState(0); const k = wpx / PAGE.w;
  return (
    <View onLayout={(e) => setWpx(Math.round(e.nativeEvent.layout.width))} style={{ width: '100%', aspectRatio: PAGE.w / PAGE.h, backgroundColor: '#fff', overflow: 'hidden' }}>
      {wpx > 0 ? slots.map((s, i) => {
        const p = pics[i]; if (!p) return null; const g = bandGeo(mark, s); const sw = s.w * k; const sc = sw / (p.r.w * p.w);
        const band = g ? (
          <View style={{ position: 'absolute', left: g.left * k, top: g.top * k, width: g.len * k, height: g.bh * k, transform: [{ rotate: BAND_ANGLE + 'deg' }], borderTopWidth: Math.max(1, 0.35 * k), borderBottomWidth: Math.max(1, 0.35 * k), borderColor: g.col, backgroundColor: 'rgba(255,255,255,.35)', opacity: g.op, alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} style={{ color: g.col, fontSize: g.fs * k, fontWeight: '700', letterSpacing: 0.25 * k }}>{g.text}</Text>
          </View>
        ) : null;
        return (
          <View key={i} style={{ position: 'absolute', left: s.x * k, top: s.y * k, width: sw, height: s.h * k }}>
            <View style={{ width: '100%', height: '100%', overflow: 'hidden' }}><Image source={{ uri: p.uri }} style={{ position: 'absolute', width: p.w * sc, height: p.h * sc, left: -p.r.x * p.w * sc, top: -p.r.y * p.h * sc }} /></View>
            {g && g.low ? <View style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'hidden' }}>{band}</View> : band}
          </View>
        );
      }) : null}
    </View>
  );
}

export function IdCopySheet({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState('ic'); const [sides, setSides] = useState(2); const [big, setBig] = useState(false);
  const [pics, setPics] = useState<(Pic | null)[]>([null, null]); const [cropping, setCropping] = useState(-1);
  const [mark, setMark] = useState<Mark>(DEFAULT_MARK); const [busy, setBusy] = useState(false); const [bad, setBad] = useState(''); const [note, setNote] = useState(''); const [shot, setShot] = useState('');
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const K = kindOfId(kind); const n = K.sides === 1 ? 1 : sides; const slots = idSlots(kind, pics.slice(0, n).map((p) => (p ? rectAspect(p.r, p.w, p.h) : 0)), big); const issues = idIssues(mark);
  const have = pics.slice(0, n).every((p) => !!p); const putM = (x: Partial<Mark>) => { setMark({ ...mark, ...x }); setShot(''); setNote(''); };
  const pick = async (i: number, cam: boolean) => {
    setBad(''); setNote('');
    try {
      const IP = await import('expo-image-picker');
      if (cam) { const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) { setBad('The camera is not allowed. Choose a photo from the gallery instead.'); return; } }
      const r = cam ? await IP.launchCameraAsync({ allowsEditing: false, quality: 1 }) : await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
      if (r.canceled || !r.assets || !r.assets[0]) return; const a: any = r.assets[0];
      if (!a.width || !a.height) { setBad('This picture could not be read. Try another one.'); return; }
      const w = Number(a.width), h = Number(a.height); const found = await autoTrim(String(a.uri), w, h); const p = pics.slice(); p[i] = { uri: String(a.uri), w, h, r: found || startRect(w, h, K.aspect) }; setPics(p); setShot(''); setCropping(i);
    } catch (e) { setBad('Could not open the photo. Please try again.'); }
  };
  // The phone's automatic scanner finds the card, straightens it and crops it. The result is used whole, and can still be cut again.
  const scan = async (i: number) => {
    setBad(''); setNote('');
    try {
      const ph = await import('../lib/photo'); const uri = await ph.autoScan(false); if (!uri) return; const sz = await ph.picSize(uri); if (!sz) { setBad('This picture could not be read. Try another one.'); return; }
      const p = pics.slice(); p[i] = { uri, w: sz.w, h: sz.h, r: { x: 0, y: 0, w: 1, h: 1 } }; setPics(p); setShot('');
    } catch (e: any) { setBad(e && e.message === 'camera' ? 'The camera is not allowed. Choose a photo from the gallery instead.' : 'Could not open the scanner. Please try again.'); }
  };
  const cut = async (i: number): Promise<string> => {
    const p = pics[i]; if (!p) return ''; const M = await import('expo-image-manipulator'); const c = rectPx(p.r, p.w, p.h);
    const ctx = M.ImageManipulator.manipulate(p.uri).crop({ originX: c.x, originY: c.y, width: c.w, height: c.h }).resize({ width: Math.min(1600, c.w) });
    const out: any = await (await ctx.renderAsync()).saveAsync({ format: M.SaveFormat.JPEG, compress: 0.9, base64: true }); return out && out.base64 ? 'data:image/jpeg;base64,' + out.base64 : '';
  };
  const htmlIt = async () => { const imgs: string[] = []; for (let i = 0; i < n; i++) { const s = await cut(i); if (!s) throw new Error('cut'); imgs.push(s); } return renderIdCopy(imgs, slots, mark); };
  const makeIt = (name: string) => inLine(async () => makePdf(await htmlIt(), { width: 595, height: 842 }, name));
  // The page is shown by itself as soon as every side has a photo, and it is made again when anything changes. There is no button to press for it.
  const tok = useRef(0); const [making, setMaking] = useState(false); const [failed, setFailed] = useState(false); const [tries, setTries] = useState(0);
  const sig = JSON.stringify([kind, n, big, mark, tries, pics.slice(0, n).map((p) => (p ? [p.uri, p.r] : null))]);
  useEffect(() => {
    const id = ++tok.current; let dead = false; setShot(''); setFailed(false);
    if (web || !have || issues.length || !imageOk()) { setMaking(false); return () => { dead = true; }; }
    setMaking(true);
    (async () => {
      await new Promise((r) => setTimeout(r, 500)); if (dead || id !== tok.current) return;
      let uri = '';
      // Two tries, one after the other, before the backup picture is shown.
      for (let a = 0; a < 2 && !uri; a++) {
        try { const r = await inLine(async () => (dead || id !== tok.current ? null : previewPage(await htmlIt(), { width: 595, height: 842 }, 'idcopy-preview', 900))); if (!r) return; uri = r.uri; } catch (e) { if (dead || id !== tok.current) return; await new Promise((x) => setTimeout(x, 400)); }
      }
      if (dead || id !== tok.current) return;
      if (uri) setShot(uri); else setFailed(true);
      setMaking(false);
    })();
    return () => { dead = true; };
  }, [sig]);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app.'); return; }
    if (!have || issues.length) return; if (!(await freeUse())) return; setBusy(true);
    try {
      const name = idFileName('.pdf'); const pdf = await makeIt(name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad('Pictures need a newer build of the app. Please share the PDF.');
      else { const r = await pageOne(pdf, 1600, idFileName('.png')); if (!(await shareUri(r.uri, 'image/png', idFileName('.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { freeBack(); setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const reset = () => confirmDelete('', () => { setPics([null, null]); setMark(DEFAULT_MARK); setShot(''); setNote(''); setBad(''); setKind('ic'); setSides(2); setBig(false); }, { title: 'Start again?', message: 'The photos are removed from this screen. Your gallery is not changed.', yes: 'Clear' });
  const dirty = pics.some((p) => !!p) || JSON.stringify(mark) !== JSON.stringify(DEFAULT_MARK);
  const labels = K.sides === 2 ? ['Front', 'Back'] : [K.k === 'passport' ? 'Photo page' : 'Paper'];
  return (
    <>
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="ID copy" sub="Front and back on one page" onBack={onClose} still>
        <ToolGuide what="Puts the front and back of your IC, licence or card on one A4 page, front on top and back below, with a band across each one saying what the copy is for. Good for banks, forms and landlords." steps={['Choose what you are copying.', 'For each side, choose a photo, take one with the camera, or tap Auto scanner. With your own photo, drag the corners of the crop box until only your card is inside.', 'Type the words for the band, for example FOR BANK ABC ONLY, and pick where it goes.', 'The page appears by itself once every side has a photo. Check it, then share the PDF or save it in Files.']} note="The photos stay on this phone. Nothing is saved unless you choose Save in Files. Take the photo flat, in good light, with all four corners showing." />
        <Lab t="WHAT ARE YOU COPYING?" />
        <View style={{ gap: 8 }}>{ID_KINDS.map((x) => (<Pressable key={x.k} onPress={() => { hap(); setKind(x.k); setShot(''); setNote(''); setPics([null, null]); }} accessibilityLabel={x.n} style={{ ...box, padding: 12, flexDirection: 'row', alignItems: 'center', borderColor: kind === x.k ? '#8fe9e2' : (box as any).borderColor }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700', width: 92 }}>{x.n}</Text><Text style={{ color: dim, fontSize: 12, flex: 1 }}>{x.sub}</Text></Pressable>))}</View>
        {K.sides === 2 ? (<><Lab t="SIDES" /><EqPills tabs={['Front and back', 'Front only']} index={n === 2 ? 0 : 1} onChange={(i) => { hap(); setSides(i === 0 ? 2 : 1); setShot(''); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></>) : null}
        {labels.slice(0, n).map((l, i) => (<Side key={kind + i} label={l} pic={pics[i]} onPick={(cam) => pick(i, cam)} onCrop={() => setCropping(i)} onScan={Platform.OS === 'android' ? () => scan(i) : null} />))}
        <Lab t="SIZE ON THE PAGE" />
        <EqPills tabs={['Real size', 'Bigger']} index={big ? 1 : 0} onChange={(i) => { hap(); setBig(i === 1); setShot(''); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Real size is the same size as the card. Print at 100% (actual size), not "fit to page".</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700' }}>Band across each picture</Text><Toggle on={mark.on} onPress={() => { hap(); putM({ on: !mark.on }); }} label="Band across each picture" /></View>
        {mark.on ? (<>
          <Lab t="WORDS ON THE BAND" /><Inp value={mark.text} onChangeText={(v: string) => putM({ text: v })} placeholder="FOR PRIVATE USE ONLY" autoCapitalize="characters" accessibilityLabel="Words on the band" />
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Say who it is for and why, for example FOR BANK ABC ONLY 11 DEC 2026. A copy with a clear purpose is harder to misuse.</Text>
          <Lab t="WHERE" /><EqPills tabs={MARK_PLACES.map((x) => x.n)} index={Math.max(0, MARK_PLACES.findIndex((x) => x.k === mark.place))} onChange={(i) => { hap(); putM({ place: MARK_PLACES[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
          <Lab t="HOW STRONG" /><EqPills tabs={MARK_STRENGTH.map((x) => x.n)} index={Math.max(0, MARK_STRENGTH.findIndex((x) => x.v === mark.strength))} onChange={(i) => { hap(); putM({ strength: MARK_STRENGTH[i].v }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
          <Lab t="COLOUR" /><View style={{ flexDirection: 'row', gap: 12 }}>{MARK_COLORS.map((c) => (<Pressable key={c} onPress={() => { hap(); putM({ color: c }); }} accessibilityLabel={'Band colour ' + c} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: mark.color === c ? 3 : 1, borderColor: mark.color === c ? '#fff' : 'rgba(255,255,255,.4)' }} />))}</View>
        </>) : null}
        {shot ? <View style={{ ...box, padding: 10, alignItems: 'center', marginTop: 12 }}><Image source={{ uri: shot }} style={{ width: '100%', aspectRatio: 210 / 297, backgroundColor: '#fff' }} resizeMode="contain" /></View> : making ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making the preview...</Text> : failed && have && !issues.length ? (
          <View style={{ ...box, padding: 10, marginTop: 12 }}>
            <QuickPage slots={slots} pics={pics.slice(0, n)} mark={mark} />
            <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10, textAlign: 'center' }}>The exact page could not be made just now. This quick picture shows the same places and band. You can still share or save the page.</Text>
            <Pressable onPress={() => { hap(); setTries(tries + 1); }} accessibilityLabel="Try the preview again" style={{ alignSelf: 'center', marginTop: 10, height: 40, paddingHorizontal: 18, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '700' }}>Try again</Text></Pressable>
          </View>
        ) : null}
        {issues.length ? <Text style={{ color: '#ffd37e', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{issues.join(' ')}</Text> : null}
        {bad ? <Text style={{ color: '#ff9b9b', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{bad}</Text> : null}
        {note ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your page. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy || !have || issues.length > 0} /><Act label="Share picture" onPress={() => run('img')} busy={busy || !have || issues.length > 0} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy || !have || issues.length > 0} /></View>
        {dirty ? <AgainBtn onPress={reset} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>The page is made on this phone. Send it only to people who need it, and keep the band on. A copy of an ID is not a replacement for the real card where the law asks to see the original.</Text>
      </RecordPage>
    </Modal>
    {cropping >= 0 && pics[cropping] ? <CropScreen pic={pics[cropping] as Pic} onCancel={() => setCropping(-1)} onDone={async (r, turn) => { const i = cropping; setCropping(-1); let np = { ...(pics[i] as Pic), r }; if (turn) { try { const t = await turnPic(np.uri, np.w, np.h, turn); np = { ...np, uri: t.uri, w: t.w, h: t.h }; } catch (e) { setBad('Could not turn the photo. Please try again.'); return; } } const p = pics.slice(); p[i] = np; setPics(p); setShot(''); setNote(''); }} /> : null}
    </>
  );
}
