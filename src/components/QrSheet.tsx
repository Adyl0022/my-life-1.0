// AI Studio > CREATE > QR code. Link, Wi-Fi, contact or text, made on the phone and shared as a picture. Nothing is saved or sent anywhere.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Modal, Platform, Image } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { EqPills } from './TabSlide';
import { Toggle } from './Toggle';
import { confirmDelete } from '../lib/dialog';
import { QR_MAX_BYTES, utf8 } from '../lib/qr';
import { EMPTY_QR, QR_KINDS, qrText, type QrForm } from '../lib/qrPayload';
import { Act, box } from './PaySlipUi';
import { useStored } from '../lib/store';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { makePdf, pageOne, shareUri, keepInFiles, imageOk } from '../lib/bizDocOut';
import { EMPTY_CARD, QR_ACCENTS, QR_CODE_COLORS, QR_DESIGNS, QR_SIZES, qrFileName, qrIssues, renderQrCard, sizeOf, type QrCard } from '../lib/qrCard';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;

export function QrSheet({ onClose, onPutOnPdf }: { onClose: () => void; onPutOnPdf?: (text: string, color: string) => void }) {
  const [kind, setKind] = useState(0); const [f, setF] = useState<QrForm>(EMPTY_QR); const [card, setCard] = useState<QrCard>(EMPTY_CARD); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const [busy, setBusy] = useState(false);
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const [html, setHtml] = useState(''); const [shot, setShot] = useState(''); const tok = useRef(0);
  const web = Platform.OS === 'web'; const k = QR_KINDS[kind].k;
  const put = (x: Partial<QrForm>) => { setNote(''); setBad(''); setF({ ...f, ...x }); };
  const putC = (x: Partial<QrCard>) => { setNote(''); setBad(''); setCard({ ...card, ...x }); };
  const text = qrText(k, f); const long = utf8(text).length > QR_MAX_BYTES; const issues = qrIssues(text, card); const ready = !!text && !long;
  const dirty = JSON.stringify(f) !== JSON.stringify(EMPTY_QR) || JSON.stringify(card) !== JSON.stringify(EMPTY_CARD);
  const reset = () => confirmDelete('', () => { setF(EMPTY_QR); setCard(EMPTY_CARD); setNote(''); setBad(''); }, { title: 'Start again?', message: 'Everything you typed here is cleared.', yes: 'Clear' });
  // The page as it will print. On the web it is shown as a page; on the phone it is turned into a picture a moment after you stop typing.
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    (async () => {
      try {
        await new Promise((r) => setTimeout(r, 350)); if (dead || id !== tok.current) return;
        const h = renderQrCard(card, ready ? text : ''); setHtml(h); if (web || !ready) { setShot(''); return; } if (!imageOk()) { setShot(''); return; }
        const pdf = await makePdf(h, { width: 595, height: 842 }, 'qr-preview.pdf'); const r = await pageOne(pdf, 700, 'qr-preview-' + id + '.png'); if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setShot(''); }
    })();
    return () => { dead = true; };
  }, [JSON.stringify(card), text, ready]);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app. The preview above is a web view.'); return; }
    if (!ready) return; setBusy(true);
    try {
      const name = qrFileName('.pdf'); const pdf = await makePdf(renderQrCard(card, text), { width: 595, height: 842 }, name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad('Pictures need a newer build of the app. Please share the PDF.');
      else { const r = await pageOne(pdf, 1600, qrFileName('.png')); if (!(await shareUri(r.uri, 'image/png', qrFileName('.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const T = (label: string, key: keyof QrForm, ph: string, extra?: any) => (<><Lab t={label} /><Inp value={String(f[key])} onChangeText={(v: string) => put({ [key]: v } as any)} placeholder={ph} accessibilityLabel={label} autoCapitalize="none" {...extra} /></>);
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="QR code" sub="Link, Wi-Fi, contact or text" onBack={onClose} still>
        <ToolGuide what="Makes a QR code that other phones can scan with the camera, and puts it on a page you can print or share: a poster, a framed card or just the code. You can add your own words." steps={['Choose Link, Wi-Fi, Contact or Text and fill in the form.', 'Choose a page design and type your own title, line and call to action. All are optional.', 'Pick colours and the size of the code. The page above shows how it will look.', 'Tap Share PDF, Share picture or Save in Files.', 'Scan it with another phone before you print many copies.']} note="Made on this phone. Nothing you type here is saved or sent anywhere. To put this code on a PDF you already have, use Sign or stamp in PDF Tools." />
        <View style={{ marginTop: 12 }}><EqPills tabs={QR_KINDS.map((x) => x.n)} index={kind} onChange={(i) => { hap(); setKind(i); setNote(''); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 210 / 297, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: '794px', height: '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / 794)); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}><Text style={{ color: '#667', fontSize: 12.5, textAlign: 'center' }}>{long ? 'This is too long for one QR code. Make it shorter.' : ready ? 'Making the preview...' : 'Fill in the form below. Your page appears here.'}</Text></View>}
          </View>
        </View>
        {k === 'link' ? T('WEB ADDRESS OR LINK', 'link', 'www.example.com', { keyboardType: 'url' }) : null}
        {k === 'wifi' ? (<>
          {T('WI-FI NAME', 'ssid', 'Name of the Wi-Fi')}
          <Lab t="SECURITY" />
          <EqPills tabs={['WPA/WPA2', 'WEP', 'Open']} index={f.sec === 'WPA' ? 0 : f.sec === 'WEP' ? 1 : 2} onChange={(i) => { hap(); put({ sec: i === 0 ? 'WPA' : i === 1 ? 'WEP' : 'nopass' }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
          {f.sec !== 'nopass' ? T('PASSWORD', 'pass', 'Wi-Fi password') : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700' }}>Hidden network</Text><Toggle on={f.hidden} onPress={() => { hap(); put({ hidden: !f.hidden }); }} label="Hidden network" /></View>
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Anyone who scans this picture can join your Wi-Fi. Share it only with people you trust.</Text>
        </>) : null}
        {k === 'contact' ? (<>{T('NAME', 'name', 'Full name', { autoCapitalize: 'words' })}{T('COMPANY (OPTIONAL)', 'org', 'Company', { autoCapitalize: 'words' })}{T('PHONE', 'phone', '+60 12-345 6789', { keyboardType: 'phone-pad' })}{T('EMAIL', 'email', 'name@example.com', { keyboardType: 'email-address' })}{T('WEBSITE (OPTIONAL)', 'web', 'www.example.com', { keyboardType: 'url' })}</>) : null}
        {k === 'text' ? (<><Lab t="YOUR TEXT" /><Inp value={f.text} onChangeText={(v: string) => put({ text: v })} placeholder="Type or paste any text" multiline accessibilityLabel="Your text" /></>) : null}
        <Lab t="PAGE DESIGN" />
        <EqPills tabs={QR_DESIGNS.map((x) => x.n)} index={Math.max(0, QR_DESIGNS.findIndex((x) => x.k === card.design))} onChange={(i) => { hap(); putC({ design: QR_DESIGNS[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{QR_DESIGNS.find((x) => x.k === card.design)?.sub + '. Words are optional. Anything left empty is not printed.'}</Text>
        <Lab t="TITLE (OPTIONAL)" /><Inp value={card.title} onChangeText={(v: string) => putC({ title: v })} placeholder="For example: Free Wi-Fi" multiline accessibilityLabel="Title" />
        <Lab t="SHORT LINE UNDER THE TITLE (OPTIONAL)" /><Inp value={card.line} onChangeText={(v: string) => putC({ line: v })} placeholder="For example: Scan to join our network" multiline accessibilityLabel="Short line" />
        <Lab t="CALL TO ACTION" /><Inp value={card.cta} onChangeText={(v: string) => putC({ cta: v })} placeholder="Scan me" accessibilityLabel="Call to action" />
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>People scan more when they know what will happen. Keep it short, like "Scan me" or "Scan to pay".</Text>
        <Lab t="SMALL NOTE AT THE BOTTOM (OPTIONAL)" /><Inp value={card.note} onChangeText={(v: string) => putC({ note: v })} placeholder="For example: Ask the counter if it does not work" multiline accessibilityLabel="Note" />
        <Lab t="PAGE COLOUR" />
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>{QR_ACCENTS.map((c) => (<Pressable key={c} onPress={() => { hap(); putC({ accent: c }); }} accessibilityLabel={'Page colour ' + c} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: card.accent === c ? 3 : 1, borderColor: card.accent === c ? '#fff' : 'rgba(255,255,255,.3)' }} />))}</View>
        <Lab t="CODE COLOUR" />
        <View style={{ flexDirection: 'row', gap: 12 }}>{QR_CODE_COLORS.map((c) => (<Pressable key={c} onPress={() => { hap(); putC({ code: c }); }} accessibilityLabel={'Code colour ' + c} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: card.code === c ? 3 : 1, borderColor: card.code === c ? '#fff' : 'rgba(255,255,255,.3)' }} />))}</View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>The code is always dark on white, with a clear border, so phones can read it.</Text>
        {card.design !== 'poster' ? (<><Lab t="CODE SIZE" /><EqPills tabs={QR_SIZES.map((x) => x.n)} index={Math.max(0, QR_SIZES.findIndex((x) => x.w === sizeOf(card.size)))} onChange={(i) => { hap(); putC({ size: QR_SIZES[i].w }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></>) : null}
        {issues.length && ready ? <Text style={{ color: '#ffd37e', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{issues.join(' ')}</Text> : null}
        {bad ? <Text style={{ color: '#ff9b9b', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{bad}</Text> : null}
        {note ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy || !ready} /><Act label="Share picture" onPress={() => run('img')} busy={busy || !ready} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy || !ready} />{onPutOnPdf ? <Act label="Put on a PDF" onPress={() => onPutOnPdf(text, card.code)} busy={busy || !ready} /> : null}</View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Put on a PDF places only the code on a PDF you choose. You pick the page and move it anywhere.</Text>
        {dirty ? <Pressable onPress={() => { hap(); reset(); }} accessibilityLabel="Start again" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Start again</Text></Pressable> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>The code is made on this phone. Nothing you type here is saved or sent anywhere. Test it with another phone's camera before printing it. Do not put the code on a busy picture or a dark colour.</Text>
      </RecordPage>
    </Modal>
  );
}
