// The company chosen at the top of Receipts & Invoices, Pay slip and Company stamp, and the screen to switch, add or remove a company.
import React, { useState } from 'react';
import { View, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import { RecordPage } from './RecordHubUi';
import { ToolGuide } from './ToolGuide';
import { useStored } from '../lib/store';
import { confirmDelete } from '../lib/dialog';
import { dropScanFiles } from '../lib/photo';
import { useMySign } from '../lib/mySign';
import { MAX_COMPANIES, filesOf, ofCompany, withoutCompany } from '../lib/bizCos';
import type { CoApi } from '../lib/useCompany';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const hap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
const arr = (x: any): { co?: string }[] => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : []);

export function CompanyBar({ co }: { co: CoApi }) {
  const [open, setOpen] = useState(false); const many = co.list.length > 1;
  return (
    <>
      <Pressable onPress={() => { hap(); setOpen(true); }} accessibilityLabel={'Company: ' + co.name + '. ' + (many ? 'Switch company' : 'Add another company')} style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', backgroundColor: 'rgba(143,233,226,.08)' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1 }}>COMPANY</Text>
            <Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 2 }}>{co.name}</Text>
          </View>
          <Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{many ? 'Switch' : 'Add another'}</Text>
          <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 20 }}>{'›'}</Text>
        </View>
      </Pressable>
      {open ? <CompanySheet co={co} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function CompanySheet({ co, onClose }: { co: CoApi; onClose: () => void }) {
  const ms = useMySign();
  const [docs, setDocs] = useStored<any[]>('ml_bizdocs', []); const [slips, setSlips] = useStored<any[]>('ml_payslips', []); const [staff, setStaff] = useStored<any[]>('ml_staff', []);
  const d = arr(docs), s = arr(slips), st = arr(staff); const full = co.list.length >= MAX_COMPANIES;
  const counts = (id: string) => { const a = ofCompany(d, id).length, b = ofCompany(s, id).length, c = ofCompany(st, id).length; return [a && a + (a === 1 ? ' document' : ' documents'), b && b + (b === 1 ? ' pay slip' : ' pay slips'), c && c + (c === 1 ? ' person' : ' people')].filter(Boolean).join(', ') || 'Nothing made yet'; };
  const remove = (id: string, name: string) => {
    const p = co.profileOf(id);
    confirmDelete(name, () => {
      setDocs(withoutCompany(d, id)); setSlips(withoutCompany(s, id)); setStaff(withoutCompany(st, id)); dropScanFiles(filesOf(p).filter((u) => u !== ms.sign)); co.remove(id);
    }, { title: 'Remove ' + name + '?', message: 'This removes ' + name + ' from this phone: its details, logo and stamp, and its ' + counts(id).toLowerCase() + '. Files you saved in Files stay there. This cannot be undone.', yes: 'Remove' });
  };
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <RecordPage title="Companies" sub="Each one is kept apart" onBack={onClose} still>
        <ToolGuide what="Use this when you run more than one company. Receipts & Invoices, Pay slip and Company stamp work for the company you choose here." steps={['Tap a company to switch to it.', 'Tap Add another company, then fill in its details in any of the three tools.', 'Each company has its own logo, signature, stamp, numbering, documents, pay slips and staff list.']} note="Nothing is shared between companies. Everything stays on this phone." />
        {co.list.map((c) => {
          const on = c.id === co.id;
          return (
            <View key={c.id} style={{ marginTop: 12, borderRadius: 20, borderWidth: 1, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(142,168,255,.16)' : 'rgba(255,255,255,.06)', padding: 14 }}>
              <Pressable onPress={() => { hap(); co.pick(c.id); onClose(); }} accessibilityLabel={(on ? 'Current company ' : 'Switch to ') + c.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.4)', alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#8ea8ff' }} /> : null}</View>
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: W, fontSize: 15, fontWeight: '800' }}>{c.name}</Text><Text numberOfLines={2} style={{ color: dim, fontSize: 12, marginTop: 3, lineHeight: 17 }}>{counts(c.id)}</Text></View>
              </Pressable>
              {co.list.length > 1 ? <Pressable onPress={() => { hap(); remove(c.id, c.name); }} accessibilityLabel={'Remove ' + c.name} style={{ height: 38, justifyContent: 'center', marginTop: 6 }}><Text style={{ color: '#ffb4b4', fontSize: 13, fontWeight: '700' }}>Remove this company</Text></Pressable> : null}
            </View>
          );
        })}
        <Pressable onPress={() => { hap(); if (co.add()) onClose(); }} disabled={full} accessibilityLabel="Add another company" style={{ marginTop: 14, opacity: full ? 0.45 : 1 }}>
          <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Add another company</Text></LinearGradient>
        </Pressable>
        {full ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{'You can keep up to ' + MAX_COMPANIES + ' companies.'}</Text> : null}
      </RecordPage>
    </Modal>
  );
}

