// AI Studio > CREATE > Receipts & Invoices. Part 1: the home screen and "Your business" (details, payment, numbering, notes).
import React, { useState } from 'react';
import { View, Image, Platform } from 'react-native';
import { Modal } from './AppModal';
import { LinearGradient } from 'expo-linear-gradient';
import { useStored } from '../lib/store';
import { Pressable } from './Press';
import { HoldMenu, holdBuzz } from './HoldMenu';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { EqPills } from './TabSlide';
import { Notice } from './PdfIcons';
import { niceDate } from '../lib/bizDocHtml';
import { cleanBizCache } from '../lib/bizDocOut';
import { SearchField } from './Shine';
import { BizDocForm } from './BizDocForm';
import { BizDocView } from './BizDocView';
import { CompanyBar } from './CompanyBar';
import { useCompany } from '../lib/useCompany';
import { useMySign } from '../lib/mySign';
import { ofCompany, putCompany } from '../lib/bizCos';
import { confirmDelete } from '../lib/dialog';
import { dropScanFiles } from '../lib/photo';
import { pickPicture } from '../lib/bizDocOut';
import { cs } from '../lib/region';
import { DOC_KINDS, DOC_META, EMPTY_PROFILE, mergeProfile, numberText, cleanPrefix, cleanNext, profileReady, searchDocs, newDoc, convertDoc, calcTotals, money, type BizDoc, type BizProfile, type DocKind } from '../lib/bizDocs';
import * as Haptics from '../lib/haptics';
import { cleanAccount, accountProblem, cleanPhone, cleanPageNo, cleanPageRange, cleanMm } from '../lib/inputLimits';
import { FieldNote } from './FieldNote';

const dim = 'rgba(255,255,255,.62)';
const box = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Btn = ({ label, onPress, primary = true, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) => (
  <Pressable onPress={() => { hap(); onPress(); }} disabled={disabled} accessibilityLabel={label} style={{ marginTop: 12, opacity: disabled ? 0.45 : 1 }}>
    {primary ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{label}</Text></LinearGradient>
      : <View style={{ height: 46, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{label}</Text></View>}
  </Pressable>
);
const Pic = ({ label, uri, square, onPick, onClear, busy }: { label: string; uri: string; square?: boolean; onPick: () => void; onClear: () => void; busy: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ width: 72, height: 72, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? <Image source={{ uri }} style={{ width: 72, height: 72 }} resizeMode="contain" /> : <Text style={{ color: dim, fontSize: 11 }}>None</Text>}
    </View>
    <View style={{ flex: 1, gap: 8 }}>
      <Pressable onPress={() => { hap(); onPick(); }} disabled={busy} accessibilityLabel={label} style={{ height: 40, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{label}</Text></Pressable>
      {uri ? <Pressable onPress={() => { hap(); onClear(); }} accessibilityLabel={'Remove ' + label} style={{ height: 34, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove</Text></Pressable> : null}
    </View>
  </View>
);

export function BizDocsSheet({ onClose }: { onClose: () => void }) {
  const [raw, setRaw, co] = useCompany(); const saved = mergeProfile(raw);
  const [docs, setDocs] = useStored<BizDoc[]>('ml_bizdocs', []); const every = (Array.isArray(docs) ? docs : []).filter((x) => x && x.kind); const list = ofCompany(every, co.id);
  const [held, setHeld] = useState('');
  const [form, setForm] = useState<{ d: BizDoc; isNew: boolean } | null>(null); const [viewId, setViewId] = useState(''); const [q, setQ] = useState('');
  React.useEffect(() => { cleanBizCache(); }, []);
  const [kind, setKind] = useState(0); const [edit, setEdit] = useState(false); const [d, setD] = useState<BizProfile>(saved); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [tried, setTried] = useState(false);
  const web = Platform.OS === 'web'; const k: DocKind = DOC_KINDS[kind]; const meta = DOC_META[k];
  React.useEffect(() => { setD(saved); setEdit(false); setViewId(''); setForm(null); setQ(''); setMsg(''); setTried(false); }, [co.id]);
  const dirty = JSON.stringify(d) !== JSON.stringify(saved);
  const set = (key: keyof BizProfile) => (v: string) => { setMsg(''); setD({ ...d, [key]: v }); };
  const setNum = (kk: DocKind, f: 'prefix' | 'next', v: string) => setD({ ...d, numbers: { ...d.numbers, [kk]: { ...d.numbers[kk], [f]: f === 'prefix' ? cleanPrefix(v) : cleanNext(v) } } });
  const setTerm = (kk: DocKind, v: string) => setD({ ...d, terms: { ...d.terms, [kk]: v.slice(0, 400) } });
  const pick = async (f: 'logo' | 'qr') => {
    setMsg(''); setBusy(true);
    try {
      const kept = await pickPicture(f === 'logo' ? 600 : 900);
      if (kept) { const old = d[f]; setD({ ...d, [f]: kept }); if (old && old !== saved[f]) dropScanFiles([old]); }
    } catch (e) { setMsg('Could not open the photo. Please try again.'); }
    setBusy(false);
  };
  const clearPic = (f: 'logo' | 'qr') => { const old = d[f]; setD({ ...d, [f]: '' }); if (old && old !== saved[f]) dropScanFiles([old]); };
  const save = () => {
    setTried(true); if (!d.name.trim()) { setMsg('Type your business name first.'); return; }
    const clean: BizProfile = { ...d, name: d.name.trim() };
    [['logo'], ['qr']].forEach(([f]) => { const o = (saved as any)[f]; if (o && o !== (clean as any)[f]) dropScanFiles([o]); });
    setRaw(clean); setD(clean); setEdit(false); setTried(false); setMsg('');
  };
  const back = () => {
    if (!edit) { onClose(); return; }
    if (dirty) confirmDelete('', () => { [d.logo, d.qr].forEach((u, i) => { const o = i ? saved.qr : saved.logo; if (u && u !== o) dropScanFiles([u]); }); setD(saved); setEdit(false); setTried(false); setMsg(''); }, { title: 'Leave without saving?', message: 'What you changed will be lost.', yes: 'Leave' });
    else setEdit(false);
  };
  const cur = saved.cur.trim() || cs().trim();
  const ms = useMySign(); const eff: BizProfile = { ...saved, cur: saved.cur.trim() || cs().trim(), sign: ms.sign };
  const all = list.filter((x) => x.kind === k).sort((a, b) => b.made - a.made); const mine = searchDocs(all, q);
  const saveDoc = (x: BizDoc, isNew: boolean) => {
    setDocs(putCompany(every, co.id, [x, ...list.filter((y) => y.id !== x.id)]));
    if (isNew && x.no === numberText(saved.numbers[x.kind])) setRaw({ ...saved, numbers: { ...saved.numbers, [x.kind]: { ...saved.numbers[x.kind], next: String((parseInt(saved.numbers[x.kind].next || '1', 10) || 1) + 1) } } });
    setForm(null); setViewId(x.id);
  };
  return (
    <Modal animationType="slide" onRequestClose={back} statusBarTranslucent>
      <RecordPage title={edit ? 'Your business' : 'Receipts & Invoices'} sub={edit ? 'Shown on every document' : 'Receipt, invoice, quotation'} onBack={back} still>
        {!edit ? (
          <>
            <ToolGuide what="Makes receipts, invoices and quotations as neat PDFs, with your logo, bank details, signature and company stamp." steps={['Tap Your business once and fill in your name, address and bank details.', 'Choose Receipt, Invoice or Quotation, then tap New.', 'Add the customer and the items. The totals are worked out for you.', 'Choose a design, then share the PDF or a picture, or save it in Files.', 'Open an old document to make another from it, or to mark an invoice as paid.']} note="Everything stays on this phone." />
            <CompanyBar co={co} />
            <View style={{ marginTop: 12 }}><EqPills tabs={DOC_KINDS.map((x) => DOC_META[x].n)} index={kind} onChange={setKind} colors={['#7c9cff', '#b794ff']} fontSize={13} /></View>
            <Pressable onPress={() => { hap(); setD(saved); setEdit(true); }} accessibilityLabel="Your business" style={{ marginTop: 14 }}>
              <View style={{ ...box, marginTop: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 48, height: 48, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {saved.logo ? <Image source={{ uri: saved.logo }} style={{ width: 48, height: 48 }} resizeMode="contain" /> : <Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{saved.name.trim() ? saved.name.trim().slice(0, 2).toUpperCase() : '+'}</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{profileReady(saved) ? saved.name : 'Add your business details'}</Text>
                  <Text numberOfLines={2} style={{ color: dim, fontSize: 12, marginTop: 2, lineHeight: 17 }}>{profileReady(saved) ? 'Logo, address, tax number, bank details and numbering' : 'Name, logo, address, tax number and bank details. Done once, used on every document.'}</Text>
                </View>
                <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 20 }}>{'›'}</Text>
              </View>
            </Pressable>
            <Btn label={'New ' + meta.n.toLowerCase()} onPress={() => { if (!profileReady(saved)) { setD(saved); setEdit(true); setTried(true); setMsg('Add your business name first.'); return; } setForm({ d: newDoc(k, saved), isNew: true }); }} />
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{meta.plural}</Text>
              {all.length > 4 ? <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder={'Search ' + meta.plural.toLowerCase()} /></View> : null}
              {all.length > 0 && mine.length === 0 ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Nothing found. Try another word.</Text> : null}
              {all.length === 0 ? (
                <Text style={{ color: dim, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>{meta.plural + ' you make will be kept here, on this phone only. The next one is ' + numberText(saved.numbers[k]) + '.'}</Text>
              ) : mine.map((x) => (
                <Pressable key={x.id} onPress={() => { hap(); setViewId(x.id); }} onLongPress={() => { holdBuzz(); setHeld(x.id); }} accessibilityLabel={x.no + ' ' + x.custName} style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{x.custName || 'No name'}</Text>
                      <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 3 }}>{x.no + '  \u2022  ' + niceDate(x.date)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{money(calcTotals(x).total, cur)}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {x.paid ? <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: 'rgba(126,240,181,.18)', justifyContent: 'center' }}><Text style={{ color: '#7ef0b5', fontSize: 11, fontWeight: '800' }}>Paid</Text></View> : null}
                        <Pressable onPress={() => { hap(); const c = newDoc(x.kind, saved); setForm({ d: { ...x, id: c.id, no: c.no, date: c.date, due: x.due ? c.due : '', made: c.made, items: x.items.map((it, j) => ({ ...it, id: c.id + '-' + j })) }, isNew: true }); }} accessibilityLabel={'Duplicate ' + x.no} hitSlop={8}><View style={{ paddingHorizontal: 10, height: 24, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(143,233,226,.45)', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 11.5, fontWeight: '800' }}>Duplicate</Text></View></Pressable>
                      </View>
                    </View>
                  </View>
                </Pressable>
              ))}
              {mine.length ? <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Kept on this phone only. They are not synced or uploaded.</Text> : null}
            </View>
            <View style={{ ...box, backgroundColor: 'rgba(255,255,255,.04)' }}>
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16 }}>These are ordinary documents. They are not e-Invoices from the MyInvois system. If your business must issue e-Invoices, use MyInvois.</Text>
            </View>
          </>
        ) : (
          <>
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Logo</Text>
              <View style={{ marginTop: 10 }}><Pic label={d.logo ? 'Change logo' : 'Choose a logo'} uri={d.logo} square onPick={() => pick('logo')} onClear={() => clearPic('logo')} busy={busy} /></View>
              <Lab t="BUSINESS NAME" /><Inp value={d.name} onChangeText={set('name')} placeholder="e.g. Kedai Ahmad Enterprise" maxLength={80} />
              {tried && !d.name.trim() ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>Please type your business name.</Text> : null}
              <Lab t="REGISTRATION NUMBER (OPTIONAL)" /><Inp value={d.reg} onChangeText={set('reg')} placeholder="e.g. SSM 00123456-A" autoCapitalize="characters" maxLength={40} />
              <Lab t="ADDRESS (OPTIONAL)" /><Inp value={d.address} onChangeText={set('address')} placeholder="Street, city, postcode" multiline maxLength={200} style={{ minHeight: 70, textAlignVertical: 'top' }} />
              <Lab t="PHONE (OPTIONAL)" /><Inp value={d.phone} onChangeText={(v: string) => set('phone')(cleanPhone(v))} placeholder="e.g. +60 12 345 6789" keyboardType="phone-pad" maxLength={24} />
              <Lab t="E-MAIL (OPTIONAL)" /><Inp value={d.email} onChangeText={set('email')} placeholder="name@mail.com" keyboardType="email-address" autoCapitalize="none" maxLength={80} />
              <Lab t="WEBSITE (OPTIONAL)" /><Inp value={d.web} onChangeText={set('web')} placeholder="www.example.com" autoCapitalize="none" maxLength={100} />
            </View>
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Tax and currency</Text>
              <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Use the names your country uses. Leave the tax boxes empty if you do not charge tax.</Text>
              <Lab t="TAX NAME (OPTIONAL)" /><Inp value={d.taxName} onChangeText={set('taxName')} placeholder="e.g. SST, GST or VAT" maxLength={12} />
              <Lab t="TAX REGISTRATION NUMBER (OPTIONAL)" /><Inp value={d.taxNo} onChangeText={set('taxNo')} placeholder="Shown on the document" autoCapitalize="characters" maxLength={40} />
              <Lab t="CURRENCY WRITTEN BEFORE AMOUNTS" /><Inp value={d.cur} onChangeText={set('cur')} placeholder={'e.g. ' + (cs().trim() || 'RM')} autoCapitalize="characters" maxLength={5} />
            </View>
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>How customers pay you</Text>
              <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Shown on invoices and quotations. All optional.</Text>
              <Lab t="BANK" /><Inp value={d.bank} onChangeText={set('bank')} placeholder="Bank name" maxLength={40} />
              <Lab t="ACCOUNT NAME" /><Inp value={d.accName} onChangeText={set('accName')} placeholder="Name on the account" maxLength={60} />
              <Lab t="ACCOUNT NUMBER" /><Inp value={d.accNo} onChangeText={(v: string) => set('accNo')(cleanAccount(v))} placeholder="Account number or IBAN" autoCapitalize="characters" maxLength={34} accessibilityLabel="Bank account number" /><FieldNote t={accountProblem(d.accNo)} />
              <Lab t="PAYMENT QR CODE" />
              <Pic label={d.qr ? 'Change QR picture' : 'Choose your QR picture'} uri={d.qr} onPick={() => pick('qr')} onClear={() => clearPic('qr')} busy={busy} />
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Use a picture of your own bank or wallet QR. The app only places it on the document.</Text>
            </View>
            <View style={box}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Numbering and notes</Text>
              <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>Each type counts by itself, one number after another.</Text>
              {DOC_KINDS.map((kk) => (
                <View key={kk}>
                  <Lab t={DOC_META[kk].n.toUpperCase()} />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}><Inp value={d.numbers[kk].prefix} onChangeText={(v: string) => setNum(kk, 'prefix', v)} placeholder="Start" autoCapitalize="characters" maxLength={8} /></View>
                    <View style={{ flex: 1 }}><Inp value={d.numbers[kk].next} onChangeText={(v: string) => setNum(kk, 'next', v)} placeholder="Next number" keyboardType="number-pad" maxLength={7} /></View>
                  </View>
                  <Text style={{ color: dim, fontSize: 11.5, marginTop: 5 }}>{'Next: ' + numberText(d.numbers[kk])}</Text>
                  <Inp value={d.terms[kk]} onChangeText={(v: string) => setTerm(kk, v)} placeholder={kk === 'receipt' ? 'Note at the bottom' : kk === 'invoice' ? 'Payment terms' : 'Terms and validity'} multiline maxLength={400} style={{ minHeight: 60, textAlignVertical: 'top', marginTop: 8 }} />
                </View>
              ))}
            </View>
            {msg ? <Notice kind="error" title="Could not finish" text={msg} /> : null}
            <Btn label="Save" onPress={save} disabled={busy || !dirty && profileReady(saved)} />
            <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>These details stay on this phone only. They are not synced or uploaded, and they are put on a document only when you make one.</Text>
          </>
        )}
      </RecordPage>
      {viewId && list.find((y) => y.id === viewId) && !form ? <BizDocView key={viewId} doc={list.find((y) => y.id === viewId)!} profile={eff} onChange={(x) => setDocs(putCompany(every, co.id, list.map((y) => (y.id === x.id ? x : y))))} onProfile={(p) => ms.set(p.sign)} onEdit={() => setForm({ d: list.find((y) => y.id === viewId)!, isNew: false })} onConvert={(kk) => { const from = list.find((y) => y.id === viewId)!; setViewId(''); setKind(DOC_KINDS.indexOf(kk)); setForm({ d: convertDoc(from, kk, eff), isNew: true }); }} onBack={() => setViewId('')} /> : null}
      {held && list.find((y) => y.id === held) ? (() => { const x = list.find((y) => y.id === held)!; return <HoldMenu head={x.custName || 'No name'} sub={x.no} what="this document" onOpen={() => { setViewId(x.id); }} onDelete={() => { setDocs(putCompany(every, co.id, list.filter((y) => y.id !== x.id))); }} onClose={() => setHeld('')} />; })() : null}
      {form ? <BizDocForm key={form.d.id} doc={form.d} isNew={form.isNew} profile={eff} all={list} others={list.filter((y) => y.kind === form.d.kind && y.id !== form.d.id).map((y) => y.no)} onSave={(x) => saveDoc(x, form.isNew)} onBack={() => setForm(null)} onDelete={() => { setDocs(putCompany(every, co.id, list.filter((y) => y.id !== form.d.id))); setForm(null); setViewId(''); }} /> : null}
    </Modal>
  );
}
