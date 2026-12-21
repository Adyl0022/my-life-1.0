import { holdAnim } from '../lib/liveGate';
import React, { useState, useEffect } from 'react';
import { View, Platform, ActivityIndicator } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { Linking } from 'react-native';
import { SUPPORT_EMAIL, SUPPORT_EMAIL2 } from '../lib/legal';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { Notice } from './PdfIcons';
import { Btn, Note, Step, Field, Pick, StartAgain } from './PdfTools';
import { ToolAbout } from './ToolAbout';
import { PlainWork, failWork } from './LiveWork';
import { EqPills } from './TabSlide';
import * as P from '../lib/pdfTools';
import * as K from '../lib/fileLock';
import { OWNER_PUB } from '../lib/ownerKey';
import { EMPTY_FILES, live, kindMeta, kindOf, pickFiles, type FileStore, type FileRec } from '../lib/files';
import { useStored } from '../lib/store';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Chosen = { uri: string; name: string; size: number };
type Method = 'pdf' | 'zip' | 'mylife';
export type LockVariant = 'pdf' | 'image' | 'word' | 'sheet' | 'slide' | 'zip' | 'mylife' | 'text' | 'any' | 'updf' | 'uzip' | 'uml';
const ML = 'The file stays exactly as it is. Only My Life 1.0 can open it again, in Unlock My Life 1.0.';
const CFG: Record<LockVariant, { title: string; sub: string; what: string[]; steps: string[][]; kinds: string[]; pick: string; methods: Method[]; word: string }> = {
  pdf: { title: 'Lock a PDF', sub: 'Put a password on a PDF', what: ['Puts a password on a PDF. It stays a PDF.', 'It opens in any PDF app, but only with the password.'], kinds: ['pdf'], pick: 'A PDF file, up to ' + P.MAX_PDF_MB + ' MB', methods: ['pdf'], word: 'PDF',
    steps: [['Choose a PDF', 'Pick it from your phone or from your Files.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'You get a new locked PDF. Your original stays as it is.']] },
  image: { title: 'Lock a picture', sub: 'Put a password on a photo', what: ['Puts a password on a picture, such as a photo or a scan.', 'Choose a locked PDF that opens anywhere, or the My Life 1.0 lock that keeps the picture as a picture.'], kinds: ['image'], pick: 'A JPG or PNG picture', methods: ['pdf', 'mylife'], word: 'picture',
    steps: [['Choose a picture', 'Pick it from your phone or from your Files.'], ['Pick how to lock it', 'A locked PDF opens in any PDF app. The My Life 1.0 lock keeps the picture exactly as it is.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'Then share or save the new file. Your original stays as it is.']] },
  text: { title: 'Lock a text file', sub: 'Notes and plain text', what: ['Puts a password on a text file, such as notes (.txt) or a list.', 'Choose a locked PDF that opens anywhere, or the My Life 1.0 lock that keeps the file exactly as it is.'], kinds: ['text'], pick: 'A text file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['mylife', 'pdf', 'zip'], word: 'text file',
    steps: [['Choose a text file', 'Pick it from your phone or from your Files.'], ['Pick how to lock it', 'The My Life 1.0 lock keeps the file as it is. A locked PDF opens in any PDF app. Password ZIP is best to send it to someone.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'Then share or save the new file. Your original stays as it is.']] },
  word: { title: 'Lock a Word file', sub: 'Keeps the layout', what: ['Puts a password on a Word file (.docx).', 'The My Life 1.0 lock keeps every page exactly as it is. A locked ZIP opens in other apps.'], kinds: ['word'], pick: 'A Word file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['mylife', 'zip'], word: 'Word file',
    steps: [['Choose a Word file', 'Pick it from your phone or from your Files.'], ['Pick how to lock it', 'The My Life 1.0 lock keeps the file as it is. Use Password ZIP to send it to someone without My Life 1.0.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'Then share or save the new file. Your original stays as it is.']] },
  sheet: { title: 'Lock an Excel file', sub: 'Keeps the sheets', what: ['Puts a password on an Excel file (.xlsx or .csv).', 'The My Life 1.0 lock keeps every sheet and formula exactly as it is. A locked ZIP opens in other apps.'], kinds: ['sheet'], pick: 'An Excel file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['mylife', 'zip'], word: 'Excel file',
    steps: [['Choose an Excel file', 'Pick it from your phone or from your Files.'], ['Pick how to lock it', 'The My Life 1.0 lock keeps the file as it is. Use Password ZIP to send it to someone without My Life 1.0.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'Then share or save the new file. Your original stays as it is.']] },
  slide: { title: 'Lock a PowerPoint', sub: 'Keeps the slides', what: ['Puts a password on a PowerPoint file (.pptx).', 'The My Life 1.0 lock keeps every slide exactly as it is. A locked ZIP opens in other apps.'], kinds: ['slide'], pick: 'A PowerPoint file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['mylife', 'zip'], word: 'PowerPoint file',
    steps: [['Choose a PowerPoint file', 'Pick it from your phone or from your Files.'], ['Pick how to lock it', 'The My Life 1.0 lock keeps the file as it is. Use Password ZIP to send it to someone without My Life 1.0.'], ['Choose a password', 'Type it twice. It cannot be recovered if you forget it.'], ['Tap Lock the file', 'Then share or save the new file. Your original stays as it is.']] },
  zip: { title: 'Lock into a ZIP', sub: 'Opens in any ZIP app', what: ['Puts any file inside a ZIP that has a password (AES-256).', 'It opens in 7-Zip, WinZip, ZArchiver and most ZIP apps. Best for sending a file to someone.'], kinds: [], pick: 'Any file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['zip'], word: 'file',
    steps: [['Choose a file', 'Any kind of file, from your phone or your Files.'], ['Choose a password', 'Type it twice. Tell the other person the password in a different message.'], ['Tap Lock the file', 'You get a locked ZIP. Your original stays as it is.']] },
  mylife: { title: 'My Life 1.0 lock', sub: 'Any file, strongest', what: ['Locks any file with AES-256. The file stays exactly as it is, with no change to its layout.', 'Only My Life 1.0 can open it again. You also get a recovery code.'], kinds: [], pick: 'Any file, up to ' + K.MAX_LOCK_MB + ' MB', methods: ['mylife'], word: 'file',
    steps: [['Choose a file', 'Any kind of file, from your phone or your Files.'], ['Choose a password', 'Type it twice. You also get a recovery code, shown once. Keep both safe.'], ['Tap Lock the file', 'You get a .mlk file. To open it later, use Unlock My Life 1.0 (it works for Word, Excel, PowerPoint, pictures and any other file).']] },
  any: { title: '', sub: '', what: [], steps: [], kinds: [], pick: '', methods: [], word: '' },
  updf: { title: 'Unlock a PDF', sub: 'Open a PDF that has a password', what: ['Opens a PDF that has a password, and makes a new copy with no password.', 'Works with PDF files locked in My Life 1.0 or in another app.'], kinds: ['.pdf'], pick: 'A locked PDF', methods: [], word: 'PDF',
    steps: [['Choose the locked PDF', 'From your phone or your Files.'], ['Type the password', 'The one used when the PDF was locked.'], ['Tap Unlock the file', 'You get a new PDF with no password. Share it or save it.']] },
  uzip: { title: 'Unlock a ZIP', sub: 'Open a ZIP that has a password', what: ['Opens a ZIP that has a password, and takes out the files inside.', 'Works with locked ZIP files from My Life 1.0 or from other apps.'], kinds: ['.zip'], pick: 'A locked ZIP', methods: [], word: 'ZIP',
    steps: [['Choose the locked ZIP', 'From your phone or your Files.'], ['Type the password', 'The one used when the ZIP was locked.'], ['Tap Unlock the file', 'You get the file (or a new ZIP with no password if there are many). Share it or save it.']] },
  uml: { title: 'Unlock a My Life 1.0 file', sub: 'Open a file with the My Life 1.0 lock', what: ['Opens any file locked with the My Life 1.0 lock (a .mlk file), such as a Word, Excel or PowerPoint file, a picture or a PDF, and gives back the original file.', 'Forgot the password? Use the recovery code shown when the file was locked.'], kinds: ['.mlk'], pick: 'A .mlk file', methods: [], word: 'My Life 1.0 lock file',
    steps: [['Choose the .mlk file', 'From your phone or your Files.'], ['Type the password', 'Or tap Forgot password and use your recovery code, to open the file now or to set a new password.'], ['Tap Unlock the file', 'You get the original file back. Share it or save it.']] },
};
const MIME: Record<string, string> = { pdf: 'application/pdf', zip: 'application/zip', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain', csv: 'text/csv', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const extOf = (n: string) => { const m = /\.([A-Za-z0-9]{1,5})$/.exec(n); return m ? m[1].toLowerCase() : ''; };
const stem = (n: string) => n.replace(/\.[A-Za-z0-9]{1,5}$/, '');

/** AI Studio, Lock & Unlock: put a password on any file, or open a file that has one. All on this phone. */
export function LockSheet({ mode, variant = 'any', onClose }: { mode: 'lock' | 'unlock'; variant?: LockVariant; onClose: () => void }) {
  const lk = mode === 'lock'; const cf = CFG[variant]; const web = Platform.OS === 'web';
  const [file, setFile] = useState<Chosen | null>(null); const [showFiles, setShowFiles] = useState(false);
  const [method, setMethod] = useState<Method>('pdf'); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false); const [rc, setRc] = useState(''); const [copied, setCopied] = useState(false); const [forgot, setForgot] = useState(false); const [fmode, setFmode] = useState(0); const [sec, setSec] = useState('');
  const [guide, setGuide] = useState(true); const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [out, setOut] = useState<P.PdfOut | null>(null);
  const [fst] = useStored<FileStore>('ml_files', EMPTY_FILES); const flist = live(fst || EMPTY_FILES).filter((r) => r.kind !== 'scan' && (!cf.kinds.length || (lk ? cf.kinds.includes(r.kind) : cf.kinds.includes('.' + extOf(r.name)))));
  const kind = file ? kindOf(file.name) : 'other';
  const methods: { k: Method; name: string; sub: string; rec?: boolean }[] = [];
  if (lk) {
    for (const m of cf.methods) {
      if (m === 'pdf') methods.push({ k: 'pdf', name: 'Password PDF', sub: variant === 'text' ? 'The words become a PDF, then it is locked. Opens in any PDF app.' : variant === 'image' ? 'The picture becomes a PDF page, then it is locked. Opens in any PDF app.' : 'Stays a PDF. Opens in any PDF app with the password.' });
      if (m === 'zip') methods.push({ k: 'zip', name: 'Password ZIP', sub: 'The file goes inside a locked ZIP (AES-256). Opens in 7-Zip, WinZip, ZArchiver and most ZIP apps. Choose this to send it to someone.' });
      if (m === 'mylife') methods.push({ k: 'mylife', name: 'My Life 1.0 lock', sub: 'Locked with AES-256. ' + ML });
    }
    if (methods.length > 1) methods[0].rec = true;
  }
  const meth = methods.find((m) => m.k === method) ? method : methods[0] ? methods[0].k : 'zip';
  const [dev, setDev] = useState<null | boolean>(null);
  useEffect(() => { let on = true; setDev(null); if (lk || !forgot || !file) return; (async () => { try { const u = P.b64ToU8(await P.readB64(file.uri)); const inf = K.mylifeInfo(u); if (on) setDev(!!(inf && inf.owner)); } catch (e) { if (on) setDev(false); } })(); return () => { on = false; }; }, [forgot, file && file.uri]);
  const shareLocked = async () => { light(); try { const SH: any = await import('expo-sharing'); if (file && (await SH.isAvailableAsync())) await SH.shareAsync(file.uri, { mimeType: 'application/octet-stream', dialogTitle: 'Send the locked file to the developer' }); } catch (e) { setErr('Could not open the share sheet.'); } };
  const mailDev = () => { light(); Linking.openURL('mailto:' + SUPPORT_EMAIL + '?cc=' + SUPPORT_EMAIL2 + '&subject=' + encodeURIComponent('Help to recover my locked file') + '&body=' + encodeURIComponent('Hello, I forgot the password and the recovery code of a My Life 1.0 locked file. I allowed the developer to help when I locked it. I am attaching the locked file (.mlk). Please send me the helper key.\n\n')).catch(() => setErr('Could not open your email app.')); };
  // One tap: the email app opens with both addresses, the subject, the text and the locked file already attached (Android). Elsewhere it opens a plain email and the person attaches the file.
  const emailDev = async () => {
    light();
    if (file && Platform.OS !== 'web') {
      try {
        const MC: any = await import('expo-mail-composer');
        if (await MC.isAvailableAsync()) {
          await MC.composeAsync({ recipients: [SUPPORT_EMAIL], ccRecipients: [SUPPORT_EMAIL2], subject: 'Help to recover my locked file', body: 'Hello, I forgot the password and the recovery code of a My Life 1.0 locked file. I allowed the developer to help when I locked it. The locked file (.mlk) is attached. Please send me the helper key.\n\n', attachments: [file.uri] });
          return;
        }
      } catch (e) { /* fall back to a plain email below */ }
    }
    mailDev();
  };
  const lsteps = lk ? (meth === 'pdf' ? [kind === 'pdf' ? 'Opening your PDF' : 'Opening your picture', kind === 'pdf' ? 'Checking the pages' : 'Turning it into a PDF page', 'Adding your password', 'Saving the locked PDF'] : meth === 'zip' ? ['Opening your file', 'Packing it into a ZIP', 'Locking it with AES-256', 'Saving the locked ZIP'] : ['Opening your file', 'Making a secret key from your password', 'Scrambling it with AES-256', 'Saving the locked file']) : forgot ? ['Reading the locked file', 'Checking your recovery code', 'Setting the new password', 'Saving the file'] : ['Reading the locked file', 'Checking your password', 'Unlocking it', 'Saving the open file'];
  const reset = () => { setOut(null); setErr(''); setRc(''); setCopied(false); };
  const [pickErr, setPickErr] = useState('');
  const bad = (m: string) => { setPickErr(m); setErr(''); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); };
  const choose = async (f: Chosen | null) => {
    if (!f) return; setPickErr('');
    if (!lk && cf.kinds.length && !cf.kinds.includes('.' + extOf(f.name))) { bad(extOf(f.name) === 'mlk' ? 'This is a My Life 1.0 lock file. Use Unlock My Life 1.0 to open it.' : 'Not valid file. Choose a ' + cf.word + ' (' + cf.pick + '). "' + f.name + '" is not one.'); return; }
    if (lk && cf.kinds.length && !cf.kinds.includes(kindOf(f.name))) { bad('Not valid file. Choose a ' + cf.word + '.'); return; }
    if (!lk && cf.kinds.length === 1 && cf.kinds[0] === '.mlk') { try { const h = await heads(f.uri); const ok = h[0] === 0x4d && h[1] === 0x4c && h[2] === 0x4b && (h[3] === 0x31 || h[3] === 0x32); if (!ok) { bad('Not valid file. "' + f.name + '" is not a file locked with My Life 1.0.'); return; } } catch (e) { /* the check on Unlock still runs */ } }
    setFile(f); setPw(''); setPw2(''); setForgot(false); setFmode(0); setSec(''); reset(); setShowFiles(false); setMethod(cf.methods[0] || 'mylife');
  };
  const phone = async () => { light(); try { const g = await pickFiles(); if (g[0]) choose({ uri: g[0].uri, name: g[0].name, size: g[0].size }); } catch (e) { setErr('Could not open the file picker.'); } };
  const fromFiles = (r: FileRec) => { light(); choose({ uri: r.uri, name: r.name, size: r.size }); };

  const done = async (o: P.PdfOut) => { await holdAnim(); setOut(o); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
  const heads = async (uri: string): Promise<Uint8Array> => { const FS: any = await import('expo-file-system/legacy'); return P.b64ToU8(await FS.readAsStringAsync(uri, { encoding: 'base64', position: 0, length: 16 })); };
  const go = async () => {
    if (!file || web) return; setErr(''); setOut(null);
    if (!lk && forgot) { if (!sec.trim()) { setErr('Type the recovery code.'); return; } if (fmode === 0) { /* open now: no new password */ } else if (pw.length < 4) { setErr('Not valid password. Use at least 4 characters.'); return; } else if (pw !== pw2) { setErr('The two passwords do not match.'); return; } }
    else if (lk) { if (pw.length < 4) { setErr('Not valid password. Use at least 4 characters.'); return; } if (pw !== pw2) { setErr('The two passwords do not match.'); return; } }
    else if (!pw) { setErr('Type the password.'); return; }
    const cap = (meth === 'pdf' && kind === 'pdf' ? P.MAX_PDF_MB : K.MAX_LOCK_MB) * 1048576;
    if (file.size > cap) { setErr(file.name + ' is bigger than ' + Math.round(cap / 1048576) + ' MB.'); return; }
    try {
      const C: any = await import('expo-crypto'); K.setRandom((n) => C.getRandomBytes(n));
      if (lk) {
        if (meth === 'pdf') {
          setBusy('Locking…'); let pdf = '';
          if (kind === 'pdf') pdf = await P.readB64(file.uri);
          else if (kind === 'image') { const r = await P.picturesToPdf([file.uri], 'high'); pdf = r.b64; }
          else { const FS: any = await import('expo-file-system/legacy'); const t = await FS.readAsStringAsync(file.uri); const wo = await P.wordsToPdf(stem(file.name), t); pdf = await P.readB64(wo.uri); }
          const r2 = await P.lockB64(pdf, pw); await done(await P.savePdf(r2.b64, r2.pages, '-locked'));
        } else if (meth === 'zip') {
          setBusy('Locking…'); const data = P.b64ToU8(await P.readB64(file.uri)); const z = K.zipLocked([{ name: file.name, data }], pw); await done(await P.saveFile(P.u8ToB64(z), '.zip', 'application/zip', 'Password ZIP'));
        } else {
          setBusy('Locking… this can take a few seconds'); const data = P.b64ToU8(await P.readB64(file.uri)); const m = await K.mylifeLock(file.name, data, pw, help && OWNER_PUB ? OWNER_PUB : ''); setRc(m.code); await done(await P.saveFile(P.u8ToB64(m.file), '.mlk', 'application/octet-stream', 'My Life 1.0 lock'));
        }
      } else {
        setBusy('Opening…'); const h = await heads(file.uri); const at = (t: string) => t.split('').every((c, i) => h[i] === c.charCodeAt(0));
        if (at('%PDF')) {
          const b = await P.readB64(file.uri); if (!(await P.isLockedB64(b))) { setErr('This PDF is not locked, so there is nothing to open.'); setBusy(''); return; }
          const r = await P.unlockB64(b, pw); await done(await P.savePdf(r.b64, r.pages, '-unlocked'));
        } else if (at('MLK1') || at('MLK2')) {
          setBusy('Opening… this can take a few seconds');
          if (forgot && fmode === 0) { const o2 = await K.mylifeRecoverOpen(P.b64ToU8(await P.readB64(file.uri)), sec); const e2 = extOf(o2.name); await done(await P.saveFile(P.u8ToB64(o2.data), e2 ? '.' + e2 : '', MIME[e2] || 'application/octet-stream', o2.name)); setBusy(''); return; }
          if (forgot) { const nf = await K.mylifeReset(P.b64ToU8(await P.readB64(file.uri)), sec, pw); await done(await P.saveFile(P.u8ToB64(nf), '.mlk', 'application/octet-stream', 'My Life 1.0 lock, new password')); setBusy(''); return; }
          const o = await K.mylifeOpen(P.b64ToU8(await P.readB64(file.uri)), pw); const e = extOf(o.name); await done(await P.saveFile(P.u8ToB64(o.data), e ? '.' + e : '', MIME[e] || 'application/octet-stream', o.name));
        } else if (at('PK')) {
          const z = P.b64ToU8(await P.readB64(file.uri)); if (!K.zipIsLocked(z)) { setErr('This ZIP has no password, so there is nothing to open.'); setBusy(''); return; }
          const items = K.zipOpen(z, pw); if (!items.length) { setErr('The ZIP is empty.'); setBusy(''); return; }
          if (items.length === 1) { const e = extOf(items[0].name); await done(await P.saveFile(P.u8ToB64(items[0].data), e ? '.' + e : '', MIME[e] || 'application/octet-stream', items[0].name)); }
          else await done(await P.saveFile(P.u8ToB64(K.zipPlain(items)), '.zip', 'application/zip', items.length + ' files'));
        } else { setErr('This file has no password that My Life 1.0 can open. It works with locked PDF, ZIP and My Life 1.0 lock files.'); }
      }
    } catch (e: any) {
      const m = String((e && e.message) || ''); if (m === 'password' && !lk) await failWork(1, forgot ? 'The recovery code is not correct.' : 'The password is not correct.');
      setErr(m === 'password' ? (forgot ? 'The recovery code is not correct.' : 'The password is not correct.') : m === 'norecovery' ? 'This file was locked before recovery codes existed, so it has no recovery code.' : m === 'latin' ? 'This text has letters that a PDF cannot write here. Use Password ZIP instead.' : m === 'unsupported' ? 'This kind of lock is not supported.' : m === 'notzip' ? 'This ZIP could not be read. It may be damaged.' : /is encrypted|EncryptedPDF/i.test(m) ? 'This PDF is already locked.' : 'Could not finish. Please try again.');
    }
    setBusy('');
  };
  const share = async () => { if (out && !(await P.sharePdf(out))) setErr('Could not open sharing on this phone.'); };
  const unlockKind = !lk && file ? (extOf(file.name) === 'pdf' ? 'PDF' : extOf(file.name) === 'zip' ? 'ZIP' : extOf(file.name) === 'mlk' ? 'My Life 1.0 lock' : '') : '';

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage right={!busy && (file || out || err || pw || pw2) ? <StartAgain onPress={() => { setFile(null); setPw(''); setPw2(''); setShow(false); setForgot(false); setFmode(0); setSec(''); setHelp(false); setShowFiles(false); reset(); }} /> : undefined} title={cf.title || 'Unlock any file'} sub={cf.sub || 'Open a file that has a password'} onBack={onClose} still>
        {web ? <Notice title="Not available" text="This device cannot lock or unlock files." /> : null}
        <ToolAbout what={cf.what.length ? (cf.what as [string, string]) : ['Opens a file that has a password, and makes a new copy with no password.', 'Works with locked PDF files, locked ZIP files and files locked by My Life 1.0, such as Word, Excel, PowerPoint and pictures.']} />
        <View style={{ marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', backgroundColor: 'rgba(143,233,226,.07)' }}>
          <Pressable onPress={() => { light(); setGuide(!guide); }} accessibilityLabel="How to use" style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>HOW TO USE</Text>
            <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800' }}>{guide ? 'Hide' : 'Show'}</Text>
          </Pressable>
          {guide ? (
            <View style={{ marginTop: 10 }}>
              {(cf.steps.length ? cf.steps : [
                ['Choose the locked file', 'A locked PDF, a locked ZIP or a My Life 1.0 lock file, from your phone or your Files.'],
                ['Type the password', 'The one used when the file was locked.'],
                ['Tap Unlock the file', 'You get a new copy with no password. Share it or save it.'],
              ]).map(([t, d], i) => (
                <View key={t} style={{ flexDirection: 'row', gap: 10, marginTop: i ? 12 : 0 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '800' }}>{i + 1}</Text></View>
                  <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>{d}</Text></View>
                </View>
              ))}
              {lk && (variant === 'word' || variant === 'sheet' || variant === 'slide') ? <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 14 }}>Which one? The My Life 1.0 lock keeps the layout exactly. If you must send the file to someone who does not have My Life 1.0, use Password ZIP.</Text> : null}
            </View>
          ) : null}
        </View>
        <Step n={1} title={cf.steps.length ? cf.steps[0][0] : 'Choose a file'}>
          <Pick icon="permit" title={file ? file.name : 'Choose from your phone'} sub={file ? (unlockKind ? unlockKind + ' · ' : kindMeta(kind).n + ' · ') + P.sizeText(file.size) : cf.pick ? cf.pick : 'A locked PDF, ZIP or My Life 1.0 lock file'} disabled={web || !!busy} onPress={phone} />
          <View style={{ marginTop: 10 }}>
            <Pick icon="permit" title={showFiles ? 'Hide your Files' : 'Choose from Files'} sub={flist.length ? flist.length + (flist.length === 1 ? ' file in your Files' : ' files in your Files') : 'No file in your Files yet'} disabled={web || !!busy || !flist.length} onPress={() => { light(); setShowFiles(!showFiles); }} />
            {showFiles ? flist.slice(0, 60).map((r) => (
              <Pressable key={r.id} onPress={() => fromFiles(r)} accessibilityLabel={r.name}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{kindMeta(r.kind).n + ' · ' + P.sizeText(r.size)}</Text></View></Pressable>
            )) : null}
          </View>
          {pickErr ? <View style={{ marginTop: 10 }}><Note warn t={pickErr} /></View> : null}
        </Step>
        {file && lk && methods.length > 1 ? (
          <Step n={2} title="How to lock it">
            {methods.map((m) => { const on = m.k === meth; return (
              <Pressable key={m.k} onPress={() => { light(); setMethod(m.k); reset(); }} accessibilityLabel={m.name}>
                <View style={{ padding: 14, borderRadius: 16, marginBottom: 8, borderWidth: 1.5, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.16)', backgroundColor: on ? 'rgba(142,168,255,.18)' : 'rgba(255,255,255,.05)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{m.name}</Text>{m.rec ? <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(94,231,181,.2)', borderWidth: 1, borderColor: 'rgba(94,231,181,.6)' }}><Text style={{ color: '#5ee7b5', fontSize: 10.5, fontWeight: '800' }}>Recommended</Text></View> : null}</View>
                  <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{m.sub}</Text>
                </View>
              </Pressable>); })}
          </Step>
        ) : null}
        {file ? (
          <Step n={lk ? (methods.length > 1 ? 3 : 2) : 2} title={lk ? 'Choose a password' : forgot ? (fmode === 0 ? 'Use the recovery code' : 'Set a new password') : 'Type the password'}>
            {!lk && forgot ? <View style={{ marginBottom: 12 }}><EqPills tabs={['Open the file now', 'Set a new password']} index={fmode} onChange={(i: number) => { setFmode(i); setErr(''); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /><Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{fmode === 0 ? 'You get your original file back, open and ready to use.' : 'You get the same locked file, with a new password of your choice.'}</Text></View> : null}
            {lk || !forgot || fmode === 1 ? <Field label={!lk && forgot ? 'NEW PASSWORD' : 'PASSWORD'}><Inp value={pw} onChangeText={(v: string) => { setPw(v); setErr(''); setOut(null); }} placeholder={lk || forgot ? 'At least 4 characters' : 'Password of this file'} secureTextEntry={!show} autoCapitalize="none" /></Field> : null}
            {lk && meth === 'mylife' && OWNER_PUB ? (
              <View style={{ marginTop: 14, borderRadius: 18, borderWidth: 1.5, borderColor: help ? 'rgba(94,231,181,.8)' : 'rgba(255,200,120,.7)', backgroundColor: help ? 'rgba(94,231,181,.1)' : 'rgba(255,200,120,.09)', overflow: 'hidden' }}>
                <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10 }}>
                  <Text style={{ color: help ? '#7ff0c4' : '#ffd593', fontSize: 11.5, fontWeight: '900', letterSpacing: 0.8 }}>IF YOU FORGET EVERYTHING</Text>
                  <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 4 }}>{help ? 'The developer can help you open this file' : 'Nobody can open this file if you forget'}</Text>
                  <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{help ? 'If you forget both the password and the recovery code, send the locked file to the developer and you get a helper key. The developer cannot read what is inside your file.' : 'If you forget both the password and the recovery code, the file is lost forever. Turn this on if the file is important and you want a second chance.'}</Text>
                </View>
                <Pressable onPress={() => { light(); setHelp(!help); }} accessibilityLabel="Allow the developer to help me recover this file" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.12)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                  <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: help ? '#5ee7b5' : 'rgba(255,255,255,.5)', backgroundColor: help ? '#5ee7b5' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{help ? <Text style={{ color: '#0b3a2a', fontSize: 15, fontWeight: '900' }}>✓</Text> : null}</View>
                  <Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '800' }}>Allow the developer to help me recover this file</Text>
                </Pressable>
              </View>
            ) : null}
            {lk ? <Field label="TYPE IT AGAIN"><Inp value={pw2} onChangeText={(v: string) => { setPw2(v); setErr(''); }} placeholder="Same password" secureTextEntry={!show} autoCapitalize="none" /></Field> : null}
            {lk || !forgot || fmode === 1 ? <Pressable onPress={() => { light(); setShow(!show); }} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>{show ? 'Hide the password' : 'Show the password'}</Text></Pressable> : null}
            {!lk && forgot ? <Field label="RECOVERY CODE OR HELPER KEY"><Inp value={sec} onChangeText={(v: string) => { setSec(v); setErr(''); }} placeholder="Recovery code, or the helper key" autoCapitalize="characters" autoCorrect={false} /></Field> : null}
            {!lk && forgot && fmode === 1 ? <Field label="TYPE IT AGAIN"><Inp value={pw2} onChangeText={(v: string) => { setPw2(v); setErr(''); }} placeholder="Same new password" secureTextEntry={!show} autoCapitalize="none" /></Field> : null}
            {!lk && unlockKind === 'My Life 1.0 lock' ? <Pressable onPress={() => { light(); setForgot(!forgot); setErr(''); }} accessibilityLabel="Forgot password" style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: '#ffd593', fontSize: 13, fontWeight: '800' }}>{forgot ? 'I remember the password' : 'Forgot password?'}</Text></Pressable> : null}
            {!lk && forgot ? (
              <View style={{ marginTop: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.07)' }}>
                <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>I lost the password and the recovery code</Text>
                {dev === null ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>Checking this file…</Text> : dev ? (
                  <View>
                    <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>When this file was locked, you allowed the developer to help. Send the locked file to the developer by email. You get back a helper key of 64 letters and numbers. Paste it in the box above, Recovery code or helper key, and set a new password. The helper key opens this one file only. The developer only makes the helper key. Your file stays yours.</Text>
                    <Pressable onPress={emailDev} accessibilityLabel="Email the locked file to the developer" style={({ pressed }) => ({ marginTop: 12, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                      <View style={{ paddingVertical: 14, borderRadius: 14, alignItems: 'center', backgroundColor: 'rgba(142,168,255,.3)', borderWidth: 1, borderColor: 'rgba(142,168,255,.75)' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Email the locked file to the developer</Text></View>
                    </Pressable>
                    <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{(Platform.OS === 'android' ? 'One tap opens your email app with the locked file already attached. It goes to ' : 'This opens your email app. Attach the locked file before you send. It goes to ') + SUPPORT_EMAIL2 + ' with a copy to ' + SUPPORT_EMAIL + '.'}</Text>
                    <Pressable onPress={shareLocked} accessibilityLabel="Send the file another way" style={{ paddingTop: 10 }}><Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>Email app did not open? Send the file another way</Text></Pressable>
                  </View>
                ) : <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>The developer cannot help with this file, because the help option was not turned on when it was locked. Without the password or the recovery code, nobody can open it, and that is what keeps it safe.</Text>}
              </View>
            ) : null}
            {err ? <Note warn t={err} /> : <Note t={lk ? 'Remember it. It cannot be recovered, and it is not saved anywhere. Use letters and numbers that are hard to guess.' : 'Only open files you have the right to open. The new file has no password.'} />}
          </Step>
        ) : null}
        {file ? (
          <Step n={lk ? (methods.length > 1 ? 4 : 3) : 3} title="Make it">
            <Btn label={lk ? 'Lock the file' : forgot ? (fmode === 0 ? 'Open the file' : 'Set the new password') : 'Unlock the file'} disabled={web || !!busy} onPress={go} />
            <Note t="The original file is not changed." />
          </Step>
        ) : null}
        {busy ? <PlainWork label={busy} /> : null}
        {out ? (
          <View style={{ marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(255,255,255,.06)' }}>
            <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{lk ? 'Your file is locked' : /new password/.test(out.label || '') ? 'Your file has a new password' : 'Your file is open'}</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{(out.label ? out.label + ' · ' : '') + P.sizeText(out.bytes)}</Text>
            {!lk && /new password/.test(out.label || '') ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 8, lineHeight: 17 }}>This is still a locked My Life 1.0 file, now with your new password. To get your original file, open Unlock My Life 1.0 again, pick this file and type the new password.</Text> : null}
            {lk && meth === 'mylife' ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 8, lineHeight: 17 }}>Only My Life 1.0 can open this file. Keep the password and the recovery code safe. To open it, use Unlock My Life 1.0 in AI Studio.</Text> : null}
            {lk && meth === 'mylife' && rc ? (
              <View style={{ marginTop: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,213,147,.6)', backgroundColor: 'rgba(255,213,147,.08)' }}>
                <Text style={{ color: '#ffd593', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>RECOVERY CODE</Text>
                <Text selectable style={{ color: W, fontSize: 18, fontWeight: '800', letterSpacing: 1, marginTop: 6 }}>{rc}</Text>
                <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 6 }}>Write it down or save it somewhere safe. It is shown only once. If you forget the password, this code lets you set a new one.</Text>
                <Pressable onPress={async () => { light(); try { const C: any = await import('expo-clipboard'); await C.setStringAsync(rc); setCopied(true); } catch (e) { setErr('Could not copy. Write the code down instead.'); } }} accessibilityLabel="Copy the recovery code" style={{ marginTop: 8, alignSelf: 'flex-start' }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{copied ? 'Copied' : 'Copy the code'}</Text></Pressable>
              </View>
            ) : null}
            <Btn label="Share or save the file" onPress={share} />
          </View>
        ) : null}
      </RecordPage>
    </Modal>
  );
}
