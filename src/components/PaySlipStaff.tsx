// Pay slip for many people: the staff list (with import from a CSV file), slips for everyone in one go, and the monthly summary with files to share.
// Everything stays on this phone.
import { freeUse, freeBack } from '../lib/freeUse';
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, Platform } from 'react-native';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { SearchField } from './Shine';
import { Toggle } from './Toggle';
import { Notice } from './PdfIcons';
import { dim, box, hap, Lab, Btn, Act, Lines, DelBtn } from './PaySlipUi';
import { useStored } from '../lib/store';
import { confirmDelete } from '../lib/dialog';
import { EMPTY_FILES, type FileStore, type FileRec } from '../lib/files';
import { makeZip } from '../lib/filesZip';
import { ACCENTS } from '../lib/bizDocHtml';
import { money, toCents, type BizProfile } from '../lib/bizDocs';
import { renderSlip, renderSlips, renderSummary, optFor } from '../lib/paySlipHtml';
import { picsOf, makePdf, shareUri, keepInFiles } from '../lib/bizDocOut';
import { DEDUCTION_MORE, EARNING_PRESETS, calcSlip, periodText, shiftMonth, slipFileName, thisMonth, type PaySlip } from '../lib/paySlip';
import { MAX_STAFF, STAFF_CSV_EXAMPLE, STAFF_CSV_HEADER, allSlipsFileName, bulkPlan, mergeStaff, monthSummary, monthsWithSlips, newStaff, parseStaffCsv, samePerson, searchStaff, staffFromSlip, staffIssues, staffSorted, summaryFileName, slipsOfMonth, type CsvResult, type Staff } from '../lib/paySlipStaff';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';
import { FieldNote } from './FieldNote';

const sal = (s: Staff) => s.earnings.reduce((t, l) => t + toCents(l.amount), 0);
const rowBox = { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' } as const;

function MonthPick({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const b = { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
      <Pressable onPress={() => { hap(); onChange(shiftMonth(month, -1)); }} accessibilityLabel="Month before" style={b}><Text style={{ color: W, fontSize: 22 }}>{'‹'}</Text></Pressable>
      <Text style={{ flex: 1, textAlign: 'center', color: W, fontSize: 17, fontWeight: '800' }}>{periodText(month)}</Text>
      <Pressable onPress={() => { hap(); onChange(shiftMonth(month, 1)); }} accessibilityLabel="Month after" style={b}><Text style={{ color: W, fontSize: 22 }}>{'›'}</Text></Pressable>
    </View>
  );
}

/** One person on the staff list: details and the usual lines. */
function StaffForm({ staff, isNew, cur, onSave, onDelete, onBack }: { staff: Staff; isNew: boolean; cur: string; onSave: (s: Staff) => void; onDelete: () => void; onBack: () => void }) {
  const [s, setS] = useState<Staff>(staff); const [tried, setTried] = useState(false); const [orig] = useState(JSON.stringify(staff));
  const dirty = JSON.stringify(s) !== orig; const issues = staffIssues(s); const put = (x: Partial<Staff>) => setS({ ...s, ...x }); const gross = sal(s);
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you changed on this person will be lost.', yes: 'Leave' }); else onBack(); };
  return (
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
      <RecordPage title={isNew ? 'New person' : 'Edit person'} sub={s.name.trim() || 'Details and usual pay'} onBack={leave} still>
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Employee</Text>
          <Lab t="NAME" /><Inp value={s.name} onChangeText={(v: string) => put({ name: v.slice(0, 60) })} placeholder="Full name" autoCapitalize="words" accessibilityLabel="Employee name" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Lab t="EMPLOYEE ID" /><Inp value={s.empId} onChangeText={(v: string) => put({ empId: v.slice(0, 20) })} placeholder="Optional" accessibilityLabel="Employee ID" /></View>
            <View style={{ flex: 1 }}><Lab t="POSITION" /><Inp value={s.position} onChangeText={(v: string) => put({ position: v.slice(0, 40) })} placeholder="Optional" autoCapitalize="words" accessibilityLabel="Position" /></View>
          </View>
          <Lab t="IC / PASSPORT NUMBER (OPTIONAL)" /><Inp value={s.idNo} onChangeText={(v: string) => put({ idNo: v.slice(0, 20) })} placeholder="Printed on the slip if you type it" accessibilityLabel="IC or passport number" />
            <Lab t="BANK (OPTIONAL)" /><Inp value={s.bank} onChangeText={(v: string) => put({ bank: v.slice(0, 30) })} placeholder="Bank name" accessibilityLabel="Bank" />
            <Lab t="ACCOUNT NUMBER (OPTIONAL)" /><Inp value={s.bankNo} onChangeText={(v: string) => put({ bankNo: cleanAccount(v) })} placeholder="Account number or IBAN" autoCapitalize="characters" maxLength={34} accessibilityLabel="Bank account number" /><FieldNote t={accountProblem(s.bankNo)} />
          <Lab t="DEPARTMENT" /><Inp value={s.dept} onChangeText={(v: string) => put({ dept: v.slice(0, 40) })} placeholder="Optional" autoCapitalize="words" accessibilityLabel="Department" />
          <Lab t="OTHER NUMBER (OPTIONAL)" /><Inp value={s.otherNo} onChangeText={(v: string) => put({ otherNo: v.slice(0, 30) })} placeholder="For example a tax or pension number" accessibilityLabel="Other number" />
          <Lab t="PAID BY" /><Inp value={s.method} onChangeText={(v: string) => put({ method: v.slice(0, 30) })} placeholder="Bank transfer" accessibilityLabel="Paid by" />
        </View>
        <Lines title="Usual earnings" hint="Used when you make a slip for this person. You can change any slip afterwards." lines={s.earnings} gross={gross} cur={cur} pctOk={false} more={EARNING_PRESETS} onChange={(l) => put({ earnings: l })} />
        <Lines title="Usual deductions" hint="Type the amounts you were given, or a percent of the total earnings. Rates differ by country and by person, so check the staff pay slip or your country's rules. This app has no built-in rates." lines={s.deductions} gross={gross} cur={cur} pctOk more={DEDUCTION_MORE} onChange={(l) => put({ deductions: l })} />
        <Lines title="Usual employer contributions" hint="Optional. Lines with no amount are left off the slip." lines={s.employer} gross={gross} cur={cur} pctOk more={[]} onChange={(l) => put({ employer: l })} />
        {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join(' ')} /> : null}
        <Btn label={isNew ? 'Add to my staff list' : 'Save changes'} onPress={() => { if (issues.length) { setTried(true); return; } onSave({ ...s, name: s.name.trim() }); }} />
        {dirty ? <Pressable onPress={() => { hap(); confirmDelete('', () => { setS(staff); setTried(false); }, { title: 'Undo my changes?', message: 'This person goes back to how they were when you opened them.', yes: 'Undo' }); }} accessibilityLabel="Undo my changes" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Undo my changes</Text></Pressable> : null}
        {!isNew ? <DelBtn label="Remove from the staff list" onPress={() => { confirmDelete('this person', onDelete, { title: 'Remove from the staff list?', message: 'Pay slips you already made for this person stay. Only the saved details are removed.', yes: 'Remove' }); }} /> : null}
      </RecordPage>
    </Modal>
  );
}

/** Reads a text file the person picked. Returns '' when none was picked. */
async function readPicked(): Promise<{ text: string; name: string } | null> {
  const DP: any = await import('expo-document-picker'); const r: any = await DP.getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: true });
  if (!r || r.canceled || !r.assets || !r.assets.length) return null; const a = r.assets[0];
  if (Number(a.size) > 3 * 1048576) throw new Error('big');
  if (/\.(xlsx|xls|ods|numbers)$/i.test(a.name || '')) throw new Error('sheet');
  if (a.file && typeof a.file.text === 'function') return { text: await a.file.text(), name: a.name || '' };
  const FS: any = await import('expo-file-system/legacy'); return { text: await FS.readAsStringAsync(a.uri), name: a.name || '' };
}

export function StaffSheet({ staff, setStaff, slips, cur, onClose }: { staff: Staff[]; setStaff: (s: Staff[]) => void; slips: PaySlip[]; cur: string; onClose: () => void }) {
  const [held, setHeld] = useState('');
  const [form, setForm] = useState<{ s: Staff; isNew: boolean } | null>(null); const [q, setQ] = useState(''); const [imp, setImp] = useState<CsvResult | null>(null); const [msg, setMsg] = useState(''); const [bad, setBad] = useState(''); const [busy, setBusy] = useState(false);
  const list = staffSorted(staff); const mine = searchStaff(list, q);
  const fromSlips = (() => { const out: Staff[] = []; [...slips].sort((a, b) => b.made - a.made).forEach((s) => { const c = staffFromSlip(s); if (c.name && !staff.some((x) => samePerson(x, c)) && !out.some((x) => samePerson(x, c))) out.push(c); }); return out; })();
  const pick = async () => {
    setMsg(''); setBad(''); setImp(null); setBusy(true);
    try { const f = await readPicked(); if (f) { const r = parseStaffCsv(f.text); if (!r.staff.length) setBad(r.noName ? 'This file has no names in it.' : 'No people were found. The first row should be the headings, like the example file.'); else setImp(r); } }
    catch (e: any) { setBad(e && e.message === 'big' ? 'That file is too big for a staff list.' : e && e.message === 'sheet' ? 'This is a spreadsheet file. In Excel or Google Sheets choose Save as or Download as, then CSV, and pick that file instead.' : 'Could not read that file.'); }
    setBusy(false);
  };
  const share = async () => {
    setMsg(''); setBad(''); if (Platform.OS === 'web') { setBad('Sharing a file works in the Android app.'); return; }
    try { const FS: any = await import('expo-file-system/legacy'); const uri = (FS.cacheDirectory || '') + 'Staff-list-example-my-life-export.csv'; await FS.writeAsStringAsync(uri, STAFF_CSV_EXAMPLE); const Sh = await import('expo-sharing'); if (!(await Sh.isAvailableAsync())) { setBad('Sharing is not available on this phone.'); return; } await Sh.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Staff list example' }); }
    catch (e) { setBad('Could not make the example file.'); }
  };
  const addImported = () => { if (!imp) return; const m = mergeStaff(staff, imp.staff); setStaff(m.all); setImp(null); setMsg('Added ' + m.added + (m.added === 1 ? ' person.' : ' people.') + (m.dup ? ' ' + m.dup + ' already on your list were left as they are.' : '') + (m.over ? ' ' + m.over + ' were not added because the list is full (' + MAX_STAFF + ').' : '')); };
  const impNew = imp ? imp.staff.filter((x) => !staff.some((o) => samePerson(o, x))).length : 0;
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Staff list" sub={staff.length ? staff.length + (staff.length === 1 ? ' person' : ' people') : 'Save your people once'} onBack={onClose} still>
        <ToolGuide what="Keeps each employee's details and usual pay so you do not type them again. Then you can make pay slips for everyone in one go." steps={['Tap Add a person and type the details and the usual salary, or import a list from a CSV file (Excel and Google Sheets can save one).', 'To import, tap Share an example file, fill it in with your people, save it as CSV, then tap Import from a CSV file.', 'Open a person any time to change their usual salary or deductions.', 'Go back to Pay slip and tap Make slips for everyone.']} note="Staff details, including any IC and bank numbers, stay on this phone only. They are not synced or sent anywhere." />
        <Btn label="Add a person" onPress={() => setForm({ s: newStaff(), isNew: true })} />
        <Btn label="Import from a CSV file" primary={false} onPress={pick} disabled={busy} />
        <Pressable onPress={() => { hap(); share(); }} accessibilityLabel="Share an example file" style={{ height: 42, justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 13.5, fontWeight: '700' }}>Share an example file</Text></Pressable>
        {fromSlips.length ? <Btn label={'Add ' + fromSlips.length + (fromSlips.length === 1 ? ' person' : ' people') + ' from my pay slips'} primary={false} onPress={() => { const m = mergeStaff(staff, fromSlips); setStaff(m.all); setMsg('Added ' + m.added + (m.added === 1 ? ' person' : ' people') + ' with the lines from their latest slip.'); }} /> : null}
        {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
        {msg ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{msg}</Text> : null}
        {imp ? (
          <View style={box}>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Found in the file</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 6, lineHeight: 18 }}>{imp.staff.length + (imp.staff.length === 1 ? ' person' : ' people') + (imp.skipped ? ', ' + imp.skipped + ' rows skipped (no name)' : '') + '. ' + impNew + ' new, ' + (imp.staff.length - impNew) + ' already on your list.'}</Text>
            {imp.staff.slice(0, 5).map((x) => <View key={x.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '700', flex: 1 }}>{x.name}</Text><Text style={{ color: dim, fontSize: 13 }}>{sal(x) ? money(sal(x), cur) : 'No salary'}</Text></View>)}
            {imp.staff.length > 5 ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{'and ' + (imp.staff.length - 5) + ' more'}</Text> : null}
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Deduction lines (such as pension, social security and tax) start empty. Open a person to type theirs.</Text>
            <Btn label={'Add ' + impNew + (impNew === 1 ? ' person' : ' people')} onPress={addImported} disabled={!impNew} />
            <Pressable onPress={() => { hap(); setImp(null); }} accessibilityLabel="Cancel import" style={{ height: 44, justifyContent: 'center' }}><Text style={{ color: dim, fontSize: 13.5, fontWeight: '700' }}>Cancel</Text></Pressable>
          </View>
        ) : null}
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>People</Text>
          {list.length > 6 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search by name or ID" /></View> : null}
          {list.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>No one yet. The columns of the CSV file are: {STAFF_CSV_HEADER}.</Text> : null}
          {list.length > 0 && mine.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
          {mine.map((x) => (
            <Pressable key={x.id} onPress={() => { hap(); setForm({ s: x, isNew: false }); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={x.name} style={{ marginTop: 10 }}>
              <View style={rowBox}>
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{x.name}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{[x.empId, x.position, x.dept].filter(Boolean).join('  •  ') || 'No other details'}</Text></View>
                <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{sal(x) ? money(sal(x), cur) : ''}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </RecordPage>
      {held && staff.find((y) => y.id === held) ? (() => { const x = staff.find((y) => y.id === held)!; return <HoldMenu head={x.name} sub={x.position || 'Staff'} what="this person" onOpen={() => { setForm({ s: x, isNew: false }); }} onDelete={() => { setStaff(staff.filter((y) => y.id !== x.id)); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <StaffForm key={form.s.id} staff={form.s} isNew={form.isNew} cur={cur} onSave={(s) => { setStaff([s, ...staff.filter((y) => y.id !== s.id)]); setForm(null); }} onDelete={() => { setStaff(staff.filter((y) => y.id !== form.s.id)); setForm(null); }} onBack={() => setForm(null)} /> : null}
    </Modal>
  );
}

/** Make the slips of one month for everyone on the staff list. */
export function BulkSheet({ staff, slips, cur, onMade, onClose }: { staff: Staff[]; slips: PaySlip[]; cur: string; onMade: (made: PaySlip[], month: string) => void; onClose: () => void }) {
  const latest = monthsWithSlips(slips)[0]; const [month, setMonth] = useState(latest ? shiftMonth(latest, 1) : thisMonth()); const [last, setLast] = useState(true);
  const plan = bulkPlan(staff, slips, month, last); const total = plan.make.reduce((t, s) => t + calcSlip(s).net, 0);
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Slips for everyone" sub="One month, all staff" onBack={onClose} still>
        <ToolGuide what="Makes the pay slips of one month for everyone on your staff list in one tap. You then open any slip to change overtime, claims or deductions." steps={['Choose the month.', 'Keep the switch on to start from last month\'s amounts when a person has a slip for it. Turn it off to use the usual pay saved on the staff list.', 'Tap Make pay slips. People who already have a slip for that month are skipped.', 'Open the slips that need a change, then share or save them from the monthly summary.']} note="You check the slips yourself. Nothing is worked out for you except the totals of what you typed." />
        <View style={box}>
          <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Pay for</Text>
          <MonthPick month={month} onChange={setMonth} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '700', lineHeight: 19 }}>Start from last month's amounts</Text><Toggle on={last} onPress={() => { hap(); setLast(!last); }} label="Start from last month's amounts" /></View>
        </View>
        {staff.length === 0 ? <Notice title="No staff yet" text="Add your people in the Staff list first." /> : (
          <View style={box}>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{plan.make.length + (plan.make.length === 1 ? ' slip' : ' slips') + ' to make'}</Text>
            <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{((plan.fromLast ? plan.fromLast + ' use last month\'s amounts. ' : '') + (plan.have.length ? plan.have.length + ' already have a slip for ' + periodText(month) + ' and are skipped. ' : '') + (plan.make.length ? 'Net pay together: ' + money(total, cur) + '.' : '')).trim()}</Text>
            {plan.make.slice(0, 8).map((s) => <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '700', flex: 1 }}>{s.empName}</Text><Text style={{ color: dim, fontSize: 13 }}>{money(calcSlip(s).net, cur)}</Text></View>)}
            {plan.make.length > 8 ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{'and ' + (plan.make.length - 8) + ' more'}</Text> : null}
          </View>
        )}
        <Btn label={plan.make.length ? 'Make ' + plan.make.length + ' pay ' + (plan.make.length === 1 ? 'slip' : 'slips') : 'Nothing to make'} onPress={() => onMade(plan.make, month)} disabled={!plan.make.length} />
      </RecordPage>
    </Modal>
  );
}

/** The month at a glance, and the files for the accountant. */
export function SummarySheet({ slips, profile, onClose }: { slips: PaySlip[]; profile: BizProfile; onClose: () => void }) {
  const latest = monthsWithSlips(slips)[0]; const [month, setMonth] = useState(latest || thisMonth()); const sum = monthSummary(slips, month); const cur = profile.cur.trim();
  const [fst, setFst] = useStored<FileStore>('ml_files', EMPTY_FILES); const [busy, setBusy] = useState(''); const [note, setNote] = useState(''); const [bad, setBad] = useState(''); const stop = useRef(false); const web = Platform.OS === 'web';
  const list = slipsOfMonth(slips, month);
  useEffect(() => { setNote(''); setBad(''); }, [month]);
  const out = async (what: 'summary' | 'all' | 'zip', how: 'share' | 'files') => {
    setNote(''); setBad(''); if (web) { setBad('Making files works in the Android app.'); return; } if (!list.length) return; if (!(await freeUse())) return; stop.current = false;
    try {
      const pics = await picsOf(profile); const opt = (s: PaySlip) => optFor(s, profile, pics, slips, ACCENTS); const size = { width: 595, height: 842 };
      if (what === 'zip') {
        const FS: any = await import('expo-file-system/legacy'); const recs: FileRec[] = []; const used = new Set<string>();
        for (let i = 0; i < list.length; i++) {
          if (stop.current) { setNote('Stopped. Nothing was shared.'); setBusy(''); return; }
          setBusy('Making pay slip ' + (i + 1) + ' of ' + list.length + '...');
          let name = slipFileName(list[i], '.pdf'); let n = 2; while (used.has(name)) name = slipFileName(list[i], '').replace(/\.$/, '') + '-' + n++ + '.pdf'; used.add(name);
          const uri = await makePdf(renderSlip(list[i], profile, opt(list[i])), size, name); const info: any = await FS.getInfoAsync(uri);
          recs.push({ id: i + 1, name, kind: 'pdf' as any, mime: 'application/pdf', uri, size: Number(info && info.size) || 0, at: Date.now(), src: 'ai' });
        }
        setBusy('Putting them in one ZIP...'); const z = await makeZip(recs, allSlipsFileName(month, '.zip'));
        if (!(await shareUri(z.uri, 'application/zip', z.name))) setBad('Sharing is not available on this phone.'); else setNote(z.count + ' pay slips in ' + z.name + '.');
      } else {
        const name = what === 'summary' ? summaryFileName(month, '.pdf') : allSlipsFileName(month, '.pdf'); setBusy('Making your file. This takes a few seconds' + (what === 'all' && list.length > 10 ? ' for each ten slips' : '') + '...');
        const html = what === 'summary' ? renderSummary(month, slips, profile) : renderSlips(list, profile, opt); const pdf = await makePdf(html, size, name);
        if (how === 'files') { setFst(await keepInFiles(pdf, name, fst || EMPTY_FILES)); setNote('Saved in Files as ' + name + '.'); }
        else if (!(await shareUri(pdf, 'application/pdf', name))) setBad('Sharing is not available on this phone.');
      }
    } catch (e: any) { freeBack(); setBad(e && e.message === 'big' ? 'The files are too big for one ZIP. Share the slips in smaller groups.' : what === 'all' ? 'Could not make the file. With many people, the ZIP works better.' : 'Could not make the file. Please try again.'); }
    setBusy('');
  };
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Monthly summary" sub={periodText(month)} onBack={onClose} still>
        <ToolGuide what="Shows what you paid in one month, and makes the files for your accountant or your staff." steps={['Choose the month.', 'Check the totals and the list of people.', 'Share the summary as a PDF.', 'Share all the pay slips as one PDF (one slip per page), or as a ZIP with one PDF for each person.']} note="Only the pay slips made in this app are counted. Files are made on this phone and shared through your phone's share menu. Nothing is uploaded by this app." />
        <View style={box}>
          <MonthPick month={month} onChange={setMonth} />
        </View>
        {sum.count === 0 ? <Notice title="No pay slips for this month" text="Make slips from the Pay slip screen, or choose another month." /> : (
          <>
            <View style={{ ...box, backgroundColor: 'rgba(142,168,255,.14)' }}>
              {([['People', String(sum.count)], ['Gross pay', money(sum.gross, cur)], ['Deductions', money(sum.ded, cur)], ['Employer contributions', money(sum.emp, cur)]] as [string, string][]).filter((r) => r[0] !== 'Employer contributions' || sum.emp > 0).map((r) => <View key={r[0]} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}><Text style={{ color: dim, fontSize: 13 }}>{r[0]}</Text><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{r[1]}</Text></View>)}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Net pay</Text><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{money(sum.net, cur)}</Text></View>
            </View>
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>People</Text>
              {sum.rows.map((r) => <View key={r.slip.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 }}><Text numberOfLines={1} style={{ color: W, fontSize: 13.5, fontWeight: '700', flex: 1 }}>{r.slip.empName}</Text><Text style={{ color: dim, fontSize: 13 }}>{money(r.net, cur)}</Text></View>)}
            </View>
            {bad ? <Notice kind="error" title="Could not finish" text={bad} /> : null}
            {note ? <Text style={{ color: '#7ef0b5', fontSize: 13, fontWeight: '700', marginTop: 12, lineHeight: 19 }}>{note}</Text> : null}
            {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>{busy}</Text> : null}
            {busy && busy.startsWith('Making pay slip') ? <Pressable onPress={() => { hap(); stop.current = true; }} accessibilityLabel="Stop" style={{ height: 40, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13.5, fontWeight: '700' }}>Stop</Text></Pressable> : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}><Act label="Share summary PDF" primary onPress={() => out('summary', 'share')} busy={!!busy} /><Act label="Save summary in Files" onPress={() => out('summary', 'files')} busy={!!busy} /></View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Share all (one PDF)" onPress={() => out('all', 'share')} busy={!!busy} /><Act label="Save all in Files" onPress={() => out('all', 'files')} busy={!!busy} /></View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}><Act label="Share all as a ZIP (one PDF each)" onPress={() => out('zip', 'share')} busy={!!busy} /></View>
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Pay slips are private. Send each person only their own slip. The summary and the files with every slip are for you and your accountant.</Text>
          </>
        )}
      </RecordPage>
    </Modal>
  );
}
