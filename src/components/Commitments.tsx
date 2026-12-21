import React, { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState } from 'react-native';
import { LayoutAnimation, UIManager, Animated, Easing } from 'react-native';
try { if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true); } catch (e) { /* ignore */ }
/** Fades and eases the edit form in a moment after the box opens, so it appears smoothly. */
function EaseIn({ children }: { children: React.ReactNode }) {
  const v = React.useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 420, delay: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }}>{children}</Animated.View>;
}
// iPhone only, this card only: the edit form already opens and closes by itself (Collapse), and a page-wide slide at the same time made the two fight and stutter.
// The edit form is opened the same way as the Monthly Income one (the slide comes from useSlideState, once), and See all is a plain switch like Show all in the Spending Tracker. Android and web are unchanged.
const IOS = Platform.OS === 'ios';
const slide = () => { if (IOS) return; LayoutAnimation.configureNext({ duration: 520, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } }); };
import { AmountField } from './AmountField';
import { Collapse, CloseX, useSlideState } from './EditBox';
import { EqPills } from './TabSlide';
import { View, Platform } from 'react-native';
import { Pressable } from './Press';
import * as Haptics from '../lib/haptics';
import { Text } from './Txt';
import { LinearGradient } from 'expo-linear-gradient';
import { Glass } from './Glass';
import { Inp, W } from './Ui';
import { useStored } from '../lib/store';
import { useRouter } from 'expo-router';
import { SAV_EMPTY, SavData } from '../lib/savings';
import { ACC_EMPTY, AccData, groupOf } from '../lib/accounts';
import { DEBT_EMPTY, DebtData, Debt, remaining, monthsLeft, endOff, offLabel, dueDay, isActive, amountDue, yearsMonths, ymOf, syncDebtAlerts } from '../lib/debts';
import { cs, cu } from '../lib/region';

import { confirmDelete } from '../lib/dialog';
import { pn, tryForm } from '../lib/num';
import { Toggle } from './Toggle';
import { SheetFrame } from './ColUi';
import { numLoc } from '../lib/numLoc';
const WARM = ['#ffc46b', '#ff8fab'] as [string, string];
const money = (n: number) => n.toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ord = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const dim = 'rgba(255,255,255,.65)';
const Stat = ({ l, v, c }: { l: string; v: string; c?: string }) => (
  <View style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}>
    <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 10.5 }}>{l}</Text><Text style={{ color: c || W, fontSize: 14, fontWeight: '800', marginTop: 2 }}>{v}</Text>
  </View>
);
const Sw = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => <Toggle on={on} onPress={() => set(!on)} label={label} colors="#ffc46b" thumbOn="#2a1030" />;

// The edit / add form. It keeps what is typed in its own state, so typing and opening it never redraw the whole card (the list of commitments above).
type CommitVals = { n: string; bal: string; mo: string; day: string; fixed: boolean; gl: number; pf: number };
const NEW_VALS: CommitVals = { n: '', bal: '', mo: '', day: '', fixed: false, gl: 0, pf: 0 };
const BOXS = { marginTop: 12, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', padding: 14, gap: 8 } as const;
const BoxHead = ({ t, opt }: { t: string; opt?: boolean }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 }}>
    <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: '#ffc46b' }} />
    <Text style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 }}>{t}</Text>
    {opt ? <Text style={{ color: '#ffd593', fontSize: 12, fontWeight: '800' }}>Optional</Text> : null}
  </View>
);

function CommitForm({ init, edit, inline, bare, accs, onSave, onClose }: { init: CommitVals; edit: number; inline: boolean; bare?: boolean; accs: AccData['accs']; onSave: (v: CommitVals) => void; onClose: () => void }) {
  const [n, setN] = useState(init.n); const [bal, setBal] = useState(init.bal); const [mo, setMo] = useState(init.mo); const [day, setDay] = useState(init.day);
  const [fixed, setFixed] = useState(init.fixed); const [pf, setPf] = useState(init.pf); const gl = init.gl;
  const doSubmit = () => onSave({ n, bal, mo, day, fixed, gl, pf });
  const note = fixed ? 'For payments with no end date, like a phone bill, an investment or a subscription.' : 'For a loan or instalment that ends once the balance reaches zero.';
  const chips = accs.length ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {[{ id: 0, name: 'Not linked', c: '' }, ...accs.map((a) => ({ id: a.id, name: a.name, c: groupOf(a.g).c }))].map((o) => (
        <Pressable key={o.id} onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setPf(o.id); }} accessibilityLabel={o.name} style={({ pressed }) => ({ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: pf === o.id ? (o.c || '#ffc46b') : 'rgba(255,255,255,.2)', backgroundColor: pf === o.id ? (o.c || '#ffc46b') + '40' : 'rgba(255,255,255,.08)', transform: [{ scale: pressed ? 0.95 : 1 }] })}><Text style={{ color: W, fontSize: 12, fontWeight: '700' }}>{o.name}</Text></Pressable>
      ))}
    </View>
  ) : null;
  if (bare) {
    return (
      <View>
        <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18, marginTop: 14 }}>Change the name, amount or due day, then tap Save changes.</Text>
        <View style={BOXS}>
          <BoxHead t="Type" />
          <EqPills tabs={['Debt with a balance', 'Fixed monthly']} index={fixed ? 1 : 0} onChange={(i) => setFixed(i === 1)} colors={['#ffc46b', '#ff8fab']} fontSize={12.5} />
          <Text style={{ color: dim, fontSize: 12, lineHeight: 17 }}>{note}</Text>
        </View>
        <View style={BOXS}>
          <BoxHead t="Name and amount" />
          <Inp value={n} onChangeText={setN} placeholder="Name, for example Motor loan" />
          {!fixed ? <AmountField form="commit" value={bal} onChangeText={setBal} label="Balance left to pay" /> : null}
          <AmountField form="commit" value={mo} onChangeText={setMo} label="Monthly amount" />
        </View>
        <View style={BOXS}>
          <BoxHead t="Due day of the month" />
          <Inp form="commit" need="a due day" min={1} max={31} keyboardType="number-pad" value={day} onChangeText={setDay} placeholder="Due day (1 to 31)" onSubmitEditing={doSubmit} />
        </View>
        {chips ? (
          <View style={BOXS}>
            <BoxHead t="Pay from" opt />
            {chips}
            <Text style={{ color: dim, fontSize: 12, lineHeight: 17 }}>When you tick a month as paid, that amount comes off this account. Months you already ticked before are not counted.</Text>
          </View>
        ) : null}
        <Pressable onPress={doSubmit} style={{ marginTop: 16 }}><LinearGradient colors={WARM} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#2a1030', fontSize: 14, fontWeight: '800' }}>Save changes</Text></LinearGradient></Pressable>
      </View>
    );
  }
  return (
        <View style={{ marginTop: inline ? 0 : 12, gap: 8 }}>
          {bare ? null : <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
            <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{edit ? 'Edit' : fixed ? 'New commitment' : 'New debt'}</Text>
            <CloseX onPress={onClose} />
          </View>}
          <EqPills tabs={['Debt with a balance', 'Fixed monthly']} index={fixed ? 1 : 0} onChange={(i) => setFixed(i === 1)} colors={['#ffc46b', '#ff8fab']} fontSize={12.5} />
          <Text style={{ color: dim, fontSize: 11.5 }}>{fixed ? 'For payments with no end date, like a phone bill, an investment or a subscription.' : 'For a loan or instalment that ends once the balance reaches zero.'}</Text>
          {!edit ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {([['Motor loan', false], ['Instalment', false], ['Investment', true], ['Phone bill', true], ['Savings', true]] as [string, boolean][]).map(([t, f]) => (
                <Pressable key={t} onPress={() => { setN(t); setFixed(f); }} style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '700' }}>{t}</Text></Pressable>
              ))}
            </View>
          ) : null}
          <Inp value={n} onChangeText={setN} placeholder="Name, for example Motor loan" />
          {!fixed ? <AmountField form="commit" value={bal} onChangeText={setBal} label="Balance left to pay" /> : null}
          <AmountField form="commit" value={mo} onChangeText={setMo} label="Monthly amount" />
          <Text style={{ color: dim, fontSize: 11.5, fontWeight: '800', letterSpacing: 1, marginTop: 4 }}>DUE DAY OF THE MONTH</Text>
          <Inp form="commit" need="a due day" min={1} max={31} keyboardType="number-pad" value={day} onChangeText={setDay} placeholder="Due day (1 to 31)" onSubmitEditing={doSubmit} />
          {accs.length ? (
            <View>
              <Text style={{ color: dim, fontSize: 11.5, fontWeight: '800', letterSpacing: 1, marginBottom: 6 }}>PAY FROM (OPTIONAL)</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[{ id: 0, name: 'Not linked', c: '' }, ...accs.map((a) => ({ id: a.id, name: a.name, c: groupOf(a.g).c }))].map((o) => (
                  <Pressable key={o.id} onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setPf(o.id); }} accessibilityLabel={o.name} style={({ pressed }) => ({ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: pf === o.id ? (o.c || '#ffc46b') : 'rgba(255,255,255,.2)', backgroundColor: pf === o.id ? (o.c || '#ffc46b') + '40' : 'rgba(255,255,255,.08)', transform: [{ scale: pressed ? 0.95 : 1 }] })}><Text style={{ color: W, fontSize: 11.5, fontWeight: '700' }}>{o.name}</Text></Pressable>
                ))}
              </View>
              <Text style={{ color: dim, fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>When you tick a month as paid, that amount comes off this account. Months you already ticked before are not counted.</Text>
            </View>
          ) : null}
          <Pressable onPress={doSubmit}><LinearGradient colors={WARM} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#2a1030', fontSize: 13, fontWeight: '800' }}>{edit ? 'Save changes' : fixed ? 'Add commitment' : 'Add debt'}</Text></LinearGradient></Pressable>
        </View>
  );
}

export function Commitments({ income }: { income: number }) {
  const router = useRouter(); const [asked, setAsked] = useStored<number[]>('ml_commit_asset', []);
  const [d, setD] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const [sav] = useStored<SavData>('ml_savings', SAV_EMPTY); const [accD] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const [adding, setAdding] = useState(false); const [edit, setEdit] = useSlideState(0); const [allOpen, setAllOpen] = useState(false);
  const [init, setInit] = useState<CommitVals>(NEW_VALS);
  // The order is kept in its own small record. The bills themselves are never changed by sorting.
  const [co, setOrd] = useStored<{ mode: string; ids: number[] }>('ml_commit_order', { mode: 'my', ids: [] });
  const [arrange, setArrange] = useState(false); const [sortMenu, setSortMenu] = useState(false);
  const [msg, setMsg] = useState(''); const [fb, setFb] = useState(''); const [fe, setFe] = useState(false);
  const now = new Date(); const ym = ymOf(now); const today = now.getDate();
  const lastD = new Date(now.getFullYear(), now.getMonth() - 1, 1); const lastYm = ymOf(lastD); const LM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][lastD.getMonth()];
  const list = d.debts || [];
  const act = list.filter((x) => isActive(x, ym));
  const done = list.filter((x) => !isActive(x, ym));
  const mode = arrange ? 'my' : (co && co.mode) || 'my';
  const myIds = (co && Array.isArray(co.ids) ? co.ids : []);
  const myRank = (x: Debt) => { const i = myIds.indexOf(x.id); return i < 0 ? 100000 + act.indexOf(x) : i; };
  const shown = act.slice().sort((a, b) => {
    if (mode === 'due') return dueDay(a, now.getFullYear(), now.getMonth()) - dueDay(b, now.getFullYear(), now.getMonth()) || myRank(a) - myRank(b);
    if (mode === 'amount') return amountDue(b, ym) - amountDue(a, ym) || myRank(a) - myRank(b);
    if (mode === 'unpaid') return (((a.paid || {})[ym] > 0 ? 1 : 0) - ((b.paid || {})[ym] > 0 ? 1 : 0)) || myRank(a) - myRank(b);
    return myRank(a) - myRank(b);
  });
  const SORTS: [string, string][] = [['my', 'My order'], ['due', 'Due date'], ['amount', 'Biggest amount first'], ['unpaid', 'Unpaid first']];
  const sortName = (SORTS.find((x) => x[0] === mode) || SORTS[0])[1];
  const move = (id: number, dir: number) => {
    const ids = shown.map((x) => x.id); const i = ids.indexOf(id); const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    const t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    setOrd({ mode: 'my', ids });
  };
  const debtsOnly = list.filter((x) => !x.fixed);
  const food = 0;
  const commit = act.reduce((a, x) => a + amountDue(x, ym), 0);
  const paid = act.reduce((a, x) => a + ((x.paid || {})[ym] || 0), 0);
  const toPay = commit - paid;
  const totalLeft = debtsOnly.reduce((a, x) => a + remaining(x), 0);
  const worst = debtsOnly.filter((x) => remaining(x) > 0).reduce((a, x) => Math.max(a, monthsLeft(x)), 0);
  const allPaidNow = act.length > 0 && act.every((x) => (x.paid || {})[ym] > 0 || (!x.fixed && remaining(x) <= 0));
  const after = income - commit - food;
  const free = income - commit - food;
  const save = (nd: DebtData) => setD(nd);
  const reset = () => { slide(); setAdding(false); setEdit(0); setInit(NEW_VALS); };
  // iPhone: editing opens a page that fades in and rises, and fades out the same way, exactly like the Add spending form in My Finance.
  // The form stays mounted until the page has gone, so closing never leaves a frozen screen.
  const [sheetOpen, setSheetOpen] = useState(false);
  const tm = useRef<any>(null);
  const closeEdit = () => { setSheetOpen(false); if (tm.current) clearTimeout(tm.current); tm.current = setTimeout(reset, 520); };
  const doneEdit = () => (IOS && edit > 0 ? closeEdit() : reset());
  const startEdit = (x: Debt) => { slide(); setInit({ n: x.name, bal: x.fixed ? '' : String(remaining(x) + (x.paid[ym] || 0)), mo: String(x.monthly), day: String(x.due), fixed: !!x.fixed, gl: x.goal || 0, pf: x.acc && accD.accs.some((a) => a.id === x.acc) ? x.acc : 0 }); setEdit(x.id); setAdding(true); if (IOS) { if (tm.current) clearTimeout(tm.current); setSheetOpen(true); } };
  const submit = (v: CommitVals) => {
    const { n, bal, mo, day, fixed, gl, pf } = v; const b = pn(bal), m = pn(mo), dd = Math.round(pn(day));
    if (!n.trim() || (!fixed && !(b > 0)) || !(m > 0) || !(dd >= 1 && dd <= 31)) { tryForm('commit'); setMsg(fixed ? 'Fill in the name, the monthly amount and a due day from 1 to 31.' : 'Fill in the name, balance, monthly payment and a due day from 1 to 31.'); return; }
    setMsg('');
    if (edit) {
      save({ ...d, debts: list.map((x) => (x.id === edit ? { ...x, name: n.trim(), monthly: m, due: dd, fixed, goal: gl || undefined, acc: pf || undefined, accSince: pf ? (x.acc === pf && x.accSince ? x.accSince : ym) : undefined, bal: fixed ? 0 : b + Object.keys(x.paid).filter((k) => k !== ym).reduce((a, k) => a + x.paid[k], 0) } : x)) });
    } else {
      save({ ...d, nextId: d.nextId + 1, debts: [...list, { id: d.nextId, name: n.trim(), monthly: m, due: dd, since: ym, paid: {}, remind: true, fixed, goal: gl || undefined, acc: pf || undefined, accSince: pf ? ym : undefined, bal: fixed ? 0 : b }] });
    }
    doneEdit();
  };
  const missed = (x: Debt) => x.since <= lastYm && !((x.paid || {})[lastYm] > 0) && (x.fixed || remaining(x) > 0);
  const tickLast = (x: Debt) => save({ ...d, debts: list.map((y) => (y.id === x.id ? { ...y, paid: { ...(y.paid || {}), [lastYm]: y.fixed ? y.monthly : Math.min(y.monthly, remaining(y)) } } : y)) });
  const tick = (x: Debt) => {
    const paidNow = (x.paid || {})[ym] > 0; const p = { ...(x.paid || {}) };
    if (paidNow) delete p[ym]; else p[ym] = x.fixed ? x.monthly : Math.min(x.monthly, remaining(x));
    save({ ...d, debts: list.map((y) => (y.id === x.id ? { ...y, paid: p } : y)) });
  };
  const setNotify = async (v: boolean) => { const nd = { ...d, notify: v }; save(nd); if (v) { const ok = await syncDebtAlerts(nd); setMsg(ok ? '' : 'Notifications are blocked. Allow them in your phone settings to get reminders.'); } };
  // Android 12+: without "Alarms & reminders" allowed, due date reminders can arrive late. Checked again when you come back from the phone settings.
  const [exact, setExact] = useState<boolean | null>(null); const [exMsg, setExMsg] = useState('');
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const check = () => { Notifications.getExactAlarmPermissionsAsync().then((r: any) => setExact(!!r.granted)).catch(() => setExact(null)); };
    check(); const sub = AppState.addEventListener('change', (st) => { if (st === 'active') check(); });
    return () => sub.remove();
  }, []);
  const askExact = async () => {
    try { const r: any = await Notifications.requestExactAlarmPermissionsAsync(); setExact(!!r.granted); setExMsg(''); if (r.granted) syncDebtAlerts(d); else setExMsg('Not allowed yet. Turn on Alarms & reminders for My Life 1.0 in your phone settings.'); }
    catch (e) { setExMsg('Could not open the setting. Open phone Settings, Apps, My Life 1.0, Alarms & reminders.'); }
  };

  const rowsShown = arrange || allOpen ? shown : shown.slice(0, 5);
  // iPhone: editing opens the form as a page that slides up from the bottom, so the list behind it never moves (no title jumping, no lag). Android and web keep the form inside the list.
  const sheetEdit = IOS && adding && edit > 0;
  const inlineEdit = !IOS && adding && edit > 0 && rowsShown.some((x) => x.id === edit);
  const formEl = adding ? <CommitForm key={edit || 'new'} init={init} edit={edit} inline={inlineEdit || sheetEdit} bare={sheetEdit} accs={accD.accs} onSave={submit} onClose={sheetEdit ? closeEdit : reset} /> : null;
  return (
    <Glass radius={26} style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
      <LinearGradient colors={['rgba(255,143,171,.3)', 'rgba(255,196,107,.16)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#ffd593', fontSize: 11, fontWeight: '700', letterSpacing: 1.4 }}>MONTHLY COMMITMENTS</Text>
          <Text style={{ color: W, fontSize: 24, fontWeight: '800', marginTop: 3 }}>{cs()}{money(commit + food)}</Text>
        </View>
        <Pressable onPress={() => { if (adding) reset(); else setAdding(true); }}><LinearGradient colors={WARM} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 }}><Text style={{ color: '#2a1030', fontSize: 12, fontWeight: '800' }}>{adding ? 'Close' : '+ Add'}</Text></LinearGradient></Pressable>
      </View>

      {list.length > 0 ? (
        <>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Stat l="Bills paid" v={cs() + money(paid)} c="#7df0c6" />
            <Stat l="Bills left to pay" v={cs() + money(toPay)} c={toPay > 0 ? '#ffd593' : '#7df0c6'} />
          </View>
          <View style={{ height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden', marginTop: 10 }}>
            <View style={{ width: (commit > 0 ? Math.round((paid / commit) * 100) : 0) + '%', height: '100%', borderRadius: 4, backgroundColor: '#7df0c6' }} />
          </View>
          {allPaidNow ? <Text style={{ color: '#7df0c6', fontSize: 12, fontWeight: '700', marginTop: 8 }}>All commitments settled for this month.</Text> : null}
          {income > 0 ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{after >= 0 ? 'Income left after commitments: ' + cs() + money(after) : 'Commitments are ' + cs() + money(-after) + ' more than this month\'s income.'}</Text> : null}
          {debtsOnly.length > 0 ? <View style={{ marginTop: 10, borderRadius: 16, padding: 12, backgroundColor: 'rgba(0,0,0,.22)' }}>
            <Text style={{ color: dim, fontSize: 11 }}>Total debt remaining</Text>
            <Text style={{ color: W, fontSize: 20, fontWeight: '800', marginTop: 1 }}>{cs()}{money(totalLeft)}</Text>
            <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700', marginTop: 3 }}>{worst > 0 ? 'Debt-free in ' + yearsMonths(worst) + ' (' + offLabel(debtsOnly.filter((x) => remaining(x) > 0).reduce((m, x) => Math.max(m, endOff(x)), 0)) + ')' : 'You are debt-free. Well done.'}</Text>
          </View> : null}
        </>
      ) : !adding ? (
        <Text style={{ color: dim, fontSize: 12, lineHeight: 18, marginTop: 8 }}>Add the bills and instalments you pay every month, such as a motor loan, a phone bill or an investment. Tick each one when paid, and see when your debts will be cleared.</Text>
      ) : null}

      {!inlineEdit && !sheetEdit ? formEl : null}
      {IOS ? <SheetFrame noNote finance smooth open={sheetOpen} title="Edit commitment" sub="Change the name, amount or due day" onClose={closeEdit}><View>{sheetEdit ? formEl : null}</View></SheetFrame> : null}
      {msg ? <Text style={{ color: '#ffb3a0', fontSize: 12, marginTop: 8 }}>{msg}</Text> : null}

      {act.length > 1 ? (
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            {!arrange ? <Pressable accessibilityLabel="Sort by" onPress={() => setSortMenu(!sortMenu)} style={{ paddingVertical: 7, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.3)', backgroundColor: sortMenu ? 'rgba(124,156,255,.4)' : 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{'Sort by: ' + sortName + (sortMenu ? ' ▴' : ' ▾')}</Text></Pressable> : <Text style={{ flex: 1, color: dim, fontSize: 12 }}>Tap ▲ ▼ to move a bill. Your order is saved.</Text>}
            <Pressable accessibilityLabel={arrange ? 'Done' : 'Arrange'} onPress={() => { setArrange(!arrange); setSortMenu(false); if (!arrange && (!co || co.mode !== 'my')) setOrd({ mode: 'my', ids: shown.map((x) => x.id) }); }} style={{ paddingVertical: 7, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: arrange ? 'transparent' : 'rgba(255,255,255,.3)', backgroundColor: arrange ? '#7c9cff' : 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{arrange ? 'Done' : 'Arrange'}</Text></Pressable>
          </View>
          {sortMenu && !arrange ? (
            <View style={{ marginTop: 8, borderRadius: 16, padding: 6, backgroundColor: 'rgba(14,18,50,.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
              {SORTS.map(([k, t]) => (
                <Pressable key={k} onPress={() => { setOrd({ mode: k, ids: myIds }); setSortMenu(false); }} style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', backgroundColor: mode === k ? 'rgba(124,156,255,.28)' : 'transparent' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '600' }}>{t}</Text>{mode === k ? <Text style={{ color: W }}>✓</Text> : null}</Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {act.length > 0 ? (
        <View style={{ marginTop: 10 }}>
          {rowsShown.map((x, i) => {
            const pd = (x.paid || {})[ym] > 0; const dday = dueDay(x, now.getFullYear(), now.getMonth()); const late = !pd && today > dday; const diff = dday - today;
            const status = pd ? 'Paid this month' : late ? 'Overdue by ' + (today - dday) + (today - dday === 1 ? ' day' : ' days') : diff === 0 ? 'Due today' : diff === 1 ? 'Due tomorrow' : 'Due on the ' + ord(dday);
            return (
              <View key={x.id} style={inlineEdit && edit === x.id ? { marginVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,196,107,.65)', backgroundColor: 'rgba(255,255,255,.07)', paddingHorizontal: 12 } : { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
              <View style={{ paddingVertical: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <Pressable accessibilityLabel={pd ? 'Mark as unpaid' : 'Mark as paid'} onPress={() => tick(x)} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: pd ? '#34d399' : 'rgba(255,255,255,.4)', backgroundColor: pd ? '#34d399' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {pd ? <Text style={{ color: '#062b1c', fontSize: 16, fontWeight: '900', marginTop: -1 }}>✓</Text> : null}
                </Pressable>
                <Text style={{ flex: 1, color: W, fontSize: 15, fontWeight: '800', textDecorationLine: pd ? 'line-through' : 'none', opacity: pd ? 0.7 : 1 }} numberOfLines={1}>{x.name}{x.goal && sav.goals.find((g) => g.id === x.goal) ? '  → ' + (sav.goals.find((g) => g.id === x.goal) as any).name : ''}</Text>
                {arrange ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable accessibilityLabel="Move up" disabled={i === 0} onPress={() => move(x.id, -1)} style={{ width: 40, height: 32, borderRadius: 10, backgroundColor: 'rgba(124,156,255,.4)', alignItems: 'center', justifyContent: 'center', opacity: i === 0 ? 0.3 : 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '900' }}>▲</Text></Pressable>
                    <Pressable accessibilityLabel="Move down" disabled={i === shown.length - 1} onPress={() => move(x.id, 1)} style={{ width: 40, height: 32, borderRadius: 10, backgroundColor: 'rgba(124,156,255,.4)', alignItems: 'center', justifyContent: 'center', opacity: i === shown.length - 1 ? 0.3 : 1 }}><Text style={{ color: W, fontSize: 14, fontWeight: '900' }}>▼</Text></Pressable>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 6, display: arrange ? 'none' : 'flex' }}>
                    <Pressable accessibilityLabel="Reminder" onPress={() => save({ ...d, debts: list.map((y) => (y.id === x.id ? { ...y, remind: !y.remind } : y)) })} style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: x.remind ? 'rgba(255,196,107,.28)' : 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 14, opacity: x.remind ? 1 : 0.4 }}>🔔</Text></Pressable>
                    <Pressable accessibilityLabel={edit === x.id ? 'Close edit' : 'Edit'} onPress={() => (edit === x.id ? reset() : startEdit(x))} style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: edit === x.id ? 'rgba(255,196,107,.3)' : 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffd593', fontSize: 14 }}>✎</Text></Pressable>
                    <Pressable accessibilityLabel="Delete" onPress={() => confirmDelete('this payment', () => save({ ...d, debts: list.filter((y) => y.id !== x.id) }))} style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ff9aa9', fontSize: 13 }}>✕</Text></Pressable>
                </View>
                </View>
                <View style={{ marginLeft: 41, marginTop: 6, gap: 2 }}>
                  <Text style={{ color: late ? '#ffb3a0' : pd ? '#7df0c6' : '#ffd593', fontSize: 12.5, fontWeight: '700' }}>{status}</Text>
                  <Text style={{ color: W, fontSize: 12.5 }}>{cs() + money(amountDue(x, ym)) + ' a month'}</Text>
                  <Text style={{ color: dim, fontSize: 12 }}>{x.fixed ? 'Fixed monthly, no end date' : cs() + money(remaining(x)) + ' left' + (remaining(x) > 0 ? ' · ' + yearsMonths(monthsLeft(x)) : ' · cleared')}</Text>
                </View>
              </View>
              {missed(x) ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -2, marginBottom: 10, marginLeft: 41, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 12, backgroundColor: 'rgba(255,196,107,.14)' }}>
                  <Text style={{ flex: 1, color: '#ffd593', fontSize: 11.5 }}>{LM + ' was not ticked'}</Text>
                  <Pressable hitSlop={8} onPress={() => tickLast(x)}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Mark paid</Text></Pressable>
                </View>
              ) : null}
              <Collapse open={inlineEdit && edit === x.id}><View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.16)', paddingTop: 14, paddingBottom: 14 }}>{inlineEdit && edit === x.id ? formEl : null}</View></Collapse>
              </View>
            );
          })}
          {!arrange && shown.length > 5 ? (
            <Pressable accessibilityLabel={allOpen ? 'Show fewer' : 'See all'} onPress={() => { if (IOS) { setAllOpen(!allOpen); return; } if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); LayoutAnimation.configureNext({ duration: 420, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' } }); setAllOpen(!allOpen); }} style={({ pressed }) => ({ marginTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)', paddingTop: 12, alignItems: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <View style={{ paddingVertical: 9, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', backgroundColor: 'rgba(255,255,255,.1)' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{allOpen ? 'Show fewer' : 'See all ' + shown.length}</Text></View>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {done.filter((x) => !x.fixed && x.bal > 0 && !(asked || []).includes(x.id)).slice(0, 1).map((x) => {
        const vk = /motor|motosikal|bike|\bmotor/i.test(x.name) ? 'Motorcycle' : /lori|lorry|truck/i.test(x.name) ? 'Lorry' : /\bvan\b/i.test(x.name) ? 'Van' : /kereta|\bcar\b|vehicle|kenderaan/i.test(x.name) ? 'Car' : '';
        return (
          <Glass key={'asset' + x.id} radius={20} style={{ marginTop: 10, padding: 14 }}>
            <LinearGradient colors={['rgba(142,168,255,.3)', 'rgba(183,148,255,.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{x.name + ' is paid off'}</Text>
            <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>Add it to Your things? The form opens already filled in. You check it, then tap Save. It then counts in Physical assets in My Accounts.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <Pressable onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setAsked([...(asked || []), x.id]); router.push({ pathname: '/collection-items', params: { c: vk ? 'vehicle' : 'lifestyle', n: x.name, p: String(x.bal), d: x.since + '-01', k: vk || 'Other' } } as any); }} accessibilityLabel={'Add ' + x.name + ' to Your things'} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#10153a', fontSize: 14, fontWeight: '800' }}>Add</Text></LinearGradient>
              </Pressable>
              <Pressable onPress={() => setAsked([...(asked || []), x.id])} accessibilityLabel={'Not now for ' + x.name} style={({ pressed }) => ({ flex: 1, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', transform: [{ scale: pressed ? 0.97 : 1 }] })}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Not now</Text></Pressable>
            </View>
          </Glass>
        );
      })}
      {done.length > 0 ? (
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6 }}>{done.length + (done.length === 1 ? ' debt' : ' debts') + ' cleared: ' + done.map((x) => x.name).join(', ')}</Text>
      ) : null}

      {income > 0 && (commit > 0 || food > 0) ? (
        <View style={{ marginTop: 12, borderRadius: 16, padding: 12, backgroundColor: 'rgba(0,0,0,.22)' }}>
          <Text style={{ color: '#ffd593', fontSize: 11, fontWeight: '700', letterSpacing: 1.2 }}>THIS MONTH'S PLAN</Text>
          {[['Income', income, 1] as [string, number, number]].concat(act.map((x) => [x.name, amountDue(x, ym), -1] as [string, number, number])).map(([l, v, sg]) => (
            (v as number) > 0 ? <View key={(l as string) + sg} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Text style={{ color: dim, fontSize: 12.5 }}>{l as string}</Text><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{(sg as number) < 0 ? '- ' : ''}{cs()}{money(v as number)}</Text></View> : null
          ))}
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 8 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{free >= 0 ? 'After commitments' : 'Short by'}</Text><Text style={{ color: free >= 0 ? '#7df0c6' : '#ffb3a0', fontSize: 14, fontWeight: '800' }}>{cs()}{money(Math.abs(free))}</Text></View>
          <Text style={{ color: dim, fontSize: 11, marginTop: 6 }}>Before your daily spending. See Money Left at the top for what is left after spending too.</Text>
        </View>
      ) : null}

      {list.length > 0 ? (
        <View style={{ marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>Due date reminders</Text>
              <Text style={{ color: dim, fontSize: 11.5, marginTop: 1 }}>A notification at 9 am before each payment is due.</Text>
            </View>
            <Sw on={d.notify} set={setNotify} label="Reminders" />
          </View>
          {d.notify ? (
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
              {[[0, 'On the day'], [1, '1 day before'], [3, '3 days before']].map(([v, t]) => (
                <Pressable key={String(v)} onPress={() => save({ ...d, ahead: v as number })} style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: d.ahead === v ? 'transparent' : 'rgba(255,255,255,.2)', backgroundColor: d.ahead === v ? '#ffc46b' : 'rgba(255,255,255,.08)' }}>
                  <Text style={{ color: d.ahead === v ? '#2a1030' : W, fontSize: 12, fontWeight: '700' }}>{t}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {d.notify && exact === false ? (
            <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,196,107,.45)', backgroundColor: 'rgba(255,196,107,.1)' }}>
              <Text style={{ flex: 1, color: 'rgba(255,255,255,.85)', fontSize: 11.5, lineHeight: 16 }}>Reminders may come late. Allow exact timing so they arrive right at 9 am.</Text>
              <Pressable onPress={askExact} accessibilityLabel="Allow exact timing"><View style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#ffc46b' }}><Text style={{ color: '#2a1030', fontSize: 12, fontWeight: '800' }}>Allow</Text></View></Pressable>
            </View>
          ) : null}
          {d.notify && exact === false && exMsg ? <Text style={{ color: '#ffb3a0', fontSize: 12, lineHeight: 17, marginTop: 6 }}>{exMsg}</Text> : null}
        </View>
      ) : null}
    </Glass>
  );
}
