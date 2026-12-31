import React, { useState } from 'react';
import { photoSyncOn } from '../lib/sync';
import { View, Platform, Image, Animated } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { Pressable } from '../components/Press';
import * as Haptics from '../lib/haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../components/Txt';
import { Inp, DateField, todayStr, W } from '../components/Ui';
import { AmountField } from '../components/AmountField';
import { EqPills } from '../components/TabSlide';
import { SheetFrame, Lab, Sections, BigBtn, chip, dim } from '../components/ColUi';
import { ScrollView } from 'react-native';
import { SafeAreaView } from '../components/SafeArea';
import { useRouter } from 'expo-router';
import { Glass } from '../components/Glass';
import { Blob } from '../components/Bg';
import { FinArt } from '../components/FinArt';
import { TOP } from '../lib/layout';
import { useStored } from '../lib/store';
import { EMPTY_COL, thingsValue, rm as rmC, type ColStore } from '../lib/collection';
import { confirmDelete } from '../lib/dialog';
import { pn, tryForm } from '../lib/num';
import { cs, useRegion } from '../lib/region';
import { FreeAfterBills } from '../components/FreeAfterBills';
import { freeAfterBills } from '../lib/freeAfter';
import { Fit } from '../components/rewind/Fit';
import { useSubsG } from '../lib/subs';
import { TransferDone, type TransferInfo } from '../components/TransferDone';
import { takePhoto } from '../lib/photo';
import { DEBT_EMPTY, DebtData, type Debt, remaining, monthsLeft, yearsMonths, payoffLabel, ymOf, dueDay, isActive, amountDue } from '../lib/debts';
import { ACC_EMPTY, type AccDebt, type Feeds, incomeFeed, commitTotal, GROUPS, groupOf, isLiab, refOf, balanceOf, keepOf, warnOf, reservedTotal, linesOf, totals, type Acc, type AccData, type AccGroup, type AccSpend, type Move } from '../lib/accounts';
import { numLoc } from '../lib/numLoc';

const money = (n: number) => n.toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ' ' + m[1] : ''; };
const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
// Plus, minus and equals signs drawn as lines, so they sit exactly in the middle of their circle.
const SignIc = ({ k, c }: { k: string; c: string }) => (<Svg width={12} height={12} viewBox="0 0 12 12" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round">{k === '+' ? <Path d="M6 1.5v9M1.5 6h9" /> : k === '=' ? <Path d="M2 4h8M2 8h8" /> : <Path d="M2 6h8" />}</Svg>);
type NwSnap = { n: number; m: number; t: number; o: number; g?: number }; // g: what the things were worth, kept even while they are left out of the total
const gOf = (v: NwSnap) => (v.g != null ? v.g : v.t);
// Net worth of a saved month, worked out the way the person counts now, so every month is compared the same way. The oldest months only have one number, so they cannot be shown without things (null).
const nwOf = (v: NwSnap | number, things: boolean): number | null => (typeof v === 'number' ? (things ? v : null) : Math.round((v.m + (things ? gOf(v) : 0) - v.o) * 100) / 100);
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BLUE = '#7c9cff', PINK = '#ff8fab';

/** A button that shrinks a little and vibrates when pressed. */
const Tap = ({ onPress, children, style, label }: { onPress: () => void; children: React.ReactNode; style?: any; label?: string }) => (
  <Pressable onPress={() => { buzz(); onPress(); }} accessibilityLabel={label} style={({ pressed }) => [style, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}>{children}</Pressable>
);
const Act = ({ t, onPress, c, basis }: { t: string; onPress: () => void; c?: string; basis?: string }) => (
  <Tap onPress={onPress} label={t} style={{ flexGrow: 1, flexBasis: (basis || '46%') as any, paddingVertical: 11, borderRadius: 14, alignItems: 'center', backgroundColor: c ? c + '30' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: c || 'rgba(255,255,255,.2)' }}>
    <Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{t}</Text>
  </Tap>
);
const Err = ({ t }: { t: string }) => <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 6 }}>{t}</Text>;

type Spends = AccSpend[];
type Ctx = { data: AccData; setData: (v: AccData) => void; spends: Spends; feeds: Feeds };
type MoveMode = { mode: 'transfer' | 'deposit' | 'adjust'; acc?: number };

// ---------- Add or edit an account ----------
// The round fold button at the end of a group header: a soft glass circle with a chevron that turns smoothly.
function FoldBtn({ shut, c }: { shut: boolean; c: string }) {
  const r = React.useRef(new Animated.Value(shut ? 1 : 0)).current;
  React.useEffect(() => { Animated.spring(r, { toValue: shut ? 1 : 0, friction: 7, tension: 120, useNativeDriver: true }).start(); }, [shut]);
  return (
    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1, borderColor: c + '66', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ rotate: r.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }] }}>
        <Svg width={16} height={16} viewBox="0 0 16 16"><Path d="M3.5 6l4.5 4.5L12.5 6" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </Animated.View>
    </View>
  );
}

// The little picture of an account: your own image if you chose one, otherwise the first letter in the colour of its type.
function AccTile({ a, size = 32 }: { a: { name: string; g: AccGroup; photo?: string }; size?: number }) {
  const c = groupOf(a.g).c; const [bad, setBad] = useState(false);
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: c + '26', borderWidth: 1, borderColor: c + '88', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    {a.photo && !bad ? <Image source={{ uri: a.photo }} onError={() => setBad(true)} style={{ width: size, height: size }} resizeMode="cover" /> : <Text style={{ color: c, fontSize: size * 0.42, fontWeight: '800' }}>{(a.name.trim()[0] || '?').toUpperCase()}</Text>}
  </View>;
}

function AccountForm({ ctx, edit, onClose }: { ctx: Ctx; edit?: Acc; onClose: () => void }) {
  const { data, setData } = ctx;
  const [name, setName] = useState(edit ? edit.name : ''); const [g, setG] = useState<AccGroup>(edit ? edit.g : 'bank');
  const [photo, setPhoto] = useState(edit && edit.photo ? edit.photo : ''); const [pmsg, setPmsg] = useState('');
  const [keep, setKeep] = useState(edit && edit.keep ? String(edit.keep) : ''); const [warn, setWarn] = useState(edit && edit.warn ? String(edit.warn) : ''); const [start, setStart] = useState(edit ? String(edit.start || '') : ''); const [since, setSince] = useState(edit ? edit.since : todayStr()); const [tried, setTried] = useState(false);
  const liab = groupOf(g).liab; const n = start.trim() === '' ? 0 : pn(start);
  const save = () => {
    setTried(true); if (!name.trim()) return; if (start.trim() !== '' && !(n >= 0)) { tryForm('acc'); return; }
    const kp = liab || keep.trim() === '' ? 0 : pn(keep); if (!liab && keep.trim() !== '' && !(kp >= 0)) { tryForm('acc'); return; }
    const wn = liab || warn.trim() === '' ? 0 : pn(warn); if (!liab && warn.trim() !== '' && !(wn >= 0)) { tryForm('acc'); return; } if (wn > 0 && wn <= kp) return;
    if (edit) setData({ ...data, accs: data.accs.map((a) => a.id === edit.id ? { ...a, name: name.trim(), g, start: n, since, photo: photo || undefined, keep: kp > 0 ? kp : undefined, warn: wn > 0 ? wn : undefined } : a) });
    else setData({ ...data, accs: [...data.accs, { id: data.nextId, name: name.trim(), g, start: n, since, photo: photo || undefined, ...(kp > 0 ? { keep: kp } : {}), ...(wn > 0 ? { warn: wn } : {}) }], nextId: data.nextId + 1 });
    onClose();
  };
  return (
    <SheetFrame noNote finance title={edit ? 'Edit account' : 'Add account'} sub="Where your money is kept, or what you owe" onClose={onClose}>
      <Sections>
        <Lab t="TYPE" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GROUPS.filter((x) => x.k !== 'loan' || (edit && edit.g === 'loan')).map((x) => (<Pressable key={x.k} onPress={() => { buzz(); setG(x.k); }} accessibilityLabel={x.t}><View style={chip(g === x.k, x.c)}><Text style={{ color: W, fontSize: 13, fontWeight: g === x.k ? '800' : '600' }}>{x.t}</Text></View></Pressable>))}
        </View>
        <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{groupOf(g).hint}</Text>
        <Lab t="NAME" />
        <Inp value={name} onChangeText={setName} placeholder="e.g. Main bank, Wallet app, Card 1" maxLength={30} />
        {tried && !name.trim() ? <Err t="Please enter a name." /> : null}
        <Lab t="LOGO (OPTIONAL)" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <AccTile a={{ name, g, photo }} size={54} />
          <View style={{ flex: 1, gap: 8 }}>
            <Pressable onPress={async () => { setPmsg(''); try { const u = await takePhoto(false, { square: true }); if (u) setPhoto(u); } catch (e) { setPmsg('Could not open the photo. Please try again.'); } }} accessibilityLabel="Choose a logo from your gallery" style={{ height: 38, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{photo ? 'Change logo' : 'Choose from gallery'}</Text></Pressable>
            {photo ? <Pressable onPress={() => setPhoto('')} accessibilityLabel="Use the first letter instead"><Text style={{ color: dim, fontSize: 12.5, textAlign: 'center' }}>Use the first letter instead</Text></Pressable> : null}
          </View>
        </View>
        {pmsg ? <Err t={pmsg} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 6, lineHeight: 16 }}>Pick a picture and cut out the square you want, then tap CROP at the top right to finish (that button is your phone's own editor). {photoSyncOn() ? "The logo is saved to your account too." : "The logo stays on this phone only and is not saved to your account. The rest of the account is."}</Text>
        <Lab t={liab ? 'HOW MUCH YOU OWE' : 'HOW MUCH IS IN IT'} />
        <AmountField form="acc" zeroOk value={start} onChangeText={setStart} label={liab ? 'Amount owed (0 if none)' : 'Balance (0 if empty)'} />
        <Lab t="AS OF" />
        <DateField value={since} onChange={setSince} />
        {!liab ? (<>
          <Lab t="WARN ME WHEN LESS THAN (OPTIONAL)" />
          <AmountField form="acc" zeroOk value={warn} onChangeText={setWarn} label="Warn me when this is left after its bills (leave empty for no warning)" />
          {tried && warn.trim() !== '' && pn(warn) > 0 && pn(warn) <= (keep.trim() === '' ? 0 : pn(keep)) ? <Err t="Please enter an amount bigger than the minimum to keep." /> : null}
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Optional. In Free after payments, this account turns yellow ("Getting tight") when the money left in it after its bills would be below this amount. Leave it empty and no yellow warning shows. The red warning still shows if it falls below the minimum to keep.</Text>
          <Lab t="MINIMUM TO KEEP (OPTIONAL)" />
          <AmountField form="acc" zeroOk value={keep} onChangeText={setKeep} label="Amount your bank wants left (leave empty if none)" />
          <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Many banks need a small amount to stay in the account. It is kept out of the money you can spend, and you will see it as Reserved. Each bank is different, so type the amount your bank asks for. Saved with your account data and synced like your other finance entries.</Text>
        </>) : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{'The balance above is how much it was on this date. Spending, money in and transfers after it change the balance by themselves. Saved with your account data and synced like your other finance entries.'}</Text>
        <BigBtn t={edit ? 'Save changes' : 'Add account'} g={['#8ea8ff', '#b794ff']} onPress={save} />
      </Sections>
    </SheetFrame>
  );
}

// ---------- Transfer, money in, or set the balance ----------
function MoveSheet({ ctx, mv, onClose }: { ctx: Ctx; mv: MoveMode; onClose: () => void }) {
  const { data, setData, spends, feeds } = ctx; const accs = data.accs;
  const first = accs.find((a) => a.id === mv.acc) || accs[0];
  const [from, setFrom] = useState<number>(mv.mode === 'transfer' ? (first && !isLiab(first) ? first.id : (accs.find((a) => !isLiab(a)) || first).id) : 0);
  const [to, setTo] = useState<number>(mv.mode === 'transfer' ? (first && isLiab(first) ? first.id : ((accs.find((a) => a.id !== (first || { id: 0 }).id) || first).id)) : mv.mode === 'deposit' ? (first && !isLiab(first) ? first.id : (accs.find((a) => !isLiab(a)) || first).id) : first.id);
  const [amt, setAmt] = useState(''); const [date, setDate] = useState(todayStr()); const [note, setNote] = useState(''); const [tried, setTried] = useState(false);
  const [done, setDone] = useState<TransferInfo | null>(null);
  const target = accs.find((a) => a.id === to); const cur = target ? balanceOf(target, data, spends, feeds) : 0;
  const n = pn(amt);
  const title = mv.mode === 'transfer' ? (target && isLiab(target) ? 'Pay off' : 'Transfer') : mv.mode === 'deposit' ? 'Money in' : 'Set balance';
  const pickChips = (sel: number, set: (id: number) => void, skip?: number, only?: (a: Acc) => boolean) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {accs.filter((a) => a.id !== skip && (!only || only(a))).map((a) => (<Pressable key={a.id} onPress={() => { buzz(); set(a.id); }} accessibilityLabel={a.name}><View style={chip(sel === a.id, groupOf(a.g).c)}><Text style={{ color: W, fontSize: 13, fontWeight: sel === a.id ? '800' : '600' }}>{a.name}</Text></View></Pressable>))}
    </View>
  );
  const save = () => {
    setTried(true);
    if (mv.mode === 'adjust') {
      if (!(n >= 0)) { tryForm('mov'); return; }
      const delta = Math.round((n - cur) * 100) / 100; if (delta !== 0) setData({ ...data, moves: [...data.moves, { id: data.nextId, date, kind: 'adjust', to, amt: delta, note: note.trim() || undefined }], nextId: data.nextId + 1 });
      onClose(); return;
    }
    if (!(n > 0)) { tryForm('mov'); return; }
    if (mv.mode === 'transfer' && (!from || from === to)) return;
    const m: Move = mv.mode === 'deposit' ? { id: data.nextId, date, kind: 'deposit', to, amt: n, note: note.trim() || undefined } : { id: data.nextId, date, kind: 'transfer', from, to, amt: n, note: note.trim() || undefined };
    setData({ ...data, moves: [...data.moves, m], nextId: data.nextId + 1 });
    if (mv.mode === 'transfer') {
      const fa = accs.find((a) => a.id === from), ta = accs.find((a) => a.id === to);
      const fb = fa ? balanceOf(fa, data, spends, feeds) : undefined; const tb = ta ? balanceOf(ta, data, spends, feeds) : undefined;
      const pay = !!(ta && isLiab(ta));
      setDone({ amt: n, from: fa ? fa.name : '', to: ta ? ta.name : '', date: nice(date), ref: refOf(m), pay, fromC: fa ? groupOf(fa.g).c : undefined, toC: ta ? groupOf(ta.g).c : undefined, fromBal: fb, fromAfter: fb != null ? Math.round((fb - n) * 100) / 100 : undefined, toBal: tb, toAfter: tb != null ? Math.round((pay ? tb - n : tb + n) * 100) / 100 : undefined });
    } else onClose();
  };
  return (<>
    <TransferDone info={done} onClose={() => { setDone(null); onClose(); }} />
    <SheetFrame noNote finance title={title} sub={mv.mode === 'transfer' ? 'Move money between your accounts' : mv.mode === 'deposit' ? 'Salary, a gift, or any money you receive' : 'Match it to what your bank or wallet shows'} onClose={onClose}>
      <Sections>
        {mv.mode === 'transfer' ? (<><Lab t="FROM" />{pickChips(from, (id) => { setFrom(id); if (id === to) { const o = accs.find((a) => a.id !== id); if (o) setTo(o.id); } })}</>) : null}
        <Lab t={mv.mode === 'transfer' ? 'TO' : 'ACCOUNT'} />
        {pickChips(to, setTo, mv.mode === 'transfer' ? from : undefined, mv.mode === 'deposit' ? (a) => !isLiab(a) : undefined)}
        {mv.mode === 'transfer' && target && isLiab(target) ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>This lowers what you owe on {target.name}.</Text> : null}
        {mv.mode === 'transfer' && tried && from === to ? <Err t="Pick two different accounts." /> : null}
        {mv.mode === 'transfer' && (() => { const fa = accs.find((a) => a.id === from); if (!fa || !(n > 0) || keepOf(fa) <= 0) return null; const left = balanceOf(fa, data, spends, feeds) - n; return left < keepOf(fa) ? <Text style={{ color: '#ffc46b', fontSize: 12.5, lineHeight: 18, marginTop: 8 }}>{'Careful: this leaves ' + cs() + money(Math.max(0, left)) + ' in ' + fa.name + ', below the ' + cs() + money(keepOf(fa)) + ' you keep in it. You can still continue.'}</Text> : null; })()}
        <Lab t={mv.mode === 'adjust' ? 'BALANCE NOW' : 'AMOUNT'} />
        <AmountField form="mov" zeroOk={mv.mode === 'adjust'} value={amt} onChangeText={setAmt} label={mv.mode === 'adjust' ? 'What it should be' : undefined} />
        {mv.mode === 'transfer' ? (() => { const fa = accs.find((a) => a.id === from); if (!fa) return null; const bal = balanceOf(fa, data, spends, feeds); const av = Math.max(0, bal - keepOf(fa)); const over = n > 0 && n > bal; return <Text style={{ color: over ? '#ffc46b' : dim, fontSize: 12.5, lineHeight: 18, marginTop: 8, textAlign: 'center' }}>{over ? 'Careful: ' + fa.name + ' only has ' + cs() + money(bal) + '.' : 'Available in ' + fa.name + ': ' + cs() + money(av)}</Text>; })() : null}
        {mv.mode === 'adjust' && target ? <Text style={{ color: dim, fontSize: 12, marginTop: 8 }}>{'My Life 1.0 shows ' + cs() + money(cur) + ' now.' + (amt && n >= 0 ? ' This ' + (n - cur >= 0 ? 'adds ' : 'takes off ') + cs() + money(Math.abs(n - cur)) + '.' : '')}</Text> : null}
        <Lab t="DATE" />
        <DateField value={date} onChange={setDate} />
        <Lab t="NOTE (OPTIONAL)" />
        <Inp value={note} onChangeText={setNote} placeholder={mv.mode === 'deposit' ? 'e.g. Salary' : mv.mode === 'adjust' ? 'e.g. Bank fee' : 'e.g. Card payment'} maxLength={40} />
        <BigBtn t={mv.mode === 'adjust' ? 'Set balance' : mv.mode === 'deposit' ? 'Add money' : title} g={['#8ea8ff', '#b794ff']} onPress={save} />
      </Sections>
    </SheetFrame>
  </>);
}

// ---------- One account ----------
/** What you can see about one commitment (a loan or instalment): how much is left, the monthly amount, the due day and roughly when it ends. Paying it is done in My Finance. */
function CommitInfo({ d, accs, onClose, onFinance }: { d: Debt; accs: Acc[]; onClose: () => void; onFinance: () => void }) {
  const left = remaining(d); const total = d.bal; const paid = Math.max(0, Math.round((total - left) * 100) / 100); const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
  const ml = monthsLeft(d); const now = new Date(); const ym = ymOf(now); const paidNow = ((d.paid || {})[ym] || 0) > 0;
  const day = dueDay(d, now.getFullYear(), now.getMonth()); const pays = accs.find((a) => a.id === d.acc);
  const rows: string[][] = [
    ['Still to pay', cs() + money(left)], ['Original amount', cs() + money(total)], ['Paid so far', cs() + money(paid) + '  (' + pct + '%)'],
    ['Monthly amount', d.monthly > 0 ? cs() + money(d.monthly) : 'Not set'], ['Due on day', String(day) + ' of each month'],
    ['This month', paidNow ? 'Paid ' + cs() + money((d.paid || {})[ym]) : 'Not paid yet'],
    ['Months left', d.monthly > 0 ? yearsMonths(ml) : 'Set a monthly amount to see this'],
    ['Finishes about', d.monthly > 0 ? payoffLabel(ml, paidNow) : '-'],
    ['Started', d.since ? nice(d.since + '-01') : '-'],
    ['Paid from', pays ? pays.name : 'No account linked'],
    ['Reminder', d.remind ? 'On' : 'Off'],
  ];
  return (
    <SheetFrame noNote finance title={d.name} sub="Commitment" onClose={onClose}>
      <View style={{ marginTop: 14, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', overflow: 'hidden' }}>
        <LinearGradient colors={['rgba(183,148,255,.35)', 'rgba(255,255,255,.06)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>YOU STILL OWE</Text>
        <Text style={{ color: PINK, fontSize: 32, fontWeight: '800', marginTop: 4 }}>{cs() + money(left)}</Text>
        <View style={{ marginTop: 12, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.14)', overflow: 'hidden' }}><View style={{ width: pct + '%', height: '100%', borderRadius: 4, backgroundColor: '#5ee7b5' }} /></View>
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, marginTop: 6 }}>{pct + '% paid'}</Text>
      </View>
      <Lab t="DETAILS" />
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.08)' }}>
          <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 13.5 }}>{k}</Text>
          <Text style={{ color: W, fontSize: 13.5, fontWeight: '700', textAlign: 'right', flexShrink: 1 }}>{v}</Text>
        </View>
      ))}
      <Text style={{ color: dim, fontSize: 12, lineHeight: 17, marginTop: 10 }}>This is only to look at. To pay or change it, open Commitments in My Finance.</Text>
      <View style={{ marginTop: 12 }}><Act t="Open My Finance" c={BLUE} basis="100%" onPress={onFinance} /></View>
    </SheetFrame>
  );
}

function Detail({ ctx, id, onClose, onEdit, onMove }: { ctx: Ctx; id: number; onClose: () => void; onEdit: () => void; onMove: (m: MoveMode) => void }) {
  const { data, setData, spends, feeds } = ctx; const a = data.accs.find((x) => x.id === id); const [all, setAll] = useState(false); const [ex, setEx] = useState('');
  if (!a) return null;
  const grp = groupOf(a.g); const liab = grp.liab; const b = balanceOf(a, data, spends, feeds); const ls = linesOf(a, data, spends, feeds); const shown = all ? ls : ls.slice(0, 8);
  return (
    <SheetFrame noNote finance title={a.name} sub={grp.t + ' · as of ' + nice(a.since)} onClose={onClose}>
      <View style={{ marginTop: 14, padding: 18, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', overflow: 'hidden' }}>
        <LinearGradient colors={[grp.c + '55', 'rgba(255,255,255,.06)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{liab ? 'YOU OWE' : 'BALANCE'}</Text>
        <Text style={{ color: liab ? PINK : '#fff', fontSize: 32, fontWeight: '800', marginTop: 4 }}>{cs() + money(b)}</Text>
        <View style={{ position: 'absolute', right: 16, top: 16 }}><AccTile a={a} size={46} /></View>
        {!liab && keepOf(a) > 0 ? (<View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: dim, fontSize: 13.5 }}>Account Balance</Text><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{cs() + money(b)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: dim, fontSize: 13.5 }}>Reserved Balance</Text><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{cs() + money(keepOf(a))}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '800' }}>Available Balance</Text><Text style={{ color: b - keepOf(a) < 0 ? PINK : '#5ee7b5', fontSize: 20, fontWeight: '800' }}>{(b - keepOf(a) < 0 ? '-' : '') + cs() + money(Math.abs(b - keepOf(a)))}</Text></View>
        </View>) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {liab ? <Act t="Pay off" c={PINK} onPress={() => { onClose(); onMove({ mode: 'transfer', acc: a.id }); }} /> : <Act t="Money in" c="#5ee7b5" onPress={() => { onClose(); onMove({ mode: 'deposit', acc: a.id }); }} />}
        {!liab && data.accs.length > 1 ? <Act t="Transfer" c={BLUE} onPress={() => { onClose(); onMove({ mode: 'transfer', acc: a.id }); }} /> : null}
        <Act t="Set balance" onPress={() => { onClose(); onMove({ mode: 'adjust', acc: a.id }); }} />
        <Act t="Edit" onPress={() => { onClose(); onEdit(); }} />
      </View>
      <Lab t="WHAT CHANGED" />
      {ls.length === 0 ? <Text style={{ color: dim, fontSize: 13, lineHeight: 19 }}>Nothing yet. When you log spending and choose this account, or add money or a transfer, it shows here.</Text> : null}
      {shown.map((l) => {
        const mv = l.mv; const open = ex === l.key && !!mv; const nm = (x?: number) => (data.accs.find((y) => y.id === x) || { name: 'Another account' }).name;
        return (<View key={l.key} style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.08)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 }}>
          <Pressable disabled={!mv} onPress={() => setEx(open ? '' : l.key)} accessibilityLabel={mv ? 'Details of ' + l.text : l.text} style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: W, fontSize: 14, fontWeight: '700' }}>{l.text}</Text>
            <Text style={{ color: dim, fontSize: 11.5, marginTop: 2 }}>{nice(l.date) + (l.kind === 'spend' ? ' · Spending Tracker' : l.kind === 'debt' ? ' · Commitments' : l.kind === 'income' ? ' · My Finance income' : mv && mv.kind !== 'adjust' ? ' · Ref ' + refOf(mv) : '')}</Text>
          </Pressable>
          <Text style={{ color: (liab ? l.delta > 0 : l.delta < 0) ? PINK : '#5ee7b5', fontSize: 14, fontWeight: '800' }}>{(l.delta > 0 ? '+' : '-') + cs() + money(Math.abs(l.delta))}</Text>
          {l.kind === 'move' ? <Pressable onPress={() => { buzz(); confirmDelete('this entry', () => setData({ ...data, moves: data.moves.filter((m) => m.id !== l.ref) })); }} hitSlop={8} accessibilityLabel="Delete entry"><Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 18, fontWeight: '800' }}>×</Text></Pressable> : null}
        </View>
        {open && mv ? (
          <View style={{ marginBottom: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
            {([
              ['Type', mv.kind === 'transfer' ? (liab ? (mv.to === a.id ? 'Payment' : 'Cash taken') : 'Transfer') : mv.kind === 'deposit' ? 'Money in' : 'Balance set'],
              ...(mv.kind === 'transfer' ? [['From', nm(mv.from)], ['To', nm(mv.to)]] : [['Account', nm(mv.to)]]),
              ['Amount', cs() + money(mv.amt)], ['Date', nice(mv.date)],
              ...(mv.kind !== 'adjust' ? [['Reference', refOf(mv)]] : []),
              ...(mv.note ? [['Note', mv.note]] : []),
              ['Status', 'Successful'],
            ] as string[][]).map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 12 }}>
                <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12.5 }}>{k}</Text>
                <Text selectable style={{ color: k === 'Status' ? '#7df0c6' : '#fff', fontSize: 12.5, fontWeight: '700', textAlign: 'right', flexShrink: 1 }}>{v}</Text>
              </View>
            ))}
          </View>
        ) : null}
        </View>);
      })}
      {ls.length > 8 ? <Tap onPress={() => setAll(!all)} style={{ marginTop: 8, alignSelf: 'flex-start' }}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{all ? 'Show fewer' : 'Show all ' + ls.length}</Text></Tap> : null}
      <Tap onPress={() => confirmDelete(a.name, () => { setData({ ...data, accs: data.accs.filter((x) => x.id !== a.id), moves: data.moves.filter((m) => m.from !== a.id && m.to !== a.id) }); onClose(); }, { message: 'The account and its money movements are removed. Your spending stays, but it is no longer linked to an account.' })} style={{ marginTop: 22, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: 'rgba(255,107,129,.2)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)' }}>
        <Text style={{ color: '#ffb3bf', fontSize: 16, fontWeight: '800' }}>Delete account</Text>
      </Tap>
    </SheetFrame>
  );
}

export default function Accounts() {
  useRegion();
  const router = useRouter();
  const [data, setData] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const [fin] = useStored<{ spends?: Spends; inc?: Record<string, Record<string, number>>; incAcc?: Record<string, { acc: number; date: string; name: string }> }>('ml_finance', {});
  const spends = (fin && fin.spends) || [];
  const [dbt] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const debts = (((dbt && dbt.debts) || []) as unknown) as AccDebt[];
  const feeds: Feeds = { debts, incomes: incomeFeed((fin && fin.inc) || {}, fin && fin.incAcc) };
  const ctx: Ctx = { data, setData, spends, feeds };
  const [form, setForm] = useState<null | { edit?: Acc }>(null); const [mv, setMv] = useState<null | MoveMode>(null); const [open, setOpen] = useState(0);
  const [col] = useStored<ColStore>('ml_collection', EMPTY_COL); const [withThings, setWithThings] = useStored<number>('ml_acc_things', 1); const tv = thingsValue((col && col.items) || []);
  const cms = ((dbt && dbt.debts) || []).filter((x) => !x.fixed && remaining(x) > 0);
  const t = totals(data, spends, commitTotal((dbt && dbt.debts) || []), feeds); const [nwMode, setNwMode] = useStored<number>('ml_nw_mode', 0); const [incFixed, setIncFixed] = useStored<number>('ml_acc_cover_fixed', 0); const [availView, setAvailView] = useStored<number>('ml_acc_avail', 0); const [nwOpen, setNwOpen] = useStored<number>('ml_acc_nw', 0); const [keepOpen, setKeepOpen] = useState(false); const resv = reservedTotal(data); const [fSubsOn] = useStored<number>('ml_free_subs', 1); useSubsG(); const fa = freeAfterBills(t.assets - resv, dbt, new Date(), data.accs.filter((a) => !isLiab(a)).map((a) => ({ id: a.id, name: a.name, avail: Math.round((balanceOf(a, data, spends, feeds) - keepOf(a)) * 100) / 100, keep: keepOf(a), warn: warnOf(a) })), fSubsOn !== 0); const toPay = fa.total; const canTab = resv > 0 || toPay > 0;
  // Can spend: all your money, minus what you keep in your accounts, minus every payment still to come this month (commitments, fixed bills and subscriptions not paid yet).
  const shownTotal = availView === 1 && canTab ? fa.result : t.assets; const [fold, setFold] = useStored<string[]>('ml_acc_fold', []); const [cmInfo, setCmInfo] = useState<Debt | null>(null);
  // Net worth is saved once a month, so the card can say how it changed since last month.
  const [nwH, setNwH, nwOk] = useStored<Record<string, NwSnap | number>>('ml_nw_hist', {}); const [nwTab, setNwTab] = React.useState(0); const [hw, setHw] = React.useState(0); const [nwYr, setNwYr] = React.useState(''); const nwNet = Math.round((t.assets + (withThings ? tv.total : 0) - t.liab) * 100) / 100; const nwYm = ymOf(new Date());
  React.useEffect(() => {
    if (!nwOk || !(data.accs.length > 0 || cms.length > 0)) return;
    const snap: NwSnap = { n: nwNet, m: Math.round(t.assets * 100) / 100, t: Math.round((withThings ? tv.total : 0) * 100) / 100, o: Math.round(t.liab * 100) / 100, g: Math.round(tv.total * 100) / 100 };
    const cur = nwH && nwH[nwYm];
    if (cur && typeof cur !== 'number' && cur.n === snap.n && cur.m === snap.m && cur.t === snap.t && cur.o === snap.o && cur.g === snap.g) return;
    const id = setTimeout(() => { const all = { ...(nwH || {}), [nwYm]: snap }; const ks = Object.keys(all).sort(); while (ks.length > 60) delete all[ks.shift() as string]; setNwH(all); }, 1800);
    return () => clearTimeout(id);
  }, [nwOk, nwNet, nwYm, nwH, tv.total]);
  // Sort by: your own order (move groups up or down), most money first, least money first, or A to Z. It is kept on this phone.
  const SORTS = ['My order', 'Highest', 'Lowest', 'A to Z']; const [sortI, setSortI] = useStored<number>('ml_acc_sort', 0); const [sortL, setSortL] = useStored<number>('ml_acc_sort_owe', 0); const [gOrd, setGOrd] = useStored<string[]>('ml_acc_order', []);
  const Stat = ({ l, v, vc }: { l: string; v: string; vc?: string }) => (
    <View style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,.08)' }}>
      <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 10.5 }}>{l}</Text><Text style={{ color: vc || W, fontSize: 14.5, fontWeight: '800', marginTop: 2 }}>{v}</Text>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#1a1030' }}>
      <LinearGradient colors={['#1a1030', '#2a1747', '#3a1d3d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={320} color="rgba(255,196,107,.34)" style={{ right: -100, top: -40 }} />
      <Blob size={340} color="rgba(183,148,255,.3)" style={{ left: -120, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}><FinArt /></View>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 60 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', marginTop: -2 }}>‹</Text></Glass></Pressable>
            <Text style={{ flex: 1, color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>My Accounts</Text>
            <Glass radius={999} style={{ paddingVertical: 9, paddingHorizontal: 14 }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{data.accs.length + (data.accs.length === 1 ? ' account' : ' accounts')}</Text></Glass>
          </View>

          <Glass radius={24} style={{ marginTop: 14, padding: 16 }}>
            <LinearGradient colors={['rgba(255,196,107,.4)', 'rgba(255,143,171,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
            <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{availView === 1 && canTab ? 'CAN SPEND THIS MONTH' : 'TOTAL MONEY'}</Text>
            <Text style={{ color: shownTotal < 0 ? PINK : W, fontSize: 30, fontWeight: '800', marginTop: 4 }}>{(shownTotal < 0 ? '-' : '') + cs() + money(Math.abs(shownTotal))}</Text>
            {canTab ? <View style={{ marginTop: 10 }}><EqPills tabs={['All my money', 'Can spend']} index={availView === 1 ? 1 : 0} onChange={(i) => setAvailView(i)} colors={['#ffc46b', '#ff8fab']} fontSize={12} /></View> : null}
            {availView === 1 && canTab ? (() => {
              const live = data.accs.filter((a) => !isLiab(a)), keepN = live.filter((a) => keepOf(a) > 0).length;
              const names = fa.bills.map((x) => x.name); const billTxt = !names.length ? 'Everything for this month is paid' : names.slice(0, 2).join(', ') + (names.length > 2 ? ' and ' + (names.length - 2) + ' more' : '');
              const endTxt = 'Until ' + new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][new Date().getMonth()];
              const neg = fa.result < 0, rc = neg ? PINK : '#5ee7b5';
              const tot = Math.max(1, t.assets), w = (n: number) => Math.max(0, Math.min(100, (n / tot) * 100));
              const rows: { n: number; title: string; sub: string; v: string; c: string }[] = [
                { n: 1, title: 'All your money', sub: 'In ' + live.length + (live.length === 1 ? ' account' : ' accounts'), v: cs() + money(t.assets), c: '#ffffff' },
                ...(resv > 0 ? [{ n: 2, title: 'Kept in your accounts', sub: 'Minimum kept in ' + keepN + (keepN === 1 ? ' account' : ' accounts'), v: '−' + cs() + money(resv), c: '#ffc46b' }] : []),
                { n: resv > 0 ? 3 : 2, title: 'Still to pay this month', sub: billTxt, v: '−' + cs() + money(toPay), c: '#ff8fab' },
              ];
              return (
                <View style={{ marginTop: 12, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.18)', backgroundColor: 'rgba(20,10,40,.22)', overflow: 'hidden' }}>
                  <View style={{ paddingHorizontal: 14, paddingTop: 4 }}>
                    {rows.map((r, i) => (
                      <View key={r.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.2, borderColor: r.c === '#ffffff' ? 'rgba(255,255,255,.5)' : r.c, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: r.c, fontSize: 11, fontWeight: '800' }}>{r.n}</Text></View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{r.title}</Text>
                          <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.58)', fontSize: 11, marginTop: 2, lineHeight: 15 }}>{r.sub}</Text>
                        </View>
                        <Text style={{ color: r.c === '#ffffff' ? W : r.c, fontSize: 13.5, fontWeight: '800' }}>{r.v}</Text>
                      </View>
                    ))}
                  </View>
                  <View style={{ marginHorizontal: 14, borderTopWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,.3)' }} />
                  <View style={{ margin: 10, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: neg ? 'rgba(255,143,171,.16)' : 'rgba(94,231,181,.14)', borderWidth: 1, borderColor: neg ? 'rgba(255,143,171,.45)' : 'rgba(94,231,181,.4)' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{neg ? 'Short this month' : 'You can spend'}</Text>
                      <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11 }}>{endTxt}</Text>
                    </View>
                    <Fit t={(neg ? '-' : '') + cs() + money(Math.abs(fa.result))} size={24} min={14} weight="800" color={rc} box={{ marginTop: 4 }} />
                    <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.12)', marginTop: 12 }}>
                      <View style={{ width: (w(Math.max(0, fa.result)) + '%') as any, backgroundColor: '#5ee7b5' }} />
                      {resv > 0 ? <View style={{ width: (w(resv) + '%') as any, backgroundColor: '#ffc46b' }} /> : null}
                      <View style={{ width: (w(toPay) + '%') as any, backgroundColor: '#ff8fab' }} />
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
                      {[['#5ee7b5', 'Can spend'], ...(resv > 0 ? [['#ffc46b', 'Kept']] : []), ['#ff8fab', 'To pay']].map((k) => <View key={k[1]} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: k[0] }} /><Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 10.5 }}>{k[1]}</Text></View>)}
                    </View>
                  </View>
                  <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, lineHeight: 15, paddingHorizontal: 14, paddingBottom: 12 }}>{'To pay counts the commitments, fixed bills' + (fSubsOn !== 0 ? ' and subscriptions' : '') + ' of this month that are not paid yet.'}</Text>
                </View>
              );
            })() : null}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Stat l="Liabilities" v={cs() + money(t.liab)} vc={PINK} /><Stat l="After debts" v={(t.total < 0 ? '-' : '') + cs() + money(Math.abs(t.total))} vc={t.total < 0 ? PINK : '#9fb6ff'} />
            </View>
            {resv > 0 ? (() => { const kl = data.accs.filter((a) => keepOf(a) > 0); const nm = kl.length === 1 ? kl[0].name : kl.length === 2 ? kl[0].name + ' and ' + kl[1].name : kl.length + ' accounts'; return (<View style={{ marginTop: 8 }}>
              {availView === 1 ? null : <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12, lineHeight: 17 }}>{'Includes ' + cs() + money(resv) + ' kept in ' + nm}</Text>}
              <Tap onPress={() => setKeepOpen(!keepOpen)} label={keepOpen ? 'Hide the minimum balances' : 'Show the minimum balances'} style={{ alignSelf: 'flex-start', marginTop: 8, marginBottom: 2, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.34)', backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{keepOpen ? 'Hide accounts' : 'See accounts'}</Text><Text style={{ color: W, fontSize: 10 }}>{keepOpen ? '▲' : '▼'}</Text></Tap>
              {keepOpen ? (<View style={{ marginTop: 8, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.1)', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4 }}>
                <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.1, marginBottom: 2 }}>MINIMUM KEPT</Text>
                {kl.map((a, i) => (<View key={a.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(255,255,255,.12)' }}><Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 13, fontWeight: '600', paddingRight: 10 }}>{a.name}</Text><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{cs() + money(keepOf(a))}</Text></View>))}
              </View>) : null}
            </View>); })() : null}
          </Glass>

          <View style={{ marginTop: 12 }}>
            <Tap onPress={() => setForm({})} label="Add account" style={{ borderRadius: 18, shadowColor: '#ff8fab', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
              <LinearGradient colors={['#ffc46b', '#ff8fab']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(42,16,48,.16)', alignItems: 'center', justifyContent: 'center' }}><Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#2a1030" strokeWidth={3} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg></View>
                <Text style={{ color: '#2a1030', fontSize: 14.5, fontWeight: '800' }}>Add account</Text>
              </LinearGradient>
            </Tap>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 9 }}>
              {data.accs.length > 1 ? <Tap onPress={() => setMv({ mode: 'transfer' })} label="Transfer" style={{ flex: 1, height: 44, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}><Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" /></Svg><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Transfer</Text></Tap> : null}
              {data.accs.some((a) => !isLiab(a)) ? <Tap onPress={() => setMv({ mode: 'deposit' })} label="Money in" style={{ flex: 1, height: 44, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}><Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><Path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></Svg><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>Money in</Text></Tap> : null}
            </View>
          </View>

          {data.accs.length === 0 ? (
            <Glass radius={24} style={{ marginTop: 12, padding: 16 }}>
              <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Add your first account</Text>
              <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>Add your cash, bank, wallet and savings, and any card or loan you owe on. Then choose an account when you log spending, and its balance goes up and down by itself.</Text>
            </Glass>
          ) : null}

          {(() => {
            const SECS = [{ title: 'MONEY YOU HAVE', liab: false, tint: ['rgba(124,156,255,.22)', 'rgba(94,231,181,.1)'] as [string, string], sum: availView === 1 ? t.assets - resv : t.assets }, { title: 'WHAT YOU OWE', liab: true, tint: ['rgba(255,143,171,.22)', 'rgba(183,148,255,.12)'] as [string, string], sum: t.liab }];
            const wrapEl = (sec: typeof SECS[number], inner: boolean, kids: React.ReactNode, bare?: boolean) => inner ? <View key={sec.title} style={bare ? { marginTop: 14 } : { marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.18)' }}>{kids}</View> : (
              <Glass key={sec.title} radius={24} style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
                <LinearGradient colors={sec.tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                {kids}
              </Glass>
            );
            const block = (sec: typeof SECS[number], inner: boolean, bare?: boolean) => {
            const sumG = (k: AccGroup) => data.accs.filter((a) => a.g === k).reduce((x, a) => x + balanceOf(a, data, spends, feeds), 0);
            const sI = sec.liab ? sortL : sortI;
            const gs0 = GROUPS.filter((g) => g.liab === sec.liab && data.accs.some((a) => a.g === g.k));
            const posOf = (k: string) => { const i = gOrd.indexOf(k); return i < 0 ? 100 + GROUPS.findIndex((g) => g.k === k) : i; };
            const gs = [...gs0].sort((x, y) => sI === 1 ? sumG(y.k) - sumG(x.k) : sI === 2 ? sumG(x.k) - sumG(y.k) : sI === 3 ? x.plural.localeCompare(y.plural) : posOf(x.k) - posOf(y.k));
            const moveG = (k: string, d: number) => { const keys: string[] = gs.map((g) => g.k); const i = keys.indexOf(k); const j = i + d; if (i < 0 || j < 0 || j >= keys.length) return; const t2 = keys[i]; keys[i] = keys[j]; keys[j] = t2; setGOrd([...keys, ...gOrd.filter((x) => !keys.includes(x))]); }; const showCm = sec.liab && cms.length > 0; if (!gs.length && !showCm) return null;
            return wrapEl(sec, inner, (<>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.3 }}>{sec.title}</Text>
                  <Text style={{ color: sec.liab ? PINK : W, fontSize: 15, fontWeight: '800' }}>{(sec.liab ? '- ' : '') + cs() + money(sec.sum)}</Text>
                </View>
                {data.accs.filter((a) => groupOf(a.g).liab === sec.liab).length + (sec.liab ? cms.length : 0) > 1 ? (
                  <View style={{ marginTop: 10 }}>
                    <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, fontWeight: '700', marginBottom: 5 }}>Sort by</Text>
                    <EqPills tabs={SORTS} index={sI} onChange={sec.liab ? setSortL : setSortI} colors={sec.liab ? ['#ff8fab', '#b794ff'] : ['#7c9cff', '#5ee7b5']} fontSize={12} />
                    {sI === 0 && (gs.length + (showCm ? 1 : 0)) > 1 ? <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, marginTop: 5 }}>Use the arrows beside a group to move it up or down.</Text> : null}
                  </View>
                ) : null}
                {gs.map((g) => {
                  const list = data.accs.filter((a) => a.g === g.k).sort((x, y) => sI === 1 ? balanceOf(y, data, spends, feeds) - balanceOf(x, data, spends, feeds) : sI === 2 ? balanceOf(x, data, spends, feeds) - balanceOf(y, data, spends, feeds) : sI === 3 ? x.name.localeCompare(y.name) : 0); const sub = list.reduce((x, a) => x + balanceOf(a, data, spends, feeds) - (availView === 1 && !g.liab ? keepOf(a) : 0), 0); const shut = fold.includes(g.k);
                  return (
                    <View key={g.k} style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.12)' }}>
                      <Tap onPress={() => setFold(shut ? fold.filter((x) => x !== g.k) : [...fold, g.k])} label={(shut ? 'Open ' : 'Close ') + g.plural} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, paddingBottom: shut ? 2 : 4 }}>
                        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: g.c }} />
                        <Text numberOfLines={1} style={{ flex: 1, color: g.c, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{g.plural.toUpperCase() + (shut ? '  ·  ' + list.length : '')}</Text>
                        {list.length > 1 || shut ? <Text style={{ color: g.liab ? PINK : 'rgba(255,255,255,.75)', fontSize: 12.5, fontWeight: '800', flexShrink: 0 }}>{cs() + money(sub)}</Text> : null}
                        {sI === 0 && gs.length > 1 ? (<>
                          <Pressable accessibilityLabel={'Move ' + g.plural + ' up'} onPress={() => moveG(g.k, -1)} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center', opacity: gs[0].k === g.k ? 0.3 : 1 }}><Text style={{ color: W, fontSize: 11 }}>▲</Text></Pressable>
                          <Pressable accessibilityLabel={'Move ' + g.plural + ' down'} onPress={() => moveG(g.k, 1)} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center', opacity: gs[gs.length - 1].k === g.k ? 0.3 : 1 }}><Text style={{ color: W, fontSize: 11 }}>▼</Text></Pressable>
                        </>) : null}
                        <FoldBtn shut={shut} c={g.c} />
                      </Tap>
                      {shut ? null : list.map((a) => {
                        const b = balanceOf(a, data, spends, feeds);
                        return (
                          <Tap key={a.id} onPress={() => setOpen(a.id)} label={'Open ' + a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingLeft: 17 }}>
                            <AccTile a={a} size={30} />
                            <Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 15, fontWeight: '600' }}>{a.name}</Text>
                            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: g.liab ? PINK : W, fontSize: 15, fontWeight: '800' }}>{cs() + money(availView === 1 && !g.liab ? b - keepOf(a) : b)}</Text>{!g.liab && keepOf(a) > 0 ? <Text style={{ color: dim, fontSize: 11, marginTop: 1 }}>{availView === 1 ? 'after ' + cs() + money(keepOf(a)) + ' kept' : cs() + money(b - keepOf(a)) + ' available'}</Text> : null}</View>
                            <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 17 }}>›</Text>
                          </Tap>
                        );
                      })}
                    </View>
                  );
                })}
                {showCm ? (
                  <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.12)' }}>
                    <Tap onPress={() => setFold(fold.includes('commit') ? fold.filter((x) => x !== 'commit') : [...fold, 'commit'])} label={(fold.includes('commit') ? 'Open ' : 'Close ') + 'Commitments'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, paddingBottom: 4 }}>
                      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#b794ff' }} />
                      <Text numberOfLines={1} style={{ flex: 1, color: '#b794ff', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{'COMMITMENTS' + (fold.includes('commit') ? '  ·  ' + cms.length : '')}</Text>
                      {cms.length > 1 || fold.includes('commit') ? <Text style={{ color: PINK, fontSize: 12.5, fontWeight: '800', flexShrink: 0 }}>{cs() + money(commitTotal(cms))}</Text> : null}
                      <FoldBtn shut={fold.includes('commit')} c="#b794ff" />
                    </Tap>
                    {fold.includes('commit') ? null : (<>
                      {[...cms].sort((x, y) => sI === 1 ? remaining(y) - remaining(x) : sI === 2 ? remaining(x) - remaining(y) : sI === 3 ? x.name.localeCompare(y.name) : 0).map((x) => (
                        <Tap key={x.id} onPress={() => setCmInfo(x)} label={'Details of ' + x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingLeft: 17 }}>
                          <Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 15, fontWeight: '600' }}>{x.name}</Text>
                          <Text style={{ color: PINK, fontSize: 15, fontWeight: '800' }}>{cs() + money(remaining(x))}</Text>
                          <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 17 }}>›</Text>
                        </Tap>
                      ))}
                      <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11.5, lineHeight: 16, paddingLeft: 17, paddingBottom: 4 }}>Taken from Commitments in My Finance. Pay them there and the balance goes down here.</Text>
                    </>)}
                  </View>
                ) : null}
            </>), bare);
            };
            const nwEl = (data.accs.length > 0 || cms.length > 0) ? (() => {
            const counted = withThings ? tv.total : 0, have = t.assets + counted, owe = t.liab, net = have - owe, tot = Math.max(1, have + owe);
            const Row = ({ l, sub, v, col, onPress }: { l: string; sub?: string; v: string; col?: string; onPress?: () => void }) => {
              const inner = (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{l}</Text>
                    {sub ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>{sub}</Text> : null}
                  </View>
                  <Text style={{ color: col || W, fontSize: 13.5, fontWeight: '800', marginLeft: 8 }}>{v}</Text>
                  {onPress ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 16, marginLeft: 6 }}>›</Text> : null}
                </View>
              );
              return onPress ? <Tap onPress={onPress} label={'Open ' + l}>{inner}</Tap> : inner;
            };
            const cats: [string, number, string][] = ([['Gadgets', tv.gadget, 'gets less valuable each year'], ['Lifestyle', tv.lifestyle, 'gets less valuable each year'], ['Vehicles', tv.vehicle, 'gets less valuable with age'], ['Property', tv.property, 'your own worth, or the price you paid']] as [string, number, string][]).filter((r) => r[1] > 0);
                const mPay = cms.reduce((a, x) => a + (x.monthly > 0 ? Math.min(x.monthly, remaining(x)) : 0), 0);
                const worstM = cms.reduce((a, x) => Math.max(a, monthsLeft(x)), 0);
                const fixedPay = ((dbt && dbt.debts) || []).filter((x) => x.fixed && isActive(x, nwYm)).reduce((a, x) => a + amountDue(x, nwYm), 0);
                const useFixed = incFixed && fixedPay > 0; const payTot = mPay + (useFixed ? fixedPay : 0); const counted0 = Math.max(0, t.assets - resv);
                const cover = payTot > 0 ? counted0 / payTot : null;
                const big = [...cms].sort((x, y) => remaining(y) - remaining(x))[0];
                const bigPct = big && owe > 0 ? Math.round((remaining(big) / owe) * 100) : 0;
                const hist = nwH || {}; const prevK = Object.keys(hist).filter((k) => k < nwYm).sort().pop(); const prevN = prevK !== undefined ? nwOf(hist[prevK], !!withThings) : null; const diff = prevN !== null ? Math.round((net - prevN) * 100) / 100 : null;
                const tip = owe <= 0 ? 'You owe nothing right now. A good time to build your savings.'
                  : net >= 0 ? (cover !== null && cover < 3 ? 'You are ahead overall. Keep about 3 months of payments in your accounts before you pay extra on debts.' : 'You are ahead overall. Paying a little extra on your biggest debt saves you interest.')
                  : cover !== null && cover < 1 ? 'Your accounts do not cover one month of payments yet. Keep a small buffer first, then pay down debts.'
                  : big ? 'Put any extra money on ' + big.name + ' first. It is your biggest debt.' : 'Pay down what you owe a little each month.';
                const rows: { l: string; v: string; c?: string; sub?: string; calc?: [string, number, number][] }[] = [
                  { l: 'Since last month', v: diff === null ? 'Starts this month' : diff === 0 ? 'No change' : (diff >= 0 ? '+ ' : '- ') + cs() + money(Math.abs(diff)), c: diff === null || diff === 0 ? 'rgba(255,255,255,.75)' : diff > 0 ? '#5ee7b5' : PINK, sub: diff === null ? 'Check back next month' : undefined },
                  ...(cover !== null ? [{ l: 'Money covers', v: cover >= 24 ? '2 years +' : cover < 0.25 ? 'Under ½ month' : cover < 1 ? 'Less than 1 month' : (() => { const h2 = Math.floor(cover * 2) / 2; const w = Math.floor(h2); const txt = (w > 0 ? String(w) : '') + (h2 % 1 ? '½' : ''); return 'About ' + txt + (h2 === 1 ? ' month' : ' months'); })(), calc: ([['Step 1 · Money you can count', 0, 3], [resv > 0 ? 'Money in accounts' : 'Money in your accounts', t.assets, 0]] as [string, number, number][]).concat(resv > 0 ? [['Kept by banks', -resv, 0]] : []).concat([['Money you can count', counted0, 4], ['Step 2 · Payments each month', 0, 3], ['Debt payments', mPay, 0]]).concat(useFixed ? [['Fixed bills', fixedPay, 0]] : []).concat([['Payments each month', payTot, 4], ['Step 3 · Divide', 0, 3], [cs() + money(counted0) + ' ÷ ' + cs() + money(payTot), 0, 6]]), c: cover < 1 ? PINK : cover < 3 ? '#ffd24a' : '#5ee7b5' }] : []),
                  ...(payTot > 0 ? [{ l: 'Monthly payments', v: cs() + money(payTot), sub: worstM > 0 ? 'Debt free about ' + payoffLabel(worstM, false) : undefined }] : []),
                  ...(big && cms.length > 1 ? [{ l: 'Biggest debt', v: bigPct + '%', sub: big.name }] : []),
                ];
            const ins = { tip, rows, fixedPay };
            const hs = nwH || {}; const hk = Object.keys(hs).sort().filter((k) => !!withThings || typeof hs[k] !== 'number');
            const hv0 = hk.map((k) => ({ k, v: hs[k] as NwSnap | number })); const canMode = hv0.some((x) => typeof x.v !== 'number'); const mm = canMode && nwMode === 1;
            const hv = mm || !withThings ? hv0.filter((x) => typeof x.v !== 'number') : hv0; const val = (v: NwSnap | number): number => (mm && typeof v !== 'number' ? v.m : nwOf(v, !!withThings) ?? 0);
            const yrs = hk.map((k) => k.slice(0, 4)).filter((y, i, a) => a.indexOf(y) === i).slice(-5); const yr = yrs.includes(nwYr) ? nwYr : yrs[yrs.length - 1];
            const hvY = hv.filter((x) => x.k.slice(0, 4) === yr);
            const lab = (k: string) => MON3[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4);
            const sgn = (x: number) => (x >= 0 ? '+ ' : '- ') + cs() + money(Math.abs(x));
            const histBody = (() => {
              if (hv.length < 2) return (
                <View style={{ marginTop: 14, borderRadius: 16, padding: 14, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                  <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>History starts this month</Text>
                  <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, lineHeight: 18, marginTop: 4 }}>{(mm ? 'The money in your accounts is saved once a month. Check back next month to see how it changes.' : 'Your Net Worth is saved once a month. Check back next month to see how it changes.') + (hv.length === 1 ? ' So far: ' + lab(hv[0].k) + ', ' + (val(hv[0].v) < 0 ? '- ' : '') + cs() + money(Math.abs(val(hv[0].v))) + '.' : '')}</Text>
                </View>
              );
              // The newest year shows the last 12 saved months, so January still has a graph and something to compare with. Earlier years show their own months.
              const newest = yr === yrs[yrs.length - 1]; const gv = newest ? hv.slice(-12) : hvY; const span = newest && gv.length > 0 && gv[0].k.slice(0, 4) !== yr; const glab = (k: string) => (span ? lab(k) : MON3[+k.slice(5, 7) - 1]);
              const last = gv[gv.length - 1]; const before = newest && gv.length > 1 ? gv[gv.length - 2] : null; const step = before ? Math.round((val(last.v) - val(before.v)) * 100) / 100 : 0;
              const vals = gv.map((x) => val(x.v)); const lo0 = Math.min(...vals), hi0 = Math.max(...vals);
              // A change under 5 percent does not fill the whole graph, so a few ringgit looks almost flat instead of a steep drop.
              const rg = Math.max(hi0 - lo0, 0.05 * Math.max(Math.abs(hi0), Math.abs(lo0))) || 1; const lo = (hi0 + lo0) / 2 - rg / 2;
              const W2 = Math.max(200, hw), H2 = 120, px = 14, py = 14;
              const pts = vals.map((v, i) => ({ x: px + (i * (W2 - px * 2)) / Math.max(1, vals.length - 1), y: py + (1 - (v - lo) / rg) * (H2 - py * 2) }));
              const line = pts.map((q, i) => (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join(' ');
              const area = line + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + H2 + ' L' + pts[0].x.toFixed(1) + ' ' + H2 + ' Z';
              const best = gv.reduce((a, x) => (val(x.v) > val(a.v) ? x : a), gv[0]); const first = gv[0]; const total = Math.round((vals[vals.length - 1] - vals[0]) * 100) / 100;
              const up = total >= 0; const lc = up ? '#5ee7b5' : PINK;
              return (<>
                {yrs.length > 1 ? (
                  <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
                    <Tap onPress={() => { const i = yrs.indexOf(yr); if (i > 0) setNwYr(yrs[i - 1]); }} label="Earlier year" style={{ width: 38, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.12)', opacity: yrs.indexOf(yr) > 0 ? 1 : 0.3 }}><Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M15 5l-7 7 7 7" /></Svg></Tap>
                    <View style={{ alignItems: 'center' }}><Text style={{ color: W, fontSize: 17, fontWeight: '800' }}>{yr}</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, fontWeight: '700' }}>{hvY.length + (hvY.length === 1 ? ' month' : ' months') + ' saved'}</Text></View>
                    <Tap onPress={() => { const i = yrs.indexOf(yr); if (i < yrs.length - 1) setNwYr(yrs[i + 1]); }} label="Later year" style={{ width: 38, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.12)', opacity: yrs.indexOf(yr) < yrs.length - 1 ? 1 : 0.3 }}><Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M9 5l7 7-7 7" /></Svg></Tap>
                  </View>
                ) : null}
                {gv.length >= 2 ? (<>
                <View onLayout={(e) => setHw(Math.round(e.nativeEvent.layout.width))} style={{ marginTop: 14, borderRadius: 16, paddingTop: 8, paddingBottom: 8, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
                  {hw > 0 ? (<>
                    <Svg width={W2} height={H2}>
                      <Defs><SvgGrad id="nwg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={lc} stopOpacity="0.35" /><Stop offset="1" stopColor={lc} stopOpacity="0" /></SvgGrad></Defs>
                      <Path d={area} fill="url(#nwg)" />
                      <Path d={line} fill="none" stroke={lc} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                      {pts.map((q, i) => <Circle key={i} cx={q.x} cy={q.y} r={i === pts.length - 1 ? 5 : 3.2} fill={i === pts.length - 1 ? '#fff' : lc} />)}
                    </Svg>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 }}>
                      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5, fontWeight: '700' }}>{glab(first.k)}</Text>
                      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 10.5, fontWeight: '700' }}>{glab(last.k)}</Text>
                    </View>
                  </>) : <View style={{ height: H2 }} />}
                </View>
                <View style={{ marginTop: 10, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                  {before ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: gv.length > 2 ? 1 : 0, borderBottomColor: 'rgba(255,255,255,.1)' }}>
                    <View style={{ flex: 1, paddingRight: 8 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '700' }}>{'Compared with ' + lab(before.k).replace(' ', '\u00a0')}</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>{'It was ' + (val(before.v) < 0 ? '- ' : '') + cs() + money(Math.abs(val(before.v)))}</Text></View>
                    <Text style={{ color: step === 0 ? 'rgba(255,255,255,.75)' : step > 0 ? '#5ee7b5' : PINK, fontSize: 14, fontWeight: '800' }}>{step === 0 ? 'No change' : sgn(step)}</Text>
                  </View>
                  ) : null}
                  {!before || gv.length > 2 ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                    <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '700' }}>{span ? 'Over ' + gv.length + ' saved\u00a0months' : 'Change in ' + yr}</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>{lab(first.k) + ' to ' + lab(last.k)}</Text></View>
                    <Text style={{ color: total === 0 ? 'rgba(255,255,255,.75)' : lc, fontSize: 14, fontWeight: '800' }}>{total === 0 ? 'No change' : sgn(total)}</Text>
                  </View>
                  ) : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
                    <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '700' }}>{span ? 'Best of these months' : 'Best month in ' + yr}</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>{lab(best.k)}</Text></View>
                    <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{(val(best.v) < 0 ? '- ' : '') + cs() + money(Math.abs(val(best.v)))}</Text>
                  </View>
                </View>
                </>) : null}
                <View style={{ marginTop: 10 }}>
                  {[...hvY].reverse().map((x, i) => {
                    const gi = hv.findIndex((z) => z.k === x.k); const v = val(x.v); const pv = gi > 0 ? val(hv[gi - 1].v) : null; const d = pv === null ? null : Math.round((v - pv) * 100) / 100; const sn = typeof x.v === 'number' ? null : x.v;
                    return (
                      <View key={x.k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>{lab(x.k) + (x.k === nwYm ? '  ·  now' : '')}</Text>
                          {sn ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 15, marginTop: 1 }}>{[['Money ', sn.m], ...(withThings && gOf(sn) > 0 ? [['Things ', gOf(sn)]] : []), ['Owe ', sn.o]].map((q) => (q[0] + cs() + money(q[1] as number)).replace(/ /g, '\u00a0')).join('\n')}</Text> : null}
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: v < 0 ? PINK : W, fontSize: 14, fontWeight: '800' }}>{(v < 0 ? '- ' : '') + cs() + money(Math.abs(v))}</Text>
                          {d !== null ? <Text style={{ color: d === 0 ? 'rgba(255,255,255,.6)' : d > 0 ? '#5ee7b5' : PINK, fontSize: 11, fontWeight: '700', marginTop: 1 }}>{d === 0 ? 'No change' : (d > 0 ? '▲ ' : '▼ ') + cs() + money(Math.abs(d))}</Text> : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>);
            })();
            const histEl = (<>{canMode ? <View style={{ marginTop: 14 }}><EqPills tabs={['Net Worth', 'Money in accounts']} index={mm ? 1 : 0} onChange={(i) => setNwMode(i)} colors={['#b794ff', '#5ee7b5']} /></View> : null}{histBody}</>);
            return (
              <Glass radius={24} style={{ marginTop: 14, padding: 16 }}>
                <LinearGradient colors={['rgba(142,168,255,.3)', 'rgba(183,148,255,.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.3 }}>NET WORTH</Text>
                  <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,.26)' }}><Text style={{ color: W, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>ESTIMATE</Text></View>
                </View>
                <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: net < 0 ? PINK : W, fontSize: 34, lineHeight: 42, fontWeight: '800', marginTop: 16 }}>{(net < 0 ? '- ' : '') + cs() + money(Math.abs(net))}</Text>
                <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>{net < 0 ? 'What you owe is more than your money' + (withThings ? ' and things.' : '.') : 'Your money' + (withThings ? ' and things are' : ' is') + ' more than what you owe.'}</Text>
                {tv.total > 0 ? <View style={{ marginTop: 14 }}><EqPills tabs={['With my things', 'Money and debts']} index={withThings ? 0 : 1} onChange={(i) => setWithThings(i === 0 ? 1 : 0)} colors={['#7c9cff', '#b794ff']} /></View> : null}
                <View style={{ flexDirection: 'row', height: 9, borderRadius: 5, overflow: 'hidden', marginTop: 14, backgroundColor: 'rgba(255,255,255,.1)', gap: 2 }}>
                  <View style={{ flex: Math.max(0.0001, t.assets / tot), backgroundColor: BLUE }} />
                  {counted > 0 ? <View style={{ flex: Math.max(0.0001, counted / tot), backgroundColor: '#8fe9e2' }} /> : null}
                  <View style={{ flex: Math.max(0.0001, owe / tot), backgroundColor: PINK }} />
                </View>
                <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginTop: 14 }}>HOW IT ADDS UP</Text>
                <View style={{ marginTop: 8, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
                  {[{ l: 'Money in accounts', v: t.assets, c: BLUE, on: true, sg: '+', sub: resv > 0 ? 'Includes ' + cs() + money(resv) + ' your banks need you to keep' : '' }, { l: 'Things (estimate)', v: counted, c: '#8fe9e2', on: counted > 0, sg: '+', sub: '' }, { l: 'What you owe', v: owe, c: PINK, on: true, sg: '−', sub: '' }].filter((x) => x.on).map((x, k) => (
                    <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.12)' }}>
                      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: x.c + '33', borderWidth: 1, borderColor: x.c + '99', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><SignIc k={x.sg} c={x.c} /></View>
                      <View style={{ flex: 1, paddingRight: 8 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13.5, fontWeight: '700' }}>{x.l}</Text>{x.sub ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 15, marginTop: 1 }}>{x.sub}</Text> : null}</View>
                      <Text style={{ color: x.sg === '−' && x.v > 0 ? PINK : W, fontSize: 14.5, fontWeight: '800' }}>{cs() + money(x.v)}</Text>
                    </View>
                  ))}
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,.35)' }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,.18)', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><SignIc k="=" c="#ffffff" /></View>
                    <Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '800' }}>Net worth</Text>
                    <Text style={{ color: net < 0 ? PINK : W, fontSize: 15, fontWeight: '800' }}>{(net < 0 ? '- ' : '') + cs() + money(Math.abs(net))}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 14, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(124,156,255,.16)', borderWidth: 1, borderColor: 'rgba(160,180,255,.3)' }}>
                  <Text style={{ color: '#b9c8ff', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.3 }}>TIP</Text>
                  <Text style={{ color: W, fontSize: 13, lineHeight: 19, marginTop: 4 }}>{ins.tip}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 2 }}>
                  <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '700' }}>Since last month</Text>
                  <Text style={{ color: ins.rows[0].c || W, fontSize: 14, fontWeight: '800' }}>{ins.rows[0].v}</Text>
                </View>
                <Tap onPress={() => setNwOpen(nwOpen ? 0 : 1)} label={nwOpen ? 'Hide details' : 'Show details'} style={{ alignSelf: 'flex-start', marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.34)', backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{nwOpen ? 'Hide details' : 'Show details'}</Text><Text style={{ color: W, fontSize: 10 }}>{nwOpen ? '▲' : '▼'}</Text></Tap>
                {nwOpen ? (<>
                <View style={{ marginTop: 10, borderRadius: 16, paddingVertical: 4, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
                  {ins.rows.slice(1).map((r, k) => (
                    <View key={r.l} style={{ borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                      <View style={{ flex: 1, paddingRight: 8 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '700' }}>{r.l}</Text>{r.sub ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 15, marginTop: 1 }}>{r.sub}</Text> : null}</View>
                      <Text style={{ color: r.c || W, fontSize: 14, fontWeight: '800' }}>{r.v}</Text>
                    </View>
                    {r.calc ? (
                      <View style={{ marginBottom: 10, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 12, backgroundColor: 'rgba(255,255,255,.07)' }}>
                        <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5, fontWeight: '800', letterSpacing: 1, marginTop: 6 }}>HOW IT IS WORKED OUT</Text>
                        {(r.calc as [string, number, number][]).map((q, n) => q[2] === 3 ? (
                          <Text key={q[0]} style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginTop: n ? 12 : 4, marginBottom: 2 }}>{q[0].toUpperCase()}</Text>
                        ) : q[2] === 6 ? (
                          <View key={q[0]} style={{ paddingVertical: 7 }}>
                            <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, fontWeight: '700' }}>{q[0]}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: (r.c || '#5ee7b5') + '26' }}>
                              <Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>Result</Text>
                              <Text style={{ color: r.c || '#5ee7b5', fontSize: 15, fontWeight: '800' }}>{r.v}</Text>
                            </View>
                          </View>
                        ) : (
                          <View key={q[0]} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: q[2] === 4 ? 1 : 0, borderTopColor: 'rgba(255,255,255,.18)' }}>
                            <Text style={{ flex: 1, color: q[2] === 4 ? W : 'rgba(255,255,255,.7)', fontSize: 12, fontWeight: q[2] === 4 ? '800' : '600' }}>{q[0]}</Text>
                            <Text style={{ color: q[2] === 4 ? W : 'rgba(255,255,255,.85)', fontSize: q[2] === 4 ? 13.5 : 12.5, fontWeight: '800' }}>{(q[2] === 4 ? '= ' : q[1] < 0 ? '− ' : '') + cs() + money(Math.abs(q[1]))}</Text>
                          </View>
                        ))}
                        {r.l === 'Money covers' && ins.fixedPay > 0 ? (
                          <View style={{ paddingTop: 8 }}>
                            <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, lineHeight: 16, marginBottom: 6 }}>Fixed bills have no end date, such as rent or a car loan. Count them too to see how long your money really lasts.</Text>
                            <EqPills tabs={['Debts only', 'With fixed bills']} index={incFixed ? 1 : 0} onChange={(i) => setIncFixed(i === 1 ? 1 : 0)} colors={['#7c9cff', '#5ee7b5']} />
                          </View>
                        ) : null}
                        <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 10.5, lineHeight: 14, paddingVertical: 6 }}>A rough guide. It does not follow your due dates. For this month's exact amount, see Free after payments this month above.</Text>
                      </View>
                    ) : null}
                    </View>
                  ))}
                  {ins.rows.some((r) => r.l === 'Money covers') ? (
                    <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)', paddingVertical: 10 }}>
                      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, fontWeight: '700', marginBottom: 6 }}>What the colours of Money covers mean</Text>
                      {([[PINK, 'Under 1 month', 'Not enough'], ['#ffd24a', '1 to 3 months', 'A small buffer'], ['#5ee7b5', '3 months or more', 'A safe buffer']] as [string, string, string][]).map((x) => (
                        <View key={x[1]} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 }}>
                          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: x[0] }} />
                          <Text style={{ color: x[0], fontSize: 12, lineHeight: 16, fontWeight: '800', flex: 1 }}>{x[1] + ': ' + x[2]}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
                <View style={{ marginTop: 12, borderRadius: 16, padding: 14, backgroundColor: 'rgba(255,255,255,.1)' }}>
                  <Row l="Physical assets" sub={withThings ? 'A guess, from Personal Collection' : 'Left out of the total'} v={'Est. ' + cs() + money(tv.total)} col={withThings ? undefined : 'rgba(255,255,255,.55)'} />
                  {cats.map((r) => (
                    <View key={r[0]} style={{ marginLeft: 12, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: 'rgba(255,255,255,.18)', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
                      <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5 }}>{r[0]}</Text><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 10.5 }}>{r[2]}</Text></View>
                      <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, fontWeight: '700' }}>{cs() + money(r[1])}</Text>
                    </View>
                  ))}
                </View>
                <Tap onPress={() => router.push('/collection')} label="Open Personal Collection" style={{ marginTop: 10 }}><Text style={{ color: '#b9c8ff', fontSize: 13, fontWeight: '700' }}>Open Personal Collection ›</Text></Tap>
                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Things are a guess from your prices and dates. Rent is not counted.</Text>
                </>) : null}
                <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.18)' }}>
                  <EqPills tabs={['What you owe', 'History']} index={nwTab} onChange={setNwTab} colors={['#ff8fab', '#b794ff']} />
                </View>
                {nwTab === 0 ? (block(SECS[1], true, true) || <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, marginTop: 14 }}>You owe nothing right now.</Text>) : histEl}
              </Glass>
            );
          })() : null;
            return (<>{block(SECS[0], false)}<FreeAfterBills canSpend={t.assets - resv} kept={resv} debts={dbt} minKept={resv > 0} accs={data.accs.filter((a) => !isLiab(a)).map((a) => ({ id: a.id, name: a.name, avail: Math.round((balanceOf(a, data, spends, feeds) - keepOf(a)) * 100) / 100, keep: keepOf(a), warn: warnOf(a) }))} />{nwEl || block(SECS[1], false)}</>);
          })()}
          <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 17, marginTop: 16 }}>Balances are worked out on your phone and synced like your other finance entries. My Life 1.0 never connects to your bank.</Text>
        </ScrollView>
      </SafeAreaView>
      {form ? <AccountForm ctx={ctx} edit={form.edit} onClose={() => setForm(null)} /> : null}
      {mv ? <MoveSheet ctx={ctx} mv={mv} onClose={() => setMv(null)} /> : null}
      {cmInfo ? <CommitInfo d={cmInfo} accs={data.accs} onClose={() => setCmInfo(null)} onFinance={() => { setCmInfo(null); router.push('/finance'); }} /> : null}
      {open ? <Detail ctx={ctx} id={open} onClose={() => setOpen(0)} onEdit={() => setForm({ edit: data.accs.find((a) => a.id === open) })} onMove={setMv} /> : null}
    </View>
  );
}
