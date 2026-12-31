import { BackIcon } from '../components/BackIcon';
import React, { useEffect, useMemo, useState } from 'react';
import { RewindUnlock } from '../components/ProPreview';
import { usePro } from '../lib/pro';
import { View, ScrollView, AccessibilityInfo, useWindowDimensions, Platform, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from '../lib/haptics';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { Glass } from '../components/Glass';
import { Blob } from '../components/Bg';
import { SlidePills, EqPills } from '../components/TabSlide';
import { Fit } from '../components/rewind/Fit';
import { CompareRows } from '../components/rewind/Table';
import { Holo } from '../components/rewind/Holo';
import { RewindDetail, Fmt, FutureWork } from '../components/rewind/Detail';
import { COL, GOOD, WORSE, hexA, ItemIcon } from '../components/rewind/Art';
import { useCore } from '../lib/insights';
import { cs, regionCC, useRegion } from '../lib/region';
import { decimalsFor, localeFor } from '../lib/amountFmt';
import { TOP } from '../lib/layout';
import { buildRewindInput, commitLeftNow } from '../lib/rewindData';
import { accountRows, accountsAt, categoryRows, compare, fitAmount, forecastMonth, futureItems, monthFigures, monthsBack, rewindItems, trendRows, ymShift, RwKey } from '../lib/rewind';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const W = '#fff', DIM = 'rgba(255,255,255,.7)', T = '#5ee7df', B2 = '#ffc46b', FUT = '#c9b0ff';
const MAX_PAGES = 4; // 4 pages of 6 months = 2 years back
const buzz = () => { if (Platform.OS === 'web') return; try { Haptics.selectionAsync(); } catch (e) {} };

// Same on/off pill as Time Machine's "3D view" and "Compare".
const Tg = ({ on, t, onPress, g, tint, ink }: { on: boolean; t: string; onPress: () => void; g: [string, string]; tint: string; ink: string }) => (
  <Pressable onPress={onPress} accessibilityLabel={t} style={{ flex: 1, borderRadius: 999, overflow: 'hidden', borderWidth: on ? 0 : 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: on ? 'transparent' : 'rgba(255,255,255,.07)' }}>
    {on ? <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 1.6, borderRadius: 999 }}>
      <View style={{ flex: 1, borderRadius: 999, backgroundColor: tint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}><Text numberOfLines={1} style={{ color: ink, fontSize: 12.5, fontWeight: '800' }}>{t}</Text></View>
    </LinearGradient> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.88)', fontSize: 12.5, fontWeight: '800' }}>{t}</Text></View>}
  </Pressable>
);

// Finance Rewind: your money, then and ahead. It only reads what My Finance already keeps and saves nothing of its own.
function RewindMain() {
  const router = useRouter(); const { width } = useWindowDimensions();
  useRegion();
  const core = useCore();
  // Today, read again each minute and when the app comes back, so a screen left open follows the calendar (a new day or month).
  const dayKey = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const [today, setToday] = useState(dayKey);
  useEffect(() => {
    const check = () => setToday((k) => (k === dayKey() ? k : dayKey()));
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    const id = setInterval(check, 60000);
    return () => { sub.remove(); clearInterval(id); };
  }, []);
  const cur = today.slice(0, 7);
  const [mode, setMode] = useState<'past' | 'future'>('past');
  const [a, setA] = useState(cur);
  const [b, setB] = useState(ymShift(cur, -1));
  // When a new month starts while the screen is open, move "this month" and the month it is compared with along.
  const [seen, setSeen] = useState(cur);
  useEffect(() => { if (cur === seen) return; if (a === seen) { setA(cur); setB(ymShift(cur, -1)); } setSeen(cur); }, [cur]);
  const [cmp, setCmp] = useState(false);
  const [pg, setPg] = useState(0);
  const [tab, setTab] = useState(0);
  const [front, setFront] = useState(0);
  const [go, setGo] = useState<{ i: number; k: number }>({ i: 0, k: 0 });
  const [reduce, setReduce] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {}); }, []);

  const loc = localeFor(regionCC()), dec = decimalsFor();
  const fmt: Fmt = (v, room = 12, plain) => (v < 0 ? '-' : '') + (plain ? '' : cs()) + fitAmount(Math.abs(v), dec, loc, room);
  // Month names are always in English, like the rest of the screen. Only numbers and money follow the country.
  const label = (ym: string, long = true) => { const m = MONTHS[+ym.slice(5, 7) - 1] || ym; return long ? m + ' ' + ym.slice(0, 4) : m; };

  const data = useMemo(() => buildRewindInput(core), [core.fin, core.debts, core.acc, core.subs, today]);
  const fut = mode === 'future';
  const F = useMemo(() => forecastMonth(data, cur, new Date(), accountsAt(data, cur).total, commitLeftNow(core)), [data, cur, today, core.debts, core.subs]);
  const items = useMemo(() => (fut ? futureItems(data, F) : rewindItems(data, a, b)), [data, a, b, fut, F]);
  const labA = fut ? 'End of ' + label(cur, false) : label(a), labB = fut ? label(ymShift(cur, -1)) : label(b);
  const hasAny = items.some((x) => x.now !== 0 || x.prev !== 0 || x.history.some((h) => h !== 0));

  // Tapping a month: with Compare on it becomes the month to compare with (yellow), otherwise the month you look at (teal).
  const tap = (ym: string) => {
    buzz();
    if (cmp) { if (ym !== a) setB(ym); return; }
    setA(ym); setB(ymShift(ym, -1));
  };

  const Strip = () => (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'stretch' }}>
      <Pressable onPress={() => { buzz(); setPg(Math.min(MAX_PAGES - 1, pg + 1)); }} disabled={pg >= MAX_PAGES - 1} accessibilityLabel="Earlier months" style={{ width: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,156,255,.28)', opacity: pg >= MAX_PAGES - 1 ? 0.35 : 1 }}>
        <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: -2 }}>‹</Text><Text style={{ color: W, fontSize: 9, fontWeight: '800' }}>More</Text>
      </Pressable>
      {monthsBack(ymShift(cur, -pg * 6), 6).map((ym) => {
        const isA = ym === a, isB = ym === b, rec = monthFigures(data, ym).has, on = isA || isB;
        return (
          <Pressable key={ym} onPress={() => tap(ym)} accessibilityLabel={label(ym)} style={{ flex: 1, paddingVertical: 6, borderRadius: 14, alignItems: 'center', backgroundColor: isA ? T : isB ? B2 : 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: on ? 'transparent' : 'rgba(255,255,255,.1)' }}>
            <Text numberOfLines={1} style={{ color: on ? '#06222a' : DIM, fontSize: 10, fontWeight: '700' }}>{ym.slice(0, 4)}</Text>
            <Text numberOfLines={1} style={{ color: on ? '#06222a' : W, fontSize: 14, fontWeight: '800', marginTop: 1 }}>{label(ym, false)}</Text>
            <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 4, backgroundColor: rec ? (on ? '#06222a' : T) : 'transparent' }} />
          </Pressable>
        );
      })}
      {pg > 0 ? <Pressable onPress={() => { buzz(); setPg(pg - 1); }} accessibilityLabel="Later months" style={{ width: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,156,255,.28)' }}><Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: -2 }}>›</Text></Pressable> : null}
    </View>
  );

  const levelText = F.level === 'early' ? 'Early guess' : F.level === 'fair' ? 'Fair guess' : 'Good guess';
  const FutTop = () => {
    const Box = ({ big, small }: { big: string; small: string }) => (
      <View style={{ flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center', backgroundColor: 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,.1)' }}>
        <Fit t={big} size={14} min={10} weight="800" align="center" box={{ alignSelf: 'stretch', paddingHorizontal: 4 }} />
        <Text numberOfLines={1} style={{ color: DIM, fontSize: 10.5, marginTop: 2 }}>{small}</Text>
      </View>
    );
    return <View style={{ flexDirection: 'row', gap: 8 }}>{Box({ big: 'Day ' + F.day, small: 'of ' + F.dim + ' days' })}{Box({ big: F.daysLeft + (F.daysLeft === 1 ? ' day' : ' days'), small: 'still to go' })}{Box({ big: levelText, small: 'how sure' })}</View>;
  };

  // Six readouts above the hologram: glass tiles with an icon, the amount, the change from the compared month and a share-of-income bar.
  const figs = (ym: string) => { const M = monthFigures(data, ym); return { income: M.income, spent: M.spent, saved: M.savings, left: M.income - M.commit - M.spent - M.savings, commit: M.commit, acc: accountsAt(data, ym).total }; };
  const read = fut ? { income: F.income, spent: F.spent, saved: F.savings, left: F.left, commit: F.commit, acc: F.accountsEnd } : figs(a);
  const prevRead = figs(fut ? ymShift(cur, -1) : b);
  const Hud = () => {
    const inc = read.income;
    // One text size for all six tiles, so the amounts line up: the longest amount decides it.
    const tileW = (Math.min(width, 520) - 40) / 2 - 8 - 24;
    const vals = [read.income, read.spent, read.saved, read.left, read.commit, read.acc].map((v) => (hasAny ? fmt(v, 11) : '-'));
    const vSize = Math.max(10, Math.min(18, tileW / (0.62 * Math.max(...vals.map((x) => x.length)))));
    const lSize = Math.max(8.5, Math.min(10.5, (tileW - 32) / (0.78 * 'COMMITMENTS'.length)));
    const Tile = (k: RwKey | 'left', l: string, v: number, pv: number, good: 'up' | 'down', c: string, bar: boolean) => {
      const ch0 = compare(v, pv, good), wait = k === 'commitments' ? !!(items.find((x) => x.key === 'commitments') || {} as any).open : fut ? k === 'savings' && F.daysLeft > 0 : (a === cur || b === cur) && k !== 'accounts'; const ch = wait ? { ...ch0, better: null } : ch0, col = ch.better === null ? 'rgba(255,255,255,.6)' : ch.better ? GOOD : WORSE;
      const sh = bar && inc > 0 ? Math.max(0, Math.min(1, v / inc)) : null;
      return (
        <View key={l} style={{ width: '50%', padding: 4 }}>
          <View style={{ borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: hexA(c, 0.32) }}>
            <LinearGradient colors={[hexA(c, 0.16), 'rgba(12,18,56,.78)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 12, paddingTop: 11, paddingBottom: 11 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text numberOfLines={1} style={{ flex: 1, color: 'rgba(255,255,255,.72)', fontSize: lSize, fontWeight: '800', letterSpacing: 0.4 }}>{l}</Text>
                <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: hexA(c, 0.26), borderWidth: 1, borderColor: hexA(c, 0.55) }}><ItemIcon k={k} size={15} /></View>
              </View>
              <Text numberOfLines={1} style={{ color: hasAny ? W : 'rgba(255,255,255,.35)', fontSize: vSize, fontWeight: '800', marginTop: 8 }}>{hasAny ? fmt(v, 11) : '-'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7, minHeight: 18 }}>
                {hasAny ? <View style={{ borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: ch.better === null ? 'rgba(255,255,255,.08)' : hexA(col, 0.16), flexShrink: 1 }}><Fit t={ch.diff === 0 ? 'Same as ' + label(fut ? ymShift(cur, -1) : b, false) : (ch.diff > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(ch.diff), 7, true)} size={10.5} min={7.5} weight="700" color={col} /></View> : null}
                {sh != null && hasAny ? <Text style={{ marginLeft: 'auto', color: 'rgba(255,255,255,.55)', fontSize: 10.5 }}>{Math.round(sh * 100)}%</Text> : null}
              </View>
              {sh != null ? <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.1)', marginTop: 7, overflow: 'hidden' }}><LinearGradient colors={[hexA(c, 0.5), c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 3, borderRadius: 2, width: (Math.round(sh * 100) + '%') as any }} /></View> : <View style={{ height: 3, marginTop: 7 }} />}
            </LinearGradient>
          </View>
        </View>
      );
    };
    return (
      <View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
          {Tile('income', 'INCOME', read.income, prevRead.income, 'up', COL.income, false)}
          {Tile('spent', 'SPENT', read.spent, prevRead.spent, 'down', COL.spent, true)}
          {Tile('savings', 'SAVED', read.saved, prevRead.saved, 'up', COL.savings, true)}
          {Tile('left', 'LEFT', read.left, prevRead.left, 'up', T, true)}
          {Tile('commitments', 'COMMITMENTS', read.commit, prevRead.commit, 'down', COL.commitments, true)}
          {Tile('accounts', 'ACCOUNTS', read.acc, prevRead.acc, 'up', COL.accounts, false)}
        </View>
        {hasAny ? <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 15, marginTop: 6, marginHorizontal: 2 }}>Change is compared with {labB}. The % is the share of {fut ? 'expected' : a === cur ? 'this month\'s' : label(a, false) + '\'s'} income.{!fut && (a === cur || b === cur) ? ' No green or red until the month is over.' : ''}</Text> : null}
      </View>
    );
  };

  // The step-by-step working for the panel in front, in Future mode.
  const work = (k: RwKey): FutureWork => {
    const lv = levelText, soFar = monthFigures(data, cur).byCat;
    const note = F.paceHist != null ? 'Your daily pace mixes this month (' + fmt(F.paceNow) + ' a day) with your last 3 months (' + fmt(F.paceHist) + ' a day). Big one-off buys and bills are left out of the pace.' : 'There are no past months to learn from yet, so this uses this month only. It gets more exact as the month goes on.';
    if (k === 'categories') { const it = items[3]; const so = soFar[it.title] || 0; return { level: lv, steps: [{ t: it.title + ' so far', v: fmt(so) }, { t: 'Its usual share of the rest of the month', v: '+' + fmt(Math.max(0, it.now - so)) }], result: fmt(it.now), note }; }
    if (k === 'spent') return { level: lv, steps: [{ t: 'Spent so far, day ' + F.day, v: fmt(F.spentSoFar) }, { t: 'Daily pace ' + fmt(F.pace) + ' × ' + F.daysLeft + (F.daysLeft === 1 ? ' day' : ' days'), v: '+' + fmt(F.dailyRest) }, { t: 'Usual bills still to come', v: '+' + fmt(F.billsToCome) }], result: fmt(F.spent), note: (F.high - F.low >= 1 ? 'Likely between ' + fmt(F.low) + ' and ' + fmt(F.high) + '. ' : '') + note };
    if (k === 'income') return { level: lv, steps: [{ t: F.incomeGuessed ? 'Average of your last 3 months' : 'Income saved this month', v: fmt(F.income) }], result: fmt(F.income), note: F.incomeGuessed ? 'No income is saved for this month yet, so your usual income is used.' : undefined };
    if (k === 'savings') return { level: lv, steps: [{ t: 'Put into savings so far', v: fmt(F.savings) }], result: fmt(F.savings), note: 'Only what you have already saved is counted.' };
    if (k === 'commitments') return { level: lv, steps: [{ t: 'Loans, bills and subscriptions still to come this month', v: fmt(F.commit) }, { t: 'Of that, not paid yet', v: fmt(F.commitLeft) }], result: fmt(F.commit), note: 'Subscriptions still to come this month are included. In past months they are under Spent, once they were charged.' };
    return { level: lv, steps: [{ t: 'In your accounts now (cards and loans taken off)', v: fmt(F.accountsNow) }, ...(F.incomeToCome > 0 ? [{ t: 'Income still to come, usually paid into your accounts', v: '+' + fmt(F.incomeToCome) }] : []), { t: 'Day to day spending still to come', v: '−' + fmt(F.dailyRest) }, { t: 'Bills and commitments still to pay', v: '−' + fmt(F.billsToCome + F.commitLeft) }], result: fmt(F.accountsEnd), note: F.incomeToCome > 0 ? 'No income is saved for this month yet, so your usual income is added, because it normally goes into your accounts.' : F.incomeGuessed ? 'Your usual income is not added here, because it is not usually paid into one of your accounts.' : 'Income already saved this month is in your accounts if you linked it to one.' };
  };

  const hw = Math.min(width - 40, 380);
  const it = items[front] || items[0];
  const parts: { k: RwKey; t: string }[] = [{ k: 'income', t: 'Income' }, { k: 'spent', t: 'Spent' }, { k: 'savings', t: 'Savings' }, { k: 'categories', t: 'Categories' }, { k: 'commitments', t: 'Commitments' }, { k: 'accounts', t: 'Accounts' }];
  const tabs = fut ? ['Details', 'Categories'] : ['Details', 'Categories', 'Accounts', 'Trend'];
  const t2 = Math.min(tab, tabs.length - 1);
  const months = fut ? [...monthsBack(ymShift(cur, -1), 5).map((m) => label(m, false)), 'End'] : monthsBack(a, 6).map((m) => label(m, false));

  const Lower = () => {
    if (t2 === 0) return <RewindDetail it={it} fmt={fmt} labA={labA} labB={labB} months={months} future={fut ? work(it.key) : undefined} nowMonth={a === cur} />;
    if (t2 === 1) return (
      <Glass radius={24} style={{ marginTop: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 }}>
        <CompareRows labA={labA} labB={labB} rows={fut ? items[1].rows : categoryRows(data, a, b)} good="down" fmt={fmt} open={!fut && (a === cur || b === cur)} />
        <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, paddingVertical: 10 }}>{fut ? 'Each category so far, plus its usual share of the rest of the month.' : 'Money you put into savings is not counted as spending. ' + (a === cur || b === cur ? 'Colours appear when the month is over.' : 'Green means you spent less than in ' + labB + '.')}</Text>
      </Glass>
    );
    if (t2 === 2) return (
      <Glass radius={24} style={{ marginTop: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 }}>
        <CompareRows labA={labA} labB={labB} rows={accountRows(data, a, b)} good="up" fmt={fmt} />
        <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, paddingVertical: 10 }}>Balance at the end of each month. Cards and loans show what you owe as a minus number. An account is left out for months before you added it.</Text>
      </Glass>
    );
    const tr = trendRows(data, a, 6);
    return (
      <Glass radius={24} style={{ marginTop: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', gap: 6, paddingBottom: 9, borderBottomWidth: 0.5, borderBottomColor: 'rgba(255,255,255,.2)' }}>
          <Text style={{ width: 46, color: 'rgba(255,255,255,.5)', fontSize: 10.5 }}>MONTH</Text>
          {['Income', 'Spent', 'Saved'].map((h) => <Fit key={h} t={h.toUpperCase()} size={10.5} min={7.5} color="rgba(255,255,255,.5)" align="right" box={{ flex: 1, minWidth: 0 }} />)}
          <Text style={{ width: 44, textAlign: 'right', color: 'rgba(255,255,255,.5)', fontSize: 10.5 }}>RATE</Text>
        </View>
        {tr.map((m, i) => (
          <View key={m.ym} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 13, borderBottomWidth: i === tr.length - 1 ? 0 : 0.5, borderBottomColor: 'rgba(255,255,255,.09)' }}>
            <Text numberOfLines={1} style={{ width: 46, color: m.ym === a ? T : W, fontSize: 13, fontWeight: m.ym === a ? '700' : '400' }}>{label(m.ym, false)}</Text>
            {[m.income, m.spent, m.savings].map((v, k) => <Fit key={k} t={m.has ? fmt(v, 8, true) : '-'} size={13} min={8} color={m.has ? W : 'rgba(255,255,255,.35)'} align="right" box={{ flex: 1, minWidth: 0 }} />)}
            <Text style={{ width: 44, textAlign: 'right', color: m.rate == null ? 'rgba(255,255,255,.35)' : W, fontSize: 13 }}>{m.rate == null ? '-' : m.rate + '%'}</Text>
          </View>
        ))}
        <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, paddingTop: 10, paddingBottom: 8 }}>Amounts in {cs().trim()}. Rate is the share of your income you saved. A dash means there are no records for that month.</Text>
      </Glass>
    );
  };

  const pc = fut ? FUT : T;
  const pillBig = fut ? 'ESTIMATE · END OF ' + label(cur, false).toUpperCase() : a === cur ? 'THIS MONTH' : label(a).toUpperCase();
  const pillSmall = fut ? '' : 'vs ' + label(b);

  return (
    <View style={{ flex: 1, backgroundColor: '#070b22' }}>
      <LinearGradient colors={['#070b22', '#0e1346', '#0b2347']} locations={[0, 0.55, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={300} color="rgba(124,156,255,.35)" style={{ right: -110, top: 60 }} />
      <Blob size={320} color="rgba(94,231,223,.22)" style={{ left: -130, bottom: 120 }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 16 + TOP }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Finance Rewind</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 6 }}>Your money, then and ahead</Text></View>
          </View>
          <View style={{ marginTop: 18 }}>{fut ? FutTop() : Strip()}</View>
          <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8, marginTop: 14 }}>
            <SlidePills tabs={['Past', 'Future']} index={fut ? 1 : 0} onChange={(i) => { setMode(i === 0 ? 'past' : 'future'); setTab(0); }} colors={['#7c9cff', '#b794ff']} fontSize={12.5} padX={4} tabW={64} padY={8} style={{ flexShrink: 0, alignSelf: 'stretch' }} />
            {fut ? <View style={{ flex: 1 }} /> : <Tg on={cmp} t={cmp ? 'Pick a month' : 'Compare'} g={['#ffc46b', '#ff9ab0']} tint="#3b3048" ink="#ffe2b8" onPress={() => { buzz(); setCmp(!cmp); }} />}
          </View>
          {cmp && !fut ? <Text style={{ color: 'rgba(255,226,184,.85)', fontSize: 11.5, marginTop: 8 }}>Tap a month above to compare it with {label(a)}.</Text> : null}
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: pc, opacity: 0.3 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: pc + '88', backgroundColor: pc + '22', maxWidth: '88%' }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: pc }} />
              <Text numberOfLines={1} style={{ color: pc, fontSize: 12.5, fontWeight: '800', letterSpacing: 1.2, flexShrink: 1 }}>{pillBig}{pillSmall ? <Text style={{ color: 'rgba(255,255,255,.8)', fontWeight: '600', letterSpacing: 0 }}>{'  ' + pillSmall}</Text> : null}</Text>
            </View>
            <View style={{ flex: 1, height: 1, backgroundColor: pc, opacity: 0.3 }} />
          </View>
          {a === cur && !fut ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, lineHeight: 16, marginBottom: 10 }}>This month is not over yet, so its numbers can still change. Tap Future for a guess of how it ends.</Text> : null}
          {Hud()}
          <View style={{ height: 14 }} />
          {!hasAny ? (
            <Glass radius={24} style={{ marginTop: 6, padding: 18 }}><Text style={{ color: W, fontSize: 15, fontWeight: '700' }}>Nothing saved for these months yet</Text><Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 13, lineHeight: 19, marginTop: 6 }}>Add income and spending in My Finance, then come back. You can also pick other months above.</Text></Glass>
          ) : <>
            <Holo w={hw} items={items} fmt={fmt} onFront={setFront} reduce={reduce} go={go} />
            <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, textAlign: 'center', marginTop: 6 }}>Drag to turn. Pick a part with the buttons below.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
              {parts.map((p, i) => {
                const on = i === front, c = COL[p.k];
                return <Pressable key={p.k} onPress={() => { if (on) return; buzz(); setGo({ i, k: go.k + 1 }); }} accessibilityLabel={'Show ' + p.t} style={{ paddingVertical: 8, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? c : 'rgba(255,255,255,.18)', backgroundColor: on ? c + '33' : 'rgba(255,255,255,.07)' }}><Text style={{ color: on ? W : 'rgba(255,255,255,.82)', fontSize: 12.5, fontWeight: '700' }}>{p.t}</Text></Pressable>;
              })}
            </View>
            <View style={{ marginTop: 18 }}><EqPills tabs={tabs} index={t2} onChange={setTab} colors={['#7c9cff', '#b794ff']} fontSize={width < 340 ? 10.5 : 12} /></View>
            {Lower()}
          </>}
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 16 }}>{fut ? 'A guess from what you saved so far and your past months. It is not advice.' : 'Only records you saved are shown. Subscriptions are counted for this month only, because past months are not kept.'}</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export default function Rewind() {
  const pro = usePro();
  if (!pro) return <RewindUnlock />;
  return <RewindMain />;
}
