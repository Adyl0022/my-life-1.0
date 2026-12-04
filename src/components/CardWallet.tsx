import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Animated, Easing, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { statusOf, type Doc } from '../lib/documents';

// A wallet for bank cards in Documents: big cards you swipe through, tap to turn over and see the details.
// Only what you typed is shown. The card number stays hidden until you tap the eye, and no code (CVV) is ever kept.
const GAP = 14, RATIO = 1.586;
type Look = { g: [string, string, string]; net: string };
const LOOKS: Record<string, Look> = {
  Visa: { g: ['#16224f', '#2849b8', '#4a7bff'], net: 'VISA' },
  Mastercard: { g: ['#1d1d27', '#3a2a3f', '#8a3b3b'], net: 'MASTERCARD' },
  MyDebit: { g: ['#0c3b4a', '#116d7a', '#25b3a5'], net: 'MYDEBIT' },
  Amex: { g: ['#0e4f55', '#168a86', '#4fd0bd'], net: 'AMEX' },
  Other: { g: ['#2b1f55', '#5b3fb0', '#9a7bff'], net: '' },
};
const lookOf = (d: Doc): Look => LOOKS[(d.fx && d.fx.ctype) || ''] || LOOKS.Other;
const tail = (n?: string) => { const m = (n || '').match(/(\d{4})\s*$/); return m ? m[1] : ''; };
const mmyy = (s?: string) => (s && /^\d{4}-\d{2}/.test(s) ? s.slice(5, 7) + '/' + s.slice(2, 4) : '');

function Contactless({ c = 'rgba(255,255,255,.85)' }: { c?: string }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round">
      <Path d="M8.5 8.5a5 5 0 0 1 0 7" /><Path d="M12 6a8.5 8.5 0 0 1 0 12" /><Path d="M15.5 3.5a12 12 0 0 1 0 17" />
    </Svg>
  );
}
function Chip() {
  return (
    <View style={{ width: 44, height: 33, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,230,170,.7)' }}>
      <LinearGradient colors={['#f6dc9a', '#d9b25f', '#f0cf86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      <View style={{ position: 'absolute', left: 14, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(120,80,10,.45)' }} />
      <View style={{ position: 'absolute', right: 14, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(120,80,10,.45)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 1, backgroundColor: 'rgba(120,80,10,.45)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 11, height: 1, backgroundColor: 'rgba(120,80,10,.45)' }} />
    </View>
  );
}

function Face({ d, w, h, show, setShow }: { d: Doc; w: number; h: number; show: boolean; setShow: (v: boolean) => void }) {
  const L = lookOf(d); const fx = d.fx || {}; const s = statusOf(d); const t = tail(d.number);
  const credit = d.kind === 'Credit card'; const sc = h / 214;
  const dead = (s.n != null && s.n < 0) || fx.cstatus === 'Expired' || fx.cstatus === 'Blocked' || fx.cstatus === 'Replaced';
  const bank = fx.bank || d.title; const holder = (fx.holder || '').toUpperCase();
  return (
    <View style={{ width: w, height: h, borderRadius: 22 * sc + 4, overflow: 'hidden' }}>
      <LinearGradient colors={L.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: -w * 0.18, top: -h * 0.45, width: w * 0.8, height: w * 0.8, borderRadius: w, backgroundColor: 'rgba(255,255,255,.08)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: w * 0.12, bottom: -h * 0.7, width: w * 0.9, height: w * 0.9, borderRadius: w, backgroundColor: 'rgba(255,255,255,.05)' }} />
      <LinearGradient colors={['rgba(255,255,255,.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0.6 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {dead ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,10,20,.38)' }} /> : null}
      <View style={{ flex: 1, padding: 20 * sc }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 17 * sc, fontWeight: '800', letterSpacing: 0.3 }}>{bank}</Text>
          <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.2)' }}><Text style={{ color: '#fff', fontSize: 10.5 * sc, fontWeight: '800', letterSpacing: 1 }}>{dead ? (s.n != null && s.n < 0 ? 'EXPIRED' : (fx.cstatus || '').toUpperCase()) : credit ? 'CREDIT' : 'DEBIT'}</Text></View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 * sc }}>
          <Chip /><Contactless />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 'auto' as any }}>
          <Text style={{ flex: 1, color: '#fff', fontSize: 19 * sc, fontWeight: '700', letterSpacing: 2.2 }}>{'••••  ••••  ••••  '}{show && t ? t : '••••'}</Text>
          {t ? (
            <Pressable onPress={() => setShow(!show)} hitSlop={10} accessibilityLabel={show ? 'Hide last 4 digits' : 'Show last 4 digits'}>
              <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.2)' }}><Text style={{ color: '#fff', fontSize: 11 * sc, fontWeight: '800' }}>{show ? 'Hide' : 'Show'}</Text></View>
            </Pressable>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 * sc }}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>CARD HOLDER</Text>
            <Text numberOfLines={1} style={{ color: '#fff', fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1, marginTop: 1 }}>{holder || 'YOUR NAME'}</Text>
          </View>
          <View style={{ marginRight: 8 }}>
            <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>VALID THRU</Text>
            <Text style={{ color: '#fff', fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1, marginTop: 1 }}>{mmyy(d.expiry) || '--/--'}</Text>
          </View>
          {L.net ? <Text style={{ color: '#fff', fontSize: 11.5 * sc, fontWeight: '800', fontStyle: 'italic', letterSpacing: 0.4 }}>{L.net}</Text> : null}
        </View>
      </View>
    </View>
  );
}

function Back({ d, w, h, onOpen }: { d: Doc; w: number; h: number; onOpen: () => void }) {
  const L = lookOf(d); const fx = d.fx || {}; const s = statusOf(d); const sc = h / 214;
  const rows: [string, string][] = [['Type', (d.kind || 'Card') + (fx.ctype ? ' · ' + fx.ctype : '')], ['Account', fx.acct || ''], ['Currency', fx.cur || ''], ['Status', fx.cstatus || ''], ['Expires', s.n == null ? 'No expiry' : s.txt]].filter((r) => r[1]) as [string, string][];
  return (
    <View style={{ width: w, height: h, borderRadius: 22 * sc + 4, overflow: 'hidden' }}>
      <LinearGradient colors={[L.g[2], L.g[1], L.g[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <View style={{ height: 34 * sc, backgroundColor: 'rgba(8,8,16,.85)', marginTop: 18 * sc }} />
      <View style={{ paddingHorizontal: 18 * sc, paddingTop: 10 * sc, flex: 1 }}>
        <Text numberOfLines={1} style={{ color: '#fff', fontSize: 14 * sc, fontWeight: '800' }}>{fx.nick || fx.bank || d.title}</Text>
        {rows.slice(0, 4).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 * sc }}>
            <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 11.5 * sc }}>{k}</Text>
            <Text numberOfLines={1} style={{ color: '#fff', fontSize: 11.5 * sc, fontWeight: '700', marginLeft: 10, flexShrink: 1 }}>{v}</Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' as any, marginBottom: 12 * sc }}>
          <Text style={{ flex: 1, color: 'rgba(255,255,255,.72)', fontSize: 9.5 * sc, lineHeight: 13 * sc }}>Your 3 digit code is never kept here.</Text>
          <Pressable onPress={onOpen} accessibilityLabel={'Open ' + d.title} hitSlop={8}>
            <View style={{ paddingVertical: 7 * sc, paddingHorizontal: 14 * sc, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.95)' }}><Text style={{ color: '#1b1340', fontSize: 12 * sc, fontWeight: '800' }}>Open ›</Text></View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function WalletCard({ d, w, h, active, onOpen }: { d: Doc; w: number; h: number; active: boolean; onOpen: () => void }) {
  const flip = useRef(new Animated.Value(0)).current; const [on, setOn] = useState(false); const [show, setShow] = useState(false);
  const go = (to: boolean) => { setOn(to); Animated.timing(flip, { toValue: to ? 1 : 0, duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(); };
  useEffect(() => { if (!active) { if (on) go(false); if (show) setShow(false); } }, [active]);
  const rf = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }), rb = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const lift = flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.04, 1] });
  const hide: any = { backfaceVisibility: 'hidden', position: 'absolute', left: 0, top: 0 };
  return (
    <Pressable onPress={() => { if (!active) return; go(!on); }} accessibilityLabel={(on ? 'Turn back ' : 'See details of ') + d.title} style={{ width: w, height: h }}>
      <Animated.View style={{ width: w, height: h, transform: [{ scale: lift }] }}>
        <Animated.View style={{ ...hide, transform: [{ perspective: 1200 }, { rotateY: rf }] }}><Face d={d} w={w} h={h} show={show} setShow={setShow} /></Animated.View>
        <Animated.View style={{ ...hide, transform: [{ perspective: 1200 }, { rotateY: rb }] }}><Back d={d} w={w} h={h} onOpen={onOpen} /></Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export function CardWallet({ docs: all, onOpen }: { docs: Doc[]; onOpen: (d: Doc) => void }) {
  // Cards that still work come first; ended ones go to the back of the wallet.
  const docs = useMemo(() => { const dead = (d: Doc) => { const s = statusOf(d); return (s.n != null && s.n < 0) || ((d.fx || {}).cstatus && ['Expired', 'Blocked', 'Replaced'].indexOf((d.fx || {}).cstatus as string) >= 0) ? 1 : 0; }; return all.slice().sort((a, b) => dead(a) - dead(b) || a.title.localeCompare(b.title)); }, [all]);
  const { width: sw } = useWindowDimensions();
  const pw = Math.min(sw, 520) - 40; const w = Math.round(pw * 0.86), h = Math.round(w / RATIO), step = w + GAP, side = (pw - w) / 2;
  const x = useRef(new Animated.Value(0)).current; const [idx, setIdx] = useState(0);
  const n = docs.length; const dots = useMemo(() => Array.from({ length: n }), [n]);
  useEffect(() => { if (idx > n - 1) setIdx(Math.max(0, n - 1)); }, [n]);
  return (
    <View style={{ marginTop: 16, marginHorizontal: -20 }}>
      <Animated.ScrollView
        horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: (Math.min(sw, 520) - w) / 2, paddingVertical: 12 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true, listener: (e: any) => { const i = Math.round(e.nativeEvent.contentOffset.x / step); if (i !== idx && i >= 0 && i < n) setIdx(i); } })}
      >
        {docs.map((d, i) => {
          const r = [(i - 1) * step, i * step, (i + 1) * step];
          const scale = x.interpolate({ inputRange: r, outputRange: [0.9, 1, 0.9], extrapolate: 'clamp' });
          const opacity = x.interpolate({ inputRange: r, outputRange: [0.55, 1, 0.55], extrapolate: 'clamp' });
          const ty = x.interpolate({ inputRange: r, outputRange: [10, 0, 10], extrapolate: 'clamp' });
          return (
            <Animated.View key={d.id} style={{ width: w, height: h, marginRight: i < n - 1 ? GAP : 0, opacity, transform: [{ translateY: ty }, { scale }], shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8 }}>
              <WalletCard d={d} w={w} h={h} active={i === idx} onOpen={() => onOpen(d)} />
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 }}>
        {dots.map((_, i) => <View key={i} style={{ width: i === idx ? 18 : 6, height: 6, borderRadius: 6, backgroundColor: i === idx ? '#8fe9e2' : 'rgba(255,255,255,.3)' }} />)}
      </View>
      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>{n > 1 ? 'Swipe to see your cards. Tap a card to turn it over.' : 'Tap the card to turn it over.'}</Text>
    </View>
  );
}
