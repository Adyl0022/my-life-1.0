import React, { useMemo, useState } from 'react';
import { usePro } from '../lib/pro';
import { openPaywall, ProTag } from './Paywall';
import { View } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { W } from './Ui';
import { EqPills } from './TabSlide';
import { docYear } from '../lib/taxRelief';
import { taxCsv, taxPdf } from '../lib/taxExport';
import { useRouter } from 'expo-router';
import type { Doc } from '../lib/documents';

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dim = 'rgba(255,255,255,.66)';
const BOX = { marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;

/** Tax Records: a short list-side summary of the receipts you saved (how many, how many are not reviewed) and the CSV file.
 *  It adds up no money on purpose. Totals, limits and reports are worked out in one place only, the Tax Centre. */
export function TaxRelief({ receipts }: { receipts: Doc[]; onOpen?: (d: Doc) => void }) {
  const router = useRouter(); const pro = usePro();
  const [busy, setBusy] = useState(''); const [exMsg, setExMsg] = useState('');
  const years = useMemo(() => Array.from(new Set(receipts.map(docYear).filter(Boolean))).sort().reverse().slice(0, 4), [receipts]);
  const [yi, setYi] = useState(0); const year = years[Math.min(yi, Math.max(years.length - 1, 0))] || '';
  const inYear = useMemo(() => receipts.filter((d) => docYear(d) === year), [receipts, year]);
  const todo = inYear.filter((d) => ((d.fx || {}).elig || '') !== 'I checked, it qualifies' && ((d.fx || {}).elig || '') !== 'I checked, it does not qualify').length;
  return (
    <>
    <Pressable onPress={() => { if (!pro) { openPaywall(); return; } router.push('/tax-centre' as any); }} accessibilityLabel="Open Tax Centre" style={{ ...BOX, marginTop: 14, borderColor: 'rgba(142,168,255,.5)', backgroundColor: 'rgba(142,168,255,.1)' }}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>TAX CENTRE</Text>
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>Totals, limits and reports</Text>
      <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>See what you earned, what is counted and what to file. It is built from the papers saved here.</Text>
      <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Open Tax Centre</Text>{!pro ? <ProTag s={9} /> : null}</View></LinearGradient>
    </Pressable>
    <View style={BOX}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>YOUR RECEIPTS</Text>
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>{year ? 'Receipts for ' + year : 'Your receipts by year'}</Text>
      {!receipts.length ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>Tap + below and choose Receipt. Fill in the shop, date and amount. Your receipts are kept here, and the Tax Centre adds them up.</Text> : null}
      {years.length > 1 ? <View style={{ marginTop: 12 }}><EqPills tabs={years} index={Math.min(yi, years.length - 1)} onChange={setYi} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View> : null}
      {year ? (
        <View style={{ marginTop: 12 }}>
          <Text style={{ color: W, fontSize: 24, fontWeight: '800' }}>{inYear.length + (inYear.length === 1 ? ' receipt' : ' receipts')}</Text>
          <Text style={{ color: todo ? '#ffd593' : dim, fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{todo ? todo + (todo === 1 ? ' receipt is' : ' receipts are') + ' not reviewed yet. Open it and set Eligibility once you have checked it.' : 'All reviewed.'}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {([['pdf', 'Export PDF', 'Making PDF...'], ['csv', 'Export CSV', 'Making CSV...']] as const).map(([k, label, wait]) => (
              <Pressable key={k} onPress={async () => { if (busy) return; setBusy(k); setExMsg(''); try { const ok = k === 'pdf' ? await taxPdf(receipts, year, today()) : await taxCsv(receipts, year); if (!ok) setExMsg('Could not share the file. Try again.'); } catch (e) { setExMsg('Could not make the file. Try again.'); } setBusy(''); }} accessibilityLabel={label} style={{ flex: 1 }}>
                <View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{busy === k ? wait : label}</Text></View>
              </Pressable>
            ))}
          </View>
          {exMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{exMsg}</Text> : null}
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>The PDF and CSV list your receipts as you saved them, with no totals. They do not say what counts. The Tax Centre does that. Check the official rules of the tax year before you claim. Nothing is sent online.</Text>
        </View>
      ) : null}
    </View>
    </>
  );
}
