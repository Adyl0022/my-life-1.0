import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useStored } from '../lib/store';
import { View, Image, Animated, Easing, Platform, AccessibilityInfo, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { statusOf, type Doc } from '../lib/documents';
import { code128 } from '../lib/code128';
import { CardPattern } from './CardPattern';
import { designsFor, walletKind, lookOf, netOf, lastFour, mmyy, holderOf, initials, groupedNumber, defaultTheme, type Theme, type WalletKind } from '../lib/cardLook';

// The Documents wallet: cards you swipe through and tap to turn over. Cards are drawn on the phone from what you typed.
// The number stays hidden until you tap Show, and no security code (CVV) is ever kept.
const GAP = 14, RATIO = 1.586;

/** Words for a card that ends within 30 days. */
const soonOf = (d: Doc): string => { if (isDead(d)) return ''; const n = statusOf(d).n; return n != null && n >= 0 && n <= 30 ? (n === 0 ? 'ENDS TODAY' : n + (n === 1 ? ' DAY LEFT' : ' DAYS LEFT')) : ''; };
const isDead = (d: Doc) => { const s = statusOf(d); const st = (d.fx || {}).cstatus; return (s.n != null && s.n < 0) || st === 'Expired' || st === 'Blocked' || st === 'Replaced'; };

function Contactless({ c }: { c: string }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round">
      <Path d="M8.5 8.5a5 5 0 0 1 0 7" /><Path d="M12 6a8.5 8.5 0 0 1 0 12" /><Path d="M15.5 3.5a12 12 0 0 1 0 17" />
    </Svg>
  );
}
function Chip() {
  const ln = 'rgba(120,80,10,.45)';
  return (
    <View style={{ width: 44, height: 33, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,230,170,.7)' }}>
      <LinearGradient colors={['#f6dc9a', '#d9b25f', '#f0cf86']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      <View style={{ position: 'absolute', left: 14, top: 0, bottom: 0, width: 1, backgroundColor: ln }} />
      <View style={{ position: 'absolute', right: 14, top: 0, bottom: 0, width: 1, backgroundColor: ln }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 1, backgroundColor: ln }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 11, height: 1, backgroundColor: ln }} />
    </View>
  );
}

/** The card body: colour, soft circles, a gloss and a slow shine that crosses the card you are looking at. */
function Frame({ t, w, h, dead, active, children }: { t: Theme; w: number; h: number; dead: boolean; active: boolean; children: React.ReactNode }) {
  const sc = h / 214; const sh = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { sh.setValue(0); return; }
    const l = Animated.loop(Animated.sequence([Animated.timing(sh, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(5200), Animated.timing(sh, { toValue: 0, duration: 0, useNativeDriver: true })]));
    l.start(); return () => l.stop();
  }, [active]);
  const tx = sh.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.6, w * 1.2] });
  return (
    <View style={{ width: w, height: h, borderRadius: 22 * sc + 4, overflow: 'hidden' }}>
      <LinearGradient colors={t.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <CardPattern id={t.pat} ink={t.ink === '#ffffff' ? '#ffffff' : '#3a2a08'} />
      <LinearGradient colors={['rgba(255,255,255,.24)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0.6 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {active ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -10, bottom: -10, width: w * 0.28, transform: [{ translateX: tx }, { skewX: '-20deg' }] }}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
        </Animated.View>
      ) : null}
      {dead ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,10,20,.38)' }} /> : null}
      {children}
    </View>
  );
}
/** The little label on a card. Yellow when the card ends within 30 days, red within 7 days or when it has ended, like the tasks. */
const toneOf = (d: Doc): 'amber' | 'red' | undefined => { if (isDead(d)) return 'red'; const n = statusOf(d).n; return n != null && n >= 0 && n <= 7 ? 'red' : n != null && n >= 0 && n <= 30 ? 'amber' : undefined; };
const Pill = ({ t, label, sc, tone }: { t: Theme; label: string; sc: number; tone?: 'amber' | 'red' }) => {
  // Like the priority tags on tasks: a clear tinted background, a thin border and coloured words.
  const on = t.ink === '#ffffff'; const c = tone === 'red' ? (on ? '#ffb3bc' : '#b3162a') : tone === 'amber' ? (on ? '#ffe0a8' : '#8a5a00') : t.ink;
  const bg = tone === 'red' ? 'rgba(255,107,125,.36)' : tone === 'amber' ? 'rgba(255,196,107,.34)' : on ? 'rgba(255,255,255,.2)' : 'rgba(28,32,48,.14)';
  const bd = tone === 'red' ? 'rgba(255,140,155,.75)' : tone === 'amber' ? 'rgba(255,205,130,.75)' : 'transparent';
  return (
    <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: bg, borderWidth: tone ? 1 : 0, borderColor: bd }}><Text style={{ color: c, fontSize: 10.5 * sc, fontWeight: '800', letterSpacing: 1 }}>{label}</Text></View>
  );
};
const Eye = ({ t, on, set, sc, what }: { t: Theme; on: boolean; set: (v: boolean) => void; sc: number; what: string }) => (
  <Pressable onPress={() => set(!on)} hitSlop={10} accessibilityLabel={(on ? 'Hide ' : 'Show ') + what}>
    <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: t.ink === '#ffffff' ? 'rgba(255,255,255,.2)' : 'rgba(28,32,48,.14)' }}><Text style={{ color: t.ink, fontSize: 11 * sc, fontWeight: '800' }}>{on ? 'Hide' : 'Show'}</Text></View>
  </Pressable>
);

// ---- Bank card: chip, number in the network's groups, holder, valid thru, network name ----
function BankFace({ d, t, w, h, show, setShow, active }: { d: Doc; t: Theme; w: number; h: number; show: boolean; setShow: (v: boolean) => void; active: boolean }) {
  const fx = d.fx || {}; const sc = h / 214; const n = netOf(d); const s = statusOf(d); const tail = lastFour(d.number); const dead = isDead(d);
  const credit = d.kind === 'Credit card'; const holder = holderOf(d).toUpperCase(); const bank = fx.bank || d.title;
  return (
    <Frame t={t} w={w} h={h} dead={dead} active={active}>
      <View style={{ flex: 1, padding: 20 * sc }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
            {fx.lmode === 'bank' && d.logo ? <Image source={{ uri: d.logo }} resizeMode="cover" style={{ width: 32 * sc, height: 32 * sc, borderRadius: 8 * sc, marginRight: 9 * sc, backgroundColor: 'rgba(255,255,255,.9)' }} /> : null}
            <Text numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 17 * sc, fontWeight: fx.lstyle === 'Light' ? '400' : '800', letterSpacing: 0.3, textTransform: fx.lstyle === 'Capitals' ? 'uppercase' : 'none' } as any}>{bank}</Text>
          </View>
          <Pill t={t} sc={sc} tone={toneOf(d)} label={dead ? (s.n != null && s.n < 0 ? 'EXPIRED' : (fx.cstatus || '').toUpperCase()) : soonOf(d) || (credit ? 'CREDIT' : 'DEBIT')} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 * sc }}><Chip /><Contactless c={t.ink} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 'auto' as any }}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 18 * sc, fontWeight: '700', letterSpacing: 1.6, textShadowColor: 'rgba(0,0,0,.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{groupedNumber(n.groups, tail, show)}</Text>
          {tail ? <View style={{ marginLeft: 8 }}><Eye t={t} on={show} set={setShow} sc={sc} what="last 4 digits" /></View> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 * sc }}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>CARD HOLDER</Text>
            <Text numberOfLines={1} style={{ color: t.ink, fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1, marginTop: 1 }}>{holder || 'YOUR NAME'}</Text>
          </View>
          <View style={{ marginRight: 10 }}>
            <Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>VALID THRU</Text>
            <Text style={{ color: t.ink, fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1, marginTop: 1 }}>{mmyy(d.expiry) || '--/--'}</Text>
          </View>
          {fx.lmode === 'net' && d.nlogo ? <Image source={{ uri: d.nlogo }} resizeMode="contain" style={{ width: 40 * sc, height: 28 * sc, borderRadius: 5 * sc }} /> : n.mark ? <Text numberOfLines={1} style={{ color: t.ink, fontSize: 11.5 * sc, fontWeight: '800', fontStyle: 'italic', letterSpacing: 0.4, maxWidth: w * 0.3 }}>{n.mark}</Text> : null}
        </View>
      </View>
    </Frame>
  );
}

// ---- Member card: shop or club name, level, big monogram, member number ----
function MemberFace({ d, t, w, h, show, setShow, active }: { d: Doc; t: Theme; w: number; h: number; show: boolean; setShow: (v: boolean) => void; active: boolean }) {
  const fx = d.fx || {}; const sc = h / 214; const org = fx.org || d.title; const holder = holderOf(d); const num = (d.number || '').trim(); const dead = isDead(d);
  const shown = num ? (show ? num : '•••• ' + lastFour(num)) : '';
  return (
    <Frame t={t} w={w} h={h} dead={dead} active={active}>
      <Text pointerEvents="none" style={{ position: 'absolute', right: 14 * sc, top: 22 * sc, color: t.ink, opacity: 0.13, fontSize: 150 * sc, fontWeight: '800' }}>{(org.charAt(0) || 'M').toUpperCase()}</Text>
      <View style={{ flex: 1, padding: 20 * sc }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 21 * sc, fontWeight: '800', letterSpacing: 0.2 }}>{org}</Text>
          <Pill t={t} sc={sc} tone={toneOf(d)} label={dead ? 'ENDED' : soonOf(d) || (fx.tier || 'MEMBER').toUpperCase()} />
        </View>
        <Text style={{ color: t.soft, fontSize: 9.5 * sc, fontWeight: '800', letterSpacing: 1.4, marginTop: 4 * sc }}>MEMBER CARD</Text>
        <View style={{ marginTop: 'auto' as any }}>
          {num ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 18 * sc, fontWeight: '700', letterSpacing: 1.6, textShadowColor: 'rgba(0,0,0,.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>{shown}</Text>
              <View style={{ marginLeft: 8 }}><Eye t={t} on={show} set={setShow} sc={sc} what="member number" /></View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 * sc }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>MEMBER</Text>
              <Text numberOfLines={1} style={{ color: t.ink, fontSize: 13 * sc, fontWeight: '700', letterSpacing: 0.6, marginTop: 1 }}>{holder || 'Your name'}</Text>
            </View>
            {d.expiry ? <View><Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>VALID THRU</Text><Text style={{ color: t.ink, fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1, marginTop: 1 }}>{mmyy(d.expiry)}</Text></View> : null}
          </View>
        </View>
      </View>
    </Frame>
  );
}

// ---- ID style card: a top band, a round photo place with the initials, name, number and valid thru ----
function IdFace({ d, t, w, h, show, setShow, active }: { d: Doc; t: Theme; w: number; h: number; show: boolean; setShow: (v: boolean) => void; active: boolean }) {
  const fx = d.fx || {}; const sc = h / 214; const holder = holderOf(d); const num = (d.number || '').trim(); const dead = isDead(d);
  const shown = num ? (show ? num : '•••• ' + lastFour(num)) : '';
  const issuer = fx.auth || fx.inst || fx.provider || fx.place || fx.employer || fx.country || '';
  return (
    <Frame t={t} w={w} h={h} dead={dead} active={active}>
      <View style={{ height: 40 * sc, paddingHorizontal: 18 * sc, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: t.ink === '#ffffff' ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.35)' }}>
        <Text numberOfLines={1} style={{ flex: 1, color: t.ink, fontSize: 11.5 * sc, fontWeight: '800', letterSpacing: 1.4 }}>{(d.kind || d.title).toUpperCase()}</Text>
        {dead || soonOf(d) ? <Pill t={t} sc={sc} tone={toneOf(d)} label={dead ? 'ENDED' : soonOf(d)} /> : <Svg width={20 * sc} height={20 * sc} viewBox="0 0 24 24" fill="none" stroke={t.ink} strokeWidth={1.7}><Path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z" /></Svg>}
      </View>
      <View style={{ flex: 1, flexDirection: 'row', padding: 16 * sc, gap: 14 * sc, alignItems: 'center' }}>
        <View style={{ width: 70 * sc, height: 84 * sc, borderRadius: 14 * sc, backgroundColor: t.ink === '#ffffff' ? 'rgba(255,255,255,.18)' : 'rgba(28,32,48,.12)', borderWidth: 1, borderColor: t.ink === '#ffffff' ? 'rgba(255,255,255,.35)' : 'rgba(28,32,48,.25)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.ink, fontSize: 26 * sc, fontWeight: '800' }}>{initials(holder) || '?'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={2} style={{ color: t.ink, fontSize: 16 * sc, fontWeight: '800', letterSpacing: 0.3 }}>{holder || 'Your name'}</Text>
          {num ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 * sc }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, color: t.ink, fontSize: 13 * sc, fontWeight: '700', letterSpacing: 1 }}>{shown}</Text>
              <View style={{ marginLeft: 8 }}><Eye t={t} on={show} set={setShow} sc={sc} what="number" /></View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 16 * sc, marginTop: 8 * sc }}>
            {d.expiry ? <View><Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>VALID THRU</Text><Text style={{ color: t.ink, fontSize: 12.5 * sc, fontWeight: '700', marginTop: 1 }}>{d.expiry.split('-').reverse().join('/')}</Text></View> : null}
            {issuer ? <View style={{ flexShrink: 1 }}><Text style={{ color: t.soft, fontSize: 8.5 * sc, fontWeight: '800', letterSpacing: 1 }}>ISSUED BY</Text><Text numberOfLines={1} style={{ color: t.ink, fontSize: 12.5 * sc, fontWeight: '700', marginTop: 1 }}>{issuer}</Text></View> : null}
          </View>
        </View>
      </View>
    </Frame>
  );
}

// ---- Back of any card: details, and for a member card the barcode (after you tap Show on the front) ----
function Bars({ text, w, h }: { text: string; w: number; h: number }) {
  const bits = code128(text); if (!bits) return null; const u = w / bits.length;
  const rects: React.ReactNode[] = []; let i = 0;
  while (i < bits.length) { if (bits[i] === '1') { let j = i; while (j < bits.length && bits[j] === '1') j++; rects.push(<Rect key={i} x={i * u} y={0} width={(j - i) * u} height={h} fill="#111" />); i = j; } else i++; }
  return <Svg width={w} height={h}>{rects}</Svg>;
}
function Back({ d, wk, t, w, h, show, onOpen }: { d: Doc; wk: WalletKind; t: Theme; w: number; h: number; show: boolean; onOpen?: () => void }) {
  const fx = d.fx || {}; const s = statusOf(d); const sc = h / 214; const num = (d.number || '').trim();
  const rows: [string, string][] = (wk === 'bank'
    ? [['Type', (d.kind || 'Card') + (fx.ctype ? ' · ' + fx.ctype : '')], ['Account', fx.acct || ''], ['Currency', fx.cur || ''], ['Status', fx.cstatus || ''], ['Expires', s.n == null ? 'No expiry' : s.txt]]
    : wk === 'member' ? [['Shop or club', fx.org || ''], ['Level', fx.tier || ''], ['Expires', s.n == null ? 'No expiry' : s.txt]]
    : [['Type', d.kind || ''], ['Country', fx.country || ''], ['Issued by', fx.auth || fx.inst || ''], ['Status', fx.status || ''], ['Expires', s.n == null ? 'No expiry' : s.txt]]).filter((r) => r[1]) as [string, string][];
  const barcode = wk === 'member' && num && show ? code128(num) : '';
  return (
    <View style={{ width: w, height: h, borderRadius: 22 * sc + 4, overflow: 'hidden' }}>
      <LinearGradient colors={[t.g[2], t.g[1], t.g[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <CardPattern id={t.pat} ink={t.ink === '#ffffff' ? '#ffffff' : '#3a2a08'} />
      {wk === 'bank' ? <View style={{ height: 34 * sc, backgroundColor: 'rgba(8,8,16,.85)', marginTop: 18 * sc }} /> : <View style={{ height: 14 * sc }} />}
      <View style={{ paddingHorizontal: 18 * sc, paddingTop: 8 * sc, flex: 1 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 14 * sc, fontWeight: '800' }}>{fx.nick || fx.bank || fx.org || d.title}</Text>
        {rows.slice(0, barcode ? 2 : 4).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 * sc }}>
            <Text style={{ color: t.soft, fontSize: 11.5 * sc }}>{k}</Text>
            <Text numberOfLines={1} style={{ color: t.ink, fontSize: 11.5 * sc, fontWeight: '700', marginLeft: 10, flexShrink: 1 }}>{v}</Text>
          </View>
        ))}
        {wk === 'member' ? (
          barcode ? (
            <View style={{ marginTop: 8 * sc, backgroundColor: '#fff', borderRadius: 8, paddingVertical: 5 * sc, alignItems: 'center' }}><Bars text={num} w={Math.min(w - 60 * sc, 240)} h={30 * sc} /><Text style={{ color: '#111', fontSize: 9 * sc, letterSpacing: 1.5, marginTop: 1 }}>{num}</Text></View>
          ) : num ? <Text style={{ color: t.soft, fontSize: 10 * sc, marginTop: 8 * sc }}>Turn back, tap Show on the front, then turn over again to see the barcode.</Text> : null
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' as any, marginBottom: 10 * sc }}>
          <Text style={{ flex: 1, color: t.soft, fontSize: 9.5 * sc, lineHeight: 13 * sc }}>{wk === 'bank' ? 'Your ' + (fx.ctype === 'Amex' ? '4' : '3') + ' digit code is never kept here.' : 'Made on this phone from what you typed.'}</Text>
          {onOpen ? <Pressable onPress={onOpen} accessibilityLabel={'Open ' + d.title} hitSlop={8}>
            <View style={{ paddingVertical: 7 * sc, paddingHorizontal: 14 * sc, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.95)' }}><Text style={{ color: '#1b1340', fontSize: 12 * sc, fontWeight: '800' }}>Open ›</Text></View>
          </Pressable> : null}
        </View>
      </View>
    </View>
  );
}


/** Tilt of the phone as two slow, smoothed numbers (-1 to 1). Only on a real phone; on the web they stay still. */
function useTilt(on: boolean) {
  const tx = useRef(new Animated.Value(0)).current, ty = useRef(new Animated.Value(0)).current;
  const [pref] = useStored<{ on: boolean }>('ml_cardtilt', { on: true }); const [calm, setCalm] = useState(false);
  useEffect(() => {
    let alive = true; const f = (v: boolean) => { if (alive) setCalm(v); };
    try { AccessibilityInfo.isReduceMotionEnabled().then(f); const sub: any = AccessibilityInfo.addEventListener('reduceMotionChanged', f); return () => { alive = false; try { sub && sub.remove(); } catch { /* nothing */ } }; } catch { return () => { alive = false; }; }
  }, []);
  const go = on && pref.on && !calm;
  useEffect(() => {
    if (!go || Platform.OS === 'web') return;
    let sub: any; let sx = 0, sy = 0; let bx = 0, by = 0, first = true;
    try {
      const { DeviceMotion } = require('expo-sensors');
      DeviceMotion.setUpdateInterval(50);
      sub = DeviceMotion.addListener((m: any) => {
        const r = m && m.rotation; if (!r) return;
        // The way the phone is held right now counts as flat. The card only leans when the phone moves away from that, so it never stays squashed.
        const g0 = r.gamma || 0, b0 = r.beta || 0; if (first) { bx = g0; by = b0; first = false; } bx += (g0 - bx) * 0.01; by += (b0 - by) * 0.01;
        const gx = Math.max(-1, Math.min(1, (g0 - bx) / 0.35)), gy = Math.max(-1, Math.min(1, (b0 - by) / 0.35));
        sx += (gx - sx) * 0.12; sy += (gy - sy) * 0.12; tx.setValue(sx); ty.setValue(sy);
      });
    } catch { /* no motion sensor: the card just stays still */ }
    return () => { try { sub && sub.remove(); } catch { /* nothing to remove */ } tx.setValue(0); ty.setValue(0); };
  }, [go]);
  return { tx, ty };
}

export function WalletCard({ d, wk, w, h, active, onOpen }: { d: Doc; wk: WalletKind; w: number; h: number; active: boolean; onOpen?: () => void }) {
  const flip = useRef(new Animated.Value(0)).current; const [on, setOn] = useState(false); const [show, setShow] = useState(false);
  const t = lookOf(wk, d); const dead = isDead(d); const st = statusOf(d); const { tx, ty } = useTilt(active && !dead);
  const stamp = dead ? (st.n != null && st.n < 0 ? 'EXPIRED' : ((d.fx || {}).cstatus || 'ENDED').toUpperCase()) : '';
  const sc = h / 214;
  const go = (to: boolean) => { setOn(to); Animated.timing(flip, { toValue: to ? 1 : 0, duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(); };
  useEffect(() => { if (!active) { if (on) go(false); if (show) setShow(false); } }, [active]);
  const rf = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }), rb = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const lift = flip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.04, 1] });
  const hide: any = { backfaceVisibility: 'hidden', position: 'absolute', left: 0, top: 0 };
  const Face = wk === 'bank' ? BankFace : wk === 'member' ? MemberFace : IdFace;
  return (
    <Pressable onPress={() => { if (!active) return; go(!on); }} accessibilityLabel={(on ? 'Turn back ' : 'See details of ') + d.title} style={{ width: w, height: h }}>
      <Animated.View style={{ width: w, height: h, transform: [{ perspective: 900 }, { rotateY: tx.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) }, { rotateX: ty.interpolate({ inputRange: [-1, 1], outputRange: ['6deg', '-6deg'] }) }, { scale: lift }] }}>
        <Animated.View style={{ ...hide, transform: [{ perspective: 1200 }, { rotateY: rf }] }}><Face d={d} t={t} w={w} h={h} show={show} setShow={setShow} active={active && !on && !dead} /></Animated.View>
        {stamp ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, alignItems: 'center', justifyContent: 'center', opacity: flip.interpolate({ inputRange: [0, 0.4, 0.5], outputRange: [1, 1, 0] }) }}>
            {stamp ? <View style={{ transform: [{ rotate: '-14deg' }], borderWidth: 3 * sc, borderColor: 'rgba(255,107,125,.9)', borderRadius: 10 * sc, paddingVertical: 3 * sc, paddingHorizontal: 14 * sc, backgroundColor: 'rgba(40,6,16,.35)' }}><Text style={{ color: 'rgba(255,120,138,.95)', fontSize: 28 * sc, fontWeight: '900', letterSpacing: 5 * sc }}>{stamp}</Text></View> : null}
          </Animated.View>
        ) : null}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: 22 * (h / 214) + 4, overflow: 'hidden', opacity: flip.interpolate({ inputRange: [0, 0.4, 0.5], outputRange: [1, 1, 0] }), transform: [{ perspective: 1200 }, { rotateY: rf }], backfaceVisibility: 'hidden' }}>
          <Animated.View style={{ position: 'absolute', top: -20, bottom: -20, width: w * 0.7, left: w * 0.15, transform: [{ translateX: tx.interpolate({ inputRange: [-1, 1], outputRange: [w * 0.5, -w * 0.5] }) }, { skewX: '-18deg' }] }}>
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
          </Animated.View>
        </Animated.View>
        <Animated.View style={{ ...hide, transform: [{ perspective: 1200 }, { rotateY: rb }] }}><Back d={d} wk={wk} t={t} w={w} h={h} show={show} onOpen={onOpen} /></Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export function CardWallet({ docs: all, kindOf, onOpen, title }: { docs: Doc[]; kindOf: (d: Doc) => WalletKind; onOpen: (d: Doc) => void; title?: string }) {
  const { width: sw } = useWindowDimensions();
  // Cards that still work come first; ended ones go to the back of the wallet.
  const docs = useMemo(() => all.slice().sort((a, b) => (isDead(a) ? 1 : 0) - (isDead(b) ? 1 : 0) || a.title.localeCompare(b.title)), [all]);
  const pw = Math.min(sw, 520); const w = Math.round((pw - 40) * 0.86), h = Math.round(w / RATIO), step = w + GAP;
  const x = useRef(new Animated.Value(0)).current; const [idx, setIdx] = useState(0);
  const n = docs.length; const dots = useMemo(() => Array.from({ length: n }), [n]);
  useEffect(() => { if (idx > n - 1) setIdx(Math.max(0, n - 1)); }, [n]);
  return (
    <View style={{ marginTop: 16, marginHorizontal: -20 }}>
      {title ? <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginLeft: 20, marginBottom: 2 }}>{title}</Text> : null}
      <Animated.ScrollView
        horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: (pw - w) / 2, paddingVertical: 12 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true, listener: (e: any) => { const i = Math.round(e.nativeEvent.contentOffset.x / step); if (i !== idx && i >= 0 && i < n) setIdx(i); } })}
      >
        {docs.map((d, i) => {
          const r = [(i - 1) * step, i * step, (i + 1) * step];
          const scale = x.interpolate({ inputRange: r, outputRange: [0.9, 1, 0.9], extrapolate: 'clamp' });
          const opacity = x.interpolate({ inputRange: r, outputRange: [0.55, 1, 0.55], extrapolate: 'clamp' });
          const ty = x.interpolate({ inputRange: r, outputRange: [10, 0, 10], extrapolate: 'clamp' });
          const ry = x.interpolate({ inputRange: r, outputRange: ['32deg', '0deg', '-32deg'], extrapolate: 'clamp' });
          return (
            <Animated.View key={d.id} renderToHardwareTextureAndroid={i !== idx} shouldRasterizeIOS={i !== idx} style={{ width: w, height: h, marginRight: i < n - 1 ? GAP : 0, opacity, transform: [{ perspective: 1000 }, { translateY: ty }, { rotateY: ry }, { scale }], shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8 }}>
              <WalletCard d={d} wk={kindOf(d)} w={w} h={h} active={i === idx} onOpen={() => onOpen(d)} />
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

/** One card on its own, for the top of a document's page. */
export function CardHero({ d, wk }: { d: Doc; wk: WalletKind }) {
  const { width: sw } = useWindowDimensions(); const w = Math.min(sw, 520) - 40, h = Math.round(w / RATIO);
  return (
    <View style={{ marginTop: 20, alignItems: 'center' }}>
      <View style={{ width: w, height: h, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8 }}><WalletCard d={d} wk={wk} w={w} h={h} active /></View>
      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 10 }}>Tap the card to turn it over.</Text>
    </View>
  );
}

/** In the add or edit form: the card as it will look, updating as you type and pick. Tap it to turn it over. */
export function CardPreview({ d, wk }: { d: Doc; wk: WalletKind }) {
  const { width: sw } = useWindowDimensions(); const w = Math.min(Math.min(sw, 520) - 80, 360), h = Math.round(w / RATIO);
  return (
    <View style={{ alignItems: 'center', marginBottom: 14 }}>
      <View style={{ width: w, height: h, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 }}><WalletCard d={d} wk={wk} w={w} h={h} active={false} /></View>
      <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, marginTop: 8, textAlign: 'center' }}>This is how your card will look. Tap it to turn it over.</Text>
    </View>
  );
}

/** In the add or edit form: pick how this card looks in the wallet. */
export function LookPicker({ wk, cat, fx, kind, setFx }: { wk: WalletKind; cat: string; fx: Record<string, string>; kind: string; setFx: (x: Record<string, string>) => void }) {
  const list = designsFor(wk, cat); const cur0 = fx.theme || defaultTheme(wk, { fx, kind, cat }); const cur = list.some((t) => t.k === cur0) ? cur0 : defaultTheme(wk, { fx, kind, cat });
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
      {list.map((t) => {
        const on = cur === t.k;
        return (
          <Pressable key={t.k} onPress={() => setFx({ ...fx, theme: t.k })} accessibilityLabel={'Card look ' + t.n} style={{ width: '31%' }}>
            <View renderToHardwareTextureAndroid shouldRasterizeIOS style={{ width: '100%', aspectRatio: RATIO, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.18)' }}>
              <LinearGradient colors={t.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
                <CardPattern id={t.pat} ink={t.ink === '#ffffff' ? '#ffffff' : '#3a2a08'} />
                <View style={{ position: 'absolute', left: 8, top: 8, width: 16, height: 12, borderRadius: 3, backgroundColor: '#e6c36f' }} />
                <View style={{ position: 'absolute', left: 8, bottom: 9, width: '55%', height: 4, borderRadius: 2, backgroundColor: t.ink === '#ffffff' ? 'rgba(255,255,255,.7)' : 'rgba(28,32,48,.55)' }} />
              </LinearGradient>
              {on ? <View style={{ position: 'absolute', right: 6, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#8fe9e2', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#0b1430', fontSize: 12, fontWeight: '800' }}>✓</Text></View> : null}
            </View>
            <Text style={{ color: on ? '#8fe9e2' : 'rgba(255,255,255,.72)', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 5 }}>{t.n}</Text>
          </Pressable>
        );
      })}
      {Array.from({ length: (3 - (list.length % 3)) % 3 }).map((_, i) => <View key={'f' + i} style={{ width: '31%' }} />)}
    </View>
  );
}
export { walletKind };
