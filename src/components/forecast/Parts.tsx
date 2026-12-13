import React, { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Haptics from '../../lib/haptics';
import { View } from 'react-native';
import { Pressable } from '../Press';
import { Text } from '../Txt';
import { Glass } from '../Glass';
import { LineIcon } from '../LineIcon';
import { slideOpen } from '../EditBox';
import { cs } from '../../lib/region';
import { numLoc } from '../../lib/numLoc';

// Shared pieces for every Forecast card: a head with a line icon, the worked-out steps, a coloured result,
// and two fold-outs that teach how to use the card and explain why the result came out that way.

export const GREEN = '#7df0c6', GOLD = '#ffc46b', PINK = '#ff8fab', DIM = 'rgba(255,255,255,.62)';
export const money = (n: number) => (n < 0 ? '−' : '') + cs() + Math.round(Math.abs(n)).toLocaleString(numLoc());
export const money2 = (n: number) => (n < 0 ? '−' : '') + cs() + (Math.round(Math.abs(n) * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mths = (n: number) => n + (n === 1 ? ' month' : ' months');
export const yrsMths = (n: number) => { const y = Math.floor(n / 12), m = n % 12; const p: string[] = []; if (y) p.push(y + (y === 1 ? ' year' : ' years')); if (m) p.push(mths(m)); return p.length ? p.join(' ') : 'less than a month'; };

export function Row({ a, b, c }: { a: string; b: string; c?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 5 }}>
      <Text style={{ flex: 1, color: 'rgba(255,255,255,.82)', fontSize: 12, lineHeight: 16 }}>{a}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ flexShrink: 0, maxWidth: '58%', textAlign: 'right', color: c || '#fff', fontSize: 12.5, fontWeight: '700', lineHeight: 16 }}>{b}</Text>
    </View>
  );
}
export function Step({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 8, borderRadius: 16, paddingVertical: 9, paddingHorizontal: 11, backgroundColor: 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}>
      <Text style={{ color: DIM, fontSize: 11, fontWeight: '700', lineHeight: 15 }}>{t}</Text>
      {children}
    </View>
  );
}
export function Result({ t, s, c = GREEN }: { t: string; s?: string; c?: string }) {
  return (
    <View style={{ marginTop: 8, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 11, backgroundColor: c + '22', borderWidth: 1, borderColor: c + '66' }}>
      <Text style={{ color: c, fontSize: 13.5, fontWeight: '800', lineHeight: 18 }}>{t}</Text>
      {s ? <Text style={{ color: 'rgba(255,255,255,.82)', fontSize: 11.5, lineHeight: 16, marginTop: 3 }}>{s}</Text> : null}
    </View>
  );
}
// A short error buzz when a red note first shows (errors are one of the few things that vibrate in the app).
export function useErrBuzz(err: string) {
  const last = useRef('');
  useEffect(() => { if (err && err !== last.current && Platform.OS !== 'web') { try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch (e) {} } last.current = err; }, [err]);
}
export const Note = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, lineHeight: 15, marginTop: 10 }}>{t}</Text>;
export const Empty = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>{t}</Text>;
export const Sub = ({ t, c = GOLD }: { t: string; c?: string }) => <Text style={{ color: c, fontSize: 12.5, fontWeight: '800', marginTop: 12 }}>{t}</Text>;

// A row of choice chips (one debt, one goal and so on). The chosen one is filled.
export function Chips({ items, sel, onSel }: { items: string[]; sel: number; onSel: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
      {items.map((label, i) => (
        <Pressable key={label + i} onPress={() => { if (i !== sel) { slideOpen(); onSel(i); } }} style={{ maxWidth: '100%', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: sel === i ? 'transparent' : 'rgba(255,255,255,.2)', backgroundColor: sel === i ? '#7c9cff' : 'rgba(255,255,255,.08)' }}>
          <Text numberOfLines={1} style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Fold({ icon, t, open, onPress }: { icon: string; t: string; open: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} fx={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9 }} accessibilityLabel={t}>
      <LineIcon name={icon} c="#8fe9e2" size={17} />
      <Text style={{ flex: 1, color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{t}</Text>
      <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><LineIcon name="chev" c="#8fe9e2" size={16} /></View>
    </Pressable>
  );
}

// how: numbered steps to use the card. why: plain lines that explain the result with the person's own numbers.
export function FCard({ icon, color, title, head, headC = GREEN, how, why, children }: { icon: string; color: string; title: string; head?: string; headC?: string; how: string[]; why: string[]; children: React.ReactNode }) {
  const [open, setOpen] = useState<'' | 'how' | 'why'>('');
  const flip = (k: 'how' | 'why') => { slideOpen(); setOpen(open === k ? '' : k); };
  return (
    <Glass radius={24} style={{ marginTop: 12, paddingVertical: 14, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '2e', borderWidth: 1, borderColor: color + '55' }}><LineIcon name={icon} c={color} size={21} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '800' }}>{title}</Text>
          {head ? <Text style={{ color: headC, fontSize: 12.5, fontWeight: '700', marginTop: 2, lineHeight: 17 }}>{head}</Text> : null}
        </View>
      </View>
      {children}
      <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.09)' }}>
        <Fold icon="info" t="How to use" open={open === 'how'} onPress={() => flip('how')} />
        {open === 'how' ? <View style={{ paddingBottom: 6 }}>{how.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 9, marginTop: i ? 7 : 0 }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(143,233,226,.18)' }}><Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800' }}>{i + 1}</Text></View>
            <Text style={{ flex: 1, color: 'rgba(255,255,255,.85)', fontSize: 12, lineHeight: 17 }}>{s}</Text>
          </View>
        ))}</View> : null}
        <Fold icon="bulb" t="Why this result" open={open === 'why'} onPress={() => flip('why')} />
        {open === 'why' ? <View style={{ paddingBottom: 4 }}>{why.map((s, i) => <Text key={i} style={{ color: 'rgba(255,255,255,.85)', fontSize: 12, lineHeight: 17, marginTop: i ? 7 : 0 }}>{s}</Text>)}</View> : null}
      </View>
    </Glass>
  );
}
