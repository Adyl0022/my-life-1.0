// AI Studio > CREATE > CV. A resume typed in simple boxes and printed as one clean A4 page. Stays on this phone (ml_cvs).
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { ToolGuide } from './ToolGuide';
import { SearchField } from './Shine';
import { Notice } from './PdfIcons';
import { dim, box, hap, Lab, Btn, Act, DelBtn, AddBtn, AgainBtn } from './PaySlipUi';
import { useStored } from '../lib/store';
import { confirmDelete } from '../lib/dialog';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { makePdf, pageOne, shareUri, keepInFiles, imageOk, noPicMsg, waitMsg, previewPage } from '../lib/bizDocOut';
import { HtmlPreview } from './HtmlPreview';
import { renderCv } from '../lib/cvHtml';
import { pickCvPhoto, finishCvPhoto } from '../lib/cvPhoto';
import { CropScreen, type CropPic } from './CropScreen';
import { CV_ACCENTS, CV_DESIGNS, copyCv, cvFileName, cvIssues, cvSearch, designOf, newCv, newEdu, newJob, type Cv, type Edu, type Job } from '../lib/cv';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';


const Sec = ({ t, sub, children }: { t: string; sub?: string; children: React.ReactNode }) => (
  <View style={box}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{t}</Text>{sub ? <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{sub}</Text> : null}{children}</View>
);
const Mini = ({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) => (
  <Pressable onPress={() => { hap(); onPress(); }} accessibilityLabel={label} style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: danger ? '#ffb4b4' : '#8fe9e2', fontSize: 13.5, fontWeight: '800' }}>{label}</Text></Pressable>
);

function Editor({ item, isNew, onSave, onDelete, onBack }: { item: Cv; isNew: boolean; onSave: (c: Cv) => void; onDelete: () => void; onBack: () => void }) {
  const [c, setC] = useState<Cv>(item); const [orig] = useState(JSON.stringify(item)); const [tried, setTried] = useState(false);
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const [html, setHtml] = useState(''); const [shot, setShot] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const tok = useRef(0);
  const dirty = JSON.stringify(c) !== orig; const issues = cvIssues(c); const dsn = designOf(c);
  const put = (x: Partial<Cv>) => { setNote(''); setBad(''); setC({ ...c, ...x }); };
  const setJob = (id: string, x: Partial<Job>) => put({ jobs: c.jobs.map((j) => (j.id === id ? { ...j, ...x } : j)) });
  const setEdu = (id: string, x: Partial<Edu>) => put({ edu: c.edu.map((j) => (j.id === id ? { ...j, ...x } : j)) });
  const move = <T,>(a: T[], i: number, d: number) => { const b = a.slice(); const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; };
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you changed on this CV will be lost.', yes: 'Leave' }); else onBack(); };
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    (async () => {
      try {
        await new Promise((r) => setTimeout(r, 400)); if (dead || id !== tok.current) return;
        const h = renderCv(c); setHtml(h); if (web || !imageOk()) { setShot(''); return; }
        const r = await previewPage(h, { width: 595, height: 842 }, 'cv-preview', 900); if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setShot(''); }
    })();
    return () => { dead = true; };
  }, [JSON.stringify(c)]);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (issues.length) { setTried(true); return; }
    if (web) { setBad('Making files works in the Android app. The preview below is a web view.'); return; }
    setBusy(true);
    try {
      const name = cvFileName('.pdf'); const pdf = await makePdf(renderCv(c), { width: 595, height: 842 }, name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad(noPicMsg());
      else { const r = await pageOne(pdf, 1600, cvFileName('.png')); if (r.pages > 1) setBad('This CV has ' + r.pages + ' pages. A picture shows one page, so please share the PDF.'); else if (!(await shareUri(r.uri, 'image/png', cvFileName('.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const [crop, setCrop] = useState<CropPic | null>(null);
  const pickPhoto = async () => { try { const u = await pickCvPhoto(); if (typeof u === 'string') put({ photo: u }); else if (u) setCrop(u); } catch (e) { setBad('Could not use that photo. Please try another one.'); } };
  const savePhoto = async (pic: CropPic, r: any, turn: number) => { setCrop(null); try { const u = await finishCvPhoto(pic, r, turn); if (u) put({ photo: u }); else setBad('Could not use that photo. Please try another one.'); } catch (e) { setBad('Could not use that photo. Please try another one.'); } };
  return (
    <>
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <RecordPage title={isNew ? 'New CV' : 'Edit CV'} sub={c.name.trim() || 'Resume'} onBack={leave} still>
        <Sec t="Design">
          <View style={{ marginTop: 10 }}><EqPills tabs={CV_DESIGNS.map((x) => x.n)} index={Math.max(0, CV_DESIGNS.findIndex((x) => x.k === dsn))} onChange={(i) => { hap(); put({ design: CV_DESIGNS[i].k }); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View>
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{CV_DESIGNS.find((x) => x.k === dsn)?.sub + '. The CV is written in English.'}</Text>
          {dsn !== 'clean' ? (<><Lab t="COLOUR" /><View style={{ flexDirection: 'row', gap: 12 }}>{CV_ACCENTS.map((x) => (<Pressable key={x} onPress={() => { hap(); put({ accent: x }); }} accessibilityLabel={'Colour ' + x} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: x, borderWidth: c.accent === x ? 3 : 1, borderColor: c.accent === x ? '#fff' : 'rgba(255,255,255,.3)' }} />))}</View></>) : null}
        </Sec>
        <Sec t="About you">
          {dsn === 'sidebar' ? (<>
            <Lab t="YOUR PHOTO (OPTIONAL)" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Pressable onPress={pickPhoto} accessibilityLabel={c.photo ? 'Change photo' : 'Add a photo'}>
                {c.photo ? <Image source={{ uri: c.photo }} style={{ width: 84, height: 84, borderRadius: 42 }} />
                  : <View style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#8fe9e2', backgroundColor: 'rgba(143,233,226,.1)' }}><Text style={{ color: '#8fe9e2', fontSize: 30, fontWeight: '300' }}>+</Text></View>}
              </Pressable>
              <View style={{ flex: 1, gap: 4 }}>
                <Mini label={c.photo ? 'Change photo' : 'Add a photo'} onPress={pickPhoto} />
                {c.photo ? <Mini label="Remove photo" danger onPress={() => confirmDelete('this photo', () => put({ photo: '' }))} /> : null}
              </View>
            </View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>After you choose a photo you can move the square, turn or straighten it, then tap Save photo. It is kept inside this CV on your phone. Without a photo, your initials are shown.</Text>
          </>) : null}
          <Lab t="FULL NAME" /><Inp value={c.name} onChangeText={(v: string) => put({ name: v.slice(0, 70) })} placeholder="Your name" autoCapitalize="words" accessibilityLabel="Name" />
          <Lab t="JOB TITLE OR WHAT YOU DO (OPTIONAL)" /><Inp value={c.headline} onChangeText={(v: string) => put({ headline: v.slice(0, 80) })} placeholder="For example: Accounts Executive" accessibilityLabel="Job title" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="PHONE" /><Inp value={c.phone} onChangeText={(v: string) => put({ phone: cleanPhone(v) })} placeholder="Phone" keyboardType="phone-pad" accessibilityLabel="Phone" /></View>
            <View style={{ flex: 1 }}><Lab t="E-MAIL" /><Inp value={c.email} onChangeText={(v: string) => put({ email: v.slice(0, 80) })} placeholder="E-mail" keyboardType="email-address" autoCapitalize="none" accessibilityLabel="E-mail" /></View>
          </View>
          <Lab t="ADDRESS (OPTIONAL)" /><Inp value={c.address} onChangeText={(v: string) => put({ address: v.slice(0, 120) })} placeholder="Town and state is enough" accessibilityLabel="Address" />
          <Lab t="LINK (OPTIONAL)" /><Inp value={c.link} onChangeText={(v: string) => put({ link: v.slice(0, 80) })} placeholder="LinkedIn or website" autoCapitalize="none" accessibilityLabel="Link" />
          <Lab t="A FEW LINES ABOUT YOU (OPTIONAL)" /><Inp value={c.summary} onChangeText={(v: string) => put({ summary: v.slice(0, 600) })} placeholder="Who you are and what you are good at, in two or three sentences." multiline accessibilityLabel="About you" />
        </Sec>
        <Sec t="Work experience" sub="Start with the latest job. Leave a line empty if it does not apply.">
          {c.jobs.map((j, i) => (
            <View key={j.id} style={{ marginTop: 14, paddingTop: 4, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.12)' }}>
              <Lab t={'JOB ' + (i + 1)} />
              <Inp value={j.role} onChangeText={(v: string) => setJob(j.id, { role: v.slice(0, 70) })} placeholder="Your job title" autoCapitalize="words" accessibilityLabel="Job title" />
              <Lab t="COMPANY" /><Inp value={j.org} onChangeText={(v: string) => setJob(j.id, { org: v.slice(0, 70) })} placeholder="Company name" autoCapitalize="words" accessibilityLabel="Company" />
              <Lab t="TOWN (OPTIONAL)" /><Inp value={j.place} onChangeText={(v: string) => setJob(j.id, { place: v.slice(0, 50) })} placeholder="Town" autoCapitalize="words" accessibilityLabel="Town" />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Lab t="FROM" /><Inp value={j.from} onChangeText={(v: string) => setJob(j.id, { from: v.slice(0, 20) })} placeholder="Jan 2021" accessibilityLabel="From" /></View>
                <View style={{ flex: 1 }}><Lab t="TO (EMPTY = NOW)" /><Inp value={j.to} onChangeText={(v: string) => setJob(j.id, { to: v.slice(0, 20) })} placeholder="Dec 2023" accessibilityLabel="To" /></View>
              </View>
              <Lab t="WHAT YOU DID (ONE POINT PER LINE)" /><Inp value={j.points} onChangeText={(v: string) => setJob(j.id, { points: v.slice(0, 700) })} placeholder={'Made invoices\nKept the files in order'} multiline accessibilityLabel="What you did" />
              <View style={{ flexDirection: 'row', gap: 18 }}>
                {i > 0 ? <Mini label="Move up" onPress={() => put({ jobs: move(c.jobs, i, -1) })} /> : null}
                {i < c.jobs.length - 1 ? <Mini label="Move down" onPress={() => put({ jobs: move(c.jobs, i, 1) })} /> : null}
                {c.jobs.length > 1 ? <Mini label="Remove" danger onPress={() => confirmDelete('this job', () => put({ jobs: c.jobs.filter((x) => x.id !== j.id) }))} /> : null}
              </View>
            </View>
          ))}
          {c.jobs.length < 8 ? <AddBtn label="Add another job" onPress={() => put({ jobs: [...c.jobs, newJob()] })} /> : null}
        </Sec>
        <Sec t="Education">
          {c.edu.map((e, i) => (
            <View key={e.id} style={{ marginTop: 14, paddingTop: 4, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.12)' }}>
              <Lab t={'SCHOOL ' + (i + 1)} />
              <Inp value={e.course} onChangeText={(v: string) => setEdu(e.id, { course: v.slice(0, 80) })} placeholder="Course or certificate" autoCapitalize="words" accessibilityLabel="Course" />
              <Lab t="SCHOOL OR COLLEGE" /><Inp value={e.school} onChangeText={(v: string) => setEdu(e.id, { school: v.slice(0, 80) })} placeholder="Name of school" autoCapitalize="words" accessibilityLabel="School" />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}><Lab t="FROM" /><Inp value={e.from} onChangeText={(v: string) => setEdu(e.id, { from: v.slice(0, 20) })} placeholder="2017" accessibilityLabel="From" /></View>
                <View style={{ flex: 1 }}><Lab t="TO" /><Inp value={e.to} onChangeText={(v: string) => setEdu(e.id, { to: v.slice(0, 20) })} placeholder="2020" accessibilityLabel="To" /></View>
              </View>
              <Lab t="NOTE (OPTIONAL)" /><Inp value={e.note} onChangeText={(v: string) => setEdu(e.id, { note: v.slice(0, 120) })} placeholder="For example: CGPA 3.5" accessibilityLabel="Note" />
              <View style={{ flexDirection: 'row', gap: 18 }}>
                {i > 0 ? <Mini label="Move up" onPress={() => put({ edu: move(c.edu, i, -1) })} /> : null}
                {i < c.edu.length - 1 ? <Mini label="Move down" onPress={() => put({ edu: move(c.edu, i, 1) })} /> : null}
                {c.edu.length > 1 ? <Mini label="Remove" danger onPress={() => confirmDelete('this school', () => put({ edu: c.edu.filter((x) => x.id !== e.id) }))} /> : null}
              </View>
            </View>
          ))}
          {c.edu.length < 6 ? <AddBtn label="Add another school" onPress={() => put({ edu: [...c.edu, newEdu()] })} /> : null}
        </Sec>
        <Sec t="Skills, languages and more" sub="Skills and languages: type them with commas or one on each line. They are printed as a plain list.">
          <Lab t="SKILLS (OPTIONAL)" /><Inp value={c.skills} onChangeText={(v: string) => put({ skills: v.slice(0, 500) })} placeholder="Excel, Typing, Customer service" multiline accessibilityLabel="Skills" />
          <Lab t="LANGUAGES (OPTIONAL)" /><Inp value={c.langs} onChangeText={(v: string) => put({ langs: v.slice(0, 200) })} placeholder="Malay, English, Mandarin" multiline accessibilityLabel="Languages" />
          <Lab t="CERTIFICATES AND COURSES (ONE PER LINE, OPTIONAL)" /><Inp value={c.certs} onChangeText={(v: string) => put({ certs: v.slice(0, 600) })} placeholder="First aid certificate, 2022" multiline accessibilityLabel="Certificates" />
          <Lab t="REFERENCES (OPTIONAL)" /><Inp value={c.refs} onChangeText={(v: string) => put({ refs: v.slice(0, 400) })} placeholder="Name, job and phone of a person who knows your work. Or: Available on request" multiline accessibilityLabel="References" />
        </Sec>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 210 / 297, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: '794px', height: '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / 794)); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : Platform.OS === 'ios' && !imageOk() && html ? <HtmlPreview html={html} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>{waitMsg()}</Text></View>}
          </View>
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>Page 1. A longer CV continues on page 2 in the PDF.</Text>
        </View>
        {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join(' ')} /> : null}
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy} /><Act label="Share picture" onPress={() => run('img')} busy={busy} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy} /></View>
        <View style={{ marginTop: 12 }}><Btn label={isNew ? 'Keep this CV' : 'Save changes'} onPress={() => { if (issues.length) { setTried(true); return; } onSave({ ...c, name: c.name.trim() }); }} /></View>
        {dirty ? <AgainBtn onPress={() => confirmDelete('', () => { setC(item); setTried(false); setNote(''); setBad(''); }, { title: 'Start again?', message: 'This CV goes back to how it was when you opened it.', yes: 'Start again' })} /> : null}
        {!isNew ? <DelBtn label="Delete this CV" onPress={() => { confirmDelete('this CV', onDelete); }} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Only what you type is printed. Read it once more before you send it. Many employers read a short CV best, one page if you can.</Text>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>Your CVs, including the phone, e-mail, address and photo you type or choose, stay on this phone only. They are not synced or sent anywhere. Reset all data and Delete account remove them.</Text>
      </RecordPage>
    </Modal>
    {crop ? <CropScreen square pic={crop} onCancel={() => setCrop(null)} onDone={(r, turn) => savePhoto(crop, r, turn)} /> : null}
    </>
  );
}

export function CvSheet({ onClose }: { onClose: () => void }) {
  const [all, setAll] = useStored<Cv[]>('ml_cvs', []); const list = (Array.isArray(all) ? all : []).filter((x) => x && x.id && Array.isArray(x.jobs)).sort((x, y) => y.made - x.made);
  const [me] = useStored<any>('ml_letterme', null);
  const [held, setHeld] = useState('');
  const [q, setQ] = useState(''); const [form, setForm] = useState<{ c: Cv; isNew: boolean } | null>(null); const found = cvSearch(list, q);
  const upsert = (c: Cv) => { const rest = list.filter((x) => x.id !== c.id); setAll([{ ...c, made: Date.now() }, ...rest]); };
  const fresh = () => { const m = me && typeof me === 'object' ? me : {}; return newCv({ name: String(m.name || ''), phone: String(m.phone || ''), email: String(m.email || ''), address: '' }); };
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="CV" sub="Resume on one clean page" onBack={onClose} still>
        <ToolGuide what="Makes a CV (resume) in English as a PDF. You type your details in simple boxes and choose one of three designs." steps={['Tap New CV.', 'Type your name, jobs, education and skills. Empty lines are left out.', 'Choose a design (Clean, Sidebar with a photo, or Professional). The page shows how it will look.', 'Tap Share PDF, Share picture or Save in Files.']} note="Only what you type is printed. Everything stays on this phone." />
        <Btn label="New CV" onPress={() => setForm({ c: fresh(), isNew: true })} />
        {list.length > 0 ? <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>My CVs</Text>
          {list.length > 4 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or job" /></View> : null}
          {list.length > 0 && found.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
          {found.map((x) => (
            <Pressable key={x.id} onPress={() => { hap(); setForm({ c: x, isNew: false }); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={'CV ' + x.name} style={{ marginTop: 10 }}>
              <View style={{ padding: 12, paddingRight: 78, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                <Text numberOfLines={2} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{x.name || 'CV'}</Text>
                <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{(x.headline.trim() || 'No job title') + '  •  ' + (CV_DESIGNS.find((d) => d.k === designOf(x))?.n || 'Clean')}</Text>
              </View>
              <Pressable onPress={() => { hap(); setForm({ c: copyCv(x), isNew: true }); }} accessibilityLabel="Make a copy" hitSlop={8} style={{ position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' }}><View style={{ paddingHorizontal: 12, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>Copy</Text></View></Pressable>
            </Pressable>
          ))}
        </View> : null}
      </RecordPage>
      {held && list.find((y) => y.id === held) ? (() => { const x = list.find((y) => y.id === held)!; return <HoldMenu head={x.name || 'CV'} sub={x.headline || 'CV'} what="this CV" onOpen={() => { setForm({ c: x, isNew: false }); }} onDelete={() => { setAll(list.filter((y) => y.id !== x.id)); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <Editor key={form.c.id} item={form.c} isNew={form.isNew} onSave={(c) => { upsert(c); setForm(null); }} onDelete={() => { setAll(list.filter((x) => x.id !== form!.c.id)); setForm(null); }} onBack={() => setForm(null)} /> : null}
    </Modal>
  );
}
