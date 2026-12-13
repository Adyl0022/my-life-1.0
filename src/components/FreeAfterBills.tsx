import React, { useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Glass } from './Glass';
import { W } from './Ui';
import { cs } from '../lib/region';
import { freeAfterBills, type Bill, type AccAvail } from '../lib/freeAfter';
import { Toggle } from './Toggle';
import { useStored } from '../lib/store';
import { askShortAlert, testShortAlert } from '../lib/shortAlert';
import type { DebtData } from '../lib/debts';
import { useSubsG } from '../lib/subs';
import { numLoc } from '../lib/numLoc';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const money = (n: number) => n.toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dnice = (d: string) => Number(d.slice(8, 10)) + ' ' + MON[Number(d.slice(5, 7)) - 1];
const KC: Record<Bill['kind'], string> = { Commitment: '#b794ff', 'Fixed bill': '#ffc46b', Subscription: '#7c9cff' };

/** Free after payments: the money you can spend now, minus everything still to be paid before the end of this month. */
export function FreeAfterBills({ canSpend, debts, minKept, accs, kept = 0 }: { kept?: number; canSpend: number; debts: DebtData | null | undefined; minKept: boolean; accs: AccAvail[] }) {
  useSubsG(); const [open, setOpen] = useState(false); const [warn, setWarn] = useStored<number>('ml_short_alert', 0); const [wmsg, setWmsg] = useState('');
  const [subsOn, setSubsOn] = useStored<number>('ml_free_subs', 1); const now = new Date(); const r = freeAfterBills(canSpend, debts, now, accs, subsOn !== 0);
  const good = r.status === 'good'; const col = r.status === 'short' ? '#ff8fab' : r.status === 'tight' ? '#ffc46b' : '#5ee7b5';
  if (!r.bills.length && !(debts && debts.debts.length)) return null;
  const Row = ({ l, v, c, b }: { l: string; v: string; c?: string; b?: boolean }) => (<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}><Text style={{ flex: 1, color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: b ? '800' : '600', paddingRight: 10 }}>{l}</Text><Text style={{ color: c || W, fontSize: 13.5, fontWeight: '800' }}>{v}</Text></View>);
  const Head = ({ n, t, sum, c }: { n: number; t: string; sum: string; c: string }) => (<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.16)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{n}</Text></View><Text style={{ flex: 1, color: W, fontSize: 14, fontWeight: '800' }}>{t}</Text><Text style={{ color: c, fontSize: 13.5, fontWeight: '800' }}>{sum}</Text></View>);
  return (
    <View style={{ marginTop: 12 }}>
    <View style={{ borderRadius: 24, borderWidth: 1, padding: 16, overflow: 'hidden', borderColor: r.status === 'short' ? 'rgba(255,143,171,.55)' : r.status === 'tight' ? 'rgba(255,196,107,.6)' : 'rgba(94,231,181,.5)', backgroundColor: r.status === 'short' ? 'rgba(120,52,92,.62)' : r.status === 'tight' ? 'rgba(122,88,40,.6)' : 'rgba(30,96,92,.6)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <Text style={{ flex: 1, color: 'rgba(255,255,255,.82)', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2, lineHeight: 17 }}>{'FREE AFTER PAYMENTS\nTHIS MONTH'}</Text>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: col, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: col, fontSize: 11, fontWeight: '800' }}>{r.status === 'short' ? 'Short' : r.status === 'tight' ? 'Getting tight' : 'In good shape'}</Text></View>
      </View>
      <Text style={{ color: col, fontSize: 30, fontWeight: '800', marginTop: 6 }}>{(r.result < 0 ? '-' : '') + cs() + money(Math.abs(r.result))}</Text>
      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 2 }}>{'Until the end of ' + MONTH[now.getMonth()]}</Text>
      <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 9 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '600' }}>Money you can spend</Text><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{(canSpend < 0 ? '-' : '') + cs() + money(Math.abs(canSpend))}</Text></View>
        {kept > 0 ? (
          <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.08)' }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#ffd593' }} />
            <Text style={{ flex: 1, color: 'rgba(255,255,255,.72)', fontSize: 11.5, lineHeight: 16 }}>{cs() + money(canSpend + kept) + ' in your accounts, less ' + cs() + money(kept) + ' your banks ask you to keep'}</Text>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 7 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, fontWeight: '600' }}>{r.bills.length ? 'Payments still to pay (' + r.bills.length + ')' : 'Payments still to pay'}</Text><Text style={{ color: '#ff8fab', fontSize: 13, fontWeight: '800' }}>{'- ' + cs() + money(r.total)}</Text></View>
      </View>
      <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>Counts every commitment, fixed bill and subscription that is not paid yet. It shows if you can pay them all on time.</Text>
      {r.status === 'good' && r.bills.length ? <View style={{ marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(94,231,181,.6)', backgroundColor: 'rgba(94,231,181,.12)', padding: 10 }}><Text style={{ color: '#c8ffe8', fontSize: 12.5, lineHeight: 18, fontWeight: '700' }}>{'Your money is in good shape. It covers every payment this month, with ' + cs() + money(r.result) + ' to spare.'}</Text></View> : null}
      {r.status === 'tight' ? <View style={{ marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,196,107,.75)', backgroundColor: 'rgba(255,196,107,.14)', padding: 10 }}><Text style={{ color: '#ffe2ad', fontSize: 12.5, lineHeight: 18, fontWeight: '700' }}>{'Getting tight in ' + r.accTight.map((a) => a.name + ' (' + cs() + money(a.left) + ' left)').join(', ') + ', below the amount you set. Keep an eye on it before the due dates.'}</Text></View> : null}
      {r.short ? <View style={{ marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,143,171,.7)', backgroundColor: 'rgba(255,143,171,.14)', padding: 10 }}><Text style={{ color: '#ffd0da', fontSize: 12.5, lineHeight: 18, fontWeight: '700' }}>{'Your accounts are short by ' + cs() + money(Math.abs(r.result)) + ' for the bills before the end of the month. Move some money in before the due dates.'}</Text></View> : null}
      {!r.short && r.accShort.length ? <View style={{ marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,196,107,.75)', backgroundColor: 'rgba(255,196,107,.14)', padding: 10 }}><Text style={{ color: '#ffe2ad', fontSize: 12.5, lineHeight: 18, fontWeight: '700' }}>Your money is enough in total, but not in every account.</Text></View> : null}
      {r.accShort.map((a) => (<View key={a.id} style={{ marginTop: 8, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,143,171,.55)', backgroundColor: 'rgba(255,143,171,.1)', padding: 10 }}>
        <Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{'Not enough in ' + a.name}</Text>
        <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12, lineHeight: 17, marginTop: 3 }}>{'It pays ' + cs() + money(a.need) + ' (' + a.bills.map((b) => b.name + ', ' + dnice(b.date)).join('; ') + ') but has ' + cs() + money(a.have) + ' to spend.'}</Text>
        <Text style={{ color: '#ff9aa8', fontSize: 12.5, fontWeight: '800', marginTop: 3 }}>{'Short by ' + cs() + money(a.short) + '. Move money in or pay from another account.'}</Text>
      </View>))}
      {r.bills.length || subsOn === 0 ? (
        <Pressable onPress={() => setSubsOn(subsOn === 0 ? 1 : 0)} accessibilityLabel="Count subscriptions" style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.08)', padding: 12 }}>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Count subscriptions</Text><Text style={{ color: 'rgba(255,255,255,.66)', fontSize: 11.5, lineHeight: 16, marginTop: 2 }}>{subsOn === 0 ? 'Subscriptions are left out of this total.' : 'Subscriptions that charge this month are taken off this total.'}</Text></View>
          <Toggle on={subsOn !== 0} colors={['#5ee7b5', '#5ee7b5']} label="Count subscriptions" />
        </Pressable>
      ) : null}
      {r.bills.length ? (
        <Pressable onPress={async () => { const next = warn === 1 ? 0 : 1; setWmsg(''); if (next === 1) { const ok = await askShortAlert(); if (!ok) { setWmsg('Notifications are off for My Life 1.0. Turn them on in your phone settings, then try again.'); return; } } setWarn(next); }} accessibilityLabel="Warn me before the due date" style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.08)' }}>
          <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '800' }}>Warn me before the due date</Text><Text style={{ color: 'rgba(255,255,255,.66)', fontSize: 11.5, lineHeight: 16, marginTop: 2 }}>A notification when an account may not have enough for a payment.</Text></View>
          <Toggle on={warn === 1} colors={['#5ee7b5', '#5ee7b5']} label="Warn me before the due date" />
        </Pressable>
      ) : null}
      {warn === 1 && r.bills.length ? <Pressable onPress={async () => { setWmsg(''); const ok = await testShortAlert(); setWmsg(ok ? 'A test warning will arrive in a few seconds. Leave this screen or lock the phone to see it.' : 'Notifications are off for My Life 1.0. Turn them on in your phone settings, then try again.'); }} accessibilityLabel="Send a test warning" style={{ alignSelf: 'flex-start', marginTop: 8, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.34)', backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>Send a test warning</Text></Pressable> : null}
      {wmsg ? <Text style={{ color: '#ffd593', fontSize: 12, lineHeight: 17, marginTop: 6 }}>{wmsg}</Text> : null}
      {r.bills.length ? (
        <Pressable onPress={() => setOpen(!open)} accessibilityLabel={open ? 'Hide how it is worked out' : 'Show how it is worked out'} style={{ alignSelf: 'flex-start', marginTop: 12, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.34)', backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{open ? 'Hide how it is worked out' : 'Show how it is worked out'}</Text></Pressable>
      ) : null}
      {open && r.bills.length ? (
        <View style={{ marginTop: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.1)', padding: 12 }}>
          <Head n={1} t="Money you can spend" sum={cs() + money(canSpend)} c={W} />
          <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 12, lineHeight: 17, marginTop: 4, marginLeft: 34 }}>{minKept ? 'Your money in accounts, without the minimum balances the banks keep.' : 'Your money in accounts.'}</Text>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.14)', marginVertical: 10 }} />
          <Head n={2} t="Payments still to pay" sum={'-' + cs() + money(r.total)} c="#ff8fab" />
          {subsOn === 0 ? <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 12, lineHeight: 17, marginTop: 4, marginLeft: 34 }}>Subscriptions are not counted.</Text> : null}
          <View style={{ marginTop: 4, marginLeft: 34 }}>
            {r.bills.map((b, i) => (<View key={b.kind + b.name + b.date + i} style={{ paddingVertical: 7, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 13, fontWeight: '700', paddingRight: 10 }}>{b.name}</Text><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{cs() + money(b.amount)}</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 }}><View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1, borderColor: KC[b.kind], backgroundColor: 'rgba(255,255,255,.06)' }}><Text style={{ color: KC[b.kind], fontSize: 10.5, fontWeight: '800' }}>{b.kind}</Text></View><Text style={{ color: b.overdue ? '#ff8fab' : 'rgba(255,255,255,.66)', fontSize: 11.5, fontWeight: b.overdue ? '800' : '600' }}>{(b.overdue ? 'Not paid yet. Was due ' : 'Due ') + dnice(b.date)}</Text></View>
            </View>))}
          </View>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.14)', marginVertical: 10 }} />
          <Head n={3} t="What is left" sum={(r.result < 0 ? '-' : '') + cs() + money(Math.abs(r.result))} c={col} />
          <Text style={{ color: 'rgba(255,255,255,.68)', fontSize: 12, lineHeight: 17, marginTop: 4, marginLeft: 34 }}>Step 1 minus Step 2. Bills you marked as paid are not counted again.</Text>
        </View>
      ) : null}
    </View>
    </View>
  );
}
