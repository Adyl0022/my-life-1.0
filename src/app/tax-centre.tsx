// Tax Centre: one place to see a tax year per country, built on the records already saved in Documents > Tax Records.
// It reads those records and never changes or deletes them. Each country is shown on its own; amounts of different countries are never added together.
import React, { useMemo, useRef, useState } from 'react';
import { View, ScrollView, Linking, LayoutAnimation, Platform, UIManager } from 'react-native';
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
import { LineIcon } from '../components/LineIcon';
import { TOP } from '../lib/layout';
import { useStored } from '../lib/store';
import { COUNTRIES, CURRENCIES, regionCountry, countryOf } from '../lib/region';
import { EMPTY_DOCS, type DocStore } from '../lib/documents';
import { findCat, catKeyOf } from '../lib/docCats';
import { deliver, deliverPdf } from '../lib/exporter';
import { PACKS, packOf, yearsOf } from '../lib/tax/registry';
import { review, ccOf, yearIdOf, STATUS_LABEL, ISSUE_LABEL, type TaxDoc, type RRow } from '../lib/tax/engine';
import { taxCsv, taxSummaryHtml, CSV_KINDS, type CsvKind } from '../lib/tax/report';
import { TAX_KEY, addProfile, removeProfile, saveResidency, activeProfile } from '../lib/tax/profile';
import { TAX_EMPTY, SUPPORT_LABEL, type TaxStore, type TaxProfile, type ResidencyInput, type Support } from '../lib/tax/types';

const W = '#fff'; const DIM = 'rgba(255,255,255,.7)'; const WARN = '#ffd593'; const GOOD = '#5ee7b5'; const BAD = '#ff8fab';
const BOX = { marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const SB = { marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' } as const;

// Smooth open and close for the sections that expand, so the page does not jump.
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) { try { UIManager.setLayoutAnimationEnabledExperimental(true); } catch (e) { /* ignore */ } }
const glide = () => LayoutAnimation.configureNext({ duration: 260, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } });
// The guide is split into three short parts, each with its own colour and icon. Numbers run 1 to 6 across the parts, so people can follow it in order.
const GUIDE: { h: string; sub: string; c: string; ic: string; steps: { n: number; t: string; d: string }[] }[] = [
  { h: 'Add a receipt', sub: 'Shop bills you want to claim', c: '#ffd593', ic: 'warranty', steps: [
    { n: 1, t: 'Add the receipt', d: 'Tap + Receipt. Pick the tax year when you paid. Copy the shop name, date and amount. Add a photo if you want to keep it.' },
    { n: 2, t: 'Choose the relief group', d: 'Pick what it is for, for example medical or lifestyle. Not sure? Leave it and choose "Needs professional review" in Eligibility.' },
    { n: 3, t: 'Say if it counts', d: '"Not checked yet" is not counted. Read the official rule first. If it fits, choose "I checked, it qualifies". Only those are counted.' },
    { n: 4, t: 'Paid in another currency?', d: 'Fill the exchange rate, its date and where you got it. Without these the receipt is not counted.' },
  ] },
  { h: 'Add your income', sub: 'The paper your employer gives you', c: '#5ee7b5', ic: 'money', steps: [
    { n: 5, t: 'Add an income record', d: 'Tap + Income record. Choose the type, then fill the employer, gross income, tax deducted and document date.' },
  ] },
  { h: 'Check and export', sub: 'One last look before you share', c: '#b794ff', ic: 'chart', steps: [
    { n: 6, t: 'Check, then export', d: 'Open "Your receipts". Review shows what still needs you. Counted shows what is in the total. When it looks right, tap Annual summary (PDF).' },
  ] },
];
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

// Yes/No questions (only for a stay shorter than 182 days) and "tap if it applies" flags, in plain words.
const RULE_Q: Partial<Record<keyof ResidencyInput, string>> = {
  linked182: 'Was your stay here part of a longer stay of 182 days or more that started in the year before, or carries on into the year after?',
  days90AndResident: 'Were you here 90 days or more this year, and also here 90 days or more (or a resident) in at least 3 of the 4 years before?',
  residentAllOf3Prev: 'Were you a resident in each of the 3 years before this one, and will you be a resident in the year after?',
};
const FLAG_Q: Partial<Record<keyof ResidencyInput, string>> = {
  movedThisYear: 'I moved into or out of {c} this tax year', dualResident: 'Another country may also treat me as its resident',
  otherCountryIncome: 'I earned income from another country', abroadForWork: 'I was away for work, treatment or study',
};
const resText = (st: string) => (st === 'resident' ? 'Likely resident' : st === 'nonresident' ? 'Likely non-resident' : st === 'review' ? 'Needs a closer look' : st === 'unknown' ? 'Not enough answers' : '');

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
  // The days question is about this tax year only, so the most is the length of that year (365 or 366).
  const yr = pk.year(yearId); const yearDays = Math.round((Date.parse(yr.end) - Date.parse(yr.start)) / 86400000) + 1;
  const dn = parseInt(days, 10); const badDays = days !== '' && (!isFinite(dn) || dn > yearDays); const haveDays = days !== '' && !badDays;
  const qs = pk.residency.questions; const asksDays = qs.includes('days');
  const rules = qs.filter((k) => RULE_Q[k]); const flags = qs.filter((k) => FLAG_Q[k]);
  // 182 days or more already decides it, so the questions about other years are only shown for a shorter stay.
  const showRules = asksDays && haveDays && dn < 182 && rules.length > 0;
  const now: ResidencyInput = { ...a, days: haveDays ? dn : undefined }; const hasRules = pk.cc === 'MY'; const live = hasRules && haveDays ? pk.residency.decide(now) : null;
  const col = !out ? WARN : out.status === 'resident' ? GOOD : out.status === 'unknown' ? WARN : '#8fe9e2';
  const yn = (k: keyof ResidencyInput) => (
    <View key={k} style={{ marginTop: 12 }}><Text style={{ color: W, fontSize: 13, fontWeight: '700', lineHeight: 18 }}>{RULE_Q[k]}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><Chip t="Yes" on={a[k] === true} onPress={() => setA({ ...a, [k]: true })} /><Chip t="No" on={a[k] === false} onPress={() => setA({ ...a, [k]: false })} /><Chip t="Not sure" on={a[k] === undefined} onPress={() => { const n: Record<string, any> = { ...a }; delete n[k]; setA(n); }} /></View></View>
  );
  return (
    <View style={BOX}>
      <Cap t="RESIDENCY" />
      <Text style={{ color: col, fontSize: 15, fontWeight: '800', marginTop: 4 }}>{out ? resText(out.status) : 'Not answered yet'}</Text>
      {out ? <Note t={out.basis + (out.note ? ' ' + out.note : '')} /> : <Note t={pk.cc === 'MY' ? "Are you a tax resident this year? It decides which tax rules apply. It takes one answer for most people. Your answers are saved with your account backup." : "My Life does not decide residency for " + pk.name + " yet. Answer the simple questions below to keep a note for your tax professional. Your answers are saved with your account backup."} />}
      {open ? (
        <View>
          {asksDays ? (
            <View style={{ marginTop: 12 }}>
              <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', lineHeight: 19 }}>{'1. How many days were you in ' + pk.name + ' during this tax year?' + (hasRules ? '' : ' (optional)')}</Text>
              <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{'Count only ' + yr.start + ' to ' + yr.end + ' (up to ' + yearDays + ' days). Do not count earlier years. Lived here all year? Tap Whole year.'}</Text>
              <Inp value={days} onChangeText={(t: string) => setDays(t.replace(/[^0-9]/g, '').slice(0, 3))} keyboardType="number-pad" placeholder={'0 to ' + yearDays} style={{ marginTop: 8 }} />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Chip t="Whole year" on={days === String(yearDays)} onPress={() => setDays(String(yearDays))} /></View>
              {badDays ? <Text style={{ color: BAD, fontSize: 12, fontWeight: '700', lineHeight: 17, marginTop: 6 }}>{'This tax year has only ' + yearDays + ' days. Enter the days of this year only, not all the years you lived here.'}</Text> : null}
            </View>
          ) : null}
          {live ? (
            <View style={{ ...SB, borderColor: live.status === 'resident' ? GOOD : 'rgba(255,255,255,.16)' }}>
              <Text style={{ color: live.status === 'resident' ? GOOD : '#8fe9e2', fontSize: 13.5, fontWeight: '800' }}>{'So far: ' + resText(live.status)}</Text>
              {live.basis ? <Note t={live.basis + '.'} /> : null}
              {live.status === 'resident' ? <Note t="That is enough. You can save now." /> : null}
            </View>
          ) : null}
          {showRules ? (
            <View style={{ marginTop: 6 }}>
              <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', lineHeight: 19, marginTop: 10 }}>2. You were here less than 182 days. Do any of these apply?</Text>
              <Note t="Not sure? Choose Not sure. You can change your answers later." />
              {rules.map((k) => yn(k))}
            </View>
          ) : null}
          {flags.length ? (
            <View style={{ marginTop: 14 }}>
              <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', lineHeight: 19 }}>{(showRules ? '3. ' : asksDays ? '2. ' : '1. ') + 'Anything unusual? Tap only what applies to you.'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {flags.map((k) => <Chip key={k} t={(FLAG_Q[k] as string).replace('{c}', pk.name)} on={a[k] === true} onPress={() => { const n: Record<string, any> = { ...a }; if (n[k]) delete n[k]; else n[k] = true; setA(n); }} />)}
              </View>
            </View>
          ) : null}
          <Btn t="Save answers" main onPress={() => { if (badDays) return; onSave({ ...now }); setOpen(false); }} />
        </View>
      ) : <Btn t={out ? 'Change answers' : 'Answer the questions'} onPress={() => setOpen(true)} />}
      <Note t={'This is a guide from your answers, not a ruling. ' + (pk.residency.source ? 'Rule: ' + pk.residency.source.t + '.' : 'Check with ' + pk.authority.t + ' or a tax professional.')} />
    </View>
  );
}

// ---------- Main screen ----------
export default function TaxCentre() {
  const router = useRouter();
  const [ts, setTs] = useStored<TaxStore>(TAX_KEY, TAX_EMPTY); const s: TaxStore = { ...TAX_EMPTY, ...(ts || {}) };
  const [st] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [adding, setAdding] = useState(false); const [yi, setYi] = useState(0); const [filter, setFilter] = useState(0); const [q, setQ] = useState('');
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [learn, setLearn] = useState(false); const [exp, setExp] = useState(false); const [guide, setGuide] = useState(false); const [older, setOlder] = useState(false); const scrollRef = useRef<any>(null); const learnY = useRef(0);
  const toggleLearn = () => { glide(); const n = !learn; setLearn(n); if (n) setTimeout(() => scrollRef.current && scrollRef.current.scrollTo({ y: Math.max(0, learnY.current - 12), animated: true }), 120); };
  const prof = activeProfile(s); const legacyCc = regionCountry().cc;
  const pack = prof ? packOf(prof.cc, countryOf(prof.cc).name, countryOf(prof.cc).cur) : null;
  const taxDocs: TaxDoc[] = useMemo(() => { const docs = (st || EMPTY_DOCS).docs || []; return docs.filter((d) => catKeyOf(d) === 'tax') as unknown as TaxDoc[]; }, [st]);
  // The last five years always show. A year older than that shows too when you have a record in it, so no record is out of reach.
  const years = useMemo(() => {
    if (!pack) return [] as string[]; const all = new Set(yearsOf(pack, today()));
    taxDocs.forEach((d) => { if (ccOf(d, legacyCc) === pack.cc) { const y = yearIdOf(d, pack); if (/^\d{4}$/.test(y) && +y >= 2000) all.add(y); } });
    return Array.from(all).sort((a, b) => +b - +a);
  }, [pack, taxDocs, legacyCc]);
  const yearCount = useMemo(() => { const m: Record<string, number> = {}; if (!pack) return m; taxDocs.forEach((d) => { if (ccOf(d, legacyCc) === pack.cc) { const y = yearIdOf(d, pack); if (y) m[y] = (m[y] || 0) + 1; } }); return m; }, [pack, taxDocs, legacyCc]);
  const yearId = years[Math.min(yi, Math.max(0, years.length - 1))] || '';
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
        <ScrollView ref={scrollRef} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
            {years.length > 1 ? (
              <View style={{ marginTop: 12 }}>
                {yi < 4 ? <EqPills tabs={years.slice(0, 4).map((y) => pack.year(y).label)} index={yi} onChange={setYi} colors={['#7c9cff', '#b794ff']} fontSize={12} /> : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', backgroundColor: 'rgba(143,233,226,.1)' }}>
                    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(143,233,226,.2)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="cal" c="#8fe9e2" size={20} /></View>
                    <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{pack.year(yearId).label}</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 1 }}>{'Older year · ' + (yearCount[yearId] || 0) + (yearCount[yearId] === 1 ? ' record' : ' records')}</Text></View>
                    <Pressable onPress={() => { glide(); setYi(0); setOlder(false); }} accessibilityLabel="Back to latest years"><View style={{ height: 36, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>‹ Latest years</Text></View></Pressable>
                  </View>
                )}
                {years.length > 4 ? (
                  <View style={{ marginTop: 10 }}>
                    <Pressable onPress={() => { glide(); setOlder(!older); }} accessibilityLabel="Older years">
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.18)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                        <LineIcon name="cal" c="#8fe9e2" size={18} />
                        <Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '700' }}>Older years</Text>
                        <View style={{ minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: 'rgba(143,233,226,.18)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{String(years.length - 4)}</Text></View>
                        <Text style={{ color: DIM, fontSize: 18, width: 14, textAlign: 'center' }}>{older ? '−' : '+'}</Text>
                      </View>
                    </Pressable>
                    {older ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                        {years.slice(4).map((y, k) => { const on = yi === 4 + k; return (
                          <Pressable key={y} onPress={() => { glide(); setYi(4 + k); setOlder(false); }} accessibilityLabel={pack.year(y).label} accessibilityState={{ selected: on }}>
                            <View style={{ minWidth: 104, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.2)', backgroundColor: on ? 'rgba(143,233,226,.18)' : 'rgba(255,255,255,.06)' }}>
                              <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{pack.year(y).label}</Text>
                              <Text style={{ color: DIM, fontSize: 11.5, marginTop: 2 }}>{(yearCount[y] || 0) + ((yearCount[y] || 0) === 1 ? ' record' : ' records')}</Text>
                            </View>
                          </Pressable>
                        ); })}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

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

            <View style={BOX}>
              <Pressable onPress={() => { glide(); setGuide(!guide); }} accessibilityLabel="How to fill in your records">
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>How to fill in your records</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>6 short steps, in plain words</Text></View>
                  <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 17, fontWeight: '700', marginTop: -1 }}>{guide ? '−' : '+'}</Text></View>
                </View>
              </Pressable>
              {guide ? (
                <View>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                    {[{ ic: 'other', n: 'Tax Records', d: 'Keeps each paper, one at a time' }, { ic: 'chart', n: 'Tax Centre', d: 'Adds them up and makes your report' }].map((x) => (
                      <View key={x.n} style={{ flex: 1, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
                        <LineIcon name={x.ic} c="#8fe9e2" size={22} />
                        <Text style={{ color: W, fontSize: 13.5, fontWeight: '800', marginTop: 8 }}>{x.n}</Text>
                        <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{x.d}</Text>
                      </View>
                    ))}
                  </View>
                  {GUIDE.map((g) => (
                    <View key={g.h} style={{ marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: g.c + '47', backgroundColor: g.c + '12' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: g.c + '2E', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={g.ic} c={g.c} size={22} /></View>
                        <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{g.h}</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 1 }}>{g.sub}</Text></View>
                        <View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: g.c + '26' }}><Text style={{ color: g.c, fontSize: 11, fontWeight: '800' }}>{g.steps.length > 1 ? 'Steps ' + g.steps[0].n + ' to ' + g.steps[g.steps.length - 1].n : 'Step ' + g.steps[0].n}</Text></View>
                      </View>
                      <View style={{ marginTop: 16 }}>
                        {g.steps.map((x, k) => { const last = k === g.steps.length - 1; return (
                          <View key={x.n} style={{ flexDirection: 'row', gap: 12 }}>
                            <View style={{ width: 26, alignItems: 'center' }}>
                              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: g.c, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0a0f2c', fontSize: 13, fontWeight: '800' }}>{String(x.n)}</Text></View>
                              {!last ? <View style={{ flex: 1, width: 2, marginTop: 4, marginBottom: 4, borderRadius: 1, backgroundColor: g.c + '55' }} /> : null}
                            </View>
                            <View style={{ flex: 1, paddingBottom: last ? 0 : 16 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800', lineHeight: 26 }}>{x.t}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12.5, lineHeight: 19, marginTop: 1 }}>{x.d}</Text></View>
                          </View>
                        ); })}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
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
              <Btn t={exp ? 'Hide CSV files' : 'CSV files'} onPress={() => { glide(); setExp(!exp); }} />
              {exp ? CSV_KINDS.map((k) => <Btn key={k.k} t={k.l} onPress={() => exportCsv(k.k)} />) : null}
              {msg ? <Note c={WARN} t={msg} /> : null}
              <Note t="Files carry the country, tax year and rule version. They stay on this phone until you share them." />
            </View>

            <View style={BOX} onLayout={(e) => { learnY.current = e.nativeEvent.layout.y; }}>
              <Pressable onPress={toggleLearn} accessibilityLabel="Learn more"><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1, color: W, fontSize: 14.5, fontWeight: '800' }}>Learn more</Text><Text style={{ color: DIM, fontSize: 18 }}>{learn ? '−' : '+'}</Text></View></Pressable>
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
