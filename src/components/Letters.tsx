// AI Studio > CREATE > Letters. Resignation, leave, complaint, refund and cancel-a-service letters in English or Bahasa Melayu.
// The wording comes from fixed templates filled with what the person types. Everything stays on this phone.
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W, DateField } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { Toggle } from './Toggle';
import { ToolGuide } from './ToolGuide';
import { SearchField } from './Shine';
import { SignPad } from './SignPad';
import { Notice } from './PdfIcons';
import { dim, box, hap, Lab, Btn, Act, DelBtn, AddBtn } from './PaySlipUi';
import { useStored } from '../lib/store';
import { useMySign } from '../lib/mySign';
import { confirmDelete } from '../lib/dialog';
import { dropScanFiles } from '../lib/photo';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { EMPTY_PROFILE } from '../lib/bizDocs';
import { renderLetter } from '../lib/letterHtml';
import { useCompany } from '../lib/useCompany';
import { stampReady, stampUri, stampDims, mergeStamp } from '../lib/stamp';
import { StampPlacer, SignPlacer } from './StampPlacer';
import { picsOf, keepPng, makePdf, pageOne, shareUri, keepInFiles, imageOk, noPicMsg, waitMsg, cleanBizCache, previewPage } from '../lib/bizDocOut';
import { HtmlPreview } from './HtmlPreview';
import { FORMATS, GROUPS, KINDS, layoutsFor, layoutOf, copyLetter, dateText, daysBetween, formatOf, kindOf, langOf, letterFileName, letterIssues, newLetter, searchLetters, templateText, visible, type FieldDef, type Letter, type LetterKind } from '../lib/letter';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';

type Me = { name: string; idNo: string; address: string; phone: string; email: string; sign: string };
const EMPTY_ME: Me = { name: '', idNo: '', address: '', phone: '', email: '', sign: '' };

function Pick({ opts, value, onChange }: { opts: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {opts.map((o) => { const on = o === value; return (
        <Pressable key={o} onPress={() => { hap(); onChange(o); }} accessibilityLabel={o} style={{ marginRight: 8, marginTop: 8 }}>
          <View style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: on ? 'rgba(142,168,255,.32)' : 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{o}</Text></View>
        </Pressable>); })}
    </View>
  );
}

function LetterForm({ letter, isNew, me, onSave, onDelete, onBack }: { letter: Letter; isNew: boolean; me: Me; onSave: (l: Letter) => void; onDelete: () => void; onBack: () => void }) {
  const [l, setL] = useState<Letter>(letter); const [tried, setTried] = useState(false); const [orig] = useState(JSON.stringify(letter));
  const dirty = JSON.stringify(l) !== orig; const issues = letterIssues(l); const meta = kindOf(l.kind);
  const put = (x: Partial<Letter>) => setL({ ...l, ...x }); const setF = (k: string, v: string) => setL({ ...l, f: { ...l.f, [k]: v } });
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you changed on this letter will be lost.', yes: 'Leave' }); else onBack(); };
  const tpl = templateText(l); const shown = l.custom.trim() ? l.custom : tpl;
  // The wording is shown one paragraph per box. It is still stored as one text (paragraphs split by a blank line), so older letters open the same way.
  const [ps, setPs] = useState<string[] | null>(null);
  const paras = ps && l.custom.trim() && ps.join('\n\n') === l.custom ? ps : shown.split(/\n\s*\n/);
  const setParas = (next: string[]) => { const j = next.join('\n\n'); setPs(next); put({ custom: j.trim() === tpl.trim() ? '' : j.slice(0, 4000) }); };
  const field = (d: FieldDef) => (
    <View key={d.k}>
      <Lab t={d.label.toUpperCase()} />
      {d.type === 'date' ? <DateField value={l.f[d.k] || ''} onChange={(v: string) => setF(d.k, v)} />
        : d.type === 'pick' ? <Pick opts={d.opts || []} value={l.f[d.k] || ''} onChange={(v) => setF(d.k, v)} />
        : <Inp value={l.f[d.k] || ''} onChangeText={(v: string) => setF(d.k, v.slice(0, d.type === 'long' ? 1200 : 120))} placeholder={d.ph} multiline={d.type === 'long'} accessibilityLabel={d.label} />}
    </View>
  );
  const n = l.kind === 'leave' && l.f.from ? daysBetween(l.f.from, l.f.to) : 0;
  return (
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <RecordPage title={isNew ? 'New letter' : 'Edit letter'} sub={meta.n} onBack={leave} still>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Letter format</Text>
          <View style={{ marginTop: 10 }}><EqPills tabs={FORMATS.map((x) => x.n)} index={Math.max(0, FORMATS.findIndex((x) => x.k === formatOf(l.format)))} onChange={(i) => put({ format: FORMATS[i].k })} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{formatOf(l.format) === 'my' ? 'Surat rasmi in Bahasa Melayu: sender address, Rujukan, Tarikh, Tuan/Puan, PERKARA, numbered paragraphs. Type what you add in Bahasa Melayu.' : 'Business letter in English, full block style: Dear ..., subject, Yours sincerely. Type what you add in English.'}</Text>
        </View>
        {meta.hint ? <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>{meta.hint}</Text> : null}
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>About you</Text>
          <Lab t="NAME" /><Inp value={l.name} onChangeText={(v: string) => put({ name: v.slice(0, 60) })} placeholder="Full name" autoCapitalize="words" accessibilityLabel="Your name" />
          <Lab t="IC / PASSPORT NUMBER (OPTIONAL)" /><Inp value={l.idNo} onChangeText={(v: string) => put({ idNo: v.slice(0, 20) })} placeholder="Printed under your name if you type it" accessibilityLabel="IC or passport number" />
          <Lab t="ADDRESS (OPTIONAL)" /><Inp value={l.address} onChangeText={(v: string) => put({ address: v.slice(0, 200) })} placeholder="Address" multiline accessibilityLabel="Your address" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="PHONE (OPTIONAL)" /><Inp value={l.phone} onChangeText={(v: string) => put({ phone: cleanPhone(v) })} placeholder="Phone" keyboardType="phone-pad" accessibilityLabel="Phone" /></View>
            <View style={{ flex: 1 }}><Lab t="E-MAIL (OPTIONAL)" /><Inp value={l.email} onChangeText={(v: string) => put({ email: v.slice(0, 80) })} placeholder="E-mail" keyboardType="email-address" autoCapitalize="none" accessibilityLabel="E-mail" /></View>
          </View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Who it is for</Text>
          <Lab t="NAME (OPTIONAL)" /><Inp value={l.toName} onChangeText={(v: string) => put({ toName: v.slice(0, 60) })} placeholder="e.g. Encik Tan" autoCapitalize="words" accessibilityLabel="Name of the person" />
          <Lab t="POSITION (OPTIONAL)" /><Inp value={l.toTitle} onChangeText={(v: string) => put({ toTitle: v.slice(0, 60) })} placeholder="e.g. HR Manager" autoCapitalize="words" accessibilityLabel="Position" />
          <Lab t="COMPANY (OPTIONAL)" /><Inp value={l.toOrg} onChangeText={(v: string) => put({ toOrg: v.slice(0, 80) })} placeholder="Company name" autoCapitalize="words" accessibilityLabel="Company" />
          <Lab t="ADDRESS (OPTIONAL)" /><Inp value={l.toAddr} onChangeText={(v: string) => put({ toAddr: v.slice(0, 200) })} placeholder="Address" multiline accessibilityLabel="Their address" />
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{meta.anyone ? 'You can leave this empty if the letter is for anyone who asks to see it.' : 'Fill in at least one of name, position or company.'}</Text>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{meta.n}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="DATE OF LETTER" /><DateField value={l.date} onChange={(v: string) => put({ date: v })} /></View>
            <View style={{ flex: 1 }}><Lab t="REFERENCE (OPTIONAL)" /><Inp value={l.ref} onChangeText={(v: string) => put({ ref: v.slice(0, 30) })} placeholder="Their reference" accessibilityLabel="Reference" /></View>
          </View>
          {visible(l).map(field)}
          {l.kind === 'leave' && !l.f.days && n > 0 ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{'Counted from the dates: ' + n + (n === 1 ? ' day' : ' days') + ', weekends included. Type the number of days above if it should be different.'}</Text> : null}
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Letter text</Text>
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{l.custom.trim() ? 'You changed this text yourself. The boxes above no longer change it.' : 'Written from what you typed above. Each paragraph has its own box. Change any word, add a paragraph, or remove one.'}</Text>
          {paras.map((c, i) => (
            <View key={i}>
              <Lab t={'PARAGRAPH ' + (i + 1)} />
              <Inp value={c} onChangeText={(v: string) => setParas(paras.map((x, j) => (j === i ? v.slice(0, 1500) : x)))} multiline accessibilityLabel={'Paragraph ' + (i + 1)} style={{ minHeight: 72, textAlignVertical: 'top' }} />
              <Pressable onPress={() => { hap(); confirmDelete('this paragraph', () => setParas(paras.filter((_, j) => j !== i))); }} accessibilityLabel={'Remove paragraph ' + (i + 1)} style={{ height: 36, justifyContent: 'center' }}><Text style={{ color: '#ffb3bf', fontSize: 12.5, fontWeight: '800' }}>Remove this paragraph</Text></Pressable>
            </View>
          ))}
          <AddBtn label="Add a paragraph" onPress={() => setParas([...paras, ''])} />
          {l.custom.trim() ? <Pressable onPress={() => { hap(); confirmDelete('', () => { setPs(null); put({ custom: '' }); }, { title: 'Use the template text again?', message: 'The words you changed are replaced by the text written from the boxes above.', yes: 'Use template' }); }} accessibilityLabel="Use the template text again" style={{ height: 42, justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 13.5, fontWeight: '700' }}>Use the template text again</Text></Pressable> : null}
          <Lab t="ATTACHED (OPTIONAL)" /><Inp value={l.encl} onChangeText={(v: string) => put({ encl: v.slice(0, 120) })} placeholder="e.g. Medical certificate, copy of receipt" accessibilityLabel="Attached" />
          <Lab t="COPY TO (OPTIONAL)" /><Inp value={l.cc} onChangeText={(v: string) => put({ cc: v.slice(0, 120) })} placeholder="Someone who gets a copy" accessibilityLabel="Copy to" />
        </View>
        {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join(' ')} /> : null}
        <Btn label={isNew ? 'Make letter' : 'Save changes'} onPress={() => { if (issues.length) { setTried(true); return; } onSave({ ...l, name: l.name.trim() }); }} />
        {dirty ? <Pressable onPress={() => { hap(); confirmDelete('', () => { setL(letter); setTried(false); }, { title: 'Start again?', message: 'This letter goes back to how it was when you opened it.', yes: 'Start again' }); }} accessibilityLabel="Start again" style={{ marginTop: 12 }}><View style={{ height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(143,233,226,.7)', backgroundColor: 'rgba(45,212,191,.12)' }}><Text style={{ color: '#8fe9e2', fontSize: 15, fontWeight: '800' }}>Start again</Text></View></Pressable> : null}
        {!isNew ? <DelBtn label="Delete this letter" onPress={() => { confirmDelete('this letter', onDelete); }} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>This is a letter you write yourself from a template. It is not legal advice, and it does not quote any law. Read it before you send it.</Text>
      </RecordPage>
    </Modal>
  );
}

function LetterView({ letter, me, onChange, onMe, onEdit, onCopy, onBack }: { letter: Letter; me: Me; onChange: (l: Letter) => void; onMe: (m: Me) => void; onEdit: () => void; onCopy: () => void; onBack: () => void }) {
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const useSign = !!letter.useSign && !!me.sign;
  const [, , cos] = useCompany(); const stamps = cos.list.map((c) => ({ id: c.id, name: c.name, def: cos.profileOf(c.id).stamp })).filter((x) => stampReady(x.def));
  const stampSel = stamps.find((x) => x.id === letter.stampCo); const sdef = stampSel ? mergeStamp(stampSel.def) : null; const sdm = sdef ? stampDims(sdef) : { w: 1, h: 1 }; const sasp = sdm.w / sdm.h;
  const [shot, setShot] = useState(''); const [html, setHtml] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const [sign, setSign] = useState(false);
  const tok = useRef(0); const put = (x: Partial<Letter>) => onChange({ ...letter, ...x });
  const optsFor = async (skip?: 'stamp' | 'sign') => ({ stamp: sdef && skip !== 'stamp' ? stampUri(sdef, 240) : undefined, stampAt: letter.stampAt || { x: 0.62, y: 0.45 }, stampW: letter.stampW || 20, sign: (await picsOf({ ...EMPTY_PROFILE, sign: me.sign })).sign, useSign: useSign && skip !== 'sign', signAt: letter.signAt, signW: letter.signW });
  const build = async () => renderLetter(letter, await optsFor());
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    (async () => {
      try {
        await new Promise((r) => setTimeout(r, 250)); if (dead || id !== tok.current) return;
        setBad(''); const h = await build(); if (dead || id !== tok.current) return; setHtml(h); if (web) return; if (!imageOk()) { setShot(''); return; }
        const r = await previewPage(h, { width: 595, height: 842 }, 'letter-preview', 900); if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setBad('Could not make the preview.'); }
    })();
    return () => { dead = true; };
  }, [JSON.stringify(letter), useSign, me.sign, stampSel ? JSON.stringify(stampSel.def) : '']);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app. The preview above is a web view.'); return; }
    setBusy(true);
    try {
      const name = letterFileName(letter, '.pdf'); const pdf = await makePdf(await build(), { width: 595, height: 842 }, name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad(noPicMsg());
      else { const r = await pageOne(pdf, 1600, letterFileName(letter, '.png')); if (r.pages > 1) setBad('This letter has ' + r.pages + ' pages. A picture shows one page, so please share the PDF.'); else if (!(await shareUri(r.uri, 'image/png', letterFileName(letter, '.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const lays = layoutsFor(letter.format); const lk = lays.some((x) => x.k === layoutOf(letter.layout)) ? layoutOf(letter.layout) : 'std';
  return (
    <Modal animationType="slide" onRequestClose={onBack} statusBarTranslucent>
      <RecordPage title={kindOf(letter.kind).n} sub={dateText(letter.date, langOf(letter)) + '  •  ' + (formatOf(letter.format) === 'my' ? 'Bahasa Melayu' : 'English')} onBack={onBack} still>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 210 / 297, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: '794px', height: '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / 794)); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : Platform.OS === 'ios' && !imageOk() && html ? <HtmlPreview html={html} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>{bad ? 'No preview' : waitMsg()}</Text></View>}
          </View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Template</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{(lays.find((x) => x.k === lk) || lays[0]).sub + '. The words stay the same.'}</Text>
          <View style={{ marginTop: 12 }}><EqPills tabs={lays.map((x) => x.n)} index={Math.max(0, lays.findIndex((x) => x.k === lk))} onChange={(i: number) => { hap(); put({ layout: lays[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View>
        </View>
        {stamps.length ? <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Company stamp</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>For letters from your company. The stamp is the one you made in Company stamp.</Text>
          {stamps.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>{[{ id: '', name: 'No stamp' }, ...stamps].map((x) => { const on = (letter.stampCo || '') === x.id; return (<Pressable key={x.id || 'none'} onPress={() => { hap(); put({ stampCo: x.id }); }} accessibilityLabel={x.name || 'My company'} style={{ marginRight: 8, marginTop: 8 }}><View style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: on ? 'rgba(142,168,255,.32)' : 'rgba(255,255,255,.06)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{x.name || 'My company'}</Text></View></Pressable>); })}</View>
            : <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700' }}>Print my company stamp</Text><Toggle on={!!stampSel} onPress={() => { hap(); put({ stampCo: stampSel ? '' : stamps[0].id }); }} label="Print my company stamp" /></View>}
          {sdef ? <StampPlacer def={sdef} at={letter.stampAt} w={letter.stampW} onChange={(x) => put(x)} name="letter-preview-st" plainHtml={async () => renderLetter(letter, await optsFor('stamp'))} /> : null}
        </View> : null}
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Signature</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>There is always space to sign by hand. You can also print your own signature.</Text>
          {me.sign ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}><Image source={{ uri: me.sign }} style={{ width: 90, height: 44, backgroundColor: '#fff', borderRadius: 8 }} resizeMode="contain" /><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', marginLeft: 12 }}>Print my signature</Text><Toggle on={useSign} onPress={() => { hap(); put({ useSign: !useSign }); }} label="Print my signature" /></View> : null}
          {useSign ? <SignPlacer uri={me.sign} at={letter.signAt} w={letter.signW} onChange={(x) => put(x)} name="letter-preview-sg" plainHtml={async () => renderLetter(letter, await optsFor('sign'))} /> : null}
          <Pressable onPress={() => { hap(); setSign(true); }} accessibilityLabel={me.sign ? 'Draw signature again' : 'Draw my signature'} style={{ marginTop: 12 }}><View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{me.sign ? 'Draw it again' : 'Draw my signature'}</Text></View></Pressable>
          {me.sign ? <Pressable onPress={() => { hap(); confirmDelete('my signature', () => { const o = me.sign; onMe({ ...me, sign: '' }); put({ useSign: false }); dropScanFiles([o]); }, { title: 'Remove my signature?', message: 'It is removed from this phone. Letters you saved as PDF keep it.', yes: 'Remove' }); }} accessibilityLabel="Remove my signature" style={{ height: 36, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove my signature</Text></Pressable> : null}
        </View>
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy} /><Act label="Share picture" onPress={() => run('img')} busy={busy} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy} /><Act label="Edit" onPress={onEdit} busy={busy} /></View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Another letter like this</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Same details and wording, with today's date. You check it before it is saved.</Text>
          <View style={{ marginTop: 10 }}><Act label="Make another like this" onPress={onCopy} busy={busy} /></View>
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Share opens your phone's share menu, so you can send it with any app. Nothing is uploaded by this app.</Text>
        {sign ? <SignPad onClose={() => setSign(false)} onDone={async (uri) => { setSign(false); try { const kept = await keepPng(uri); if (me.sign) dropScanFiles([me.sign]); onMe({ ...me, sign: kept }); put({ useSign: true }); } catch (e) { setBad('Could not keep the signature.'); } }} /> : null}
      </RecordPage>
    </Modal>
  );
}

export function LettersSheet({ onClose }: { onClose: () => void }) {
  const [all, setAll] = useStored<Letter[]>('ml_letters', []); const list = (Array.isArray(all) ? all : []).filter((x) => x && x.id && x.kind).sort((a, b) => b.made - a.made);
  const [me, setMeRaw] = useStored<Me>('ml_letterme', EMPTY_ME); const ms = useMySign(); const mine = { ...EMPTY_ME, ...(me && typeof me === 'object' ? me : {}), sign: ms.sign };
  // The signature is the one shared signature. What is saved with the sender details keeps its old value, and is not deleted.
  const setMe = (m: Me) => { if (m.sign !== ms.sign) ms.set(m.sign); setMeRaw({ ...m, sign: (me && typeof me === 'object' && me.sign) || '' }); };
  const [held, setHeld] = useState('');
  const [form, setForm] = useState<{ l: Letter; isNew: boolean } | null>(null); const [viewId, setViewId] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { cleanBizCache(); }, []);
  const found = searchLetters(list, q);
  const start = (k: LetterKind) => setForm({ l: newLetter(k, 'intl', { name: mine.name, idNo: mine.idNo, address: mine.address, phone: mine.phone, email: mine.email }), isNew: true });
  const upsert = (l: Letter) => setAll([l, ...list.filter((y) => y.id !== l.id)]);
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Letters" sub="Official letters, ready to send" onBack={onClose} still>
        <ToolGuide what="Writes an official letter as a PDF in a recognised format, in Bahasa Melayu (surat rasmi) or in English (business letter). Work, home, money, shops and requests: 15 kinds of letter." steps={['Tap the kind of letter you need.', 'Choose Bahasa Melayu or English, then type your details, who the letter is for, and the few facts it needs.', 'Read the letter text. You can change any word.', 'Tap Make letter and add your signature if you like.', 'Share the PDF, share a picture, or save it in Files.']} note="The wording comes from fixed templates, not from AI. It is not legal advice. Everything stays on this phone." />
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Write a letter</Text>
          {GROUPS.map((g) => (<View key={g} style={{ marginTop: 14 }}><Text style={{ color: dim, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 }}>{g.toUpperCase()}</Text>{KINDS.filter((k) => k.grp === g).map((k) => (
            <Pressable key={k.k} onPress={() => { hap(); start(k.k); }} accessibilityLabel={k.n} style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{k.n}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 3 }}>{k.sub}</Text></View>
                <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 20 }}>{'›'}</Text>
              </View>
            </Pressable>
          ))}</View>))}
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>My letters</Text>
          {list.length > 4 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by kind, name or company" /></View> : null}
          {list.length > 0 && found.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
          {list.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>The letters you make are kept here, on this phone only.</Text> : found.map((x) => (
            <Pressable key={x.id} onPress={() => { hap(); setViewId(x.id); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={kindOf(x.kind).n + ' ' + dateText(x.date, langOf(x))} style={{ marginTop: 10 }}>
              <View style={{ padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                <Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{kindOf(x.kind).n + (x.toOrg.trim() || x.toName.trim() ? '  •  ' + (x.toOrg.trim() || x.toName.trim()) : '')}</Text>
                <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{dateText(x.date, langOf(x)) + '  •  ' + (formatOf(x.format) === 'my' ? 'Bahasa Melayu' : 'English')}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Letters, including your IC number and address if you type them, stay on this phone only. They are not synced or sent anywhere. Reset all data and Delete account remove them.</Text>
      </RecordPage>
      {viewId && list.find((y) => y.id === viewId) && !form ? <LetterView key={viewId} letter={list.find((y) => y.id === viewId)!} me={mine} onChange={upsert} onMe={setMe} onEdit={() => setForm({ l: list.find((y) => y.id === viewId)!, isNew: false })} onCopy={() => setForm({ l: copyLetter(list.find((y) => y.id === viewId)!), isNew: true })} onBack={() => setViewId('')} /> : null}
      {held && list.find((y) => y.id === held) ? (() => { const x = list.find((y) => y.id === held)!; return <HoldMenu head={kindOf(x.kind).n + (x.toOrg.trim() || x.toName.trim() ? '  •  ' + (x.toOrg.trim() || x.toName.trim()) : '')} sub={dateText(x.date, langOf(x))} what="this letter" onOpen={() => { setViewId(x.id); }} onDelete={() => { setAll(list.filter((y) => y.id !== x.id)); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <LetterForm key={form.l.id} letter={form.l} isNew={form.isNew} me={mine} onSave={(l) => { upsert(l); setMe({ ...mine, name: l.name, idNo: l.idNo, address: l.address, phone: l.phone, email: l.email }); setForm(null); setViewId(l.id); }} onDelete={() => { setAll(list.filter((y) => y.id !== form.l.id)); setForm(null); setViewId(''); }} onBack={() => setForm(null)} /> : null}
    </Modal>
  );
}
