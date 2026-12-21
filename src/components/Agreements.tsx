// AI Studio > CREATE > Agreement. A simple money agreement (acknowledgment of debt or loan) in Bahasa Melayu or English, with two signatures and two witnesses.
// Written from a template. It is not legal advice. Everything stays on this phone (ml_agreements).
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W, DateField } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { ToolGuide } from './ToolGuide';
import { SearchField } from './Shine';
import { Notice } from './PdfIcons';
import { AmountField } from './AmountField';
import { dim, box, hap, Lab, Btn, Act, DelBtn, AddBtn, AgainBtn } from './PaySlipUi';
import { useStored } from '../lib/store';
import { confirmDelete } from '../lib/dialog';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { makePdf, pageOne, shareUri, keepInFiles, imageOk, noPicMsg, waitMsg, previewPage } from '../lib/bizDocOut';
import { HtmlPreview } from './HtmlPreview';
import { dateText } from '../lib/letter';
import { renderAgreement } from '../lib/agreementHtml';
import { AG_FORMATS, AG_KINDS, agFileName, agIssues, agSearch, baseClauses, copyAg, fmtOf, instalments, kindOfAg, labels, newAgreement, type AgKind, type Agreement, type Party } from '../lib/agreement';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';
import { cs } from '../lib/region';

const toMoney = (c: number, cur: string) => (cur.trim() ? cur.trim() + ' ' : '') + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function PartyBox({ title, hint, p, onChange }: { title: string; hint: string; p: Party; onChange: (p: Party) => void }) {
  return (
    <View style={box}>
      <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{title}</Text>
      <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{hint}</Text>
      <Lab t="FULL NAME" /><Inp value={p.name} onChangeText={(v: string) => onChange({ ...p, name: v.slice(0, 80) })} placeholder="As in the IC" autoCapitalize="words" accessibilityLabel={title + ' name'} />
      <Lab t="IC / PASSPORT NUMBER (OPTIONAL)" /><Inp value={p.idNo} onChangeText={(v: string) => onChange({ ...p, idNo: v.slice(0, 20) })} placeholder="Printed in the agreement if you type it" accessibilityLabel={title + ' IC number'} />
      <Lab t="ADDRESS (OPTIONAL)" /><Inp value={p.address} onChangeText={(v: string) => onChange({ ...p, address: v.slice(0, 200) })} placeholder="Address" multiline accessibilityLabel={title + ' address'} />
      <Lab t="PHONE (OPTIONAL)" /><Inp value={p.phone} onChangeText={(v: string) => onChange({ ...p, phone: cleanPhone(v) })} placeholder="Phone" keyboardType="phone-pad" accessibilityLabel={title + ' phone'} />
    </View>
  );
}

function Editor({ item, isNew, onSave, onDelete, onBack }: { item: Agreement; isNew: boolean; onSave: (a: Agreement) => void; onDelete: () => void; onBack: () => void }) {
  const [a, setA] = useState<Agreement>(item); const [orig] = useState(JSON.stringify(item)); const [tried, setTried] = useState(false);
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const [html, setHtml] = useState(''); const [shot, setShot] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const tok = useRef(0);
  const dirty = JSON.stringify(a) !== orig; const issues = agIssues(a); const L = labels(a); const ms = fmtOf(a.format) === 'my';
  const put = (x: Partial<Agreement>) => { setNote(''); setBad(''); setA({ ...a, ...x }); };
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you changed on this agreement will be lost.', yes: 'Leave' }); else onBack(); };
  const inst = instalments(a);
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    (async () => {
      try {
        await new Promise((r) => setTimeout(r, 400)); if (dead || id !== tok.current) return;
        const h = renderAgreement(a); setHtml(h); if (web || !imageOk()) { setShot(''); return; }
        const r = await previewPage(h, { width: 595, height: 842 }, 'agreement-preview', 900); if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setShot(''); }
    })();
    return () => { dead = true; };
  }, [JSON.stringify(a)]);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (issues.length) { setTried(true); return; }
    if (web) { setBad('Making files works in the Android app. The preview below is a web view.'); return; }
    setBusy(true);
    try {
      const name = agFileName('.pdf'); const pdf = await makePdf(renderAgreement(a), { width: 595, height: 842 }, name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad(noPicMsg());
      else { const r = await pageOne(pdf, 1600, agFileName('.png')); if (r.pages > 1) setBad('This agreement has ' + r.pages + ' pages. A picture shows one page, so please share the PDF.'); else if (!(await shareUri(r.uri, 'image/png', agFileName('.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  return (
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <RecordPage title={isNew ? 'New agreement' : 'Edit agreement'} sub={kindOfAg(a.kind).n} onBack={leave} still>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Language</Text>
          <View style={{ marginTop: 10 }}><EqPills tabs={AG_FORMATS.map((x) => x.n)} index={Math.max(0, AG_FORMATS.findIndex((x) => x.k === fmtOf(a.format)))} onChange={(i) => { hap(); put({ format: AG_FORMATS[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{ms ? 'Perjanjian dalam Bahasa Melayu.' : 'The agreement is written in English.'}</Text>
        </View>
        <PartyBox title={L.a} hint={a.kind === 'debt' ? 'The person who is owed the money.' : 'The person who lends the money.'} p={a.a} onChange={(p) => put({ a: p })} />
        <PartyBox title={L.b} hint={a.kind === 'debt' ? 'The person who owes the money.' : 'The person who borrows the money.'} p={a.b} onChange={(p) => put({ b: p })} />
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>The money</Text>
          <Lab t="CURRENCY" /><Inp value={a.cur} onChangeText={(v: string) => put({ cur: v.slice(0, 5) })} placeholder={cs().trim()} autoCapitalize="characters" accessibilityLabel="Currency" />
          <Lab t="AMOUNT" /><AmountField value={a.amount} onChangeText={(v) => put({ amount: v })} label="Amount" />
          <Lab t="WHAT IT IS FOR (OPTIONAL)" /><Inp value={a.reason} onChangeText={(v: string) => put({ reason: v.slice(0, 120) })} placeholder="For example: a car repair" accessibilityLabel="What it is for" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="DATE OF AGREEMENT" /><DateField value={a.date} onChange={(v: string) => put({ date: v })} /></View>
            <View style={{ flex: 1 }}><Lab t="PLACE (OPTIONAL)" /><Inp value={a.place} onChangeText={(v: string) => put({ place: v.slice(0, 60) })} placeholder="Town" autoCapitalize="words" accessibilityLabel="Place" /></View>
          </View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>How it is paid back</Text>
          <View style={{ marginTop: 10 }}><EqPills tabs={['All at once', 'Every month']} index={a.plan === 'lump' ? 0 : 1} onChange={(i) => { hap(); put({ plan: i === 0 ? 'lump' : 'monthly' }); }} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
          {a.plan === 'lump' ? (<><Lab t="PAY BACK ON OR BEFORE" /><DateField value={a.due} onChange={(v: string) => put({ due: v })} /></>) : (<>
            <Lab t="AMOUNT OF EACH PAYMENT" /><AmountField value={a.instalment} onChangeText={(v) => put({ instalment: v })} label="Each payment" />
            <Lab t="DATE OF THE FIRST PAYMENT" /><DateField value={a.first} onChange={(v: string) => put({ first: v })} />
            {inst.n > 0 && inst.n <= 600 ? <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{inst.n + ' payments' + (inst.last !== inst.each ? '. The last one is the balance: ' + toMoney(inst.last, a.cur) + '.' : '.')}</Text> : null}
          </>)}
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>No interest is added. Lending money with interest may need a licence, so this template does not do it.</Text>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Witnesses</Text>
          <Lab t="WITNESS 1 (OPTIONAL)" /><Inp value={a.wit1} onChangeText={(v: string) => put({ wit1: v.slice(0, 80) })} placeholder="Name. Leave empty to sign by hand" autoCapitalize="words" accessibilityLabel="Witness 1" />
          <Lab t="WITNESS 2 (OPTIONAL)" /><Inp value={a.wit2} onChangeText={(v: string) => put({ wit2: v.slice(0, 80) })} placeholder="Name. Leave empty to sign by hand" autoCapitalize="words" accessibilityLabel="Witness 2" />
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Wording</Text>
          <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>Each numbered paragraph has its own box. Change any word, add a paragraph of your own, or remove one.</Text>
          {(a.cl || baseClauses(a)).map((c, i, all) => (
            <View key={i}>
              <Lab t={'PARAGRAPH ' + (i + 1)} />
              <Inp value={c} onChangeText={(v: string) => put({ cl: all.map((x, j) => (j === i ? v.slice(0, 700) : x)) })} multiline accessibilityLabel={'Paragraph ' + (i + 1)} />
              <Pressable onPress={() => { hap(); confirmDelete('this paragraph', () => put({ cl: all.filter((_, j) => j !== i) })); }} accessibilityLabel={'Remove paragraph ' + (i + 1)} style={{ height: 36, justifyContent: 'center' }}><Text style={{ color: '#ffb3bf', fontSize: 12.5, fontWeight: '800' }}>Remove this paragraph</Text></Pressable>
            </View>
          ))}
          <AddBtn label="Add a paragraph" onPress={() => put({ cl: [...(a.cl || baseClauses(a)), ''] })} />
          {a.cl ? (
            <>
              <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 10 }}>This is your own wording. If you change the amount, dates or names above, these paragraphs will not change by themselves.</Text>
              <Pressable onPress={() => { hap(); confirmDelete('', () => put({ cl: undefined }), { title: 'Write the paragraphs again?', message: 'Your own wording is removed and the paragraphs are written again from the boxes above.', yes: 'Write again' }); }} accessibilityLabel="Write the paragraphs again" style={{ height: 40, justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>Write the paragraphs again from the boxes above</Text></Pressable>
            </>) : null}
        </View>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 210 / 297, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: '794px', height: '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / 794)); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : Platform.OS === 'ios' && !imageOk() && html ? <HtmlPreview html={html} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>{waitMsg()}</Text></View>}
          </View>
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Page 1. A longer agreement continues on page 2 in the PDF.</Text>
        </View>
        {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join(' ')} /> : null}
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy} /><Act label="Share picture" onPress={() => run('img')} busy={busy} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy} /></View>
        <View style={{ marginTop: 12 }}><Btn label={isNew ? 'Keep this agreement' : 'Save changes'} onPress={() => { if (issues.length) { setTried(true); return; } onSave({ ...a, a: { ...a.a, name: a.a.name.trim() }, b: { ...a.b, name: a.b.name.trim() } }); }} /></View>
        {dirty ? <AgainBtn onPress={() => confirmDelete('', () => { setA(item); setTried(false); setNote(''); setBad(''); }, { title: 'Start again?', message: 'This agreement goes back to how it was when you opened it.', yes: 'Start again' })} /> : null}
        {!isNew ? <DelBtn label="Delete this agreement" onPress={() => { confirmDelete('this agreement', onDelete); }} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>This is a plain template, not legal advice. Read every point before you sign, and keep one signed copy each. Some agreements need stamp duty or a lawyer. If the amount is big, ask a lawyer or the stamp office (LHDN).</Text>
      </RecordPage>
    </Modal>
  );
}

export function AgreementsSheet({ onClose }: { onClose: () => void }) {
  const [all, setAll] = useStored<Agreement[]>('ml_agreements', []); const list = (Array.isArray(all) ? all : []).filter((x) => x && x.id && x.kind).sort((x, y) => y.made - x.made);
  const [held, setHeld] = useState('');
  const [q, setQ] = useState(''); const [form, setForm] = useState<{ a: Agreement; isNew: boolean } | null>(null); const found = agSearch(list, q);
  const upsert = (a: Agreement) => { const rest = list.filter((x) => x.id !== a.id); setAll([{ ...a, made: Date.now() }, ...rest]); };
  const start = (k: AgKind) => setForm({ a: newAgreement(k, 'intl'), isNew: true });
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Agreement" sub="Debt and loan, two signatures" onBack={onClose} still>
        <ToolGuide what="Writes a simple money agreement as a PDF, in Bahasa Melayu or English: an acknowledgment of debt (akuan hutang) or a loan agreement. It has space for two signatures and two witnesses." steps={['Tap the kind of agreement.', 'Type the two people, the amount and how it is paid back.', 'Check the page. Add your own terms if you need to.', 'Tap Share PDF, Share picture or Save in Files, print it and sign it by hand.']} note="A plain template, not legal advice. Everything stays on this phone." />
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Make an agreement</Text>
          {AG_KINDS.map((k) => (
            <Pressable key={k.k} onPress={() => { hap(); start(k.k); }} accessibilityLabel={k.n} style={{ marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{k.n}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 3 }}>{k.sub}</Text></View>
                <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 20 }}>{'›'}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>My agreements</Text>
          {list.length > 4 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or kind" /></View> : null}
          {list.length > 0 && found.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
          {list.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>The agreements you keep are saved here, on this phone only.</Text> : found.map((x) => (
            <Pressable key={x.id} onPress={() => { hap(); setForm({ a: x, isNew: false }); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={labels(x).title + ' ' + x.b.name} style={{ marginTop: 10 }}>
              <View style={{ padding: 12, paddingRight: 78, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                <Text numberOfLines={2} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{kindOfAg(x.kind).n + '  •  ' + x.a.name + ' / ' + x.b.name}</Text>
                <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{dateText(x.date, fmtOf(x.format) === 'my' ? 'ms' : 'en') + '  •  ' + toMoney(Math.round((parseFloat(x.amount) || 0) * 100), x.cur)}</Text>
              </View>
              <Pressable onPress={() => { hap(); setForm({ a: copyAg(x), isNew: true }); }} accessibilityLabel="Make a copy" hitSlop={8} style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }}><View style={{ paddingHorizontal: 12, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>Copy</Text></View></Pressable>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Agreements, including IC numbers and addresses if you type them, stay on this phone only. They are not synced or sent anywhere. Reset all data and Delete account remove them.</Text>
      </RecordPage>
      {held && list.find((y) => y.id === held) ? (() => { const x = list.find((y) => y.id === held)!; return <HoldMenu head={labels(x).title} sub={x.b.name || 'Agreement'} what="this agreement" onOpen={() => { setForm({ a: x, isNew: false }); }} onDelete={() => { setAll(list.filter((y) => y.id !== x.id)); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <Editor key={form.a.id} item={form.a} isNew={form.isNew} onSave={(a) => { upsert(a); setForm(null); }} onDelete={() => { setAll(list.filter((x) => x.id !== form!.a.id)); setForm(null); }} onBack={() => setForm(null)} /> : null}
    </Modal>
  );
}
