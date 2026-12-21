// AI Studio > CREATE > Pay slip. Part of the screens: the home list, the form and the preview. Everything the person types stays on this phone.
import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { LinearGradient } from 'expo-linear-gradient';
import { SvgXml } from 'react-native-svg';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W, DateField } from './Ui';
import { RecordPage } from './RecordHubUi';
import { EqPills } from './TabSlide';
import { Toggle } from './Toggle';
import { ToolGuide } from './ToolGuide';
import { AmountField } from './AmountField';
import { SearchField } from './Shine';
import { SignPad } from './SignPad';
import { Notice } from './PdfIcons';
import { useStored } from '../lib/store';
import { CompanyBar } from './CompanyBar';
import { useCompany } from '../lib/useCompany';
import { useMySign } from '../lib/mySign';
import { ofCompany, putCompany } from '../lib/bizCos';
import { confirmDelete } from '../lib/dialog';
import { dropScanFiles } from '../lib/photo';
import { EMPTY_FILES, type FileStore } from '../lib/files';
import { cs } from '../lib/region';
import { ACCENTS, niceDate } from '../lib/bizDocHtml';
import { EMPTY_PROFILE, mergeProfile, money, type BizProfile } from '../lib/bizDocs';
import { stampDims, stampReady, stampSvg } from '../lib/stamp';
import { StampPlacer, SignPlacer } from './StampPlacer';
import { renderSlip } from '../lib/paySlipHtml';
import { StaffSheet, BulkSheet, SummarySheet } from './PaySlipStaff';
import { slipFromStaff, staffSorted, ytdOf, type Staff } from '../lib/paySlipStaff';
import { picsOf, keepPng, makePdf, pageOne, shareUri, keepInFiles, imageOk, noPicMsg, waitMsg, cleanBizCache, sizeFor, previewPage } from '../lib/bizDocOut';
import { HtmlPreview } from './HtmlPreview';
import { thisMonth, DEDUCTION_MORE, EARNING_PRESETS, SLIP_DESIGNS, designOf, calcSlip, newLine, newSlip, nextSlip, periodText, recentPeople, searchSlips, shiftMonth, slipFileName, slipIssues, lineCents, type PayLine, type PaySlip } from '../lib/paySlip';
import * as Haptics from '../lib/haptics';

import { dim, box, hap, Lab, Btn, Act, Chip, Lines, DelBtn } from './PaySlipUi';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';
import { FieldNote } from './FieldNote';

function SlipForm({ slip, isNew, profile, onSave, onDelete, onBack }: { slip: PaySlip; isNew: boolean; profile: BizProfile; onSave: (s: PaySlip) => void; onDelete: () => void; onBack: () => void }) {
  const [s, setS] = useState<PaySlip>(slip); const [tried, setTried] = useState(false); const [orig] = useState(JSON.stringify(slip)); const cur = profile.cur.trim();
  const t = calcSlip(s); const issues = slipIssues(s); const dirty = JSON.stringify(s) !== orig;
  const put = (x: Partial<PaySlip>) => setS({ ...s, ...x });
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you changed on this pay slip will be lost.', yes: 'Leave' }); else onBack(); };
  return (
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <RecordPage title={isNew ? 'New pay slip' : 'Edit pay slip'} sub={s.empName.trim() || 'Employee and pay'} onBack={leave} still>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Employee</Text>
          <Lab t="NAME" /><Inp value={s.empName} onChangeText={(v: string) => put({ empName: v.slice(0, 60) })} placeholder="Full name" autoCapitalize="words" accessibilityLabel="Employee name" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="EMPLOYEE ID" /><Inp value={s.empId} onChangeText={(v: string) => put({ empId: v.slice(0, 20) })} placeholder="Optional" accessibilityLabel="Employee ID" /></View>
            <View style={{ flex: 1 }}><Lab t="POSITION" /><Inp value={s.position} onChangeText={(v: string) => put({ position: v.slice(0, 40) })} placeholder="Optional" autoCapitalize="words" accessibilityLabel="Position" /></View>
          </View>
          <Lab t="IC / PASSPORT NUMBER (OPTIONAL)" /><Inp value={s.idNo} onChangeText={(v: string) => put({ idNo: v.slice(0, 20) })} placeholder="Printed on the slip if you type it" accessibilityLabel="IC or passport number" />
          <Lab t="BANK (OPTIONAL)" /><Inp value={s.bank} onChangeText={(v: string) => put({ bank: v.slice(0, 30) })} placeholder="Bank name" accessibilityLabel="Bank" />
          <Lab t="BANK ACCOUNT (OPTIONAL)" /><Inp value={s.bankNo} onChangeText={(v: string) => put({ bankNo: cleanAccount(v) })} placeholder="Account number or IBAN" autoCapitalize="characters" maxLength={34} accessibilityLabel="Bank account number" /><FieldNote t={accountProblem(s.bankNo)} />
          <Lab t="DEPARTMENT" /><Inp value={s.dept} onChangeText={(v: string) => put({ dept: v.slice(0, 40) })} placeholder="Optional" autoCapitalize="words" accessibilityLabel="Department" />
          <Lab t="OTHER NUMBER (OPTIONAL)" /><Inp value={s.otherNo} onChangeText={(v: string) => put({ otherNo: v.slice(0, 30) })} placeholder="For example a tax or pension number" accessibilityLabel="Other number" />
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Pay for</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            <Pressable onPress={() => { hap(); put({ month: shiftMonth(s.month, -1) }); }} accessibilityLabel="Month before" style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22 }}>{'‹'}</Text></Pressable>
            <Text style={{ flex: 1, textAlign: 'center', color: W, fontSize: 17, fontWeight: '800' }}>{periodText(s.month)}</Text>
            <Pressable onPress={() => { hap(); put({ month: shiftMonth(s.month, 1) }); }} accessibilityLabel="Month after" style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22 }}>{'›'}</Text></Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="PAY DATE (OPTIONAL)" /><DateField value={s.payDate} onChange={(v: string) => put({ payDate: v })} /></View>
            <View style={{ flex: 1 }}><Lab t="PAID BY" /><Inp value={s.method} onChangeText={(v: string) => put({ method: v.slice(0, 30) })} placeholder="Bank transfer" accessibilityLabel="Paid by" /></View>
          </View>
        </View>
        <Lines title="Earnings" hint="Basic salary and anything added to it. Type each amount yourself." lines={s.earnings} gross={t.gross} cur={cur} pctOk={false} more={EARNING_PRESETS} onChange={(l) => put({ earnings: l })} />
        <Lines title="Deductions" hint="Taken from the salary. Type the amounts you were given, or a percent of the total earnings. Rates differ by country and by person, so check your own pay slip or your country's rules. This app has no built-in rates." lines={s.deductions} gross={t.gross} cur={cur} pctOk more={DEDUCTION_MORE} onChange={(l) => put({ deductions: l })} />
        <Lines title="Employer contributions" hint="Optional. Paid by the company on top of the salary. Rates differ by country, so use the amounts from your own records. Lines with no amount are left off the slip." lines={s.employer} gross={t.gross} cur={cur} pctOk more={[]} onChange={(l) => put({ employer: l })} />
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Notes</Text>
          <View style={{ marginTop: 8 }}><Inp value={s.notes} onChangeText={(v: string) => put({ notes: v.slice(0, 300) })} placeholder="Optional, for example overtime hours" multiline accessibilityLabel="Notes" /></View>
        </View>
        <View style={{ ...box, backgroundColor: 'rgba(142,168,255,.14)' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: dim, fontSize: 13 }}>Total earnings</Text><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{money(t.gross, cur)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}><Text style={{ color: dim, fontSize: 13 }}>Total deductions</Text><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{money(t.ded, cur)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Net pay</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{money(t.net, cur)}</Text></View>
        </View>
        {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join(' ')} /> : null}
        <Btn label={isNew ? 'Make pay slip' : 'Save changes'} onPress={() => { if (issues.length) { setTried(true); return; } onSave({ ...s, empName: s.empName.trim() }); }} />
        {dirty ? <Pressable onPress={() => { hap(); confirmDelete('', () => { setS(slip); setTried(false); }, { title: 'Undo my changes?', message: 'This pay slip goes back to how it was when you opened it.', yes: 'Undo' }); }} accessibilityLabel="Undo my changes" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Undo my changes</Text></Pressable> : null}
        {!isNew ? <DelBtn label="Delete this pay slip" onPress={() => { confirmDelete('this pay slip', onDelete); }} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>This is a record you make yourself. It is not payroll software and it does not work out tax, EPF, SOCSO or EIS for you.</Text>
      </RecordPage>
    </Modal>
  );
}

function SlipView({ slip, all, profile, onChange, onProfile, onEdit, onNext, onBack }: { slip: PaySlip; all: PaySlip[]; profile: BizProfile; onChange: (s: PaySlip) => void; onProfile: (p: BizProfile) => void; onEdit: () => void; onNext: () => void; onBack: () => void }) {
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const web = Platform.OS === 'web';
  const design = designOf(slip.design); const accent = slip.accent || ACCENTS[0];
  const [shot, setShot] = useState(''); const [html, setHtml] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const [sign, setSign] = useState(false);
  const tok = useRef(0); const put = (x: Partial<PaySlip>) => onChange({ ...slip, ...x });
  const useSign = !!slip.useSign && !!profile.sign; const hasStamp = stampReady(profile.stamp); const useStamp = !!slip.useStamp && hasStamp;
  const useYtd = !!slip.useYtd; const ytd = useYtd ? ytdOf(all, slip) : undefined;
  const build = async () => renderSlip(slip, profile, { design, accent, pics: await picsOf(profile), useSign, useStamp, stampAt: slip.stampAt, stampW: slip.stampW, signAt: slip.signAt, signW: slip.signW, ytd });
  useEffect(() => {
    const id = ++tok.current; let dead = false;
    (async () => {
      try {
        setBad(''); const h = await build(); if (dead || id !== tok.current) return; setHtml(h); if (web) return; if (!imageOk()) { setShot(''); return; }
        const r = await previewPage(h, { width: 595, height: 842 }, 'payslip-preview', 900); if (!dead && id === tok.current) setShot(r.uri);
      } catch (e) { if (!dead) setBad('Could not make the preview.'); }
    })();
    return () => { dead = true; };
  }, [JSON.stringify(slip), JSON.stringify(ytd || null), design, accent, useSign, useStamp, JSON.stringify(profile.stamp || null), profile.name, profile.logo, profile.sign, profile.address, profile.reg, profile.phone, profile.cur]);
  const run = async (what: 'pdf' | 'img' | 'files') => {
    setNote(''); setBad('');
    if (web) { setBad('Making files works in the Android app. The preview above is a web view.'); return; }
    setBusy(true);
    try {
      const name = slipFileName(slip, '.pdf'); const pdf = await makePdf(await build(), { width: 595, height: 842 }, name);
      if (what === 'pdf') { if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.'); }
      else if (what === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
      else if (!imageOk()) setBad(noPicMsg());
      else { const r = await pageOne(pdf, 1600, slipFileName(slip, '.png')); if (r.pages > 1) setBad('This pay slip has ' + r.pages + ' pages. A picture shows one page, so please share the PDF.'); else if (!(await shareUri(r.uri, 'image/png', slipFileName(slip, '.png')))) setBad('Sharing is not available on this phone.'); }
    } catch (e) { setBad('Could not make the file. Please try again.'); }
    setBusy(false);
  };
  const t = calcSlip(slip); const cur = profile.cur.trim();
  return (
    <Modal animationType="slide" onRequestClose={onBack} statusBarTranslucent>
      <RecordPage title={'Pay slip ' + periodText(slip.month)} sub={slip.empName + '  •  Net ' + money(t.net, cur)} onBack={onBack} still>
        <View style={{ ...box, padding: 10, alignItems: 'center' }}>
          <View style={{ width: '100%', aspectRatio: 210 / 297, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
            {web ? React.createElement('iframe', { srcDoc: html, title: 'Preview', style: { width: '794px', height: '1123px', border: 0, flexShrink: 0, transform: 'scale(var(--s,0.44))', transformOrigin: '0 0', pointerEvents: 'none' }, ref: (el: any) => { if (el && el.parentElement) el.style.setProperty('--s', String(el.parentElement.clientWidth / 794)); } })
              : shot ? <Image source={{ uri: shot }} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : Platform.OS === 'ios' && !imageOk() && html ? <HtmlPreview html={html} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#667', fontSize: 12.5 }}>{bad ? 'No preview' : waitMsg()}</Text></View>}
          </View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Design</Text>
          <View style={{ marginTop: 10 }}><EqPills tabs={SLIP_DESIGNS.map((x) => x.n)} index={Math.max(0, SLIP_DESIGNS.findIndex((x) => x.k === design))} onChange={(i) => put({ design: SLIP_DESIGNS[i].k })} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
          {design === 'global' ? <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>{ACCENTS.map((c) => (<Pressable key={c} onPress={() => { hap(); put({ accent: c }); }} accessibilityLabel={'Colour ' + c}><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 3, borderColor: c === accent ? '#fff' : 'transparent' }} /></Pressable>))}</View> : null}
        </View>
        <View style={box}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1, paddingRight: 12 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Print year-to-date totals</Text><Text style={{ color: dim, fontSize: 12, marginTop: 3, lineHeight: 17 }}>Adds January up to this month. It only counts pay slips made in this app for this person.</Text></View><Toggle on={useYtd} onPress={() => { hap(); put({ useYtd: !useYtd }); }} label="Print year-to-date totals" /></View>
        </View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Signature and stamp</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>There is always a space to sign and stamp by hand. You can also print your own.</Text>
          {profile.sign ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}><Image source={{ uri: profile.sign }} style={{ width: 90, height: 44, backgroundColor: '#fff', borderRadius: 8 }} resizeMode="contain" /><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', marginLeft: 12 }}>Print my signature</Text><Toggle on={useSign} onPress={() => { hap(); put({ useSign: !useSign }); }} label="Print my signature" /></View> : null}
          {hasStamp ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}><View style={{ width: 90, height: 56, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><SvgXml xml={stampSvg(profile.stamp!, 76)} width={76} height={Math.round((76 * stampDims(profile.stamp!).h) / stampDims(profile.stamp!).w)} /></View><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', marginLeft: 12 }}>Print my company stamp</Text><Toggle on={useStamp} onPress={() => { hap(); put({ useStamp: !useStamp }); }} label="Print my company stamp" /></View>
            : <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Make a company stamp in AI Studio, then Company stamp to print it here.</Text>}
          {useStamp ? <StampPlacer def={profile.stamp!} at={slip.stampAt} w={slip.stampW} onChange={(x) => put(x)} name="payslip-preview-st" plainHtml={async () => renderSlip(slip, profile, { design, accent, pics: await picsOf(profile), useSign, useStamp: false, ytd })} /> : null}
          {useSign ? <SignPlacer uri={profile.sign} at={slip.signAt} w={slip.signW} onChange={(x) => put(x)} name="payslip-preview-sg" plainHtml={async () => renderSlip({ ...slip, signAt: undefined }, profile, { design, accent, pics: await picsOf(profile), useSign: false, useStamp, stampAt: slip.stampAt, stampW: slip.stampW, ytd })} /> : null}
          <Pressable onPress={() => { hap(); setSign(true); }} accessibilityLabel={profile.sign ? 'Draw signature again' : 'Draw my signature'} style={{ marginTop: 12 }}><View style={{ height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{profile.sign ? 'Draw it again' : 'Draw my signature'}</Text></View></Pressable>
          {profile.sign ? <Pressable onPress={() => { hap(); confirmDelete('my signature', () => { const o = profile.sign; onProfile({ ...profile, sign: '' }); put({ useSign: false }); dropScanFiles([o]); }, { title: 'Remove my signature?', message: 'It is removed from this phone. Documents you saved keep it.', yes: 'Remove' }); }} accessibilityLabel="Remove my signature" style={{ height: 36, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove my signature</Text></Pressable> : null}
        </View>
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>Making your file. This takes a few seconds...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share PDF" primary onPress={() => run('pdf')} busy={busy} /><Act label="Share picture" onPress={() => run('img')} busy={busy} /></View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Save in Files" onPress={() => run('files')} busy={busy} /><Act label="Edit" onPress={onEdit} busy={busy} /></View>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Next month</Text>
          <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{'Same person and the same lines, for ' + periodText(shiftMonth(slip.month, 1)) + '. You check it before it is saved.'}</Text>
          <View style={{ marginTop: 10 }}><Act label={'Make ' + periodText(shiftMonth(slip.month, 1))} onPress={onNext} busy={busy} /></View>
        </View>
        <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Share opens your phone's share menu, so you can send it with any app. Nothing is uploaded by this app. A pay slip is private, so send it only to the person it is for.</Text>
        {sign ? <SignPad onClose={() => setSign(false)} onDone={async (uri) => { setSign(false); try { const kept = await keepPng(uri); if (profile.sign) dropScanFiles([profile.sign]); onProfile({ ...profile, sign: kept }); put({ useSign: true }); } catch (e) { setBad('Could not keep the signature.'); } }} /> : null}
      </RecordPage>
    </Modal>
  );
}

export function PaySlipsSheet({ onClose }: { onClose: () => void }) {
  const [raw, setRaw, co] = useCompany(); const saved = mergeProfile(raw); const ms = useMySign(); const eff: BizProfile = { ...saved, cur: saved.cur.trim() || cs().trim(), sign: ms.sign };
  const [all, setAll] = useStored<PaySlip[]>('ml_payslips', []); const every = (Array.isArray(all) ? all : []).filter((x) => x && x.id); const list = ofCompany(every, co.id).sort((a, b) => b.month.localeCompare(a.month) || b.made - a.made);
  const [staffRaw, setStaffRaw] = useStored<Staff[]>('ml_staff', []); const staffAll = (Array.isArray(staffRaw) ? staffRaw : []).filter((x) => x && x.id); const staff = ofCompany(staffAll, co.id).filter((x) => x.name); const setStaff = (n: Staff[]) => setStaffRaw(putCompany(staffAll, co.id, n)); const [screen, setScreen] = useState<'' | 'staff' | 'bulk' | 'summary'>('');
  const [held, setHeld] = useState('');
  const [form, setForm] = useState<{ s: PaySlip; isNew: boolean } | null>(null); const [viewId, setViewId] = useState(''); const [q, setQ] = useState(''); const [edit, setEdit] = useState(false);
  const [msg2, setMsg2] = useState(''); const [emp, setEmp] = useState({ name: saved.name, reg: saved.reg, address: saved.address, phone: saved.phone }); const [msg, setMsg] = useState('');
  useEffect(() => { cleanBizCache(); }, []);
  useEffect(() => { setForm(null); setViewId(''); setQ(''); setEdit(false); setScreen(''); setMsg(''); setMsg2(''); setEmp({ name: saved.name, reg: saved.reg, address: saved.address, phone: saved.phone }); }, [co.id]);
  const ready = !!saved.name.trim(); const mine = searchSlips(list, q); const people = recentPeople(list);
  const upsert = (s: PaySlip) => setAll(putCompany(every, co.id, [s, ...list.filter((y) => y.id !== s.id)]));
  const saveEmp = () => { if (!emp.name.trim()) { setMsg('Type your company name first.'); return; } setRaw({ ...saved, name: emp.name.trim(), reg: emp.reg.trim(), address: emp.address.trim(), phone: emp.phone.trim() }); setEdit(false); setMsg(''); };
  const startStaff = (st: Staff) => { if (!ready) { setEdit(true); setMsg('Add your company details first.'); return; } setForm({ s: slipFromStaff(st, thisMonth()), isNew: true }); };
  const bulkDone = (made: PaySlip[], month: string) => { setAll(putCompany(every, co.id, [...made, ...list])); setScreen(''); setQ(periodText(month)); setMsg2('Made ' + made.length + ' pay ' + (made.length === 1 ? 'slip' : 'slips') + ' for ' + periodText(month) + '. Open any slip to change overtime, claims or deductions.'); };
  const start = (from?: PaySlip) => { if (!ready) { setEdit(true); setMsg('Add your company details first.'); return; } setForm({ s: from ? nextSlip(from) : newSlip(), isNew: true }); };
  const cur = eff.cur;
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Pay slip" sub="Salary, earnings and deductions" onBack={() => { if (edit) { setEdit(false); setMsg(''); setEmp({ name: saved.name, reg: saved.reg, address: saved.address, phone: saved.phone }); } else onClose(); }} still>
        <ToolGuide what="Makes a neat pay slip PDF for an employee, with the earnings, deductions, net pay, your stamp and a place to sign." steps={['Add your company details once.', 'Tap New pay slip and type the employee name and the month. The IC and bank lines are optional.', 'Type the salary and any allowances. Type the deductions you were given, such as EPF, SOCSO and EIS, or a percent.', 'Choose a design (Classic, Table or Global), then share the PDF or save it in Files.', 'Next month, open the old slip and tap Make next month.', 'Many employees? Use Staff list, Make slips for everyone and Monthly summary and files.']} note="You type every amount. This app has no built-in tax or contribution rates. It is not payroll software." />
        {edit ? (
          <View style={box}>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Your company</Text>
            <Lab t="COMPANY NAME" /><Inp value={emp.name} onChangeText={(v: string) => { setMsg(''); setEmp({ ...emp, name: v.slice(0, 80) }); }} placeholder="Company name" accessibilityLabel="Company name" />
            <Lab t="REGISTRATION NUMBER (OPTIONAL)" /><Inp value={emp.reg} onChangeText={(v: string) => setEmp({ ...emp, reg: v.slice(0, 40) })} placeholder="SSM 202001012345" accessibilityLabel="Registration number" />
            <Lab t="ADDRESS (OPTIONAL)" /><Inp value={emp.address} onChangeText={(v: string) => setEmp({ ...emp, address: v.slice(0, 200) })} placeholder="Address" multiline accessibilityLabel="Address" />
            <Lab t="PHONE (OPTIONAL)" /><Inp value={emp.phone} onChangeText={(v: string) => setEmp({ ...emp, phone: cleanPhone(v) })} placeholder="Phone" keyboardType="phone-pad" accessibilityLabel="Phone" />
            {msg ? <Text style={{ color: '#ffb4b4', fontSize: 12.5, marginTop: 10 }}>{msg}</Text> : null}
            <Btn label="Save company details" onPress={saveEmp} />
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>These are the same details as in Receipts & Invoices. The logo, signature and stamp come from there and from Company stamp.</Text>
          </View>
        ) : (
          <>
            <CompanyBar co={co} />
            <Pressable onPress={() => { hap(); setEmp({ name: saved.name, reg: saved.reg, address: saved.address, phone: saved.phone }); setEdit(true); }} accessibilityLabel="Your company" style={{ marginTop: 14 }}>
              <View style={{ ...box, marginTop: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{ready ? saved.name : 'Add your company details'}</Text><Text numberOfLines={2} style={{ color: dim, fontSize: 12, marginTop: 2, lineHeight: 17 }}>{ready ? 'Shown at the top of every pay slip' : 'Company name, registration number and address.'}</Text></View>
                <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 20 }}>{'›'}</Text>
              </View>
            </Pressable>
            <Btn label="New pay slip" onPress={() => start()} />
            {staff.length ? <View style={{ marginTop: 6 }}><Text style={{ color: dim, fontSize: 12, marginTop: 10 }}>Start from someone on your staff list</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{staffSorted(staff).slice(0, 8).map((p) => <Chip key={p.id} t={p.name} onPress={() => startStaff(p)} />)}{staff.length > 8 ? <Chip t={'+ ' + (staff.length - 8) + ' more'} onPress={() => setScreen('staff')} /> : null}</View></View>
              : people.length ? <View style={{ marginTop: 6 }}><Text style={{ color: dim, fontSize: 12, marginTop: 10 }}>Start from someone you made a slip for</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{people.map((p) => <Chip key={p.id} t={p.empName} onPress={() => start(p)} />)}</View></View> : null}
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Many employees?</Text>
              <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Save your people once, make a whole month in one tap, and share the month's files.</Text>
              <Btn label={staff.length ? 'Staff list (' + staff.length + ')' : 'Staff list'} primary={false} onPress={() => { setMsg2(''); setScreen('staff'); }} />
              <Btn label="Make slips for everyone" primary={false} onPress={() => { if (!ready) { setEdit(true); setMsg('Add your company details first.'); return; } setMsg2(''); setScreen('bulk'); }} />
              <Btn label="Monthly summary and files" primary={false} onPress={() => { setMsg2(''); setScreen('summary'); }} disabled={list.length === 0} />
            </View>
            {msg2 ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{msg2}</Text> : null}
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Pay slips</Text>
              {list.length > 4 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or month" /></View> : null}
              {list.length > 0 && mine.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
              {list.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>The pay slips you make are kept here, on this phone only.</Text> : mine.map((x) => (
                <Pressable key={x.id} onPress={() => { hap(); setViewId(x.id); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={x.empName + ' ' + periodText(x.month)} style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                    <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{x.empName}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{periodText(x.month) + (x.payDate ? '  •  paid ' + niceDate(x.payDate) : '')}</Text></View>
                    <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{money(calcSlip(x).net, cur)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Pay slips, including any IC or bank number you type, stay on this phone only. They are not synced or sent anywhere. Reset all data and Delete account remove them.</Text>
          </>
        )}
      </RecordPage>
      {screen === 'staff' ? <StaffSheet staff={staff} setStaff={setStaff} slips={list} cur={cur} onClose={() => setScreen('')} /> : null}
      {screen === 'bulk' ? <BulkSheet staff={staff} slips={list} cur={cur} onMade={bulkDone} onClose={() => setScreen('')} /> : null}
      {screen === 'summary' ? <SummarySheet slips={list} profile={eff} onClose={() => setScreen('')} /> : null}
      {viewId && list.find((y) => y.id === viewId) && !form ? <SlipView key={viewId} slip={list.find((y) => y.id === viewId)!} all={list} profile={eff} onChange={upsert} onProfile={(p) => ms.set(p.sign)} onEdit={() => setForm({ s: list.find((y) => y.id === viewId)!, isNew: false })} onNext={() => setForm({ s: nextSlip(list.find((y) => y.id === viewId)!), isNew: true })} onBack={() => setViewId('')} /> : null}
      {held && list.find((y) => y.id === held) ? (() => { const x = list.find((y) => y.id === held)!; return <HoldMenu head={x.empName} sub={periodText(x.month)} what="this pay slip" onOpen={() => { setViewId(x.id); }} onDelete={() => { setAll(putCompany(every, co.id, list.filter((y) => y.id !== x.id))); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <SlipForm key={form.s.id} slip={form.s} isNew={form.isNew} profile={eff} onSave={(s) => { upsert(s); setForm(null); setViewId(s.id); }} onDelete={() => { setAll(putCompany(every, co.id, list.filter((y) => y.id !== form.s.id))); setForm(null); setViewId(''); }} onBack={() => setForm(null)} /> : null}
    </Modal>
  );
}
