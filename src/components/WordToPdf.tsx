import { holdAnim } from '../lib/liveGate';
import React, { useState } from 'react';
import { View, Modal, Platform } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { Notice } from './PdfIcons';
import { Btn, Note, Step, Pick, StartAgain } from './PdfTools';
import { EqPills } from './TabSlide';
import { ToolAbout } from './ToolAbout';
import { LiveWork } from './LiveWork';
import * as P from '../lib/pdfTools';
import { docxToPdfB64, MAX_DOCX_MB } from '../lib/docxPdf';
import { EMPTY_FILES, live, kindMeta, pickFiles, type FileStore, type FileRec } from '../lib/files';
import { useStored } from '../lib/store';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
type Chosen = { uri: string; name: string; size: number };

/** AI Studio, Word to PDF: make a PDF from a Word (.docx) file, on this phone or online with Adobe. */
export function WordToPdfSheet({ onClose }: { onClose: () => void }) {
  const web = Platform.OS === 'web';
  const [file, setFile] = useState<Chosen | null>(null); const [showFiles, setShowFiles] = useState(false); const [mode, setMode] = useState(0); const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [out, setOut] = useState<P.PdfOut | null>(null); const [notes, setNotes] = useState<string[]>([]);
  const [fst] = useStored<FileStore>('ml_files', EMPTY_FILES); const flist = live(fst || EMPTY_FILES).filter((r) => /\.docx$/i.test(r.name));
  const reset = () => { setOut(null); setErr(''); setNotes([]); };
  const choose = (f: Chosen | null) => {
    if (!f) return; reset(); setShowFiles(false);
    if (!/\.docx$/i.test(f.name)) { setFile(null); setErr('Not valid file. Choose a Word file that ends in .docx. Older .doc files are not supported.'); return; }
    setFile(f);
  };
  const phone = async () => { light(); try { const g = await pickFiles(); if (g[0]) choose({ uri: g[0].uri, name: g[0].name, size: g[0].size }); } catch (e) { setErr('Could not open the file picker.'); } };
  const fromFiles = (r: FileRec) => { light(); choose({ uri: r.uri, name: r.name, size: r.size }); };
  const cap = (mode === 1 ? P.MAX_CONVERT_MB : MAX_DOCX_MB) * 1048576; const big = !!file && file.size > cap;
  const go = async () => {
    if (!file || web || big) return; reset();
    if (mode === 1 && !ok) { setErr('Tick the box to agree to send this file online.'); return; }
    setBusy(mode === 1 ? 'Making the PDF online…' : 'Making the PDF…');
    try {
      const b64 = await P.readB64(file.uri);
      let nts: any = null; let res: P.PdfOut;
      if (mode === 0) { const r = await docxToPdfB64(P.b64ToU8(b64)); nts = r.notes; res = await P.savePdf(r.b64, r.pages, '-from-word'); }
      else res = await P.convertOnline(b64, 'topdf');
      await holdAnim(); if (nts) setNotes(nts); setOut(res); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch (e: any) {
      const m = String((e && e.message) || '');
      setErr(m === 'notdocx' ? 'This is not a Word (.docx) file, or it is damaged.' : m === 'pages' ? 'This document is too long to make on this phone. Try Online (Adobe).' : m === 'login' ? 'Log in first. Online needs your My Life 1.0 account.' : m === 'offline' ? 'Could not reach the internet. Check your connection and try again.' : m === 'user_limit' ? 'You have used all your online conversions for today. Try again tomorrow, or use On this phone.' : m === 'global_limit' ? 'Online conversion has reached its limit for this month. Use On this phone instead.' : m === 'big' ? 'This file is bigger than ' + P.MAX_CONVERT_MB + ' MB for Online.' : m === 'notpdf' ? 'This is not a Word (.docx) file.' : m === 'busy' ? 'The online conversion did not work this time. Please try again later, or use On this phone.' : 'Could not make the PDF. Please try again.');
    }
    setBusy('');
  };
  const share = async () => { if (out && !(await P.sharePdf(out))) setErr('Could not open sharing on this phone.'); };

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage right={!busy && (file || out || err) ? <StartAgain onPress={() => { setFile(null); setShowFiles(false); setOk(false); reset(); }} /> : undefined} title="Word to PDF" sub="Make a PDF from a Word file" onBack={onClose} still>
        {web ? <Notice title="Not available" text="This device cannot make PDFs." /> : null}
        <ToolAbout what={['Turns a Word file (.docx) into a PDF.', 'Choose to make it on this phone, or online with Adobe for a closer match to the original.']} />
        <Step n={1} title="Choose a Word file">
          <Pick icon="permit" title={file ? file.name : 'Choose from your phone'} sub={file ? 'Word file · ' + P.sizeText(file.size) : 'A .docx file'} disabled={web || !!busy} onPress={phone} />
          <View style={{ marginTop: 10 }}>
            <Pick icon="permit" title={showFiles ? 'Hide your Files' : 'Choose from Files'} sub={flist.length ? flist.length + (flist.length === 1 ? ' Word file in your Files' : ' Word files in your Files') : 'No Word file in your Files yet'} disabled={web || !!busy || !flist.length} onPress={() => { light(); setShowFiles(!showFiles); }} />
            {showFiles ? flist.slice(0, 60).map((r) => (
              <Pressable key={r.id} onPress={() => fromFiles(r)} accessibilityLabel={r.name}><View style={{ padding: 12, borderRadius: 14, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}><Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '800' }}>{r.name}</Text><Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{kindMeta(r.kind).n + ' · ' + P.sizeText(r.size)}</Text></View></Pressable>
            )) : null}
          </View>
        </Step>
        {file ? (
          <Step n={2} title="Where to make it">
            <EqPills tabs={['On this phone', 'Online (Adobe)']} index={mode} onChange={(i: number) => { setMode(i); reset(); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} />
            <Note t={mode === 0 ? 'Nothing leaves this phone. Works well for letters, reports and notes with headings, lists, tables and pictures. Columns, text boxes, shapes, headers and footers are simplified, and fonts are replaced with standard ones, so lines and pages can break in a different place. Up to ' + MAX_DOCX_MB + ' MB.' : 'Sent online to Adobe. A closer match to the original layout, but the file leaves this phone. Adobe has a limit, so each person can convert only a few files a day. Up to ' + P.MAX_CONVERT_MB + ' MB.'} />
          </Step>
        ) : null}
        {big ? <Notice title="This file is too big" text={'This choice takes files up to ' + Math.round(cap / 1048576) + ' MB.'} /> : null}
        {file && !big && mode === 1 ? (
          <Step n={3} title="Before you start">
            <Notice title="This file goes online" text="To make the PDF, the Word file is sent over the internet to Adobe, through our server. It is used only for this and is not kept. Do not use it for papers you do not want to leave this phone." />
            <Pressable onPress={() => { light(); setOk(!ok); setErr(''); }} accessibilityLabel="I agree to send this file" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
              <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: ok ? '#8ea8ff' : 'rgba(255,255,255,.4)', backgroundColor: ok ? '#8ea8ff' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{ok ? <Text style={{ color: '#0b1430', fontSize: 15, fontWeight: '900' }}>✓</Text> : null}</View>
              <Text style={{ color: W, fontSize: 13.5, flex: 1, lineHeight: 19 }}>I agree to send this file online to be converted</Text>
            </Pressable>
          </Step>
        ) : null}
        {file && !big ? (
          <Step n={mode === 1 ? 4 : 3} title="Make it">
            <Btn label="Make the PDF" disabled={web || !!busy} onPress={go} />
            <Note t="The original file is not changed." />
          </Step>
        ) : null}
        {err ? <Note warn t={err} /> : null}
        {busy ? <LiveWork label={busy} steps={mode === 1 ? ['Sending the Word file safely', 'Adobe is making the PDF', 'Getting the PDF back', 'Checking it'] : ['Opening the Word file', 'Reading the headings, lists and tables', 'Placing the words and pictures on pages', 'Writing the PDF']} /> : null}
        {out ? (
          <View style={{ marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: '#5ee7b5', backgroundColor: 'rgba(255,255,255,.06)' }}>
            <Text style={{ color: '#5ee7b5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>READY</Text>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 6 }}>Your PDF is ready</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{(out.pages ? out.pages + (out.pages === 1 ? ' page · ' : ' pages · ') : '') + P.sizeText(out.bytes)}</Text>
            {notes.length ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 8, lineHeight: 17 }}>{notes.join(' ') + ' Check the PDF, or try Online (Adobe) for a closer match.'}</Text> : null}
            <Btn label="Share or save the PDF" onPress={share} />
          </View>
        ) : null}
      </RecordPage>
    </Modal>
  );
}
