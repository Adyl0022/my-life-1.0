// Tax Centre: one place to see a tax year per country, built on the records already saved in Documents > Tax Records.
// It reads those records and never changes or deletes them. Each country is shown on its own; amounts of different countries are never added together.
import { BackIcon } from '../components/BackIcon';
import React, { useMemo, useRef, useState } from 'react';
import { View, Linking, LayoutAnimation, Platform, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { InsightsBg } from '../components/PageBg';
import { Glass } from '../components/Glass';
import { EqPills } from '../components/TabSlide';
import { Inp } from '../components/Ui';
import { SearchField } from '../components/Shine';
import { KbScroll } from '../components/KbScroll';
import { confirmDelete } from '../lib/dialog';
import { PlainWork } from '../components/LiveWork';
import { LineIcon } from '../components/LineIcon';
import { TOP } from '../lib/layout';
import { useStored } from '../lib/store';
import { COUNTRIES, CURRENCIES, regionCountry, countryOf } from '../lib/region';
import { EMPTY_DOCS, type DocStore } from '../lib/documents';
import { findCat, catKeyOf } from '../lib/docCats';
import { deliver, deliverPdf } from '../lib/exporter';
import { usePro } from '../lib/pro';
import { UnlockPage } from '../components/Paywall';
import { PACKS, packOf, yearsOf } from '../lib/tax/registry';
import { review, ccOf, yearIdOf, STATUS_LABEL, ISSUE_LABEL, type TaxDoc, type RRow, type Review } from '../lib/tax/engine';
import { taxCsv, taxSummaryHtml, taxAuditHtml, CSV_KINDS, type CsvKind } from '../lib/tax/report';
import { TAX_KEY, addProfile, removeProfile, saveResidency, activeProfile, updateProfile } from '../lib/tax/profile';
import { estimate } from '../lib/tax/estimate';
import { TAX_EMPTY, SUPPORT_LABEL, type TaxStore, type TaxProfile, type ResidencyInput, type Support, type TaxCat, type Situation } from '../lib/tax/types';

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
      <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search a country" /></View>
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

// ---------- Compare years ----------
type CmpSide = { label: string; income: number; withheld: number; relief: number | null; counted: number; pending: number };
function CompareYears({ cur, other, cands, pick, onPick, C }: { cur: CmpSide; other: CmpSide | null; cands: { id: string; label: string }[]; pick: string; onPick: (id: string) => void; C: string }) {
  if (!other) return (
    <View style={BOX}><Cap t="COMPARE YEARS" /><Text style={{ color: W, fontSize: 15, fontWeight: '800', marginTop: 4 }}>Not enough years yet</Text><Note t="Save papers for a second tax year and you can compare the two here. Your records stay as they are." /></View>
  );
  const sg = (d: number, money: boolean) => (d === 0 ? 'No change' : (d > 0 ? '+ ' : '− ') + (money ? fm(Math.abs(d), C) : String(Math.abs(d))));
  const rows: [string, string, string, string][] = [
    ['Income', fm(other.income, C), fm(cur.income, C), sg(Math.round((cur.income - other.income) * 100) / 100, true)],
    ['Tax withheld', fm(other.withheld, C), fm(cur.withheld, C), sg(Math.round((cur.withheld - other.withheld) * 100) / 100, true)],
  ];
  if (cur.relief != null && other.relief != null) rows.push(['Reliefs counted', fm(other.relief, C), fm(cur.relief, C), sg(Math.round((cur.relief - other.relief) * 100) / 100, true)]);
  rows.push(['Receipts counted', String(other.counted), String(cur.counted), sg(cur.counted - other.counted, false)], ['Waiting for review', fm(other.pending, C), fm(cur.pending, C), sg(Math.round((cur.pending - other.pending) * 100) / 100, true)]);
  return (
    <View style={BOX}>
      <Cap t="COMPARE YEARS" />
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>{cur.label + ' with ' + other.label}</Text>
      <Note t="Pick the year to compare with." />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{cands.map((c) => <Chip key={c.id} t={c.label} on={c.id === pick} onPress={() => onPick(c.id)} />)}</View>
      {rows.map(([l, a, b, d]) => (
        <View key={l} style={SB}>
          <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '800' }}>{l}</Text><Text style={{ color: d === 'No change' ? DIM : W, fontSize: 13.5, fontWeight: '800' }}>{d}</Text></View>
          <Text style={{ color: DIM, fontSize: 11.5, marginTop: 3 }}>{other.label + ': ' + a + '   →   ' + cur.label + ': ' + b}</Text>
        </View>
      ))}
      <Note t={'Each year uses its own rules and limits. A difference can come from a limit that changed, not only from what you spent. Figures are in ' + C + ' for both years.'} />
    </View>
  );
}

// ---------- Tax estimate ----------
function TaxEstimate({ rv, resident, sit, onSit, C }: { rv: Review; resident: boolean | null; sit: Situation; onSit: (x: Situation) => void; C: string }) {
  const [open, setOpen] = useState(false);
  const rules = rv.year.rates; if (!rules) return null;
  const e = estimate(rv, rules, { resident, sit });
  const step = (k: 'kidsUnder18' | 'kidsStudying', d: number) => onSit({ ...sit, [k]: Math.max(0, Math.min(10, (sit[k] || 0) + d)) });
  const Row = ({ l, v, b }: { l: string; v: string; b?: boolean }) => <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><Text style={{ flex: 1, color: b ? W : DIM, fontSize: 13, fontWeight: b ? '800' : '600' }}>{l}</Text><Text style={{ color: W, fontSize: 13, fontWeight: b ? '800' : '700' }}>{v}</Text></View>;
  const Stp = ({ l, k }: { l: string; k: 'kidsUnder18' | 'kidsStudying' }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700' }}>{l}</Text>
      <Pressable onPress={() => step(k, -1)} accessibilityLabel={'Fewer: ' + l} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 20 }}>−</Text></Pressable>
      <Text style={{ color: W, fontSize: 16, fontWeight: '800', minWidth: 22, textAlign: 'center' }}>{sit[k] || 0}</Text>
      <Pressable onPress={() => step(k, 1)} accessibilityLabel={'More: ' + l} style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 20 }}>+</Text></Pressable>
    </View>
  );
  return (
    <View style={BOX}>
      <Cap t={'TAX ESTIMATE ' + rv.year.label.toUpperCase()} />
      <Text style={{ color: W, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>Your situation (reliefs that need no receipt)</Text>
      <Pressable onPress={() => onSit({ ...sit, spouseNoIncome: !sit.spouseNoIncome })} accessibilityLabel="Husband or wife with no income" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, minHeight: 44 }}>
        <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: sit.spouseNoIncome ? '#8fe9e2' : 'rgba(255,255,255,.4)', backgroundColor: sit.spouseNoIncome ? '#8fe9e2' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{sit.spouseNoIncome ? <Text style={{ color: '#0f1a33', fontWeight: '900' }}>✓</Text> : null}</View>
        <Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700' }}>My husband or wife has no income</Text>
      </Pressable>
      <Stp l="Children under 18" k="kidsUnder18" />
      <Stp l="Children in approved higher study" k="kidsStudying" />
      {!e.ok ? <View style={SB}><Text style={{ color: WARN, fontSize: 13, lineHeight: 19 }}>{e.why}</Text></View> : (
        <>
          <View style={SB}>
            <Text style={{ color: DIM, fontSize: 12, fontWeight: '700' }}>{e.balance > 0 ? 'ESTIMATED TAX STILL TO PAY' : e.balance < 0 ? 'ESTIMATED REFUND' : 'ESTIMATED BALANCE'}</Text>
            <Text style={{ color: e.balance < 0 ? '#8fe9e2' : W, fontSize: 26, fontWeight: '800', marginTop: 4 }}>{fm(Math.abs(e.balance), C)}</Text>
            <Text style={{ color: DIM, fontSize: 12, marginTop: 4 }}>{'An estimate' + (e.rough ? ' and a rough one' : '') + ', not your tax bill. HASiL works out the real figure.'}</Text>
          </View>
          <Row l="Income saved" v={fm(e.gross, C)} />
          {e.deductions > 0 ? <Row l="Gifts and donations deducted" v={'− ' + fm(e.deductions, C)} /> : null}
          {e.reliefs.map((x) => <Row key={x.label} l={x.label} v={'− ' + fm(x.amount, C)} />)}
          <Row l="Chargeable income" v={fm(e.chargeable, C)} b />
          <Row l="Tax on that income" v={fm(e.taxBefore, C)} />
          {e.rebate > 0 ? <Row l="Rebate" v={'− ' + fm(e.rebate, C)} /> : null}
          {e.zakat > 0 ? <Row l="Zakat and other rebates" v={'− ' + fm(e.zakat, C)} /> : null}
          <Row l="Tax for the year" v={fm(e.taxDue, C)} b />
          <Row l="Tax already paid (PCB) on your income records" v={'− ' + fm(e.withheld, C)} />
          {e.warnings.map((w) => <Text key={w} style={{ color: WARN, fontSize: 12, lineHeight: 17, marginTop: 8 }}>{w}</Text>)}
          {e.tips.map((t) => <View key={t} style={SB}><Text style={{ color: W, fontSize: 12.5, lineHeight: 18 }}>{t}</Text></View>)}
          <Btn t={open ? 'Hide what is assumed and left out' : 'What is assumed and left out'} onPress={() => { glide(); setOpen(!open); }} />
          {open ? <View>
            <Note t="Assumed:" c={W} />{e.assumed.map((x) => <Note key={x} t={'• ' + x} />)}
            <Note t="Not in this figure:" c={W} />{e.left.map((x) => <Note key={x} t={'• ' + x} />)}
          </View> : null}
        </>
      )}
      <Note t={'Rates: HASiL resident rates, checked ' + rules.verifiedOn + '. This is a planning estimate, not tax advice or a tax return.'} />
    </View>
  );
}

// ---------- Reliefs without a receipt ----------
function UnusedReliefs({ cats, used, C, year, more, onMore }: { cats: TaxCat[]; used: Record<string, boolean>; C: string; year: string; more: boolean; onMore: () => void }) {
  const list = cats.filter((c) => !c.parent && c.basis === 'receipt' && !used[c.key]); if (!list.length) return null;
  const shown = more ? list : list.slice(0, 6);
  return (
    <View style={BOX}>
      <Cap t="RELIEFS WITHOUT A RECEIPT YET" />
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>{list.length + (list.length === 1 ? ' relief has' : ' reliefs have') + ' no receipt'}</Text>
      <Note t={'These are in the official ' + year + ' list. You have no receipt saved for them. Some may not apply to you.'} />
      {shown.map((c) => (
        <View key={c.key} style={SB}>
          <Text style={{ color: W, fontSize: 14, lineHeight: 19, fontWeight: '800' }}>{c.label}</Text>
          {c.limit != null ? <View style={{ alignSelf: 'flex-start', marginTop: 7, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(143,233,226,.12)', borderWidth: 1, borderColor: 'rgba(143,233,226,.4)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{'Up to ' + fm(c.limit, C)}</Text></View> : null}
          {c.note ? <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 7 }}>{c.note}</Text> : null}
        </View>
      ))}
      {list.length > 6 ? <Btn t={more ? 'Show fewer' : 'Show all reliefs'} onPress={onMore} /> : null}
      <Note t="This lists what exists. It is not advice on what you can claim. Check the conditions on the official page." />
    </View>
  );
}

// ---------- Ready to file? ----------
type Chk = { ok: boolean; t: string; d?: string; go?: () => void; goT?: string };
function ReadyCheck({ items, year }: { items: Chk[]; year: string }) {
  const open = items.filter((x) => !x.ok).length;
  return (
    <View style={{ ...BOX, borderColor: open ? 'rgba(255,213,147,.5)' : 'rgba(94,231,181,.5)' }}>
      <Cap t={'READY TO FILE? ' + year.toUpperCase()} />
      <Text style={{ color: open ? WARN : GOOD, fontSize: 15, fontWeight: '800', marginTop: 4 }}>{open ? open + (open === 1 ? ' thing' : ' things') + ' to check' : 'Nothing left to check'}</Text>
      {items.map((x) => (
        <View key={x.t} style={{ ...SB, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Text style={{ color: x.ok ? GOOD : WARN, fontSize: 15, fontWeight: '800', width: 18 }}>{x.ok ? '✓' : '!'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: W, fontSize: 13.5, fontWeight: '700', lineHeight: 19 }}>{x.t}</Text>
            {!x.ok && x.d ? <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{x.d}</Text> : null}
            {!x.ok && x.go ? <Pressable onPress={x.go} accessibilityLabel={x.goT || 'Show'}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800', marginTop: 6 }}>{x.goT || 'Show'}</Text></Pressable> : null}
          </View>
        </View>
      ))}
      <Note t="This only checks your records. It does not say your return is right. Check the official rules before you file." />
    </View>
  );
}

// ---------- Next step ----------
const STEPS = ['Profile', 'Residency', 'Income', 'Receipts', 'Review', 'Export'];
function NextStep({ n, title, text, a, b }: { n: number; title: string; text: string; a?: { t: string; on: () => void }; b?: { t: string; on: () => void } }) {
  return (
    <View style={{ ...BOX, borderColor: 'rgba(142,168,255,.5)', backgroundColor: 'rgba(142,168,255,.1)' }} accessibilityLabel={'Next step ' + n + ' of 6: ' + title}>
      <Cap t={'NEXT STEP · ' + n + ' OF 6'} />
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        {STEPS.map((l, k) => { const i = k + 1; const done = i < n; const cur = i === n; const G = '#5ee7b5', GR = 'rgba(255,255,255,.2)'; return (
          <View key={l} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ alignSelf: 'stretch', height: 22, alignItems: 'center', justifyContent: 'center' }}>
              {k ? <View style={{ position: 'absolute', left: 0, right: '50%', marginRight: 11, height: 2, backgroundColor: i <= n ? G : GR }} /> : null}
              {k < STEPS.length - 1 ? <View style={{ position: 'absolute', left: '50%', right: 0, marginLeft: 11, height: 2, backgroundColor: i + 1 <= n ? G : GR }} /> : null}
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: done || cur ? 0 : 1.5, borderColor: 'rgba(255,255,255,.3)', backgroundColor: done ? G : cur ? '#9b9bff' : 'transparent' }}>
                <Text style={{ color: done ? '#0a0f2c' : cur ? W : 'rgba(255,255,255,.6)', fontSize: 11, fontWeight: '800' }}>{done ? '✓' : String(i)}</Text>
              </View>
            </View>
            <Text numberOfLines={1} style={{ color: cur ? W : 'rgba(255,255,255,.6)', fontSize: 9.5, marginTop: 5, textAlign: 'center' }}>{l}</Text>
          </View>
        ); })}
      </View>
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 12 }}>{title}</Text>
      <Note t={text} />
      {a ? <Btn t={a.t} main onPress={a.on} /> : null}
      {b ? <Btn t={b.t} onPress={b.on} /> : null}
    </View>
  );
}

// ---------- Plain words ----------
// Short meanings of the words on a tax paper, checked against the official pages named under each list. A country without a list gets the common words only.
type WordList = { terms: [string, string][]; src: { t: string; url: string }[] };
const WORDS: Record<string, WordList> = {
  MY: { terms: [
    ['EA Form', 'A yearly statement from your employer with your gross pay for the year. Your employer must give it to you by the end of February.'],
    ['PCB', 'Tax your employer takes from your salary each month and pays for you, so you do not pay it all at once.'],
    ['EPF', 'Your retirement savings. Your own contribution can count as a relief, up to a limit.'],
    ['SOCSO', 'Work insurance for employees. Your contribution can count as a relief, up to RM350 for YA 2025.'],
    ['Relief', 'An amount you may take off your income before tax is worked out. Each type has a yearly limit set by the tax office.'],
    ['Year of Assessment (YA)', 'The year your income was earned, not the year you file. YA 2026 is filed in 2027.'],
  ], src: [{ t: 'HASiL: tax reliefs', url: 'https://www.hasil.gov.my/en/individu/pelepasan-cukai/' }, { t: 'HASiL: EA form procedure', url: 'https://www.hasil.gov.my/wp-content/uploads/T2025_prosedur-pengisian-ea-n-ee-tt2024-lhdnm.pdf' }] },
  US: { terms: [
    ['Form W-2', 'A yearly form your employer files. It reports your wages, tips and other pay, and the income tax withheld.'],
    ['Social Security and Medicare (FICA)', 'Payroll taxes that are also reported on your W-2.'],
  ], src: [{ t: 'IRS: About Form W-2', url: 'https://www.irs.gov/forms-pubs/about-form-w-2' }] },
  GB: { terms: [
    ['P60', 'Shows the tax you paid on your salary in the tax year. You get one for each job. Your employer must give it to you by 31 May.'],
    ['P45', 'Given when you leave a job. It shows your pay and tax up to that day.'],
    ['P11D', 'Details of expenses and benefits your employer gave you. Your employer must send the details by 6 July.'],
    ['Tax year', '6 April to 5 April.'],
  ], src: [{ t: 'GOV.UK: P60', url: 'https://www.gov.uk/paye-forms-p45-p60-p11d/p60' }, { t: 'HMRC: employment notes 2026', url: 'https://assets.publishing.service.gov.uk/media/6a9ea0015a0c25165ae469d3/SA102_-Notes_2026.pdf' }] },
  SG: { terms: [
    ['Form IR8A', 'The yearly pay statement from your employer. If your employer is not on AIS, you should get it by 1 March.'],
    ['Auto-Inclusion Scheme (AIS)', 'Your employer sends your pay straight to IRAS by 1 March, and it is filled in for you.'],
    ['Notice of Assessment (NOA)', 'Your tax bill from IRAS. It shows the income taxed, the deductions claimed and whether you owe tax or get a refund.'],
  ], src: [{ t: 'IRAS: tax season 2026', url: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/understanding-my-income-tax-filing/tax-season-2026---all-you-need-to-know' }, { t: 'IRAS: understanding my tax assessment', url: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/receive-tax-bill-pay-tax-check-refunds/understanding-my-tax-assessment' }] },
  AU: { terms: [
    ['Income statement', 'Shows your gross payments and the total tax your employer withheld. Some payers still give a PAYG payment summary.'],
    ['Gross payments', 'Your pay before tax.'],
    ['Total tax withheld', 'Tax your employer already paid to the ATO for you.'],
  ], src: [{ t: 'ATO: income questions', url: 'https://www.ato.gov.au/api/public/content/0-aba8df60-8981-4ce4-83aa-e55aa853fbef' }] },
  CA: { terms: [
    ['T4 slip', 'A yearly statement from your employer with your employment income and deductions.'],
    ['Box 14 and Box 22', 'Box 14 is your employment income. Box 22 is the income tax already deducted.'],
    ['Notice of assessment (NOA)', 'What the CRA sends after you file. It can show your RRSP deduction limit.'],
    ['RRSP deduction limit', 'The RRSP contributions you can deduct for the next tax year.'],
  ], src: [{ t: 'CRA: T4 slip', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/tax-slips/understand-your-tax-slips/t4-slips/t4-statement-remuneration-paid.html' }, { t: 'CRA: notices of assessment', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/notice-assessment-understand.html' }] },
};
const WORDS_ANY: WordList = { terms: [
  ['Income record', 'A paper that shows what you earned, like a payslip or a yearly statement from your employer.'],
  ['Receipt', 'Proof of something you paid for. Some countries let you claim part of it.'],
  ['Tax withheld', 'Tax already taken from your pay or income before you received it.'],
  ['Tax year', 'The 12 months that one tax return covers. It is not always the calendar year.'],
], src: [] };
function Words({ cc, name }: { cc: string; name: string }) {
  const w = WORDS[cc] || WORDS_ANY;
  return (
    <View>
      {w.terms.map(([t, d]) => <View key={t} style={SB}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{d}</Text></View>)}
      {!WORDS[cc] ? <Note t={'Terms and limits for ' + name + ' are not added yet. You can still keep your records here.'} /> : <Note t="Meanings are short guides. Check the official page for your case." />}
      {w.src.map((x) => <Pressable key={x.url} onPress={() => Linking.openURL(x.url).catch(() => {})} accessibilityLabel={'Open ' + x.t}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 8, textDecorationLine: 'underline' }}>{x.t}</Text></Pressable>)}
    </View>
  );
}

// ---------- Main screen ----------
function TaxCentreMain() {
  const router = useRouter();
  const [ts, setTs] = useStored<TaxStore>(TAX_KEY, TAX_EMPTY); const s: TaxStore = { ...TAX_EMPTY, ...(ts || {}) };
  const [st] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [adding, setAdding] = useState(false); const [yiSel, setYi0] = useState<number | null>(null); const [filter, setFilter] = useState(0); const [q, setQ] = useState('');
  const [busy, setBusy] = useState(''); const [msg, setMsg] = useState(''); const [learn, setLearn] = useState(false); const [exp, setExp] = useState(false); const [guide, setGuide] = useState(false); const [older, setOlder] = useState(false); const [auditPart, setAuditPart] = useState(0); const scrollRef = useRef<any>(null); const learnY = useRef(0); const resY = useRef(0); const recY = useRef(0); const expY = useRef(0); const [noRec, setNoRec] = useState(''); const [words, setWords] = useState(false);
  const goTo = (y: number) => setTimeout(() => scrollRef.current && scrollRef.current.scrollTo({ y: Math.max(0, y - 12), animated: true }), 60);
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
  // Open on the newest year that has a record. In January to April the year that holds today is usually still empty, and last year is the one you file.
  const defYi = useMemo(() => { const i = years.findIndex((y) => (yearCount[y] || 0) > 0); return i < 0 ? 0 : i; }, [years, yearCount]);
  const yi = yiSel == null ? defYi : yiSel; const setYi = (n: number) => setYi0(n);
  const yearId = years[Math.min(yi, Math.max(0, years.length - 1))] || '';
  const rv = useMemo(() => (pack && yearId ? review(taxDocs, pack, yearId, legacyCc) : null), [taxDocs, pack, yearId, legacyCc]);

  const add = (p: Omit<TaxProfile, 'id' | 'made' | 'res'>) => { setTs(addProfile(s, p, Date.now())); setAdding(false); setYi0(null); };
  const goAdd = (kind: string) => router.push({ pathname: '/documents', params: { taxNew: kind, taxCc: prof ? prof.cc : '', year: yearId, from: 'tax-centre' } } as any);
  const exportPdf = async () => {
    if (!rv || !prof || !pack || busy) return; setBusy('pdf'); setMsg('');
    const r = prof.res[yearId]; const res = r ? (r.out.status === 'resident' ? 'Likely resident' : r.out.status === 'nonresident' ? 'Likely non-resident' : 'Needs a closer look') + ' (' + r.out.basis + ')' : 'Not answered';
    try { const ok = await deliverPdf(taxSummaryHtml(rv, { profileName: pack.name + ' profile', residency: res, made: today(), retention: pack.retention.text, authority: pack.authority.t, est: rv.year.rates ? estimate(rv, rv.year.rates, { resident: prof.res[yearId] ? prof.res[yearId].out.status === 'resident' : null, sit: (prof.sit && prof.sit[yearId]) || {} }) : undefined }), 'tax-summary-' + prof.cc + '-' + yearId + '.pdf', { width: 595, height: 842 }); if (!ok) setMsg('Could not share the file. Try again.'); } catch (e) { setMsg('Could not make the PDF. Try again.'); }
    setBusy('');
  };
  // Audit pack: a small copy of each confirmed receipt's photo is put in the PDF, one at a time so the phone does not run out of memory.
  // A PDF with photos holds a limited number of receipts, so a large year is made in parts. Each photo is shrunk and added one at a time.
  const AUDIT_MAX = 80;
  // With rules loaded the pack holds the receipts you confirmed. For a country with records only it holds every receipt that is not a duplicate.
  const counted = useMemo(() => (rv ? (rv.support === 'full' || rv.support === 'partial' ? rv.receipts.filter((y) => y.counted) : rv.receipts.filter((y) => !y.issues.includes('duplicate'))) : []), [rv]);
  const auditParts = Math.max(1, Math.ceil(counted.length / AUDIT_MAX)); const part = Math.min(auditPart, auditParts - 1);
  const exportAudit = async () => {
    if (!rv || !prof || !pack || busy) return; setBusy('audit'); setMsg('');
    try {
      const M = await import('expo-image-manipulator'); const photos: Record<number, string> = {};
      const mine = counted.slice(part * AUDIT_MAX, (part + 1) * AUDIT_MAX); const byId: Record<number, TaxDoc> = {}; taxDocs.forEach((t) => { byId[t.id] = t; });
      let i = 0;
      for (const x of mine) {
        i++; setMsg('Preparing photo ' + i + ' of ' + mine.length + '…');
        const d = byId[x.id]; const uri = d ? ((d.photos && d.photos[0]) || d.photo || '') : ''; if (!uri) continue;
        try { const ref = await M.ImageManipulator.manipulate(uri).resize({ width: 520 }).renderAsync(); const o = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.55, base64: true }); if (o.base64) photos[x.id] = 'data:image/jpeg;base64,' + o.base64; } catch (e) { /* this receipt is listed as no proof saved */ }
      }
      setMsg('');
      const html = taxAuditHtml(rv, photos, { profileName: pack.name + ' profile', made: today(), only: mine.map((y) => y.id), part: auditParts > 1 ? { n: part + 1, of: auditParts, from: part * AUDIT_MAX + 1, to: part * AUDIT_MAX + mine.length, total: counted.length } : undefined });
      const ok = await deliverPdf(html, 'audit-pack-' + prof.cc + '-' + yearId + (auditParts > 1 ? '-part-' + (part + 1) : '') + '.pdf', { width: 595, height: 842 });
      if (!ok) setMsg('Could not share the file. Try again.');
    } catch (e) { setMsg('Could not make the audit pack. Try again.'); }
    setBusy('');
  };
  const exportCsv = async (k: CsvKind) => {
    if (!rv || !prof || busy) return; setBusy(k); setMsg('');
    try { const ok = await deliver('tax-' + k + '-' + prof.cc + '-' + yearId + '.csv', 'text/csv', taxCsv(rv, k, countryOf(prof.cc).name + ' profile')); if (!ok) setMsg('Could not share the file. Try again.'); } catch (e) { setMsg('Could not make the file. Try again.'); }
    setBusy('');
  };

  const stepOf = () => {
    if (!rv || !prof || !pack) return null;
    const hasRes = !!prof.res[yearId]; const nInc = rv.income.length; const nRec = rv.receipts.length; const toRev = rv.receipts.filter((r) => r.status === 'unreviewed' || r.status === 'review').length;
    const incKind = pack.cc === 'MY' ? 'EA form' : 'Income statement'; const skip = noRec === prof.id + yearId;
    if (!hasRes) return { n: 2, title: 'Answer the residency questions', text: 'It decides which rules apply to you. It takes about a minute.', a: { t: 'Answer now', on: () => goTo(resY.current) } };
    if (!nInc) return { n: 3, title: nRec ? 'Add your income record' : 'Add your first paper', text: 'Start with the paper your employer gives you, like an EA form. Papers already saved in Tax Records show here on their own.', a: { t: '+ Income record', on: () => goAdd(incKind) }, b: { t: '+ Receipt', on: () => goAdd('Receipt') } };
    if (!nRec && !skip) return { n: 4, title: 'Add a receipt', text: 'Add receipts you want to claim. No receipts this year? You can skip this step.', a: { t: '+ Receipt', on: () => goAdd('Receipt') }, b: { t: 'I have no receipts', on: () => setNoRec(prof.id + yearId) } };
    if (toRev) return { n: 5, title: 'Review ' + toRev + (toRev === 1 ? ' receipt' : ' receipts'), text: 'They are not counted until you check them. It takes about a minute.', a: { t: 'Review receipts', on: () => { setFilter(1); goTo(recY.current); } } };
    return { n: 6, title: 'Ready to export', text: 'Check the figures above, then make your summary.', a: { t: 'Go to export', on: () => goTo(expY.current) } };
  };
  const [cmpSel, setCmpSel] = useState(''); const [moreRel, setMoreRel] = useState(false);
  const withRec = years.filter((y) => (yearCount[y] || 0) > 0); const cands = withRec.filter((y) => y !== yearId);
  const cmpId = cands.includes(cmpSel) ? cmpSel : (cands.find((y) => +y < +yearId) || cands[0] || '');
  const rv2 = useMemo(() => (pack && cmpId ? review(taxDocs, pack, cmpId, legacyCc) : null), [taxDocs, pack, cmpId, legacyCc]);
  const side = (r: typeof rv, id: string): CmpSide | null => (!r || !pack ? null : { label: pack.year(id).label, income: r.totals.income, withheld: r.totals.withheld, relief: r.support === 'full' || r.support === 'partial' ? r.totals.relief : null, counted: r.receipts.filter((x) => x.counted).length, pending: r.totals.pending });
  const nextStep = stepOf();
  const checks: Chk[] = (!rv || !prof || !pack) ? [] : (() => {
    const t = rv.totals; const n = (k: number, one: string, many: string) => k + (k === 1 ? one : many);
    const showRec = () => { setFilter(1); goTo(recY.current); }; const showAll = () => { setFilter(2); goTo(recY.current); };
    const noEA = rv.hints.some((h) => h.startsWith('You have employment income but no EA'));
    const l: Chk[] = [
      { ok: !!prof.res[yearId], t: 'Residency answered', d: 'It decides which rules apply to you.', go: () => goTo(resY.current), goT: 'Answer now' },
      { ok: rv.income.length > 0, t: 'Income saved', d: 'No income record for this year yet.' },
    ];
    if (pack.cc === 'MY') l.push({ ok: !noEA, t: 'EA form saved', d: 'You have employment income but no EA or EC form for this year.' });
    l.push(
      { ok: t.incomeUnconverted + t.needsRate === 0, t: 'Exchange rates entered', d: n(t.incomeUnconverted + t.needsRate, ' record is', ' records are') + ' in another currency without a rate, so not counted.' },
      { ok: t.awaiting === 0, t: 'All receipts reviewed', d: n(t.awaiting, ' receipt is', ' receipts are') + ' not reviewed, so not counted.', go: showRec, goT: 'Show them' },
      { ok: t.incomplete === 0, t: 'Nothing incomplete', d: n(t.incomplete, ' record is', ' records are') + ' missing an amount, date or category.', go: showAll, goT: 'Show receipts not counted' },
      { ok: t.duplicates === 0, t: 'No duplicates', d: n(t.duplicates, ' receipt looks', ' receipts look') + ' like a duplicate. Each is counted once.' },
      { ok: t.missingDocs === 0, t: 'Proof attached', d: n(t.missingDocs, ' record has', ' records have') + ' no photo or file. Keep the paper safe in case the tax office asks.' },
    );
    if (rv.support !== 'full' && rv.support !== 'partial') l.push({ ok: false, t: 'Limits not worked out', d: 'Limits for this country or year are not added yet, so your records are shown as they are.' });
    return l;
  })();
  const rows: RRow[] = rv ? rv.receipts.filter((r) => (filter === 0 || (filter === 1 && (r.status === 'unreviewed' || r.status === 'review')) || (filter === 2 && !r.counted) || (filter === 3 && r.counted)) && (!q.trim() || (r.title + ' ' + r.catLabel + ' ' + r.date).toLowerCase().includes(q.trim().toLowerCase()))) : [];
  const C = rv ? rv.currency : '';
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <LinearGradient colors={['#0a0f2c', '#1a1048', '#0c2b4d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <InsightsBg noStars />
      <SafeAreaView style={{ flex: 1 }}>
        <KbScroll scrollRef={scrollRef} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></Glass></Pressable>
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
              {regionCountry().cc === 'MY' ? (
                <View style={{ marginTop: 14 }}>
                  <Cap t="HOW A TAX YEAR WORKS" />
                  {(() => { const n = new Date(); /* January to June is when last year's income is filed, so that year is explained first. */ const y = n.getMonth() < 6 ? n.getFullYear() - 1 : n.getFullYear(); return ([['During ' + y, 'You earn income and keep payslips, PCB records and receipts. This is YA ' + y + '.'], ['Early ' + (y + 1), 'Your employer gives you the EA Form for ' + y + '. Add it to finish your income record.'], ['In ' + (y + 1) + ', when you file', 'Use your records to file for YA ' + y + '.']] as const).map(([t, d]) => <View key={t} style={SB}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 3 }}>{d}</Text></View>); })()}
                </View>
              ) : null}
              <Btn t="Set up my tax profile" main onPress={() => setAdding(true)} />
              <Note t="Everything stays on this phone. This is a personal record, not tax advice, and it does not file anything for you." />
            </View>
          ) : null}

          {adding ? <Setup have={s.profiles.map((p) => p.cc)} onDone={add} onCancel={s.profiles.length ? () => setAdding(false) : () => setAdding(false)} /> : null}

          {prof && pack && rv && !adding ? (<>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
              {s.profiles.map((p) => <Chip key={p.id} t={countryOf(p.cc).flag + ' ' + countryOf(p.cc).name} on={p.id === prof.id} onPress={() => { setTs({ ...s, active: p.id }); setYi0(null); }} />)}
              <Chip t="+ Add country" on={false} onPress={() => setAdding(true)} />
            </View>
            {years.length > 1 ? (
              <View style={{ marginTop: 12 }}>
                {yi < 4 ? <EqPills tabs={years.slice(0, 4).map((y) => pack.year(y).label)} index={yi} onChange={setYi} colors={['#7c9cff', '#b794ff']} fontSize={12} /> : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(143,233,226,.4)', backgroundColor: 'rgba(143,233,226,.1)' }}>
                    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(143,233,226,.2)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name="cal" c="#8fe9e2" size={20} /></View>
                    <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>{pack.year(yearId).label}</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 1 }}>{'Older year · ' + (yearCount[yearId] || 0) + (yearCount[yearId] === 1 ? ' record' : ' records')}</Text></View>
                    <Pressable onPress={() => { glide(); setYi0(0); setOlder(false); }} accessibilityLabel="Back to latest years"><View style={{ height: 36, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>‹ Latest years</Text></View></Pressable>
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

            {nextStep ? <NextStep n={nextStep.n} title={nextStep.title} text={nextStep.text} a={nextStep.a} b={nextStep.b} /> : null}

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

            <View onLayout={(e) => { resY.current = e.nativeEvent.layout.y; }}><Residency key={prof.id + yearId} prof={prof} yearId={yearId} onSave={(x) => setTs(saveResidency(s, prof.id, yearId, x, pack))} /></View>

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

            <View style={BOX} onLayout={(e) => { recY.current = e.nativeEvent.layout.y; }}>
              <Cap t="YOUR RECEIPTS" />
              <View style={{ marginTop: 10 }}><EqPills tabs={['All', 'Review', 'Left out', 'Counted']} index={filter} onChange={setFilter} colors={['#7c9cff', '#b794ff']} fontSize={11.5} /></View>
              <View style={{ marginTop: 10 }}><SearchField value={q} onChangeText={setQ} placeholder="Search shop, category or date" /></View>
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

            {withRec.length > 0 && rv ? <CompareYears cur={side(rv, yearId) as CmpSide} other={cmpId ? side(rv2, cmpId) : null} cands={cands.map((y) => ({ id: y, label: pack.year(y).label }))} pick={cmpId} onPick={setCmpSel} C={C} /> : null}

            {rv.year.rates && (rv.support === 'full' || rv.support === 'partial') ? <TaxEstimate rv={rv} resident={prof.res[yearId] ? prof.res[yearId].out.status === 'resident' : null} sit={(prof.sit && prof.sit[yearId]) || {}} onSit={(x) => setTs(updateProfile(s, prof.id, { sit: { ...(prof.sit || {}), [yearId]: x } }))} C={C} /> : null}

            {rv.support === 'full' || rv.support === 'partial' ? <UnusedReliefs cats={pack.year(yearId).categories} used={Object.fromEntries(rv.lines.map((l) => [l.key, true]))} C={C} year={rv.year.label} more={moreRel} onMore={() => { glide(); setMoreRel(!moreRel); }} /> : null}

            {checks.length ? <ReadyCheck items={checks} year={rv.year.label} /> : null}

            <View style={BOX} onLayout={(e) => { expY.current = e.nativeEvent.layout.y; }}>
              <Cap t={'EXPORT ' + rv.year.label.toUpperCase()} />
              {busy ? <PlainWork label="Making the file…" /> : null}
              <Btn t="Annual summary (PDF)" main onPress={exportPdf} />
              <Btn t={busy === 'audit' ? 'Making the audit pack…' : 'Audit pack (PDF with receipt photos)'} onPress={exportAudit} />
              {auditParts > 1 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <Pressable onPress={() => part > 0 && setAuditPart(part - 1)} accessibilityLabel="Previous part" style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center', opacity: part > 0 ? 1 : 0.35 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>‹</Text></Pressable>
                  <Text style={{ color: W, fontSize: 13, fontWeight: '700', textAlign: 'center', flex: 1 }}>{'Part ' + (part + 1) + ' of ' + auditParts + ': receipts ' + (part * AUDIT_MAX + 1) + ' to ' + Math.min((part + 1) * AUDIT_MAX, counted.length) + ' of ' + counted.length}</Text>
                  <Pressable onPress={() => part < auditParts - 1 && setAuditPart(part + 1)} accessibilityLabel="Next part" style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center', opacity: part < auditParts - 1 ? 1 : 0.35 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800' }}>›</Text></Pressable>
                </View>
              ) : null}
              <Note t={auditParts > 1 ? 'A PDF with photos holds up to ' + AUDIT_MAX + ' receipts, so a large year is made in parts. Choose a part, make it, then choose the next. Nothing is sent from the app.' : 'The audit pack lists the receipts you confirmed, group by group, each with its photo. You choose where it goes. Nothing is sent from the app.'} />
              <Btn t={exp ? 'Hide CSV files' : 'CSV files'} onPress={() => { glide(); setExp(!exp); }} />
              {exp ? CSV_KINDS.map((k) => <Btn key={k.k} t={k.l} onPress={() => exportCsv(k.k)} />) : null}
              {msg ? <Note c={WARN} t={msg} /> : null}
              <Note t="Files carry the country, tax year and rule version. They stay on this phone until you share them." />
            </View>

            <View style={BOX}>
              <Pressable onPress={() => { glide(); setWords(!words); }} accessibilityLabel="What these words mean"><View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>What these words mean</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>Short, plain answers</Text></View><Text style={{ color: DIM, fontSize: 18 }}>{words ? '−' : '+'}</Text></View></Pressable>
              {words ? <Words cc={pack.cc} name={pack.name} /> : null}
            </View>

            <View style={BOX} onLayout={(e) => { learnY.current = e.nativeEvent.layout.y; }}>
              <Pressable onPress={toggleLearn} accessibilityLabel="Learn more"><View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1, color: W, fontSize: 14.5, fontWeight: '800' }}>Learn more</Text><Text style={{ color: DIM, fontSize: 18 }}>{learn ? '−' : '+'}</Text></View></Pressable>
              {learn ? (<>
                <Note t={'Tax year: ' + pack.yearRule} />
                <Note t={'Filing: ' + pack.filing.text} />
                <Note t={'Keeping records: ' + pack.retention.text + ' My Life never deletes your records by itself.'} />
                <Note t={'Rules version ' + rv.trace.ruleVersion + (rv.trace.verifiedOn ? ', checked ' + rv.trace.verifiedOn : '') + '.'} />
                {[...rv.trace.sources, pack.retention.source].filter((x, i, a) => x && a.findIndex((y) => y && y.url === x.url) === i).map((x) => <Pressable key={x.url} onPress={() => Linking.openURL(x.url).catch(() => {})} accessibilityLabel={'Open ' + x.t}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700', marginTop: 8, textDecorationLine: 'underline' }}>{x.t}</Text></Pressable>)}
                <Btn t={'Remove the ' + pack.name + ' profile'} onPress={() => confirmDelete('the ' + pack.name + ' profile', () => { setTs(removeProfile(s, prof.id)); setYi0(null); }, { title: 'Remove the ' + pack.name + ' profile?', message: 'This removes your Tax Centre answers for this country, such as residency. Your receipts and papers in Documents stay as they are.', yes: 'Remove' })} />
                <Note t="Removing a profile keeps all your records in Documents." />
              </>) : null}
            </View>
            <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, lineHeight: 17, marginTop: 18, marginHorizontal: 4 }}>A personal record worked out on this phone. It is not tax advice and does not file anything. Check the official rules or ask a tax professional before you file.</Text>
          </>) : null}
        </KbScroll>
      </SafeAreaView>
    </View>
  );
}

/** Tax Centre is for subscribers in the Play edition. Saved tax records stay free in Documents and are never locked or deleted. */
export default function TaxCentre() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Tax Centre" text="Totals, limits and reports for your tax papers. Your saved tax records stay free in Documents, and are never locked or deleted." />;
  return <TaxCentreMain />;
}
