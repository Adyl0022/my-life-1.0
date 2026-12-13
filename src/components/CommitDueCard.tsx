import React, { useState } from 'react';
import { View, Platform } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../lib/haptics';
import { Text } from './Txt';
import { LineIcon } from './LineIcon';
import { slideOpen } from './EditBox';
import { cs } from '../lib/region';
import { DebtData, Debt, pendingBill, amountDue, ymOf, dueDay } from '../lib/debts';

const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const fmt = (n: number) => cs() + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SHOW = 3;

/** Commitments linked to an account that have reached their due day and are not ticked yet. One tap on Paid ticks it for this month and takes it off the account. */
export function CommitDueCard({ data, setData, accName, accWarn }: { data: DebtData; setData: (d: DebtData) => void; accName: (id?: number) => string; accWarn?: (id: number | undefined, amt: number) => string }) {
  const [all, setAll] = useState(false);
  const now = new Date(); const ym = ymOf(now);
  const list = (data && data.debts) || [];
  const hit = list.filter((x) => pendingBill(x, ym, now.getDate(), (id) => !!accName(id)));
  if (!hit.length) return null;
  const shown = all || hit.length <= SHOW + 1 ? hit : hit.slice(0, SHOW);
  const total = hit.reduce((a, x) => a + amountDue(x, ym), 0);
  const apply = (ids: number[], mode: 'pay' | 'skip') => { buzz(); slideOpen(); setData({ ...data, debts: list.map((y) => (ids.indexOf(y.id) < 0 ? y : mode === 'pay' ? { ...y, paid: { ...(y.paid || {}), [ym]: amountDue(y, ym) } } : { ...y, skip: ym })) }); };
  const sums: Record<number, number> = {}; hit.forEach((x) => { sums[x.acc as number] = (sums[x.acc as number] || 0) + amountDue(x, ym); });
  const warn = accWarn ? Object.keys(sums).map((k) => accWarn(Number(k), sums[Number(k)])).find((w) => !!w) || '' : '';
  const one = hit.length === 1;
  const lateN = (x: Debt) => Math.max(0, now.getDate() - dueDay(x, now.getFullYear(), now.getMonth()));
  const Row = ({ x }: { x: Debt }) => {
    const late = lateN(x);
    return (
      <View style={{ marginTop: 8, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(20,8,24,.28)', padding: 11 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 15, fontWeight: '800' }}>{x.name}</Text>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800', flexShrink: 0 }}>{fmt(amountDue(x, ym))}</Text>
        </View>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 3 }}>{'From ' + accName(x.acc)}</Text>
        <View style={{ alignSelf: 'flex-start', marginTop: 7, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: late > 0 ? 'rgba(255,60,90,.4)' : 'rgba(255,255,255,.16)' }}>
          <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '800' }}>{late > 0 ? 'Late by ' + late + (late === 1 ? ' day' : ' days') : 'Due today'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Pressable onPress={() => apply([x.id], 'skip')} accessibilityLabel={'Not paid yet: ' + x.name} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <View style={{ height: 38, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.28)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>Not yet</Text></View>
          </Pressable>
          <Pressable onPress={() => apply([x.id], 'pay')} accessibilityLabel={'Mark ' + x.name + ' as paid'} style={({ pressed }) => ({ flex: 1.4, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <View style={{ height: 38, borderRadius: 12, backgroundColor: '#ff8fab', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#2a0a14', fontSize: 13, fontWeight: '800' }}>Paid</Text></View>
          </Pressable>
        </View>
      </View>
    );
  };
  return (
    <View style={{ marginTop: 12, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,107,129,.6)' }}>
      <LinearGradient colors={['rgba(255,107,129,.26)', 'rgba(214,63,100,.2)', 'rgba(183,148,255,.16)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}><LineIcon name="repeat" c="#fff" size={22} w={1.7} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#ffb3c0', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{one ? 'COMMITMENT DUE' : 'COMMITMENTS DUE · ' + hit.length}</Text>
            <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800', marginTop: 2 }}>{one ? 'Did you pay it?' : fmt(total) + ' to pay'}</Text>
          </View>
        </View>
        {shown.map((x) => <Row key={x.id} x={x} />)}
        {hit.length > shown.length || (all && hit.length > SHOW + 1) ? (
          <Pressable onPress={() => { buzz(); slideOpen(); setAll(!all); }} accessibilityLabel={all ? 'Show fewer' : 'See all commitments due'} style={{ paddingVertical: 10, alignItems: 'center' }}>
            <Text style={{ color: '#ffb3c0', fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show fewer' : 'See all ' + hit.length}</Text>
          </Pressable>
        ) : null}
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>Paid ticks it for this month and takes it off the account in My Accounts. Nothing changes until you tap.</Text>
        {warn ? <Text style={{ color: '#ff8fab', fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{warn}</Text> : null}
        {!one ? (
          <Pressable onPress={() => apply(hit.map((x) => x.id), 'pay')} accessibilityLabel={'Mark all ' + hit.length + ' as paid'} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
            <View style={{ height: 44, borderRadius: 14, backgroundColor: '#ff8fab', alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#2a0a14', fontSize: 14, fontWeight: '800', paddingHorizontal: 10 }}>{'Mark all as paid · ' + fmt(total)}</Text></View>
          </Pressable>
        ) : null}
      </LinearGradient>
    </View>
  );
}
