// Tax Centre: one place to see a tax year per country, built on the records already saved in Documents > Tax Records.
// It reads those records and never changes or deletes them. Each country is shown on its own; amounts of different countries are never added together.
import React, { useMemo, useState } from 'react';
import { View, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { InsightsBg } from '../components/PageBg';
import { Glass } from '../components/Glass';
import { EqPills } from '../components/TabSlide';
import { Inp } from '../components/Ui';
import { PlainWork } from '../components/LiveWork';
import { TOP } from '../lib/layout';
import { useStored } from '../lib/store';
import { COUNTRIES, CURRENCIES, regionCountry, countryOf } from '../lib/region';
import { EMPTY_DOCS, type DocStore } from '../lib/documents';
import { findCat, catKeyOf } from '../lib/docCats';
import { deliver, deliverPdf } from '../lib/exporter';
import { PACKS, packOf, yearsOf } from '../lib/tax/registry';
import { review, STATUS_LABEL, ISSUE_LABEL, type TaxDoc, type RRow } from '../lib/tax/engine';
import { taxCsv, taxSummaryHtml, CSV_KINDS, type CsvKind } from '../lib/tax/report';
import { TAX_KEY, addProfile, removeProfile, saveResidency, activeProfile } from '../lib/tax/profile';
import { TAX_EMPTY, SUPPORT_LABEL, type TaxStore, type TaxProfile, type ResidencyInput, type Support } from '../lib/tax/types';

const W = '#fff'; const DIM = 'rgba(255,255,255,.7)'; const WARN = '#ffd593'; const GOOD = '#5ee7b5'; const BAD = '#ff8fab';
const BOX = { marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const SB = { marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' } as const;
const SUP_C: Record<Support, string> = { full: GOOD, partial: '#8fe9e2', record: WARN, none: 'rgba(255,255,255,.6)' };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fm = (n: number, c: string) => c + ' ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Cap = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{t}</Text>;
const Btn = ({ t, onPress, main, flex }: { t: string; onPress: () => void; main?: boolean; flex?: boolean }) => (
  <Pressable onPress={onPress} accessibilityLabel={t} style={flex ? { flex: 1 } : { marginTop: 10 }}>
    {main ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{t}</Text></LinearGradient>
      : <View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }} numberOfLines={1}>{t}</Text></View>}
  </Pressable>
);
const Chip = ({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityLabel={t} accessibilityState={{ selected: on }}>
    <View style={{ paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.22)', backgroundColor: on ? 'rgba(143,233,226,.18)' : 'rgba(255,255,255,.05)' }}><Text style={{ color: W, fontSize: 13, fontWeight: on ? '800' : '600' }}>{t}</Text></View>
  </Pressable>
);
const Note = ({ t, c = DIM }: { t: string; c?: string }) => <Text style={{ color: c, fontSize: 12, lineHeight: 17, marginTop: 6 }}>{t}</Text>;

const Q_TEXT: Record<keyof ResidencyInput, string> = {
  days: 'Days you were in the country this tax year', linked182: 'Were these days linked to 182 days or more in the year before or after?',
  days90AndResident: 'Were you there 90 days or more, and resident (or there 90+ days) in 3 of the 4 years before?', residentAllOf3Prev: 'Were you resident in each of the 3 years before, and will you be resident next year?',
  abroadForWork: 'Were you away for work, treatment or study?', otherCountryIncome: 'Did you earn income from another country?', movedThisYear: 'Did you move into or out of the country this year?', dualResident: 'Could another country also treat you as its resident?',
};

// ---------- Profile set-up ----------
function Setup({ onDone, onCancel, have }: { onDone: (p: Omit<TaxProfile, 'id' | 'made' | 'res'>) => void; onCancel?: () => void; have: string[] }) {
  const rc = regionCountry().cc;
  const [cc, setCc] = useState(have.includes(rc) ? '' : rc); const [q, setQ] = useState(''); const [res, setRes] = useState(rc); const [cit, setCit] = useState('');
  const [kind, setKind] = useState<TaxProfile['kind']>('employee'); const [cur, setCur] = useState('');
  const list = COUNTRIES.filter((c) => !have.includes(c.cc) && (!q.trim() || (c.name + ' ' + c.cc).toLowerCase().includes(q.trim().toLowerCase())));
  const top = list.filter((c) => PACKS.some((p) => p.cc === c.cc)); const rest = list.filter((c) => !PACKS.some((p) => p.cc === c.cc)).slice(0, q.trim() ? 30 : 0);
  const pk = cc ? packOf(cc, countryOf(cc).name, countryOf(cc).cur) : null;
  return (
    <View style={BOX}>
      <Cap t="NEW TAX PROFILE" />
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>Which country do you file tax in?</Text>
      <Note t="Make one profile for each country. Each one is kept and shown on its own." />
      <Inp value={q} onChangeText={setQ} placeholder="Search a country" style={{ marginTop: 10 }} maxLength={30} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{[...top, ...rest].map((c) => <Chip key={c.cc} t={c.flag + ' ' + c.name} on={cc === c.cc} onPress={() => setCc(c.cc)} />)}</View>
      {!q.trim() ? <Note t="Type to find other countries." /> : null}
      {pk ? (
        <View style={SB}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '800' }}>{pk.name}</Text><Text style={{ color: SUP_C[pk.year(pk.known[0] || pk.yearOf(today())).status], fontSize: 12, fontWeight: '800' }}>{SUPPORT_LABEL[pk.year(pk.known[0] || pk.yearOf(today())).status]}</Text></View>
          <Note t={pk.yearRule} />
        </View>
      ) : null}
      {cc ? (<>
        <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 14 }}>Where do you live now?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{Array.from(new Set([cc, rc])).map((x) => <Chip key={x} t={countryOf(x).flag + ' ' + countryOf(x).name} on={res === x} onPress={() => setRes(x)} />)}</View>
        <Inp value={res.length === 2 && ![cc, rc].includes(res) ? res : ''} onChangeText={(t: string) => setRes(t.toUpperCase().slice(0, 2))} placeholder="Another country: 2 letters, e.g. SG" style={{ marginTop: 8 }} maxLength={2} autoCapitalize="characters" />
        <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 14 }}>Citizenship (optional)</Text>
        <Inp value={cit} onChangeText={(t: string) => setCit(t.toUpperCase().slice(0, 2))} placeholder="2 letters, e.g. MY" style={{ marginTop: 8 }} maxLength={2} autoCapitalize="characters" />
        <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 14 }}>Your work</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{([['employee', 'Employee'], ['self', 'Self-employed'], ['both', 'Both']] as const).map(([k, l]) => <Chip key={k} t={l} on={kind === k} onPress={() => setKind(k)} />)}</View>
        <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 14 }}>Currency to show</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{Array.from(new Set([pk!.currency, countryOf(rc).cur])).filter((c) => CURRENCIES.some((x) => x.code === c) || c === pk!.currency).map((c) => <Chip key={c} t={c} on={(cur || pk!.currency) === c} onPress={() => setCur(c)} />)}</View>
        <Note t={'Tax amounts are always worked out in ' + pk!.currency + ', the currency of ' + pk!.name + '.'} />
      </>) : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        {onCancel ? <Btn t="Cancel" onPress={onCancel} flex /> : null}
        <Btn t="Save profile" main flex onPress={() => { if (!cc || !pk) return; onDone({ cc, residence: res || cc, citizenship: cit || undefined, displayCur: cur || pk.currency, kind }); }} />
      </View>
    </View>
  );
}

// ---------- Residency questions ----------
function Residency({ prof, yearId, onSave }: { prof: TaxProfile; yearId: string; onSave: (x: ResidencyInput) => void }) {
  const pk = packOf(prof.cc); const saved = prof.res[yearId];
  const [open, setOpen] = useState(false); const [a, setA] = useState<ResidencyInput>(saved ? saved.in : {}); const [days, setDays] = useState(saved && saved.in.days != null ? String(saved.in.days) : '');
  const out = saved ? saved.out : null;
  const col = !out ? WARN : out.status === 'resident' ? GOOD : out.status === 'unknown' ? WARN : '#8fe9e2';
  return (
    <View style={BOX}>
      <Cap t="RESIDENCY" />
      <Text style={{ color: col, fontSize: 15, fontWeight: '800', marginTop: 4 }}>{!out ? 'Not answered yet' : out.status === 'resident' ? 'Likely resident' : out.status === 'nonresident' ? 'Likely non-resident' : out.status === 'review' ? 'Needs a closer look' : 'Not enough answers'}</Text>
      {out ? <Note t={out.basis + (out.note ? ' ' + out.note : '')} /> : <Note t="A few questions about where you were this tax year. Your answers stay on this phone." />}
      {open ? (
        <View>
          {pk.residency.questions.map((k) => k === 'days' ? (
            <View key={k} style={{ marginTop: 10 }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{Q_TEXT[k]}</Text><Inp value={days} onChangeText={(t: string) => setDays(t.replace(/[^0-9]/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="e.g. 200" style={{ marginTop: 6 }} /></View>
          ) : (
            <View key={k} style={{ marginTop: 10 }}><Text style={{ color: W, fontSize: 13, fontWeight: '700', lineHeight: 18 }}>{Q_TEXT[k]}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><Chip t="Yes" on={a[k] === true} onPress={() => setA({ ...a, [k]: true })} /><Chip t="No" on={a[k] === false} onPress={() => setA({ ...a, [k]: false })} /></View></View>
          ))}
          <Btn t="Save answers" main onPress={() => { const d = parseInt(days, 10); onSave({ ...a, days: isFinite(d) && d >= 0 && d <= 366 ? d : undefined }); setOpen(false); }} />
        </View>
      ) : <Btn t={out ? 'Change answers' : 'Answer the questions'} onPress={() => setOpen(true)} />}
      <Note t={'This is a guide from your answers, not a ruling. ' + (pk.residency.source ? 'Rule: ' + pk.residency.source.t + '.' : 'Check with ' + pk.authority + ' or a tax professional.')} />
    </View>
  );
}

// ---------- Main screen ----------
export default function TaxCentre() {
  const router = useRouter();
  const [ts, setTs] = useStored<TaxStore>(TAX_KEY, TAX_EMPTY); const s: TaxStore = { ...TAX_EMPTY, ...(ts || {}) };
  const [st] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [adding, setAdding] = useState(false); const [yi, setYi] = useState(0); const [filter, setFilter] = useState(0); const [q, setQ] = useState('');
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [learn, setLearn] = useState(false); const [exp, setExp] = useState(false);
  const prof = activeProfile(s); const legacyCc = regionCountry().cc;
  const pack = prof ? packOf(prof.cc, countryOf(prof.cc).name, countryOf(prof.cc).cur) : null;
  const years = pack ? yearsOf(pack, today()) : []; const yearId = years[Math.min(yi, Math.max(0, years.length - 1))] || '';
  const taxDocs: TaxDoc[] = useMemo(() => { const docs = (st || EMPTY_DOCS).docs || []; return docs.filter((d) => catKeyOf(d) === 'tax') as unknown as TaxDoc[]; }, [st]);
  const rv = useMemo(() => (pack && yearId ? review(taxDocs, pack, yearId, legacyCc) : null), [taxDocs, pack, yearId, legacyCc]);

  const add = (p: Omit<TaxProfile, 'id' | 'made' | 'res'>) => { setTs(addProfile(s, p, Date.now())); setAdding(false); setYi(0); };
  const goAdd = (kind: string) => router.push({ pathname: '/documents', params: { taxNew: kind, taxCc: prof ? prof.cc : '', year: yearId } } as any);
  const exportPdf = async () => {
    if (!rv || !prof || !pack || busy) return; setBusy('pdf'); setMsg('');
    const r = prof.res[yearId]; const res = r ? (r.out.status === 'resident' ? 'Likely resident' : r.out.status === 'nonresident' ? 'Likely non-resident' : 'Needs a closer look') + ' (' + r.out.basis + ')' : 'Not answered';
    try { const ok = await deliverPdf(taxSummaryHtml(rv, { profileName: pack.name + ' profile', residency: res, made: today(), retention: pack.retention.text, authority: pack.authority.t }), 'tax-summary-' + prof.cc + '-' + yearId + '.pdf', { width: 595, height: 842 }); if (!ok) setMsg('Could not share the file. Try again.'); } catch (e) { setMsg('Could not make the PDF. Try again.'); }
    setBusy('');
  };
  const exportCsv = async (k: CsvKind) => {
    if (!rv || !prof || busy) return; setBusy(k); setMsg('');
    try { const ok = await deliver('tax-' + k + '-' + prof.cc + '-' + yearId + '.csv', 'text/csv', taxCsv(rv, k, countryOf(prof.cc).name + ' profile')); if (!ok) setMsg('Could not share the file. Try again.'); } catch (e) { setMsg('Could not make the file. Try again.'); }
    setBusy('');
  };

  const rows: RRow[] = rv ? rv.receipts.filter((r) => (filter === 0 || (filter === 1 && (r.status === 'unreviewed' || r.status === 'review')) || (filter === 2 && !r.counted) || (filter === 3 && r.counted)) && (!q.trim() || (r.title + ' ' + r.catLabel + ' ' + r.date).toLowerCase().includes(q.trim().toLowerCase()))) : [];
  const C = rv ? rv.currency : '';
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <LinearGradient colors={['#0a0f2c', '#1a1048', '#0c2b4d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <InsightsBg noStars />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 24, marginTop: -3 }}>‹</Text></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Tax Centre</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 5 }}>Your tax records, one country and year at a time</Text></View>
          </View>

          {!s.profiles.length && !adding ? (
            <View style={BOX}>
              <Cap t="WELCOME" />
              <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>Keep your tax year in order</Text>
              {([['Set up your country', 'Pick where you file tax. You can add more countries later.'], ['Add income and receipts', 'They are saved in Documents > Tax Records, as before.'], ['Review each receipt', 'Only receipts you confirm are counted. The rest wait for your review.'], ['Export your summary', 'A PDF or CSV for you or your tax agent.']] as const).map(([t, d], k) => (
                <View key={t} style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(142,168,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{k + 1}</Text></View>
                  <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{d}</Text></View>
                </View>
              ))}
              <Btn t="Set up my tax profile" main onPress={() => setAdding(true)} />
              <Note t="Everything stays on this phone. This is a personal record, not tax advice, and it does not file anything for you." />
            </View>
          ) : null}

          {adding ? <Setup have={s.profiles.map((p) => p.cc)} onDone={add} onCancel={s.profiles.length ? () => setAdding(false) : () => setAdding(false)} /> : null}

          {prof && pack && rv && !adding ? (<>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
              {s.profiles.map((p) => <Chip key={p.id} t={countryOf(p.cc).flag + ' ' + countryOf(p.cc).name} on={p.id === prof.id} onPress={() => { setTs({ ...s, active: p.id }); setYi(0); }} />)}
              <Chip t="+ Add country" on={false} onPress={() => setAdding(true)} />
            </View>
            {years.length > 1 ? <View style={{ marginTop: 12 }}><EqPills tabs={years.slice(0, 4).map((y) => pack.year(y).label)} index={Math.min(yi, 3)} onChange={setYi} colors={['#7c9cff', '#b794ff']} fontSize={12} /></View> : null}

            <View style={BOX}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}><Cap t={pack.name.toUpperCase()} /><Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>{rv.year.label}</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>{rv.year.start + ' to ' + rv.year.end}</Text></View>
                <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: SUP_C[rv.support] }}><Text style={{ color: SUP_C[rv.support], fontSize: 11.5, fontWeight: '800' }}>{SUPPORT_LABEL[rv.support]}</Text></View>
              </View>
              <Note t={rv.year.why} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {([['Income', fm(rv.totals.income, C)], ['Tax withheld', fm(rv.totals.withheld, C)], ...(rv.support === 'full' || rv.support === 'partial' ? [['Reliefs counted', fm(rv.totals.relief, C)], ['Deductions', fm(rv.totals.deduction, C)], ['Rebates', fm(rv.totals.rebate, C)], ...(rv.totals.credit ? [['Tax credits', fm(rv.totals.credit, C)]] : []), ['Taxable income', 'Not worked out']] : []), ['Waiting for review', fm(rv.totals.pending, C)], ['Missing documents', String(rv.totals.missingDocs)]] as [string, string][]).map(([l, v]) => (
                  <View key={l} style={{ width: '48%', flexGrow: 1, padding: 10, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
                    <Text style={{ color: DIM, fontSize: 11.5 }} numberOfLines={1}>{l}</Text><Text style={{ color: W, fontSize: v.length > 14 ? 13.5 : 15.5, fontWeight: '800', marginTop: 3 }} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
                  </View>
                ))}
              </View>
              {rv.totals.incomeUnconverted ? <Note c={WARN} t={rv.totals.incomeUnconverted + ' income record(s) in another currency have no exchange rate, so they are not in the total. Open them and add the rate you used.'} /> : null}
              {rv.totals.duplicates ? <Note c={WARN} t={rv.totals.duplicates + ' receipt(s) look like duplicates and are counted once.'} /> : null}
              {rv.hints.map((h) => <Note key={h} c={WARN} t={h} />)}
            </View>

            <Residency key={prof.id + yearId} prof={prof} yearId={yearId} onSave={(x) => setTs(saveResidency(s, prof.id, yearId, x, pack))} />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Btn t="+ Income record" flex onPress={() => goAdd(pack.cc === 'MY' ? 'EA form' : 'Income statement')} />
              <Btn t="+ Receipt" flex onPress={() => goAdd('Receipt')} />
            </View>

            {rv.lines.length || rv.groups.length ? (
              <View style={BOX}>
                <Cap t="RELIEFS, DEDUCTIONS AND REBATES" />
                <Note t="Only receipts you confirmed are counted. Each limit is applied, including limits inside a limit and limits shared by several categories." />
                {rv.lines.map((l) => { const has = l.limit != null && l.limit > 0; const pc = has ? Math.min(100, Math.round((l.allowed / (l.limit as number)) * 100)) : 0; const over = has && l.confirmed > (l.limit as number);
                  return (
                    <View key={l.key} style={{ ...SB, marginLeft: l.parent ? 14 : 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '800' }}>{(l.parent ? '↳ ' : '') + l.label}</Text><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{fm(l.allowed, C)}</Text></View>
                      <Text style={{ color: DIM, fontSize: 11, marginTop: 2 }}>{l.treatment === 'rebate' ? 'Rebate: reduces the tax itself' : l.treatment === 'deduction' ? 'Deduction from income' : 'Relief'}</Text>
                      {has ? <><View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 8, overflow: 'hidden' }}><View style={{ width: Math.max(pc, 2) + '%', height: 8, borderRadius: 4, backgroundColor: over ? BAD : pc >= 80 ? '#ffc46b' : GOOD }} /></View>
                        <Text style={{ color: over ? BAD : DIM, fontSize: 12, fontWeight: '700', marginTop: 5 }}>{over ? 'You confirmed ' + fm(l.confirmed, C) + '. Only ' + fm(l.limit as number, C) + ' can count.' : fm(l.remaining || 0, C) + ' left of ' + fm(l.limit as number, C)}</Text></> : null}
                      {l.pending ? <Text style={{ color: WARN, fontSize: 12, marginTop: 4 }}>{fm(l.pending, C) + ' waiting for your review'}</Text> : null}
                      {l.note ? <Note t={l.note} /> : null}
                    </View>
                  ); })}
                {rv.groups.map((g) => <View key={g.key} style={SB}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{'Shared limit: ' + g.label}</Text><Text style={{ color: g.used > g.limit ? BAD : DIM, fontSize: 12, marginTop: 4 }}>{fm(Math.min(g.used, g.limit), C) + ' of ' + fm(g.limit, C) + (g.used > g.limit ? '. The rest cannot count.' : '')}</Text></View>)}
                {rv.autoReliefs.length || rv.statusReliefs.length ? <Note t={'Also check: ' + [...rv.autoReliefs, ...rv.statusReliefs].map((c) => c.label + (c.limit ? ' (' + fm(c.limit, C) + ')' : '')).join(', ') + '. These depend on who you are, not on receipts.'} /> : null}
              </View>
            ) : null}

            <View style={BOX}>
              <Cap t="YOUR RECEIPTS" />
              <View style={{ marginTop: 10 }}><EqPills tabs={['All', 'Review', 'Left out', 'Counted']} index={filter} onChange={setFilter} colors={['#7c9cff', '#b794ff']} fontSize={11.5} /></View>
              <Inp value={q} onChangeText={setQ} placeholder="Search shop, category or date" style={{ marginTop: 10 }} maxLength={40} />
              {rows.slice(0, 60).map((r) => (
                <Pressable key={r.id} onPress={() => router.push({ pathname: '/documents', params: { openDoc: String(r.id) } } as any)} accessibilityLabel={'Receipt ' + r.title} style={SB}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '800' }} numberOfLines={1}>{r.title}</Text><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{r.conv ? (r.conv.converted !== null ? fm(r.conv.converted, C) : r.conv.currency + ' ' + r.conv.amount) : '-'}</Text></View>
                  <Text style={{ color: DIM, fontSize: 11.5, marginTop: 3 }} numberOfLines={1}>{[r.date, r.catLabel].filter(Boolean).join(' · ')}</Text>
                  <Text style={{ color: r.counted ? GOOD : r.status === 'ineligible' ? DIM : WARN, fontSize: 11.5, fontWeight: '800', marginTop: 3 }}>{r.counted ? 'Counted' : STATUS_LABEL[r.status]}{r.issues.filter((i) => i !== 'no-proof').length ? ' · ' + r.issues.filter((i) => i !== 'no-proof').map((i) => ISSUE_LABEL[i]).join(', ') : ''}</Text>
                </Pressable>
              ))}
              {!rows.length ? <Note t={rv.receipts.length ? 'No receipt matches.' : 'No receipt for this tax year yet. Tap + Receipt to add one.'} /> : null}
              {rows.length > 60 ? <Note t={'Showing 60 of ' + rows.length + '. Search to find the rest.'} /> : null}
            </View>

            {rv.income.length ? (
              <View style={BOX}>
                <Cap t="INCOME RECORDS" />
                {rv.income.map((r) => (
                  <View key={r.id} style={SB}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '800' }} numberOfLines={1}>{r.title}</Text><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{r.conv ? (r.conv.converted !== null ? fm(r.conv.converted, C) : r.conv.currency + ' ' + r.conv.amount) : '-'}</Text></View>
                    <Text style={{ color: DIM, fontSize: 11.5, marginTop: 3 }} numberOfLines={2}>{[r.payer, r.foreign ? 'From ' + r.src : '', r.conv && r.conv.method === 'manual' ? 'Your rate ' + r.conv.rate + (r.conv.rateDate ? ' (' + r.conv.rateDate + ')' : '') : ''].filter(Boolean).join(' · ')}</Text>
                    {r.issues.length ? <Text style={{ color: WARN, fontSize: 11.5, marginTop: 3 }}>{r.issues.map((i) => ISSUE_LABEL[i]).join(', ')}</Text> : null}
                  </View>
                ))}
              </View>
            ) : null}

            <View style={BOX}>
              <Cap t={'EXPORT ' + rv.year.label.toUpperCase()} />
              {busy ? <PlainWork label="Making the file…" /> : null}
              <Btn t="Annual summary (PDF)" main onPress={exportPdf} />
              <Btn t={exp ? 'Hide CSV files' : 'CSV files'} onPress={() => setExp(!exp)} />
              {exp ? CSV_KINDS.map((k) => <Btn key={k.k} t={k.l} onPress={() => exportCsv(k.k)} />) : null}
              {msg ? <Note c={WARN} t={msg} /> : null}
              <Note t="Files carry the country, tax year and rule version. They stay on this phone until you share them." />
            </View>

            <View style={BOX}>
              <Pressable onPress={() => setLearn(!learn)} accessibilityLabel="Learn more"><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1, color: W, fontSize: 14.5, fontWeight: '800' }}>Learn more</Text><Text style={{ color: DIM, fontSize: 18 }}>{learn ? '−' : '+'}</Text></View></Pressable>
              {learn ? (<>
                <Note t={'Tax year: ' + pack.yearRule} />
                <Note t={'Filing: ' + pack.filing.text} />
                <Note t={'Keeping records: ' + pack.retention.text + ' My Life never deletes your records by itself.'} />
                <Note t={'Rules version ' + rv.trace.ruleVersion + (rv.trace.verifiedOn ? ', checked ' + rv.trace.verifiedOn : '') + '.'} />
                {[...rv.trace.sources, pack.retention.source].filter((x, i, a) => x && a.findIndex((y) => y && y.url === x.url) === i).map((x) => <Pressable key={x.url} onPress={() => Linking.openURL(x.url).catch(() => {})} accessibilityLabel={'Open ' + x.t}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 8, textDecorationLine: 'underline' }}>{x.t}</Text></Pressable>)}
                <Btn t={'Remove the ' + pack.name + ' profile'} onPress={() => { setTs(removeProfile(s, prof.id)); setYi(0); }} />
                <Note t="Removing a profile keeps all your records in Documents." />
              </>) : null}
            </View>
            <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, lineHeight: 17, marginTop: 18, marginHorizontal: 4 }}>A personal record worked out on this phone. It is not tax advice and does not file anything. Check the official rules or ask a tax professional before you file.</Text>
          </>) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
