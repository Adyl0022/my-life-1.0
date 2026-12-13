import React, { useState } from 'react';
import { freeUse, freeBack } from '../lib/freeUse';
import { PlainWork } from './LiveWork';
import { View, Modal, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { Notice } from './PdfIcons';
import { scanDocument, docFromGallery } from '../lib/photo';
import { scanPhoto } from '../lib/documents';
import { readCard, toVcard, emailOk, phoneOk, EMPTY_CARD, type Card } from '../lib/bizCard';
import { copyText } from './DocShare';
import { Detected } from './Detected';
import { holdAnim } from '../lib/liveGate';
import { fileStamp } from '../lib/exporter';
import * as Haptics from '../lib/haptics';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';

const dim = 'rgba(255,255,255,.62)';
const box = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
const Btn = ({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
    {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
      : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>}
  </Pressable>
);
const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <View style={box}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{n}</Text></View>
      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
    </View>
    {children}
  </View>
);
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 12, marginBottom: 6 }}>{t}</Text>;

/** Business card: scan a card, check what was read, and save it as a contact. Everything is read on this phone. */
export function BizCardSheet({ onClose }: { onClose: () => void }) {
  const [raw, setRaw] = useState(''); const [c, setC] = useState<Card>(EMPTY_CARD); const [got, setGot] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [tried, setTried] = useState(false); const [done, setDone] = useState('');
  const web = Platform.OS === 'web';
  const pick = async (cam: boolean) => {
    setMsg(''); setDone('');
    try {
      const uri = cam ? await scanDocument() : await docFromGallery();
      if (uri) {
        setBusy(true);
        const text = await scanPhoto(uri); await holdAnim(6200);
        if (text === null) setMsg('This phone cannot read words from a photo. You can type the details in.');
        else if (!text.trim()) setMsg('No words were found. Try a brighter photo with the card flat, or type the details in.');
        else { setRaw(text); setC(readCard(text)); setTried(false); }
        setGot(true);
      }
    } catch (e: any) { setMsg(e && e.message === 'camera' ? 'Camera access is off. Allow it in Settings, or choose a photo instead.' : 'Could not open the photo. Please try again.'); }
    setBusy(false);
  };
  const bad = !c.name.trim() || !emailOk(c.email) || !phoneOk(c.phone);
  const save = async () => {
    setTried(true); if (bad) return; if (!(await freeUse())) return;
    try {
      const FS = await import('expo-file-system/legacy'); const SH = await import('expo-sharing');
      const uri = (FS.cacheDirectory || '') + 'Document-my-life-contact-' + fileStamp() + '.vcf';
      await FS.writeAsStringAsync(uri, toVcard(c), { encoding: 'utf8' as any });
      if (!(await SH.isAvailableAsync())) { setMsg('Sharing is not available on this phone.'); return; }
      await SH.shareAsync(uri, { mimeType: 'text/x-vcard', dialogTitle: 'Save contact', UTI: 'public.vcard' } as any);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); setDone('Choose Contacts in the list to save it.');
    } catch (e) { freeBack(); setMsg('Could not make the contact file. Please try again.'); }
  };
  const copy = async () => { setTried(true); if (!c.name.trim()) return; await copyText([c.name, c.title, c.company, c.phone, c.email, c.web].filter((x) => x.trim()).join('\n')); setDone('Copied.'); };
  const set = (k: keyof Card) => (v: string) => { setDone(''); setC({ ...c, [k]: v }); };
  const err = (t: string) => <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>{t}</Text>;
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Business card" sub="Save a card as a contact" onBack={onClose} still>
        {web ? <Notice title="Business card is not fully available" text="Scanning works in the Android app. You can still type the details in." /> : null}
        <Step n={1} title="Scan the card">
          <Btn label="Scan with the camera" onPress={() => pick(true)} disabled={busy || web} />
          <Btn label="Choose a photo" primary={false} onPress={() => pick(false)} disabled={busy || web} />
          {busy ? <PlainWork label="Reading the card…" /> : null}
          {msg ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
        </Step>
        <Step n={2} title="Check the details">
          {raw ? <Detected text={raw} label="WORDS FOUND ON THE CARD" onSave={(t) => { setRaw(t); setC(readCard(t)); setTried(false); setDone(''); }} /> : null}
          {got ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18 }}>Reading can be wrong, so check each box and fix what is not right.</Text> : <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18 }}>Scan a card first, or type the details in.</Text>}
          <Lab t="NAME" /><Inp value={c.name} onChangeText={set('name')} placeholder="Full name" maxLength={60} />
          {tried && !c.name.trim() ? err('Please enter a name.') : null}
          <Lab t="JOB TITLE (OPTIONAL)" /><Inp value={c.title} onChangeText={set('title')} placeholder="e.g. Sales manager" maxLength={60} />
          <Lab t="COMPANY (OPTIONAL)" /><Inp value={c.company} onChangeText={set('company')} placeholder="Company name" maxLength={80} />
          <Lab t="PHONE (OPTIONAL)" /><Inp value={c.phone} onChangeText={(v: string) => set('phone')(cleanPhone(v))} placeholder="e.g. +60 12 345 6789" keyboardType="phone-pad" maxLength={24} />
          {tried && !phoneOk(c.phone) ? err('Not valid. Type a phone number, like +60 12 345 6789.') : null}
          <Lab t="E-MAIL (OPTIONAL)" /><Inp value={c.email} onChangeText={set('email')} placeholder="name@mail.com" keyboardType="email-address" autoCapitalize="none" maxLength={80} />
          {tried && !emailOk(c.email) ? err('Not valid. Type an e-mail, like name@mail.com.') : null}
          <Lab t="WEBSITE (OPTIONAL)" /><Inp value={c.web} onChangeText={set('web')} placeholder="www.example.com" autoCapitalize="none" maxLength={100} />
        </Step>
        <Step n={3} title="Save it">
          <Btn label="Save as a contact" onPress={save} disabled={web} />
          <Btn label="Copy the details" primary={false} onPress={copy} />
          {done ? <Text style={{ color: '#5ee7b5', fontSize: 13, fontWeight: '800', marginTop: 10 }}>{done}</Text> : null}
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>The card is read on this phone and nothing is uploaded. The contact is made only when you pick Contacts from the list.</Text>
        </Step>
      </RecordPage>
    </Modal>
  );
}
