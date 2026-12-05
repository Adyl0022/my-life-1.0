import React, { useState } from 'react';
import { View, Modal, Platform, ActivityIndicator } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { Notice } from './PdfIcons';
import { Btn, Note, Step, Field, Pick } from './PdfTools';
import * as P from '../lib/pdfTools';
import * as K from '../lib/fileLock';
import { EMPTY_FILES, live, kindMeta, kindOf, pickFiles, type FileStore, type FileRec } from '../lib/files';
import { useStored } from '../lib/store';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Chosen = { uri: string; name: string; size: number };
type Method = 'pdf' | 'zip' | 'mylife';
const MIME: Record<string, string> = { pdf: 'application/pdf', zip: 'application/zip', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain', csv: 'text/csv', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const extOf = (n: string) => { const m = /\.([A-Za-z0-9]{1,5})$/.exec(n); return m ? m[1].toLowerCase() : ''; };
const stem = (n: string) => n.replace(/\.[A-Za-z0-9]{1,5}$/, '');

/** AI Studio, Lock & Unlock: put a password on any file, or open a file that has one. All on this phone. */
export function LockSheet({ mode, onClose }: { mode: 'lock' | 'unlock'; onClose: () => void }) {
  const lk = mode === 'lock'; const web = Platform.OS === 'web';
  const [file, setFile] = useState<Chosen | null>(null); const [showFiles, setShowFiles] = useState(false);
  const [method, setMethod] = useState<Method>('pdf'); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [out, setOut] = useState<P.PdfOut | null>(null);
  const [fst] = useStored<FileStore>('ml_files', EMPTY_FILES); const flist = live(fst || EMPTY_FILES).filter((r) => r.kind !== 'scan');
  const kind = file ? kindOf(file.name) : 'other';
  const methods: { k: Method; name: string; sub: string }[] = [];
  if (lk && file) {
    if (kind === 'pdf') methods.push({ k: 'pdf', name: 'Password PDF', sub: 'Stays a PDF. Opens in any PDF app with the password.' });
    if (kind === 'image') methods.push({ k: 'pdf', name: 'Password PDF', sub: 'The picture becomes a PDF page, then it is locked. Opens in any PDF app.' });
    if (kind === 'text') methods.push({ k: 'pdf', name: 'Password PDF', sub: 'The words become a PDF, then it is locked. Opens in any PDF app.' });
    methods.push({ k: 'zip', name: 'Password ZIP', sub: 'The file goes inside a locked ZIP (AES-256). Opens in 7-Zip, WinZip, ZArchiver and most ZIP apps.' });
    methods.push({ k: 'mylife', name: 'My Life 1.0 lock', sub: 'Locked with AES-256. Only My Life 1.0 can open it again, in Unlock a file.' });
  }
  const meth = methods.find((m) => m.k === method) ? method : methods[0] ? methods[0].k : 'zip';
  const reset = () => { setOut(null); setErr(''); };
  const choose = (f: Chosen | null) => { if (!f) return; setFile(f); setPw(''); setPw2(''); reset(); setShowFiles(false); const k = kindOf(f.name); setMethod(k === 'pdf' || k === 'image' || k === 'text' ? 'pdf' : 'zip'); };
  const phone = async () => { light(); try { const g = await pickFiles(); if (g[0]) choose({ uri: g[0].uri, name: g[0].name, size: g[0].size }); } catch (e) { setErr('Could not open the file picker.'); } };
  const fromFiles = (r: FileRec) => { light(); choose({ uri: r.uri, name: r.name, size: r.size }); };

  const done = async (o: P.PdfOut) => { setOut(o); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
  const heads = async (uri: string): Promise<Uint8Array> => { const FS: any = await import('expo-file-system/legacy'); return P.b64ToU8(await FS.readAsStringAsync(uri, { encoding: 'base64', position: 0, length: 16 })); };
  const go = async () => {
    if (!file || web) return; setErr(''); setOut(null);
    if (lk) { if (pw.length < 4) { setErr('Not valid password. Use at least 4 characters.'); return; } if (pw !== pw2) { setErr('The two passwords do not match.'); return; } }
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
          setBusy('Locking… this can take a few seconds'); const data = P.b64ToU8(await P.readB64(file.uri)); const m = await K.mylifeLock(file.name, data, pw); await done(await P.saveFile(P.u8ToB64(m), '.mlk', 'application/octet-stream', 'My Life 1.0 lock'));
        }
      } else {
        setBusy('Opening…'); const h = await heads(file.uri); const at = (t: string) => t.split('').every((c, i) => h[i] === c.charCodeAt(0));
        if (at('%PDF')) {
          const b = await P.readB64(file.uri); if (!(await P.isLockedB64(b))) { setErr('This PDF is not locked, so there is nothing to open.'); setBusy(''); return; }
          const r = await P.unlockB64(b, pw); await done(await P.savePdf(r.b64, r.pages, '-unlocked'));
        } else if (at('MLK1')) {
          setBusy('Opening… this can take a few seconds'); const o = await K.mylifeOpen(P.b64ToU8(await P.readB64(file.uri)), pw); const e = extOf(o.name); await done(await P.saveFile(P.u8ToB64(o.data), e ? '.' + e : '', MIME[e] || 'application/octet-stream', o.name));
        } else if (at('PK')) {
          const z = P.b64ToU8(await P.readB64(file.uri)); if (!K.zipIsLocked(z)) { setErr('This ZIP has no password, so there is nothing to open.'); setBusy(''); return; }
          const items = K.zipOpen(z, pw); if (!items.length) { setErr('The ZIP is empty.'); setBusy(''); return; }
          if (items.length === 1) { const e = extOf(items[0].name); await done(await P.saveFile(P.u8ToB64(items[0].data), e ? '.' + e : '', MIME[e] || 'application/octet-stream', items[0].name)); }
          else await done(await P.saveFile(P.u8ToB64(K.zipPlain(items)), '.zip', 'application/zip', items.length + ' files'));
        } else { setErr('This file has no password that My Life 1.0 can open. It works with locked PDF, ZIP and My Life 1.0 lock files.'); }
      }
    } catch (e: any) {
      const m = String((e && e.message) || ''); setErr(m === 'password' ? 'The password is not correct.' : m === 'latin' ? 'This text has letters that a PDF cannot write here. Use Password ZIP instead.' : m === 'unsupported' ? 'This kind of lock is not supported.' : m === 'notzip' ? 'This ZIP could not be read. It may be damaged.' : /is encrypted|EncryptedPDF/i.test(m) ? 'This PDF is already locked.' : 'Could not finish. Please try again.');
    }
    setBusy('');
  };
  const share = async () => { if (out && !(await P.sharePdf(out))) setErr('Could not open sharing on this phone.'); };
  const unlockKind = !lk && file ? (extOf(file.name) === 'pdf' ? 'PDF' : extOf(file.name) === 'zip' ? 'ZIP' : extOf(file.name) === 'mlk' ? 'My Life 1.0 lock' : '') : '';

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title={lk ? 'Lock a file' : 'Unlock a file'} sub={lk ? 'Put a password on any file' : 'Open a file that has a password'} onBack={onClose} still>
        {web ? <Notice title="Not available" text="This device cannot lock or unlock files." /> : null}
        <Step n={1} title="Choose a file">
          <Pick icon="permit" title={file ? file.name : 'Choose from your phone'} sub={file ? (unlockKind ? unlockKind + ' · ' : kindMeta(kind).n + ' · ') + P.sizeText(file.size) : lk ? 'Any file, up to ' + K.MAX_LOCK_MB + ' MB' : 'A locked PDF, ZIP or My Life 1.0 lock file'} disabled={web || !!busy} onPress={phone} />
          <View style={{ marginTop: 10 }}>
            <Pick icon="permit" title={showFiles ? 'Hide your Files' : 'Choose from Files'} sub={flist.length ? flist.length + (flist.length === 1 ? ' file in your Files' : ' files in your Files') : 'No file in your Files yet'} disabled={web || !!busy || !flist.length} onPress={() => { light(); setShowFiles(!showFiles); }} />
            {showFiles ? flist.slice(0, 60).map((r) => (
              <Pressable key={r.id} onPress={() => fromFiles(r)} accessibilityLabel={r.name}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{kindMeta(r.kind).n + ' · ' + P.sizeText(r.size)}</Text></View></Pressable>
            )) : null}
          </View>
        </Step>
        {file && lk ? (
          <Step n={2} title="How to lock it">
            {methods.map((m) => { const on = m.k === meth; return (
              <Pressable key={m.k} onPress={() => { light(); setMethod(m.k); reset(); }} accessibilityLabel={m.name}>
                <View style={{ padding: 14, borderRadius: 16, marginBottom: 8, borderWidth: 1.5, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.16)', backgroundColor: on ? 'rgba(142,168,255,.18)' : 'rgba(255,255,255,.05)' }}>
                  <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{m.name}</Text>
                  <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{m.sub}</Text>
                </View>
              </Pressable>); })}
          </Step>
        ) : null}
        {file ? (
          <Step n={lk ? 3 : 2} title={lk ? 'Choose a password' : 'Type the password'}>
            <Field label="PASSWORD"><Inp value={pw} onChangeText={(v: string) => { setPw(v); setErr(''); setOut(null); }} placeholder={lk ? 'At least 4 characters' : 'Password of this file'} secureTextEntry={!show} autoCapitalize="none" /></Field>
            {lk ? <Field label="TYPE IT AGAIN"><Inp value={pw2} onChangeText={(v: string) => { setPw2(v); setErr(''); }} placeholder="Same password" secureTextEntry={!show} autoCapitalize="none" /></Field> : null}
            <Pressable onPress={() => { light(); setShow(!show); }} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: '#b9a0ff', fontSize: 13, fontWeight: '800' }}>{show ? 'Hide the password' : 'Show the password'}</Text></Pressable>
            {err ? <Note warn t={err} /> : <Note t={lk ? 'Remember it. It cannot be recovered, and it is not saved anywhere. Use letters and numbers that are hard to guess.' : 'Only open files you have the right to open. The new file has no password.'} />}
          </Step>
        ) : null}
        {file ? (
          <Step n={lk ? 4 : 3} title="Make it">
            <Btn label={lk ? 'Lock the file' : 'Unlock the file'} disabled={web || !!busy} onPress={go} />
            <Note t="The original file is not changed." />
          </Step>
        ) : null}
        {busy ? <View style={{ marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', flexDirection: 'row', alignItems: 'center', gap: 12 }}><ActivityIndicator color="#b794ff" /><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{busy}</Text></View> : null}
        {out ? (
          <View style={{ marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(255,255,255,.06)' }}>
            <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>{lk ? 'Your file is locked' : 'Your file is open'}</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{(out.label ? out.label + ' · ' : '') + P.sizeText(out.bytes)}</Text>
            {lk && meth === 'mylife' ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 8, lineHeight: 17 }}>Only My Life 1.0 can open this file. Keep the password safe. To open it, use Unlock a file.</Text> : null}
            <Btn label="Share or save the file" onPress={share} />
          </View>
        ) : null}
      </RecordPage>
    </Modal>
  );
}
