import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { W, Sheet } from './Ui';
import { PopCard } from './PopCard';
import { SheetHead, Lbl, GInp, BigBtn, FormScroll } from './TaskSheet';
import { EqPills } from './TabSlide';
import { useStored } from '../lib/store';
import { cs } from '../lib/region';
import { reliefGroups, summarise, docYear, isMy, normGroup } from '../lib/taxRelief';
import { taxPdf, taxCsv } from '../lib/taxExport';
import { PlainWork } from './LiveWork';
import { useRouter } from 'expo-router';
import type { Doc } from '../lib/documents';

const dim = 'rgba(255,255,255,.66)';
const money = (n: number) => cs() + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const BOX = { marginTop: 14, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
const SB = { marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' } as const;

/** Relief summary for the Tax Records category: yearly totals of your receipts by relief group, against each limit. */
export function TaxRelief({ receipts, onOpen }: { receipts: Doc[]; onOpen?: (d: Doc) => void }) {
  const router = useRouter();
  const [pick, setPick] = useState(''); const [photos, setPhotos] = useState(false); const [busy, setBusy] = useState(''); const [exMsg, setExMsg] = useState('');
  const [limits, setLimits] = useStored<Record<string, number>>('ml_relief_limits', {});
  const lim = limits || {};
  const years = useMemo(() => Array.from(new Set(receipts.map(docYear).filter(Boolean))).sort().reverse().slice(0, 4), [receipts]);
  const [yi, setYi] = useState(0); const year = years[Math.min(yi, Math.max(years.length - 1, 0))] || '';
  const [how, setHow] = useState(false); const [ed, setEd] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({}); const [tried, setTried] = useState(false);
  const sum = useMemo(() => summarise(receipts, year, lim), [receipts, year, limits]);
  const groups = reliefGroups();

  const openEd = () => { const d: Record<string, string> = {}; groups.forEach((g) => { const v = lim[g.k] != null ? lim[g.k] : g.limit; d[g.k] = v != null ? String(v) : ''; }); setDraft(d); setTried(false); setEd(true); };
  const bad = (v: string) => v.trim() !== '' && !(isFinite(Number(v.replace(/,/g, ''))) && Number(v.replace(/,/g, '')) >= 0);
  const saveEd = () => {
    setTried(true); if (groups.some((g) => bad(draft[g.k] || ''))) return;
    const o: Record<string, number> = {}; groups.forEach((g) => { const t = (draft[g.k] || '').trim(); if (t === '') { if (g.limit != null) o[g.k] = 0; return; } const n = Number(t.replace(/,/g, '')); if (n !== g.limit) o[g.k] = n; });
    setLimits(o); setEd(false);
  };
  const stdEd = () => { const d: Record<string, string> = {}; groups.forEach((g) => { d[g.k] = g.limit != null ? String(g.limit) : ''; }); setDraft(d); setTried(false); };

  const note = (t: string, c = dim) => <Text style={{ color: c, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{t}</Text>;
  return (
    <View style={BOX}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{isMy() ? 'TAX RELIEF SUMMARY' : 'TAX SUMMARY'}</Text>
      <Text style={{ color: W, fontSize: 17, fontWeight: '800', marginTop: 4 }}>{year ? 'Your receipts for ' + year : 'Your receipts by year'}</Text>
      {!receipts.length ? <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>Add a receipt below and pick its relief group. Your yearly totals and what is left of each limit show here.</Text> : null}
      {!receipts.length ? (
        <View style={{ marginTop: 6 }}>
          {([['Add a receipt', 'Tap + below and choose Receipt. Fill in the shop, date and amount, then pick its relief group.'], ['See your totals', 'Receipts of one tax year are added up for each group. Tap a group to see its receipts.'], ['Check your limits', 'The bar shows how much of each limit you used. Tap Set my limits to change a limit.']] as const).map(([t, d], k) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(142,168,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{k + 1}</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{d}</Text></View>
            </View>
          ))}
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Receipts with no group, no amount or another currency are left out. This is a record for you, not tax advice.</Text>
        </View>
      ) : null}
      {years.length > 1 ? <View style={{ marginTop: 12 }}><EqPills tabs={years} index={Math.min(yi, years.length - 1)} onChange={setYi} colors={['#7c9cff', '#b794ff']} fontSize={12.5} /></View> : null}
      {year ? (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 12 }}><Text style={{ color: W, fontSize: 24, fontWeight: '800' }}>{money(sum.total)}</Text><Text style={{ color: dim, fontSize: 12.5 }}>{'in ' + sum.counted + (sum.counted === 1 ? ' receipt' : ' receipts')}</Text></View>
          {sum.lines.map((l) => {
            const has = l.limit != null && l.limit > 0; const pc = has ? Math.min(100, Math.round((l.total / (l.limit as number)) * 100)) : 0; const over = has && l.total > (l.limit as number);
            const col = over ? '#ff8aa0' : has && pc >= 80 ? '#ffc46b' : '#5ee7b5';
            return (
              <Pressable key={l.k} onPress={() => setPick(pick === l.k ? '' : l.k)} accessibilityLabel={l.k + ', show receipts'} style={SB}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '800' }}>{l.k}</Text><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{money(l.total)}</Text></View>
                {has ? (
                  <>
                    <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', marginTop: 8, overflow: 'hidden' }}><View style={{ width: Math.max(pc, 2) + '%', height: 8, borderRadius: 4, backgroundColor: col }} /></View>
                    <Text style={{ color: col, fontSize: 12, fontWeight: '800', marginTop: 6 }}>{over ? 'Over the limit by ' + money(l.total - (l.limit as number)) : money((l.limit as number) - l.total) + ' left of ' + money(l.limit as number)}</Text>
                  </>
                ) : <Text style={{ color: dim, fontSize: 12, marginTop: 4 }}>No limit set. Tap Set my limits to add one.</Text>}
                {l.note ? <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 4 }}>{l.note}</Text> : null}
                {pick === l.k ? (
                  <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)' }}>
                    {receipts.filter((d) => docYear(d) === year && normGroup((d.fx || {}).relief || '') === l.k).map((d) => (
                      <Pressable key={d.id} onPress={() => onOpen && onOpen(d)} accessibilityLabel={'Open ' + (d.title || 'receipt')} style={{ paddingVertical: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>{(d.fx || {}).merchant || d.title}</Text><Text style={{ color: dim, fontSize: 12.5 }}>{((d.fx || {}).pdate || '') + '   ' + ((d.fx || {}).amount || '')}</Text></View>
                      </Pressable>
                    ))}
                  </View>
                ) : <Text style={{ color: dim, fontSize: 11, marginTop: 6 }}>Tap to see the receipts</Text>}
              </Pressable>
            );
          })}
          {!sum.lines.length ? note('No receipt with a relief group in ' + year + ' yet.') : null}
          {sum.noGroup ? note(sum.noGroup + (sum.noGroup === 1 ? ' receipt has' : ' receipts have') + ' no relief group yet, so it is not counted.', '#ffd593') : null}
          {sum.noAmount ? note(sum.noAmount + (sum.noAmount === 1 ? ' receipt has' : ' receipts have') + ' no amount, so it is not counted.', '#ffd593') : null}
          {sum.otherCur ? note(sum.otherCur + (sum.otherCur === 1 ? ' receipt is' : ' receipts are') + ' in another currency and is not counted.', '#ffd593') : null}
          {sum.unchecked ? note(sum.unchecked + (sum.unchecked === 1 ? ' receipt' : ' receipts') + ' (' + money(sum.uncheckedAmt) + ') not reviewed yet, so not counted. Open it and set Eligibility to "I checked, it qualifies" once you have checked it.', '#ffd593') : null}
          {sum.notQual ? note(sum.notQual + (sum.notQual === 1 ? ' receipt is' : ' receipts are') + ' marked as not qualifying and is not counted.') : null}
        </View>
      ) : null}
      {year ? (
        <View style={SB}>
          <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>EXPORT {year}</Text>
          <Pressable onPress={() => setPhotos(!photos)} accessibilityLabel="Include receipt photos" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
            <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: photos ? '#5ee7b5' : 'rgba(255,255,255,.4)', backgroundColor: photos ? 'rgba(94,231,181,.25)' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{photos ? <Text style={{ color: '#5ee7b5', fontSize: 14, fontWeight: '800' }}>✓</Text> : null}</View>
            <Text style={{ flex: 1, color: W, fontSize: 13.5, fontWeight: '700' }}>Include receipt photos in the PDF</Text>
          </Pressable>
          {busy === 'PDF' ? <PlainWork label="Making the PDF…" /> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {(['PDF', 'CSV'] as const).map((t) => (
              <Pressable key={t} onPress={async () => { if (busy) return; setBusy(t); setExMsg(''); try { const ok = t === 'PDF' ? await taxPdf(receipts, year, lim, photos) : await taxCsv(receipts, year); if (!ok) setExMsg('Could not share the file. Try again.'); } catch (e) { setExMsg('Could not make the file. Try again.'); } setBusy(''); }} accessibilityLabel={'Export ' + t} style={{ flex: 1 }}>
                <View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{busy === t ? 'Making ' + t + '...' : 'Export ' + t}</Text></View>
              </Pressable>
            ))}
          </View>
          {exMsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 8 }}>{exMsg}</Text> : null}
          <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>The file lists the receipts counted, then the ones left out. Photos stay on this phone until you share the file. Keep your receipts safe, in case the tax office asks for them.</Text>
        </View>
      ) : null}
      <Pressable onPress={() => router.push('/tax-centre' as any)} accessibilityLabel="Open Tax Centre" style={{ marginTop: 14 }}>
        <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Open Tax Centre</Text></LinearGradient>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Pressable onPress={openEd} accessibilityLabel="Set my limits" style={{ flex: 1 }}><View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Set my limits</Text></View></Pressable>
        {year ? <Pressable onPress={() => setHow(!how)} accessibilityLabel="How it is worked out" style={{ flex: 1 }}><View style={{ height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{how ? 'Hide steps' : 'How it works'}</Text></View></Pressable> : null}
      </View>
      {how && year ? (
        <View>
          {([['Pick the receipts', 'Only receipts of ' + year + ' are used. The year is the tax year you typed, or the year of the purchase date.', sum.counted + sum.noGroup + sum.noAmount + sum.otherCur + sum.notQual + sum.unchecked + (sum.counted + sum.noGroup + sum.noAmount + sum.otherCur + sum.notQual + sum.unchecked === 1 ? ' receipt' : ' receipts')],
            ['Leave out what cannot count', 'No group, no amount, another currency, not reviewed yet, or marked not qualifying.', (sum.noGroup + sum.noAmount + sum.otherCur + sum.notQual + sum.unchecked) + ' left out'],
            ['Add each group', 'The amounts of one group are added together.', sum.lines.length + (sum.lines.length === 1 ? ' group' : ' groups')]] as const).map(([t, d, r], k) => (
            <View key={t} style={SB}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(142,168,255,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '800' }}>{k + 1}</Text></View><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>{'Step ' + (k + 1) + ' · ' + t}</Text></View>
              <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 6 }}>{d}</Text>
              <Text style={{ color: W, fontSize: 13, fontWeight: '700', marginTop: 4 }}>{r}</Text>
            </View>
          ))}
          <View style={{ ...SB, borderColor: '#5ee7b5', backgroundColor: 'rgba(94,231,181,.1)' }}><Text style={{ color: '#5ee7b5', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>RESULT</Text><Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 3 }}>{money(sum.total) + ' counted. Each group is then compared with its limit.'}</Text></View>
        </View>
      ) : null}
      <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 12 }}>{(isMy() ? 'Standard limits are from the HASiL YA 2025 table. YA 2026 is not confirmed yet, so check before you claim. ' : 'Set the limit of each group yourself. ') + 'This is only a record of your receipts. Check the official rules of the tax year before you claim. Nothing is sent online.'}</Text>

      {ed ? (
        <Sheet onClose={() => setEd(false)}>
          <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
            <SheetHead kind="edit" title="My limits" onClose={() => setEd(false)} />
            <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 14, marginLeft: 4 }}>{'The most you can claim for each group in a year, in ' + cs().trim() + '. Leave it empty for no limit.'}</Text>
            <FormScroll>
              {groups.map((g) => (
                <View key={g.k}>
                  <Lbl t={g.k} />
                  <GInp value={draft[g.k] || ''} onChangeText={(v: string) => setDraft({ ...draft, [g.k]: v })} placeholder="No limit" keyboardType="decimal-pad" maxLength={12} />
                  {tried && bad(draft[g.k] || '') ? <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 6, marginLeft: 4 }}>Not valid. Type a number, like 2500.</Text> : null}
                </View>
              ))}
              {isMy() ? <Pressable onPress={stdEd} accessibilityLabel="Use standard limits" style={{ marginTop: 16 }}><View style={{ height: 46, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Standard limits</Text></View></Pressable> : null}
            </FormScroll>
            <BigBtn t="Save" onPress={saveEd} />
          </PopCard>
        </Sheet>
      ) : null}
    </View>
  );
}
