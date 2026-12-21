// One finished document: look, signature, preview, and sharing as PDF or picture.
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { Toggle } from './Toggle';
import { SvgXml } from 'react-native-svg';
import { stampDims, stampReady, stampSvg } from '../lib/stamp';
import { StampPlacer, SignPlacer } from './StampPlacer';
import { SignPad } from './SignPad';
import { Notice } from './PdfIcons';
import { useStored } from '../lib/store';
import { dropScanFiles } from '../lib/photo';
import { regionCC } from '../lib/region';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { ACCENTS, DESIGNS, type Design } from '../lib/bizDocHtml';
import { DOC_META, calcTotals, money, DOC_KINDS, type BizDoc, type BizProfile, type DocKind } from '../lib/bizDocs';
import { htmlFor, sizeFor, picsOf, keepPng, makePdf, pageOne, shareUri, keepInFiles, fileNameFor, imageOk, noPicMsg, waitMsg, previewPage } from '../lib/bizDocOut';
import { HtmlPreview } from './HtmlPreview';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const box = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Act = ({ label, onPress, busy, primary }: { label: string; onPress: () => void; busy: boolean; primary?: boolean }) => (
  <Pressable onPress={() => { hap(); onPress(); }} disabled={busy} accessibilityLabel={label} style={{ flex: 1, opacity: busy ? 0.5 : 1 }}>
    <View style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: primary ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: primary ? 'rgba(142,168,255,.32)' : 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>
  </Pressable>
);

export function BizDocView({ doc, profile, onChange, onProfile, onEdit, onConvert, onBack }: { doc: BizDoc; profile: BizProfile; onChange: (d: BizDoc) => void; onProfile: (p: BizProfile) => void; onEdit: () => void; onConvert: (k: DocKind) => void; onBack: () => void }) {
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES);
  const isR = doc.kind === 'receipt'; const web = Platform.OS === 'web';
  const design: Design = doc.design === 'slip' && !isR ? 'classic' : doc.design || 'classic'; const accent = doc.accent || ACCENTS[0];
  const [shot, setShot] = useState(''); const [html, setHtml] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const [sign, setSign] = useState(false);
  const designs = DESIGNS.filter((x) => isR || x.k !== 'slip'); const my = regionCC() === 'MY';
  const tok = useRef(0);
  const put = (x: Partial<BizDoc>) => onChange({ ...doc, ...x });
  const useSign = !!doc.useSign && !!profile.sign;
  const hasStamp = stampReady(profile.stamp); const useStamp = !!doc.useStamp && hasStamp;
  const seen = useRef('');
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    // Another look, accent or document: do not keep showing the picture of the old one while the new one is made.
    const key = doc.id + '|' + design + '|' + accent + '|' + (useSign ? 1 : 0) + (useStamp ? 1 : 0); if (seen.current !== key) { seen.current = key; setShot(''); }
    (async () => {
      try {
        setBad(''); const pics = await picsOf(profile); const h = htmlFor({ ...doc, useSign, useStamp }, profile, design, accent, pics, my); if (dead || id !== tok.current) return; setHtml(h);
        if (web) return;
        if (!imageOk()) { setShot(''); return; }
        const r = await previewPage(h, sizeFor(doc, profile, design), 'bizdoc-preview', 900);
        if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setBad('The preview could not be made. You can still share the PDF.'); }
    })();
    return () => { dead = true; };
  }, [doc.id, doc.no, doc.date, doc.due, doc.custName, doc.custAddr, doc.custPhone, doc.custEmail, doc.custTaxNo, JSON.stringify(doc.items), doc.disc, doc.discMode, doc.taxRate, doc.svcRate, doc.round5, doc.deposit, doc.pay, doc.ref, doc.notes, doc.paid, doc.logoTile, design, accent, useSign, useStamp, JSON.stringify(profile.stamp || null), profile.name, profile.logo, profile.qr, profile.sign, profile.address, profile.bank, profile.accNo, profile.cur, profile.taxName, profile.taxNo, profile.terms[doc.kind], JSON.stringify(doc.stampAt || null), doc.stampW, JSON.stringify(doc.signAt || null), doc.signW]);
  const full = async () => { const pics = await picsOf(profile); const h = htmlFor({ ...doc, useSign, useStamp }, profile, design, accent, pics, my); return makePdf(h, sizeFor(doc, profile, design), fileNameFor(doc, '.pdf')); };
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app. The preview above is a web view.'); return; }
    setBusy(true);
    try {
      const pdf = await full();
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', fileNameFor(doc, '.pdf')))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, fileNameFor(doc, '.pdf'), fst || EMPTY_FILES)); setNote('Saved in Files as ' + fileNameFor(doc, '.pdf') + '.'); }
      else {
        if (!imageOk()) { setBad(noPicMsg()); }
        else { const r = await pageOne(pdf, 1600, fileNameFor(doc, '.png')); if (r.pages > 1) setBad('This document has ' + r.pages + ' pages. A picture shows one page, so please share the PDF.'); else if (!(await shareUri(r.uri, 'image/png', fileNameFor(doc, '.png')))) setBad('Sharing is not available on this phone.'); }
      }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const t = calcTotals(doc); const meta = DOC_META[doc.kind];
  const ratio = design === 'slip' ? 227 / sizeFor(doc, profile, 'slip').height : 210 / 297;
  return (
    <Modal animationType="slide" onRequestClose={onBack} statusBarTranslucent>
      <RecordPage title={meta.n + ' ' + doc.no} sub={doc.custName + '  •  ' + money(t.total, profile.cur.trim())} onBack={onBack} still>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: ratio, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: design === 'slip' ? '302px' : '794px', height: design === 'slip' ? Math.round(sizeFor(doc, profile, 'slip').height * 1.333) + 'px' : '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / (design === 'slip' ? 302 : 794))); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : Platform.OS === 'ios' && !imageOk() && html ? <HtmlPreview html={html} w={design === 'slip' ? 302 : 794} h={design === 'slip' ? Math.round(sizeFor(doc, profile, 'slip').height * 1.333) : 1123} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>{bad ? 'No preview' : waitMsg()}</Text></View>}
          </View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Look</Text>
          <View style={{ marginTop: 10 }}><EqPills tabs={designs.map((x) => x.n)} index={Math.max(0, designs.findIndex((x) => x.k === design))} onChange={(i) => put({ design: designs[i].k })} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
          <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{designs.find((x) => x.k === design)?.sub}</Text>
          {design === 'modern' && profile.logo ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <View style={{ flex: 1, paddingRight: 10 }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>White backing for my logo</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>Turn it on if your logo has a white background or is dark.</Text></View>
              <Toggle on={!!doc.logoTile} onPress={() => { hap(); put({ logoTile: !doc.logoTile }); }} label="White backing for my logo" />
            </View>
          ) : null}
          {design === 'modern' ? (
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              {ACCENTS.map((c) => (
                <Pressable key={c} onPress={() => { hap(); put({ accent: c }); }} accessibilityLabel={'Colour ' + c}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 3, borderColor: c === accent ? '#fff' : 'transparent' }} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
        {doc.kind === 'invoice' ? (
          <View style={{ ...box, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 10 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Mark as paid</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2, lineHeight: 17 }}>Prints a PAID stamp and removes the amount due.</Text></View>
            <Toggle on={!!doc.paid} onPress={() => { hap(); put({ paid: !doc.paid }); }} label="Mark as paid" />
          </View>
        ) : null}
        {design !== 'slip' ? (
          <View style={box}>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Signature</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>There is always a space to sign and stamp by hand. You can also print your own signature in it.</Text>
            {profile.sign ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                <Image source={{ uri: profile.sign }} style={{ width: 90, height: 44, backgroundColor: '#fff', borderRadius: 8 }} resizeMode="contain" />
                <Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', marginLeft: 12 }}>Print my signature</Text>
                <Toggle on={useSign} onPress={() => { hap(); put({ useSign: !useSign }); }} label="Print my signature" />
              </View>
            ) : null}
            {hasStamp ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                <View style={{ width: 90, height: 56, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={stampSvg(profile.stamp!, 76)} width={76} height={Math.round((76 * stampDims(profile.stamp!).h) / stampDims(profile.stamp!).w)} /></View>
                <Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', marginLeft: 12 }}>Print my company stamp</Text>
                <Toggle on={useStamp} onPress={() => { hap(); put({ useStamp: !useStamp }); }} label="Print my company stamp" />
              </View>
            ) : <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Make a company stamp in AI Studio, then Company stamp to print it here.</Text>}
            {useStamp ? <StampPlacer def={profile.stamp!} at={doc.stampAt} w={doc.stampW} onChange={(x) => put(x)} name="bizdoc-preview" plainHtml={async () => htmlFor({ ...doc, useSign, useStamp: false, stampAt: undefined }, profile, design, accent, await picsOf(profile), my)} /> : null}
            {useSign ? <SignPlacer uri={profile.sign} at={doc.signAt} w={doc.signW} onChange={(x) => put(x)} name="bizdoc-preview-sg" plainHtml={async () => htmlFor({ ...doc, useSign: false, signAt: undefined, useStamp }, profile, design, accent, await picsOf(profile), my)} /> : null}
            <Pressable onPress={() => { hap(); setSign(true); }} accessibilityLabel={profile.sign ? 'Draw signature again' : 'Draw my signature'} style={{ marginTop: 12 }}>
              <View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{profile.sign ? 'Draw it again' : 'Draw my signature'}</Text></View>
            </Pressable>
            {profile.sign ? <Pressable onPress={() => { hap(); const o = profile.sign; onProfile({ ...profile, sign: '' }); put({ useSign: false }); dropScanFiles([o]); }} accessibilityLabel="Remove my signature" style={{ height: 36, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove my signature</Text></Pressable> : null}
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 4 }}>Your signature stays on this phone only.</Text>
          </View>
        ) : null}
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy} /><Act label="Share picture" onPress={() => run('img')} busy={busy} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy} /><Act label="Edit" onPress={onEdit} busy={busy} /></View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Make another from this</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Same customer and items, with a new number. You check it before it is saved.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {DOC_KINDS.filter((k) => k !== doc.kind).map((k) => <Act key={k} label={'Make ' + (k === 'invoice' ? 'an ' : 'a ') + DOC_META[k].n.toLowerCase()} onPress={() => onConvert(k)} busy={busy} />)}
          </View>
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Share opens your phone's share menu, so you can send it with any app, e-mail or save it. Nothing is uploaded by this app.</Text>
        {sign ? <SignPad onClose={() => setSign(false)} onDone={async (uri) => { setSign(false); try { const kept = await keepPng(uri); if (profile.sign) dropScanFiles([profile.sign]); onProfile({ ...profile, sign: kept }); put({ useSign: true }); } catch (e) { setBad('Could not keep the signature. Please try again.'); } }} /> : null}
      </RecordPage>
    </Modal>
  );
}
