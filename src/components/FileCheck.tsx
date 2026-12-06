/** AI Studio, File info for every kind of file: what is inside, whether it is safe to open, and whether it is safe to share. All on the phone. */
import { holdAnim } from '../lib/liveGate';
import React, { useEffect, useRef, useState } from 'react';
import { LiveWork } from './LiveWork';
import { View, ActivityIndicator } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { LineIcon } from './LineIcon';
import { W } from './Ui';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../lib/haptics';
import { scanBytes, cleanImage, cleanOffice, extOf, MAX_MB, type Scan, type Finding, type Level } from '../lib/fileSafety';
import { b64ToU8, u8ToB64 } from '../lib/pdfTools';
import { deliver, fileStamp } from '../lib/exporter';

const dim = 'rgba(255,255,255,.62)';
const GREEN = '#5ee7b5', AMBER = '#ffb36b', RED = '#ff6b81', BLUE = '#8ea8ff';
const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const card = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', docm: 'application/vnd.ms-word.document.macroEnabled.12', xlsm: 'application/vnd.ms-excel.sheet.macroEnabled.12', pptm: 'application/vnd.ms-powerpoint.presentation.macroEnabled.12' };

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={{ ...card, marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(142,168,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{n}</Text></View>
        <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}
const lvCol = (l: Level) => (l === 'danger' ? RED : l === 'caution' ? AMBER : BLUE);
const lvName = (l: Level) => (l === 'danger' ? 'DANGER' : l === 'caution' ? 'TAKE CARE' : 'GOOD TO KNOW');

function Finds({ list }: { list: Finding[] }) {
  return (
    <>
      {list.map((f, i) => (
        <View key={f.title + i} style={{ marginTop: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: lvCol(f.level) + '88', backgroundColor: lvCol(f.level) + '18' }}>
          <Text style={{ color: lvCol(f.level), fontSize: 10, fontWeight: '800', letterSpacing: 1.3 }}>{lvName(f.level)}</Text>
          <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 2 }}>{f.title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>{f.why}</Text>
        </View>
      ))}
    </>
  );
}
const Verdict = ({ col, head, text }: { col: string; head: string; text: string }) => (
  <View style={{ padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: col, backgroundColor: col + '22' }}>
    <Text style={{ color: col, fontSize: 18, fontWeight: '800' }}>{head}</Text>
    <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 18, marginTop: 3 }}>{text}</Text>
  </View>
);

/** Shows the three answers for a scanned file: what is in it, safe to open, safe to share. */
export function ScanReport({ s, startAt = 2, about = true }: { s: Scan; startAt?: number; about?: boolean }) {
  const a0 = about ? 1 : 0;
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const risk = s.findings.filter((f) => f.kind === 'risk'); const priv = s.findings.filter((f) => f.kind === 'privacy');
  const cleanCopy = async (bytes: Uint8Array | null, name: string) => {
    if (!bytes) { setMsg('A clean copy could not be made for this file.'); return; }
    const ok = await deliver('Document-my-life-clean-' + fileStamp() + '.' + extOf(name), MIME[extOf(name)] || 'application/octet-stream', u8ToB64(bytes), true);
    setMsg(ok ? 'A clean copy is ready to share. The original file was not changed.' : 'The clean copy could not be shared. Please try again.');
  };
  return (
    <>
      {about ? <Step n={startAt} title="About this file">
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 18, marginBottom: 6 }}>Read on this phone. Nothing is sent anywhere and nothing is changed. "Not in this file" or "None found" means the app looked and the detail is not there. When the app cannot read something, it says so.</Text>
        {s.groups.map((g) => (
          <View key={g.title} style={{ marginTop: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4, marginBottom: 2 }}>{g.title}</Text>
            {g.rows.map(([l, v], i) => (
              <View key={l + i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                <Text style={{ color: dim, fontSize: 13, width: 112 }}>{l}</Text>
                <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700', textAlign: 'right' }}>{v}</Text>
              </View>
            ))}
          </View>
        ))}
      </Step> : null}
      <Step n={startAt + a0} title="Safe to open?">
        {s.open === 'clear' ? <Verdict col={GREEN} head="No warning signs found" text="Nothing in this file matched the tricks this check looks for. That is a good sign, not a guarantee." />
          : s.open === 'caution' ? <Verdict col={AMBER} head="Take care" text="This file has something that deserves a second look before you open it. Read the points below." />
          : <Verdict col={RED} head="Do not open this file" text="It shows clear signs of malware or a trick. Delete it, and do not open it on a computer or phone you care about." />}
        {risk.length ? <Finds list={risk} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12 }}>This is a check for warning signs, not a full antivirus scan. It can find hidden programs, macros, scripts that start by themselves, disguised names, dangerous ZIPs and the standard antivirus test file. It has no list of every known virus, so a file with no warnings can still be harmful. Only open files from people you trust, and keep Google Play Protect on.</Text>
      </Step>
      <Step n={startAt + a0 + 1} title="Safe to share?">
        {s.share === 'stop' ? <Verdict col={RED} head="Do not share this file" text="It may harm whoever opens it. See the warnings above." />
          : s.share === 'clean' ? <Verdict col={AMBER} head="It gives away personal details" text="Anyone you send it to can read the details below. You can remove them first." />
          : <Verdict col={GREEN} head="Nothing personal found" text="No names, places or hidden notes were found that this check looks for." />}
        {priv.length ? <Finds list={priv} /> : null}
        {s.share !== 'stop' && s.canClean ? (
          <Pressable onPress={async () => { if (busy) return; light(); setBusy(true); setMsg(''); await fileCleanRun(s, cleanCopy); setBusy(false); }} accessibilityLabel="Make a clean copy" style={{ marginTop: 14, opacity: busy ? 0.6 : 1 }}>
            <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>Make a clean copy to share</Text>}
            </LinearGradient>
          </Pressable>
        ) : null}
        {s.share !== 'stop' && s.canClean ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>The copy has your {s.cleanWhat} taken out. The picture or text itself is not changed, and your original stays as it is.{s.type === 'zip' ? ' Comments and tracked changes stay in: remove those in Word, Excel or PowerPoint.' : ''}</Text> : null}
        {s.share === 'clean' && !s.canClean ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>This app cannot remove these details from this kind of file. Open it in the app that made it and remove them there, or share it as a PDF.</Text> : null}
        {msg ? <Text style={{ color: msg.startsWith('A clean copy is ready') ? GREEN : AMBER, fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>{msg}</Text> : null}
      </Step>
    </>
  );
}

// The picked bytes are kept here only while the screen is open.
let KEEP: { name: string; bytes: Uint8Array } | null = null;
async function fileCleanRun(s: Scan, go: (b: Uint8Array | null, name: string) => Promise<void>) {
  if (!KEEP) return go(null, '');
  const k = KEEP;
  if (s.type === 'jpeg' || s.type === 'png') return go(cleanImage(k.bytes, s.type), k.name);
  if (s.type === 'zip') return go(cleanOffice(k.bytes), k.name);
  return go(null, k.name);
}

export async function readPicked(uri: string, size: number): Promise<Uint8Array> {
  if (typeof document !== 'undefined' && /^(blob|data):/.test(uri)) return new Uint8Array(await (await fetch(uri)).arrayBuffer());
  const FS = await import('expo-file-system/legacy');
  const b64 = await FS.readAsStringAsync(uri, { encoding: 'base64' as any });
  return b64ToU8(b64);
}

/** The "Another file" side of File info: any picture, Word, Excel, PowerPoint, ZIP or text file. */
export function FileCheck() {
  const [file, setFile] = useState<{ uri: string; name: string; size: number } | null>(null);
  const [scan, setScan] = useState<Scan | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => () => { KEEP = null; }, []);
  const choose = async () => {
    light(); setErr('');
    try {
      const DP = await import('expo-document-picker');
      const r: any = await DP.getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const a = r.assets[0]; const f = { uri: String(a.uri), name: String(a.name || 'File'), size: Number(a.size) || 0 };
      setScan(null);
      if (f.size > MAX_MB * 1048576) { setFile(f); setErr(f.name + ' is bigger than ' + MAX_MB + ' MB.'); return; }
      setFile(null); setBusy(true);
      setTimeout(async () => {
        let sc: any = null; try { const bytes = await readPicked(f.uri, f.size); KEEP = { name: f.name, bytes }; sc = scanBytes(f.name, bytes); }
        catch (e) { setErr('This file could not be read. Please try another.'); }
        await holdAnim(6200); setFile(f); if (sc) setScan(sc); setBusy(false);
      }, 60);
    } catch (e) { setErr('Could not open the file picker.'); }
  };
  return (
    <>
      <Step n={1} title="Choose a file">
        <Pressable onPress={choose} accessibilityLabel="Choose a file">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(142,168,255,.55)', backgroundColor: 'rgba(142,168,255,.08)' }}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(142,168,255,.25)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={'permit' as any} c="#fff" size={21} /></View>
            <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{file ? file.name : 'Choose any file'}</Text><Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 2 }}>{file ? 'Tap to choose another' : 'Pictures, Word, Excel, PowerPoint, ZIP and text files'}</Text>{file ? null : <Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{'Up to ' + MAX_MB + ' MB'}</Text>}</View>
            <Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>Choose</Text>
          </View>
        </Pressable>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>The file stays on this phone. Its temporary copy is removed a few minutes after you leave this tool.</Text>
        {busy ? <LiveWork label="Looking inside the file…" steps={['Opening the file', 'Reading what is inside', 'Looking for names and places', 'Checking for warning signs']} /> : null}
        {err ? <Text style={{ color: AMBER, fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>{err}</Text> : null}
      </Step>
      {scan ? <ScanReport s={scan} /> : null}
    </>
  );
}

/** The same safety answers for a PDF, shown under its details. */
export function PdfSafety({ uri, name, size, n, onDone }: { uri: string; name: string; size: number; n: number; onDone?: (uri: string) => void }) {
  const [scan, setScan] = useState<Scan | null>(null); const [err, setErr] = useState('');
  const key = useRef('');
  useEffect(() => {
    if (key.current === uri) return; key.current = uri; setScan(null); setErr('');
    if (size > MAX_MB * 1048576) { if (onDone) onDone(uri); return; }
    const t = setTimeout(async () => {
      let sc: Scan | null = null, bad = false;
      try { const bytes = await readPicked(uri, size); KEEP = { name, bytes }; sc = scanBytes(name, bytes); } catch (e) { bad = true; }
      await holdAnim(6200);
      if (key.current !== uri) return;
      if (bad) setErr('The safety check could not read this file.'); else setScan(sc);
      if (onDone) onDone(uri);
    }, 120);
    return () => clearTimeout(t);
  }, [uri]);
  if (err) return <Step n={n} title="Safe to open and share?"><Text style={{ color: AMBER, fontSize: 12.5 }}>{err}</Text></Step>;
  if (!scan) return <Step n={n} title="Safe to open and share?"><LiveWork label="Checking the file…" steps={['Opening the file', 'Looking for hidden parts', 'Checking for warning signs', 'Writing what it found']} /></Step>;
  // the details of the PDF are already shown above, so only the two answers are drawn
  return <ScanReport s={scan} startAt={n} about={false} />;
}
