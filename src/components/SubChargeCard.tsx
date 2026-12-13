import React, { useState } from 'react';
import { View, Platform } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../lib/haptics';
import { Text } from './Txt';
import { LineIcon } from './LineIcon';
import { slideOpen } from './EditBox';
import { pendingCharge, rm, num, type SubStore } from '../lib/subs';

const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const SHOW = 3;

/** When subscription charge days have come, ask whether each was charged and, if so, add it to your spending. One subscription asks directly; several show as a list with a Mark all button. */
export function SubChargeCard({ subs, setSubs, nextId, addSpends, today, accName, accWarn }: { subs: SubStore; setSubs: (s: SubStore) => void; nextId: number; addSpends: (sp: any[]) => void; today: string; accName?: (id?: number) => string; accWarn?: (id: number | undefined, amt: number) => string }) {
  const [all, setAll] = useState(false);
  const list = (subs && subs.subs) || [];
  const hit = list.map((s) => ({ s, c: pendingCharge(s, today) })).filter((x) => x.c);
  if (!hit.length) return null;
  const one = hit.length === 1; const shown = all || hit.length <= SHOW + 1 ? hit : hit.slice(0, SHOW);
  const total = hit.reduce((a, x) => a + num(x.s.price), 0);
  const anOf = (id?: number) => (accName ? accName(id) : '');
  const run = (items: typeof hit, add: boolean) => {
    buzz(); slideOpen();
    if (add) addSpends(items.map((x, i) => ({ id: nextId + i, name: x.s.name, cat: 'Bills', amt: num(x.s.price), date: x.c, note: 'Subscription', ...(x.s.acc && anOf(x.s.acc) ? { acc: x.s.acc } : {}) })));
    const rec: Record<number, string> = {}; items.forEach((x) => { rec[x.s.id] = x.c; });
    setSubs({ ...subs, subs: list.map((x) => (rec[x.id] ? { ...x, rec: rec[x.id] } : x)) });
  };
  const sums: Record<number, number> = {}; hit.forEach((x) => { if (x.s.acc && anOf(x.s.acc)) sums[x.s.acc] = (sums[x.s.acc] || 0) + num(x.s.price); });
  const warn = accWarn ? Object.keys(sums).map((k) => accWarn(Number(k), sums[Number(k)])).find((w) => !!w) || '' : '';
  const anyAcc = hit.some((x) => x.s.acc && anOf(x.s.acc));
  const lateOf = (c: string) => { const a = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)), b = Date.UTC(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8, 10)); return Math.max(0, Math.round((a - b) / 864e5)); };
  const Row = ({ x }: { x: (typeof hit)[0] }) => {
    const late = lateOf(x.c); const an = x.s.acc ? anOf(x.s.acc) : '';
    return (
      <View style={{ marginTop: 8, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(20,8,24,.28)', padding: 11 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 15, fontWeight: '800' }}>{x.s.name}</Text>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800', flexShrink: 0 }}>{rm(num(x.s.price))}</Text>
        </View>
        {an ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 3 }}>{'From ' + an}</Text> : null}
        <View style={{ alignSelf: 'flex-start', marginTop: 7, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: late > 0 ? 'rgba(255,60,90,.4)' : 'rgba(255,255,255,.16)' }}>
          <Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '800' }}>{late > 0 ? 'Late by ' + late + (late === 1 ? ' day' : ' days') : 'Due today'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <Pressable onPress={() => run([x], false)} accessibilityLabel={'Not charged this time: ' + x.s.name} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <View style={{ height: 38, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,.28)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>Not this time</Text></View>
          </Pressable>
          <Pressable onPress={() => run([x], true)} accessibilityLabel={'Add ' + x.s.name + ' to my spending'} style={({ pressed }) => ({ flex: 1.4, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <View style={{ height: 38, borderRadius: 12, backgroundColor: '#ff8fab', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#2a0a14', fontSize: 13, fontWeight: '800' }}>Charged</Text></View>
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
            <Text style={{ color: '#ffb3c0', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{one ? 'SUBSCRIPTION CHARGE' : 'SUBSCRIPTION CHARGES · ' + hit.length}</Text>
            <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800', marginTop: 2 }}>{one ? 'Was it charged?' : rm(total) + ' charged?'}</Text>
          </View>
        </View>
        {shown.map((x) => <Row key={x.s.id} x={x} />)}
        {hit.length > shown.length || (all && hit.length > SHOW + 1) ? (
          <Pressable onPress={() => { buzz(); slideOpen(); setAll(!all); }} accessibilityLabel={all ? 'Show fewer' : 'See all subscription charges'} style={{ paddingVertical: 10, alignItems: 'center' }}>
            <Text style={{ color: '#ffb3c0', fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show fewer' : 'See all ' + hit.length}</Text>
          </Pressable>
        ) : null}
        <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, lineHeight: 16, marginTop: 8 }}>{anyAcc ? 'Charged adds it to your spending under Bills and takes it off the account in My Accounts. Nothing changes until you tap.' : "Charged adds it to your spending so Money Left, Today's spending and Spending by category stay right. It is saved under Bills."}</Text>
        {warn ? <Text style={{ color: '#ffc46b', fontSize: 11.5, lineHeight: 16, marginTop: 6 }}>{warn}</Text> : null}
        {!one ? (
          <Pressable onPress={() => run(hit, true)} accessibilityLabel={'Mark all ' + hit.length + ' as charged'} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
            <View style={{ height: 44, borderRadius: 14, backgroundColor: '#ff8fab', alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#2a0a14', fontSize: 14, fontWeight: '800', paddingHorizontal: 10 }}>{'Mark all as charged · ' + rm(total)}</Text></View>
          </Pressable>
        ) : null}
      </LinearGradient>
    </View>
  );
}
