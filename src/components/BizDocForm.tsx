// The form for one receipt, invoice or quotation. Fields left empty are simply not printed on the document.
import React, { useState } from 'react';
import { View, Modal } from 'react-native';
import { RecordPage } from './RecordHubUi';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W, DateField } from './Ui';
import { Toggle } from './Toggle';
import { AmountField } from './AmountField';
import { EqPills } from './TabSlide';
import { Notice } from './PdfIcons';
import { confirmDelete } from '../lib/dialog';
import * as Haptics from '../lib/haptics';
import { DOC_META, calcTotals, docIssues, money, newItem, lineCents, lineNet, recentCustomers, type BizDoc, type BizProfile } from '../lib/bizDocs';

const dim = 'rgba(255,255,255,.62)';
const box = { padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', marginTop: 12 } as const;
const Lab = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginTop: 14, marginBottom: 6 }}>{t}</Text>;
const Head = ({ t, s }: { t: string; s?: string }) => (<View><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{t}</Text>{s ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 3, lineHeight: 18 }}>{s}</Text> : null}</View>);
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const Row = ({ a, b, bold }: { a: string; b: string; bold?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
    <Text style={{ color: bold ? W : dim, fontSize: bold ? 16 : 13.5, fontWeight: bold ? '800' : '600' }}>{a}</Text>
    <Text style={{ color: W, fontSize: bold ? 16 : 13.5, fontWeight: bold ? '800' : '700' }}>{b}</Text>
  </View>
);
const PAYS = ['Cash', 'Bank transfer', 'Card', 'E-wallet'];

export function BizDocForm({ doc, isNew, profile, others, all, onSave, onBack, onDelete }: { doc: BizDoc; isNew: boolean; profile: BizProfile; others: string[]; all: BizDoc[]; onSave: (d: BizDoc) => void; onBack: () => void; onDelete?: () => void }) {
  const [d, setD] = useState<BizDoc>(doc); const [tried, setTried] = useState(false);
  const meta = DOC_META[d.kind]; const cur = profile.cur.trim() || 'RM';
  const t = calcTotals(d); const taxName = profile.taxName.trim() || 'Tax';
  const issues = docIssues(d).concat(others.includes(d.no.trim()) ? ['This number is already used by another ' + meta.n.toLowerCase() + '.'] : [], d.no.trim() ? [] : ['Type the document number.']);
  const set = (k: keyof BizDoc) => (v: any) => setD({ ...d, [k]: v });
  const setItem = (id: string, k: 'desc' | 'qty' | 'unit' | 'price' | 'code' | 'disc' | 'tax', v: string) => setD({ ...d, items: d.items.map((x) => (x.id === id ? { ...x, [k]: v } : x)) });
  const dropItem = (id: string) => { const it = d.items.find((x) => x.id === id)!; const go = () => setD({ ...d, items: d.items.length > 1 ? d.items.filter((x) => x.id !== id) : [newItem()] }); if (it.desc.trim() || it.price) confirmDelete('this item', go); else go(); };
  const dirty = JSON.stringify(d) !== JSON.stringify(doc);
  const leave = () => { if (dirty) confirmDelete('', onBack, { title: 'Leave without saving?', message: 'What you typed will be lost.', yes: 'Leave' }); else onBack(); };
  const save = () => { setTried(true); if (issues.length) return; hap(); onSave({ ...d, no: d.no.trim(), custName: d.custName.trim(), items: d.items }); };
  const dueLab = d.kind === 'quote' ? 'VALID UNTIL' : 'DUE DATE';
  return (
    <Modal animationType="slide" onRequestClose={leave} statusBarTranslucent>
    <RecordPage title={(isNew ? 'New ' : 'Edit ') + meta.n.toLowerCase()} sub={d.no} onBack={leave} still>
    <>
      <View style={box}>
        <Head t={meta.n + ' details'} />
        <Lab t={meta.n.toUpperCase() + ' NUMBER'} /><Inp value={d.no} onChangeText={set('no')} placeholder={'e.g. ' + meta.prefix + '0001'} autoCapitalize="characters" maxLength={20} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Lab t="DATE" /><DateField value={d.date} onChange={set('date')} /></View>
          {d.kind !== 'receipt' ? <View style={{ flex: 1 }}><Lab t={dueLab} /><DateField value={d.due} onChange={set('due')} /></View> : null}
        </View>
        <Lab t="ORDER OR PO NUMBER (OPTIONAL)" /><Inp value={d.po || ''} onChangeText={set('po')} placeholder="The customer's own number" maxLength={30} />
      </View>
      <View style={box}>
        <Head t={d.kind === 'quote' ? 'Quote for' : d.kind === 'receipt' ? 'Received from' : 'Bill to'} />
        {isNew && !d.custName.trim() && recentCustomers(all).length ? (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: dim, fontSize: 12, marginBottom: 6 }}>Use an earlier customer</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {recentCustomers(all).map((c) => (
                <Pressable key={c.id} onPress={() => { hap(); setD({ ...d, custName: c.custName, custAddr: c.custAddr, custPhone: c.custPhone, custEmail: c.custEmail, custTaxNo: c.custTaxNo }); }} accessibilityLabel={'Use ' + c.custName}>
                  <View style={{ paddingHorizontal: 14, height: 36, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', justifyContent: 'center' }}><Text numberOfLines={1} style={{ color: W, fontSize: 13, fontWeight: '700', maxWidth: 160 }}>{c.custName}</Text></View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
        <Lab t="CUSTOMER NAME" /><Inp value={d.custName} onChangeText={set('custName')} placeholder="Name or company" maxLength={80} />
        <Lab t="ADDRESS (OPTIONAL)" /><Inp value={d.custAddr} onChangeText={set('custAddr')} placeholder="Street, city, postcode" multiline maxLength={200} style={{ minHeight: 60, textAlignVertical: 'top' }} />
        <Lab t="PHONE (OPTIONAL)" /><Inp value={d.custPhone} onChangeText={set('custPhone')} placeholder="Phone number" keyboardType="phone-pad" maxLength={24} />
        <Lab t="E-MAIL (OPTIONAL)" /><Inp value={d.custEmail} onChangeText={set('custEmail')} placeholder="name@mail.com" keyboardType="email-address" autoCapitalize="none" maxLength={80} />
        <Lab t={'CUSTOMER ' + taxName.toUpperCase() + ' NUMBER (OPTIONAL)'} /><Inp value={d.custTaxNo} onChangeText={set('custTaxNo')} placeholder="Only if the customer gave one" autoCapitalize="characters" maxLength={40} />
      </View>
      <View style={box}>
        <Head t="Items" s={'Lines with nothing typed are not printed. A discount or ' + taxName + ' percent on an item replaces the one for the whole document on that item only.'} />
        {d.items.map((it, i) => (
          <View key={it.id} style={{ marginTop: 14, paddingTop: 12, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.12)' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{'Item ' + (i + 1)}</Text>
              <Pressable onPress={() => { hap(); dropItem(it.id); }} accessibilityLabel={'Remove item ' + (i + 1)} style={{ paddingHorizontal: 8, height: 32, justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove</Text></Pressable>
            </View>
            <Inp value={it.desc} onChangeText={(v: string) => setItem(it.id, 'desc', v)} placeholder="Description" maxLength={120} style={{ marginTop: 6 }} />
            {tried && !it.desc.trim() && it.price ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 4 }}>Please type a description.</Text> : null}
            <Inp value={it.code || ''} onChangeText={(v: string) => setItem(it.id, 'code', v)} placeholder="Item code (optional)" maxLength={30} style={{ marginTop: 8 }} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <View style={{ flex: 1 }}><Inp value={it.qty} onChangeText={(v: string) => setItem(it.id, 'qty', v.replace(/[^0-9.,]/g, ''))} placeholder="Quantity" keyboardType="decimal-pad" maxLength={9} noCheck /></View>
              <View style={{ flex: 1 }}><Inp value={it.unit} onChangeText={(v: string) => setItem(it.id, 'unit', v)} placeholder="Unit, e.g. pcs" maxLength={10} /></View>
            </View>
            <View style={{ marginTop: 8 }}><AmountField label="Price for one" value={it.price} onChangeText={(v) => setItem(it.id, 'price', v)} zeroOk /></View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <View style={{ flex: 1 }}><Inp value={it.disc || ''} onChangeText={(v: string) => setItem(it.id, 'disc', v.replace(/[^0-9.,]/g, ''))} placeholder="Discount % (this item)" keyboardType="decimal-pad" maxLength={6} noCheck /></View>
              <View style={{ flex: 1 }}><Inp value={it.tax || ''} onChangeText={(v: string) => setItem(it.id, 'tax', v.replace(/[^0-9.,]/g, ''))} placeholder={taxName + ' % (this item)'} keyboardType="decimal-pad" maxLength={6} noCheck /></View>
            </View>
            {lineCents(it) > 0 ? <Text style={{ color: dim, fontSize: 12.5, fontWeight: '700', textAlign: 'right', marginTop: 6 }}>{'Amount ' + money(lineNet(it), cur)}</Text> : null}
          </View>
        ))}
        <Pressable onPress={() => { hap(); setD({ ...d, items: [...d.items, newItem()] }); }} accessibilityLabel="Add item" style={{ marginTop: 14 }}>
          <View style={{ height: 44, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Add item</Text></View>
        </Pressable>
      </View>
      <View style={box}>
        <Head t="Discount and tax" s="Leave empty if they do not apply." />
        <Lab t="DISCOUNT" />
        <EqPills tabs={['Percent', 'Amount']} index={d.discMode === 'pct' ? 0 : 1} onChange={(i) => setD({ ...d, discMode: i ? 'amt' : 'pct', disc: '' })} colors={['#7c9cff', '#b794ff']} fontSize={13} />
        <View style={{ marginTop: 8 }}>
          {d.discMode === 'pct' ? <Inp value={d.disc} onChangeText={(v: string) => set('disc')(v.replace(/[^0-9.,]/g, ''))} placeholder="Percent, e.g. 10" keyboardType="decimal-pad" maxLength={6} noCheck /> : <AmountField label="Discount amount" value={d.disc} onChangeText={set('disc')} zeroOk />}
        </View>
        <Lab t={taxName.toUpperCase() + ' PERCENT'} /><Inp value={d.taxRate} onChangeText={(v: string) => set('taxRate')(v.replace(/[^0-9.,]/g, ''))} placeholder="e.g. 6" keyboardType="decimal-pad" maxLength={6} noCheck />
        <Lab t="SERVICE CHARGE PERCENT" /><Inp value={d.svcRate} onChangeText={(v: string) => set('svcRate')(v.replace(/[^0-9.,]/g, ''))} placeholder="e.g. 10" keyboardType="decimal-pad" maxLength={6} noCheck />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Round to nearest 5 cents</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>For cash payments.</Text></View>
          <Toggle on={d.round5} onPress={() => { hap(); set('round5')(!d.round5); }} label="Round to nearest 5 cents" />
        </View>
        {d.kind !== 'receipt' ? <><Lab t="DEPOSIT ALREADY PAID" /><AmountField label="Deposit" value={d.deposit} onChangeText={set('deposit')} zeroOk /></> : null}
      </View>
      {d.kind === 'receipt' ? (
        <View style={box}>
          <Head t="Payment" />
          <Lab t="PAID BY" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {PAYS.map((p) => (
              <Pressable key={p} onPress={() => { hap(); set('pay')(d.pay === p ? '' : p); }} accessibilityLabel={p}>
                <View style={{ paddingHorizontal: 14, height: 38, borderRadius: 14, borderWidth: 1, borderColor: d.pay === p ? '#8ea8ff' : 'rgba(255,255,255,.25)', backgroundColor: d.pay === p ? 'rgba(142,168,255,.28)' : 'rgba(255,255,255,.08)', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{p}</Text></View>
              </Pressable>
            ))}
          </View>
          <Inp value={d.pay} onChangeText={set('pay')} placeholder="Or type another way" maxLength={30} style={{ marginTop: 8 }} />
          <Lab t="REFERENCE (OPTIONAL)" /><Inp value={d.ref} onChangeText={set('ref')} placeholder="Transfer or invoice number" maxLength={40} />
        </View>
      ) : null}
      <View style={box}>
        <Head t="Notes" s="Printed at the bottom of the document." />
        <Inp value={d.notes} onChangeText={set('notes')} placeholder={profile.terms[d.kind] || 'Notes'} multiline maxLength={400} style={{ minHeight: 70, textAlignVertical: 'top', marginTop: 8 }} />
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>If you leave this empty, your note from Your business is used.</Text>
      </View>
      <View style={box}>
        <Head t="Total" />
        <View style={{ marginTop: 8 }}>
          <Row a="Subtotal" b={money(t.sub, cur)} />
          {t.itemDisc > 0 ? <Row a="Item discounts" b={'-' + money(t.itemDisc, cur)} /> : null}
          {t.disc > 0 ? <Row a="Discount" b={'-' + money(t.disc, cur)} /> : null}
          {t.svc > 0 ? <Row a="Service charge" b={money(t.svc, cur)} /> : null}
          {t.tax > 0 ? <Row a={taxName} b={money(t.tax, cur)} /> : null}
          {t.rounding !== 0 ? <Row a="Rounding" b={money(t.rounding, cur)} /> : null}
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.15)', marginVertical: 6 }} />
          <Row a="Total" b={money(t.total, cur)} bold />
          {t.deposit > 0 ? <><Row a="Deposit paid" b={'-' + money(t.deposit, cur)} /><Row a="Balance to pay" b={money(t.balance, cur)} bold /></> : null}
        </View>
      </View>
      {tried && issues.length ? <Notice kind="error" title="Please check" text={issues.join('\n')} /> : null}
      <Pressable onPress={save} accessibilityLabel={'Save ' + meta.n.toLowerCase()} style={{ marginTop: 14 }}>
        <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{'Save ' + meta.n.toLowerCase()}</Text></LinearGradient>
      </Pressable>
      {dirty ? <Pressable onPress={() => { hap(); confirmDelete('', () => { setD(doc); setTried(false); }, { title: isNew ? 'Start again?' : 'Undo your changes?', message: isNew ? 'Everything you typed will be cleared.' : 'This document goes back to how it was when you opened it.', yes: isNew ? 'Clear' : 'Undo' }); }} accessibilityLabel={isNew ? 'Clear everything' : 'Undo my changes'} style={{ marginTop: 10, height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{isNew ? 'Clear everything' : 'Undo my changes'}</Text></Pressable> : null}
      {!isNew && onDelete ? <Pressable onPress={() => { hap(); confirmDelete('this ' + meta.n.toLowerCase(), onDelete); }} accessibilityLabel="Delete" style={{ marginTop: 10, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffb4b4', fontSize: 14, fontWeight: '800' }}>Delete</Text></Pressable> : null}
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Saved on this phone only. Not synced or uploaded.</Text>
    </>
    </RecordPage>
    </Modal>
  );
}
