// AI Studio > CREATE > Passport photo. Cut a photo to the size an office asks for and print several copies on one sheet. Nothing is saved or sent.
import { freeUse, freeBack } from '../lib/freeUse';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Modal, Platform, Image, PanResponder } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { EqPills } from './TabSlide';
import { confirmDelete } from '../lib/dialog';
import { Act, box, AgainBtn } from './PaySlipUi';
import { TurnIcon } from './TurnIcon';
import { useStored } from '../lib/store';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { makePdf, pageOne, pictureOf, shareUri, keepInFiles, imageOk } from '../lib/bizDocOut';
import { PHOTO_SIZES, CUSTOM_KEY, PAPERS, sizeOfKey, clampMm, cropRect, clampCenter, layoutSheet, renderSheet, paperOf, mmToPt, pxOf, photoFileName } from '../lib/passportPhoto';
import { turnPic } from '../lib/cropTurn';
import { TiltSlider } from './TiltSlider';
import * as Haptics from '../lib/haptics';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
const SUB = { color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginBottom: 6 } as const;
type Pic = { uri: string; w: number; h: number };
const StepHead = ({ n, t, sub }: { n: number; t: string; sub?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(143,233,226,.2)', borderWidth: 1, borderColor: '#8fe9e2', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{n}</Text></View>
    <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{t}</Text>{sub ? <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 1 }}>{sub}</Text> : null}</View>
  </View>
);

export function PassportSheet({ onClose }: { onClose: () => void }) {
  const [pic, setPic] = useState<Pic | null>(null); const [orig, setOrig] = useState<Pic | null>(null); const [quarter, setQuarter] = useState(0); const [tilt, setTilt] = useState(0); const [sk, setSk] = useState('my'); const [cw, setCw] = useState('35'); const [ch, setCh] = useState('50');
  const [zoom, setZoom] = useState(1); const [c, setC] = useState({ cx: 0.5, cy: 0.42 }); const [paper, setPaper] = useState('4r'); const [copies, setCopies] = useState(0);
  const [busy, setBusy] = useState(false); const [bad, setBad] = useState(''); const [note, setNote] = useState(''); const [shot, setShot] = useState('');
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const sz = sizeOfKey(sk, Number(cw), Number(ch)); const aspect = sz.w / sz.h; const lay = layoutSheet(paperOf(paper), sz.w, sz.h, copies);
  const FW = 220, FH = Math.round(FW / aspect);
  const live = useRef({ pic, aspect, zoom, c, FW }); live.current = { pic, aspect, zoom, c, FW };
  const last = useRef({ x: 0, y: 0 });
  // Turning or straightening makes a new picture from the first one, with the empty corners of a tilted photo cut away.
  useEffect(() => {
    if (!orig || (quarter === 0 && tilt === 0)) { if (orig) setPic(orig); return; } let dead = false;
    const t = setTimeout(async () => {
      try { const r = await turnPic(orig.uri, orig.w, orig.h, quarter + tilt, { trim: true }); if (dead) return; setPic({ uri: r.uri, w: r.w, h: r.h }); const L = live.current; setC(clampCenter(r.w, r.h, L.aspect, L.zoom, L.c.cx, L.c.cy)); setShot(''); setNote(''); }
      catch (e) { if (!dead) setBad('Could not turn the photo. Please try again.'); }
    }, 220);
    return () => { dead = true; clearTimeout(t); };
  }, [orig, quarter, tilt]);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { last.current = { x: 0, y: 0 }; },
    onPanResponderMove: (_e, g) => {
      const L = live.current; if (!L.pic) return; const r = cropRect(L.pic.w, L.pic.h, L.aspect, L.zoom, L.c.cx, L.c.cy); const scale = L.FW / r.w;
      const dx = g.dx - last.current.x, dy = g.dy - last.current.y; last.current = { x: g.dx, y: g.dy };
      const n = clampCenter(L.pic.w, L.pic.h, L.aspect, L.zoom, L.c.cx - dx / scale / L.pic.w, L.c.cy - dy / scale / L.pic.h); live.current.c = n; setC(n); setShot(''); setNote('');
    },
  }), []);
  const pick = async (cam: boolean) => {
    setBad(''); setNote('');
    try {
      const IP = await import('expo-image-picker');
      if (cam) { const p = await IP.requestCameraPermissionsAsync(); if (!p.granted) { setBad('The camera is not allowed. Choose a photo from the gallery instead.'); return; } }
      const r = cam ? await IP.launchCameraAsync({ allowsEditing: false, quality: 1 }) : await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
      if (r.canceled || !r.assets || !r.assets[0]) return; const a: any = r.assets[0];
      if (!a.width || !a.height) { setBad('This picture could not be read. Try another one.'); return; }
      const t0 = await turnPic(String(a.uri), Number(a.width), Number(a.height), 0, { max: 3000 }); setOrig(t0); setPic(t0); setQuarter(0); setTilt(0); setZoom(1); setC({ cx: 0.5, cy: 0.42 }); setShot('');
    } catch (e) { setBad('Could not open the photo. Please try again.'); }
  };
  const setZ = (z: number) => { if (!pic) return; const nz = Math.min(6, Math.max(1, Math.round(z * 100) / 100)); setZoom(nz); setC(clampCenter(pic.w, pic.h, aspect, nz, c.cx, c.cy)); setShot(''); setNote(''); };
  // The cut photo, 300 dots per inch, as a small JPEG that goes inside the sheet.
  const cutPhoto = async (): Promise<string> => {
    if (!pic) return ''; const M = await import('expo-image-manipulator'); const r = cropRect(pic.w, pic.h, aspect, zoom, c.cx, c.cy);
    const ctx = M.ImageManipulator.manipulate(pic.uri).crop({ originX: r.x, originY: r.y, width: r.w, height: r.h }).resize({ width: pxOf(sz.w) });
    const out: any = await (await ctx.renderAsync()).saveAsync({ format: M.SaveFormat.JPEG, compress: 0.95, base64: true }); return out && out.base64 ? 'data:image/jpeg;base64,' + out.base64 : '';
  };
  const sheetPdf = async (name: string) => { const src = await cutPhoto(); if (!src) throw new Error('cut'); return { src, pdf: await makePdf(renderSheet(src, sz.w, sz.h, lay), { width: mmToPt(lay.pw), height: mmToPt(lay.ph) }, name) }; };
  const run = async (what: 'pdf' | 'img' | 'one' | 'files' | 'show') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app.'); return; }
    if (!pic || lay.max < 1) return; if (what !== 'show' && !(await freeUse())) return; setBusy(true);
    try {
      const name = photoFileName('.pdf');
      if (what === 'one') { const src = await cutPhoto(); const FS: any = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + 'Passport-photo-my-life-export.jpg'; await FS.writeAsStringAsync(to, src.split(',')[1], { encoding: 'base64' }); if (!(await shareUri(to, 'image/jpeg', 'Passport-photo-my-life-export.jpg'))) setBad('Sharing is not available on this phone.'); }
      else { const { pdf } = await sheetPdf(name);
        if (what === 'show') { if (!imageOk()) setBad('Pictures need a newer build of the app. Please share the PDF.'); else { setShot(await pictureOf(pdf, 700, 'passport-preview')); } }
        else if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
        else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
        else if (!imageOk()) setBad('Pictures need a newer build of the app. Please share the PDF.');
        else { const r = await pageOne(pdf, 1600, photoFileName('.png')); if (!(await shareUri(r.uri, 'image/png', photoFileName('.png')))) setBad('Sharing is not available on this phone.'); } }
    } catch (e) { if (what !== 'show') freeBack(); setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const reset = () => confirmDelete('', () => { setPic(null); setOrig(null); setQuarter(0); setTilt(0); setZoom(1); setC({ cx: 0.5, cy: 0.42 }); setShot(''); setNote(''); setBad(''); setSk('my'); setPaper('4r'); setCopies(0); }, { title: 'Start again?', message: 'The photo is removed from this screen. Your gallery is not changed.', yes: 'Clear' });
  const r0 = pic ? cropRect(pic.w, pic.h, aspect, zoom, c.cx, c.cy) : null; const sc = r0 ? FW / r0.w : 1;
  const small = pic && r0 && r0.w < pxOf(sz.w) * 0.7;
  const copyTabs = ['All', '2', '4', '6'].filter((x, i) => i === 0 || Number(x) <= lay.max);
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Passport photo" sub="Cut to size, print many on one sheet" onBack={onClose} still>
        <ToolGuide what="Cuts a photo to the size a passport, visa or ID asks for, then puts copies on one sheet that you can print at a photo shop or at home." steps={['Choose a photo, or take one against a plain light wall.', 'Pick the size for your country.', 'Drag the photo so the face sits inside the oval. Use + and - to make it bigger or smaller.', 'Choose the paper and share the PDF, or save it in Files.']} note="The photo stays on this phone. The background is not changed, so use a plain white or light wall and look straight ahead. Always check the rules of the office that asks for it." />
        <View style={box}>
          <StepHead n={1} t="Photo size" sub="Choose the size your office or country asks for." />
          <View style={{ marginTop: 12 }}><EqPills tabs={['Malaysia', 'World', 'USA', 'Other']} index={sk === 'my' ? 0 : sk === 'std' ? 1 : sk === 'us' ? 2 : 3} onChange={(i) => { hap(); setShot(''); setSk(i === 0 ? 'my' : i === 1 ? 'std' : i === 2 ? 'us' : 'ca'); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
        {sk !== 'my' && sk !== 'std' && sk !== 'us' ? (<View style={{ marginTop: 12, gap: 8 }}>
          {PHOTO_SIZES.filter((x) => !['my', 'std', 'us'].includes(x.k)).map((x) => (<Pressable key={x.k} onPress={() => { hap(); setSk(x.k); setShot(''); }} accessibilityLabel={x.n} style={{ ...box, padding: 12, flexDirection: 'row', alignItems: 'center', borderColor: sk === x.k ? '#8fe9e2' : (box as any).borderColor }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700', flex: 1 }}>{x.n}</Text><Text style={{ color: dim, fontSize: 12 }}>{x.w + ' × ' + x.h + ' mm'}</Text></Pressable>))}
          <Pressable onPress={() => { hap(); setSk(CUSTOM_KEY); setShot(''); }} accessibilityLabel="Your own size" style={{ ...box, padding: 12, borderColor: sk === CUSTOM_KEY ? '#8fe9e2' : (box as any).borderColor }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>Your own size</Text></Pressable>
          {sk === CUSTOM_KEY ? (<View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Lab t="WIDTH (MM)" /><Inp value={cw} onChangeText={(v: string) => { setCw(cleanMm(v)); setShot(''); }} keyboardType="number-pad" maxLength={3} accessibilityLabel="Width in millimetres" onBlur={() => setCw(String(clampMm(Number(cw))))} /></View><View style={{ flex: 1 }}><Lab t="HEIGHT (MM)" /><Inp value={ch} onChangeText={(v: string) => { setCh(cleanMm(v)); setShot(''); }} keyboardType="number-pad" maxLength={3} accessibilityLabel="Height in millimetres" onBlur={() => setCh(String(clampMm(Number(ch))))} /></View></View>) : null}
        </View>) : null}
          <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 12 }}>{(PHOTO_SIZES.find((x) => x.k === sk)?.n || 'Your own size') + ' · ' + sz.w + ' × ' + sz.h + ' mm'}</Text>
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{(PHOTO_SIZES.find((x) => x.k === sk)?.note.replace(/^[^,]*,?\s*/, '')) || 'Type the width and height in millimetres.'}</Text>
        </View>
        <View style={box}>
          <StepHead n={2} t="Your photo" sub="Take it against a plain light wall, facing the camera." />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}><Act label={pic ? 'Choose another' : 'Choose a photo'} primary onPress={() => pick(false)} busy={busy} /><Act label="Take a photo" onPress={() => pick(true)} busy={busy} /></View>
          {pic && r0 ? (<>
            <View style={{ alignItems: 'center', marginTop: 14 }}>
              <View {...pan.panHandlers} accessibilityLabel="Photo frame. Drag to move the photo." style={{ width: FW, height: FH, overflow: 'hidden', backgroundColor: '#fff', borderRadius: 4 }}>
                <Image source={{ uri: pic.uri }} style={{ position: 'absolute', width: pic.w * sc, height: pic.h * sc, left: -r0.x * sc, top: -r0.y * sc }} />
                <View pointerEvents="none" style={{ position: 'absolute', left: FW * 0.2, width: FW * 0.6, top: FH * 0.1, height: FH * 0.62, borderRadius: FW * 0.3, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.9)', borderStyle: 'dashed' }} />
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: FH * 0.42, height: 1, backgroundColor: 'rgba(255,255,255,.35)' }} />
              </View>
              <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10, textAlign: 'center' }}>Drag the photo. Put the eyes near the line and the head inside the oval.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, gap: 14 }}>
              <Pressable onPress={() => { hap(); setZ(zoom - 0.15); }} accessibilityLabel="Smaller" style={{ width: 48, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.14)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22, fontWeight: '700' }}>−</Text></Pressable>
              <Text style={{ color: dim, fontSize: 12.5, width: 56, textAlign: 'center' }}>{Math.round(zoom * 100) + '%'}</Text>
              <Pressable onPress={() => { hap(); setZ(zoom + 0.15); }} accessibilityLabel="Bigger" style={{ width: 48, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.14)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22, fontWeight: '700' }}>+</Text></Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}><Act label="Turn left" icon={<TurnIcon dir="left" />} onPress={() => setQuarter(quarter - 90)} busy={busy} /><Act label="Turn right" iconAfter icon={<TurnIcon dir="right" />} onPress={() => setQuarter(quarter + 90)} busy={busy} /></View>
            <View style={{ marginTop: 6 }}><TiltSlider value={tilt} onChange={setTilt} /></View>
            {small ? <Text style={{ color: '#ffd37e', fontSize: 12.5, marginTop: 8, lineHeight: 18 }}>This part of the photo is small, so the print may look soft. Use a bigger photo or make the face smaller.</Text> : null}
          </>) : null}
        </View>
        <View style={box}>
          <StepHead n={3} t="The sheet" sub="Choose the paper and how many copies to print." />
          <Text style={{ ...SUB, marginTop: 12 }}>PAPER</Text>
          <EqPills tabs={PAPERS.map((p) => p.n)} index={Math.max(0, PAPERS.findIndex((p) => p.k === paper))} onChange={(i) => { hap(); setPaper(PAPERS[i].k); setCopies(0); setShot(''); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
          {lay.max < 1 ? <Text style={{ color: '#ffd37e', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>This size does not fit on this paper. Choose A4 or a smaller size.</Text> : (<>
            <Text style={{ ...SUB, marginTop: 14 }}>COPIES</Text>
            <EqPills tabs={copyTabs} index={Math.max(0, copyTabs.findIndex((x, i) => (i === 0 ? copies === 0 : Number(x) === copies)))} onChange={(i) => { hap(); setCopies(i === 0 ? 0 : Number(copyTabs[i])); setShot(''); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
            <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{(copies === 0 ? lay.max : Math.min(copies, lay.max)) + ' copies fit on this sheet. Print at 100% (actual size), not "fit to page", so the photos keep their exact size.'}</Text>
          </>)}
        </View>
        {shot ? <View style={{ ...box, padding: 10, alignItems: 'center' }}><Image source={{ uri: shot }} style={{ width: '100%', aspectRatio: lay.pw / lay.ph, backgroundColor: '#fff' }} resizeMode="contain" /></View> : null}
        {bad ? <Text style={{ color: '#ff9b9b', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{bad}</Text> : null}
        {note ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your sheet. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy || !pic || lay.max < 1} /><Act label="Share picture" onPress={() => run('img')} busy={busy || !pic || lay.max < 1} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy || !pic || lay.max < 1} /><Act label="Show the sheet" onPress={() => run('show')} busy={busy || !pic || lay.max < 1} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Share one photo" onPress={() => run('one')} busy={busy || !pic} /></View>
        {pic ? <AgainBtn onPress={reset} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>The photo is cut on this phone. Nothing is saved unless you choose Save in Files, and nothing is sent anywhere. Offices can refuse photos that are edited, filtered or have shadows.</Text>
      </RecordPage>
    </Modal>
  );
}
