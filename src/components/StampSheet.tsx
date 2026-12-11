// AI Studio > CREATE > Company stamp. A round or square stamp drawn from text, printed on receipts, invoices, quotations and pay slips.
import React, { useRef, useState } from 'react';
import { View, Modal, Platform } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { EqPills } from './TabSlide';
import { CompanyBar } from './CompanyBar';
import { useCompany } from '../lib/useCompany';
import { confirmDelete } from '../lib/dialog';
import { EMPTY_PROFILE, mergeProfile, type BizProfile } from '../lib/bizDocs';
import { EMPTY_STAMP, STAMP_COLORS, STAMP_SHAPES, mergeStamp, stampDims, stampReady, stampSvg, type StampDef } from '../lib/stamp';
import { shareUri } from '../lib/bizDocOut';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;

export function StampSheet({ onClose, onStampPdf }: { onClose: () => void; onStampPdf?: (companyId: string) => void }) {
  const [raw, setRaw, co] = useCompany(); const prof = mergeProfile(raw);
  const start = (): StampDef => (prof.stamp ? mergeStamp(prof.stamp) : { ...EMPTY_STAMP, top: prof.name.trim().slice(0, 40), bottom: prof.reg.trim() ? (/^[A-Za-z]{2,}/.test(prof.reg.trim()) ? prof.reg.trim() : 'SSM ' + prof.reg.trim()).slice(0, 40) : '' });
  const [d, setD] = useState<StampDef>(start()); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false);
  React.useEffect(() => { setD(start()); setNote(''); }, [co.id]);
  const ref = useRef<any>(null); const web = Platform.OS === 'web';
  const saved = prof.stamp ? mergeStamp(prof.stamp) : null; const dirty = JSON.stringify(saved) !== JSON.stringify(d) && stampReady(d);
  const put = (x: Partial<StampDef>) => { setNote(''); setD({ ...d, ...x }); };
  const save = () => { setRaw({ ...prof, stamp: { ...d, top: d.top.trim(), mid: d.mid.trim(), bottom: d.bottom.trim() } }); setNote('Saved. Turn it on inside a receipt, invoice or quotation.'); };
  const reset = () => confirmDelete('', () => { setD(saved || start()); setNote(''); }, { title: 'Undo my changes?', message: 'The stamp goes back to how it was when you opened this page.', yes: 'Undo' });
  const remove = () => confirmDelete('', () => { const { stamp, ...rest } = prof as any; setRaw(rest); setD({ ...EMPTY_STAMP }); setNote(''); }, { title: 'Delete my stamp?', message: 'PDFs you already saved keep their stamp. New documents will not have it. You can make a new stamp any time.', yes: 'Delete' });
  const share = async () => {
    if (web || !ref.current) return; setBusy(true); setNote('Making the picture...');
    try { const VS = await import('react-native-view-shot'); const f = await VS.captureRef(ref.current, { format: 'png', quality: 1, result: 'tmpfile', width: 900 }); const ok = await shareUri(f, 'image/png', 'Company-stamp-my-life-export'); setNote(ok ? '' : 'Sharing is not available on this phone.'); } catch (e) { setNote('Could not make the picture. Please try again.'); }
    setBusy(false);
  };
  const ready = stampReady(d); const sh = d.shape; const dm = stampDims(d); const dw = sh === 'round' ? 210 : 270;
  const L = {
    round: { top: 'Company name (round the top edge)', mid: 'Centre: COMMON SEAL (empty gives a star)', bot: 'Registration number (round the bottom edge)', pt: 'Company name', pm: 'COMMON SEAL', pb: 'SSM 202001012345' },
    rect: { top: 'Company name (big line)', mid: 'Registration, address, phone (up to 3 lines)', bot: 'Last line, for example email or website', pt: 'Company name', pm: 'SSM 202001012345 (1234567-A)', pb: 'Tel: 012-3456789' },
    sign: { top: 'Company name', mid: 'Registration number (optional)', bot: 'Label under the line (empty gives Authorised signature)', pt: 'Company name', pm: 'SSM 202001012345', pb: 'Authorised signature' },
    status: { top: 'Company name (small, on top)', mid: 'Big word, for example PAID', bot: 'Line under it, for example DATE: ____', pt: 'Company name', pm: 'PAID', pb: 'DATE: ____ / ____ / ______' },
  }[sh];
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Company stamp" sub="Round or square, from your text" onBack={onClose} still>
        <ToolGuide what="Makes a company stamp from your words: a round seal, an office stamp, a signature chop or a PAID stamp. It prints on your receipts, invoices, quotations and pay slips, and you can put it on any PDF." steps={['Choose a style: Seal, Business, Signature or Status.', 'Type your company name and the other lines. The stamp changes as you type.', 'Pick a colour, then tap Save my stamp.', 'Open a receipt, invoice or quotation and turn on Print my company stamp.', 'Tap Share as a picture to send the stamp to someone.']} note="This is a picture of a stamp. It is not an official company seal." />
        <CompanyBar co={co} />
        <View style={{ marginTop: 14, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, minHeight: 230 }}>
          <View ref={ref} collapsable={false} style={{ backgroundColor: 'transparent', padding: 10 }}>
            {ready ? <SvgXml xml={stampSvg(d, dw)} width={dw} height={Math.round((dw * dm.h) / dm.w)} /> : <Text style={{ color: '#7a8196', fontSize: 13, textAlign: 'center', width: 200 }}>Type your company name to see the stamp.</Text>}
          </View>
        </View>
        <Lab t="SHAPE" />
        <EqPills tabs={STAMP_SHAPES.map((x) => x.n)} index={Math.max(0, STAMP_SHAPES.findIndex((x) => x.k === sh))} onChange={(i) => { hap(); put({ shape: STAMP_SHAPES[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} />
        <Lab t={L.top.toUpperCase()} />
        <Inp value={d.top} onChangeText={(v: string) => put({ top: v.slice(0, 40) })} placeholder={L.pt} accessibilityLabel="Top text" />
        <Lab t={L.mid.toUpperCase()} />
        <Inp value={d.mid} onChangeText={(v: string) => put({ mid: v.split(/\r?\n/).slice(0, sh === 'rect' ? 3 : sh === 'round' ? 2 : 1).join('\n').slice(0, 120) })} placeholder={L.pm} multiline accessibilityLabel="Middle text" />
        <Lab t={L.bot.toUpperCase()} />
        <Inp value={d.bottom} onChangeText={(v: string) => put({ bottom: v.slice(0, 60) })} placeholder={L.pb} accessibilityLabel="Bottom text" />
        <Lab t="COLOUR" />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {STAMP_COLORS.map((c) => (
            <Pressable key={c} onPress={() => { hap(); put({ color: c }); }} accessibilityLabel={'Stamp colour ' + c} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: d.color === c ? 3 : 1, borderColor: d.color === c ? '#fff' : 'rgba(255,255,255,.3)' }}><View /></Pressable>
          ))}
        </View>
        {note ? <Text style={{ color: '#8fe9e2', fontSize: 12.5, marginTop: 12, lineHeight: 18 }}>{note}</Text> : null}
        <Pressable onPress={() => { hap(); save(); }} disabled={!ready || !dirty} accessibilityLabel="Save my stamp" style={{ marginTop: 14, opacity: !ready || !dirty ? 0.45 : 1 }}>
          <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{saved && !dirty ? 'Saved' : 'Save my stamp'}</Text></LinearGradient>
        </Pressable>
        {onStampPdf ? <Pressable onPress={() => { hap(); onStampPdf(co.id); }} disabled={!saved || dirty || web} accessibilityLabel="Stamp a PDF" style={{ marginTop: 10, opacity: !saved || dirty || web ? 0.45 : 1 }}>
          <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Stamp a PDF</Text></View>
        </Pressable> : null}
        {onStampPdf && (!saved || dirty) ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Save your stamp first. Then you can put it on any PDF and drag it to the right place.</Text> : null}
        <Pressable onPress={() => { hap(); share(); }} disabled={!ready || busy || web} accessibilityLabel="Share as a picture" style={{ marginTop: 10, opacity: !ready || busy || web ? 0.45 : 1 }}>
          <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Share as a picture</Text></View>
        </Pressable>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <Pressable onPress={() => { hap(); reset(); }} accessibilityLabel="Undo my changes" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Undo my changes</Text></Pressable>
          {saved ? <Pressable onPress={() => { hap(); remove(); }} accessibilityLabel="Delete my stamp" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13.5, fontWeight: '700' }}>Delete my stamp</Text></Pressable> : null}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Seal is the round company seal, Business is the everyday office stamp, Signature is the "for and on behalf of" chop and Status is for PAID or APPROVED. This is a picture of a stamp, not an official company seal. It stays on this phone only. Check with the people who receive your documents if they need an ink stamp.</Text>
      </RecordPage>
    </Modal>
  );
}
