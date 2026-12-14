import { weekStart } from '../lib/region';
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, TextInput, Animated, Easing, PanResponder, LayoutAnimation, Platform, useWindowDimensions } from 'react-native';
const ND_BAR = Platform.OS !== 'web';
import { Cascade } from '../components/Late';
import { matchSurah } from '../lib/surahSearch';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { useTabSlide, useTabPill } from '../components/TabSlide';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useIsFocused } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import { Glass } from '../components/Glass';
import { useRaisedStyle } from '../lib/useRaised';
import { IslamicBg, Header, Ic } from '../components/IslamicUi';
import { W } from '../components/Ui';
import { useIslamic, SURAH, SURAH_LIST, FEATURED, QURAN_FONT } from '../lib/islamic';
import { usePrayer } from '../lib/prayer';
import { TOP } from '../lib/layout';
import { useStored } from '../lib/store';
import { useHijriSync, upcoming } from '../lib/hijriSync';
import { HubLog, weekRow, streaks, ayatOfDay } from '../lib/hubInsight';
import { PUASA_EMPTY, PuasaData, ramadanState, qadhaOwed, sunatToday, isHaram, keyD } from '../lib/fasting';

import { confirmDelete } from '../lib/dialog';
import { SearchField } from '../components/Shine';
const Item = ({ t, s, c, ic = 'book', onPress }: { t: string; s: string; c: string; ic?: string; onPress: () => void }) => (
  <Pressable onPress={onPress}><Glass radius={22} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}><Ic n={ic} size={22} /></View>
    <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15, fontWeight: '700' }}>{t}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4 }}>{s}</Text></View>
    <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>›</Text>
  </Glass></Pressable>
);

export default function IslamicHub() {
  const rz = useRaisedStyle();
  const router = useRouter();
  const [tab, setTab] = useState(0);
  const tabFx = useTabSlide(tab); const pill = useTabPill(tab, 4, ['#34d399', '#5ee7df']);
  const [q, setQ] = useState('');
  const winH = useWindowDimensions().height;
  // The Quran tab builds the first surahs with the tab and the rest a moment later, after the tab has faded in, so the switch never stalls.
  const [many, setMany] = useState(false);
  useEffect(() => { if (tab !== 1) { setMany(false); return; } const t = setTimeout(() => setMany(true), 380); return () => clearTimeout(t); }, [tab]);
  const [isl, setIsl] = useIslamic();
  const pr = usePrayer();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const h = now.getHours();
  const z = h >= 5 && h < 12 ? ['GOOD MORNING', "Morning zikir · Al-Ma'thurat", 'Best read after Subuh'] : h >= 12 && h < 15 ? ['COMING UP', "Evening zikir · Al-Ma'thurat", 'Opens after Asar'] : ['GOOD EVENING', "Evening zikir · Al-Ma'thurat", 'Best read after Asar'];
  const lk = isl.lastKey && SURAH[isl.lastKey] ? isl.lastKey : 'kahfi';
  const lv = isl.last[lk];
  const go = (p: string) => router.push(p as any);
  const [pz] = useStored<PuasaData>('ml_puasa', PUASA_EMPTY);
  const [qres] = useStored<{ title?: string; label?: string; index?: number; total?: number } | null>('ml_qresume', null);
  const pst = (() => {
    const d = new Date(), rs = ramadanState(pz, d), ow = qadhaOwed(pz, d), po = pz.off || 0, marked = !!(pz.days || {})[keyD(d)];
    if (rs.phase === 'during') return { h: 'Ramadan day ' + rs.day + ' of ' + rs.r.len, b: marked ? 'Today is marked. ' + rs.fasted + ' days fasted so far.' : 'Mark today\'s fast. ' + rs.fasted + ' days fasted so far.' };
    const sn = sunatToday(d, po);
    if (isHaram(d, po)) return { h: 'Eid today', b: 'No fasting today. It is a day of Eid.' };
    if (sn && !marked) return { h: 'Today: ' + sn, b: ow > 0 ? 'You also have ' + ow + ' missed ' + (ow === 1 ? 'fast' : 'fasts') + ' to make up.' : 'A good day to fast.' };
    if (ow > 0) return { h: ow + ' missed ' + (ow === 1 ? 'fast' : 'fasts') + ' to make up', b: rs.phase === 'before' ? 'Ramadan is ' + rs.daysTo + ' days away.' : 'Try to finish before next Ramadan.' };
    return { h: 'Fasting log', b: rs.phase === 'before' ? 'Ramadan in ' + rs.daysTo + ' days. Track make-up fasts and sunnah fasts.' : 'Track Ramadan, make-up fasts and sunnah fasts.' };
  })();
  const hoff = useHijriSync();
  const evs = upcoming(now, hoff, 6);
  const hasRead = !!(isl.lastKey && SURAH[isl.lastKey]);
  const CH = 196;
  const lkTotal = React.useMemo(() => (SURAH[lk] ? SURAH[lk].verses.length : 0), [lk]);
  const kinds = hasRead ? ['ins', 'ev', 'verse', 'read'] : ['ins', 'ev', 'verse'];
  const [slide, setSlide] = useState(evs[0] && evs[0].days <= 3 ? kinds.indexOf('ev') : 0);
  const cur = kinds[Math.min(slide, kinds.length - 1)];
  const [hl] = useStored<HubLog>('ml_hub_log', {});
  const rs0 = ramadanState(pz, now), ow0 = qadhaOwed(pz, now);
  const ay = ayatOfDay(now, rs0.phase === 'during', evs[0] && evs[0].days === 0 ? evs[0].n : undefined);
  const ayv = SURAH[ay.key] ? SURAH[ay.key].verses[ay.n - 1] : null;
  const [tas] = useStored<{ day: string; total: number }>('ml_tasbih', { day: '', total: 0 });
  const tasToday = tas.day === keyD(now) ? tas.total : 0;
  const rowQ = weekRow((k) => !!(hl[k] && hl[k].q), now), rowZ = weekRow((k) => !!(hl[k] && hl[k].z), now), rowF = weekRow((k) => !!(pz.days || {})[k] && ['r', 's', 'q'].includes((pz.days || {})[k]), now);
  const stk = streaks(hl, 'q', now);
  const [openEv, setOpenEv] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const prog = useRef(new Animated.Value(0)).current; const focused = useIsFocused();
  const [held, setHeld] = useState(false);
  const busy = useRef(false);
  const swap = (dir: number) => {
    if (busy.current || kinds.length < 2) return; busy.current = true;
    Animated.parallel([Animated.timing(tx, { toValue: -dir * 24, duration: 200, useNativeDriver: true }), Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true })]).start(() => {
      LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity')); setSlide((v) => (v + dir + kinds.length) % kinds.length); tx.setValue(dir * 24);
      Animated.parallel([Animated.timing(tx, { toValue: 0, duration: 300, useNativeDriver: true }), Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true })]).start(() => { busy.current = false; });
    });
  };
  const swapRef = useRef(swap); swapRef.current = swap;
  useEffect(() => {
    prog.setValue(0);
    if (kinds.length < 2 || held || openEv || !focused) return; // paused while another screen is on top
    const a = Animated.timing(prog, { toValue: 1, duration: 10000, easing: Easing.linear, useNativeDriver: ND_BAR });
    a.start(({ finished }) => { if (finished) swapRef.current(1); });
    return () => a.stop();
  }, [kinds.length, held, openEv, slide, focused]);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderRelease: (_e, g) => { if (g.dx < -40) swapRef.current(1); else if (g.dx > 40) swapRef.current(-1); },
  })).current;
  const ev0 = evs[0];
  return (
    <View style={{ flex: 1, backgroundColor: '#0a0f2c' }}>
      <IslamicBg deco />
      <SafeAreaView style={{ flex: 1 }}>
        <Header title="Islamic Hub" right={<Pressable onPress={() => router.push('/islamic-settings' as any)} accessibilityLabel="Islamic Hub settings"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={3} /><Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></Svg></Glass></Pressable>} />
        <View onLayout={pill.onLayout} style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.28)', marginHorizontal: 20, marginTop: 14, ...rz }}>
          {pill.indicator}
          {['Today', 'Quran', 'Zikir', 'Saved'].map((n, i) => (
            <Pressable key={n} onPress={() => setTab(i)} style={{ flex: 1 }}>
              <View style={{ paddingVertical: 8, alignItems: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: tab === i ? '800' : '700' }}>{n}</Text></View>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14 + TOP, paddingBottom: 50, gap: 12 }}>
          <Animated.View style={[tabFx.style, { gap: 12 }]} {...tabFx.layer}>
          <Cascade>
          {tab === 0 && (<>
            <Pressable onPress={() => go('/prayer')}>
              <Glass radius={26} style={{ padding: 18 }}>
                <LinearGradient colors={['rgba(52,211,153,.3)', 'rgba(94,231,223,.15)']} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
                <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '700', letterSpacing: 1.4 }}>NEXT PRAYER</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 6 }}>
                  <Text style={{ color: W, fontSize: 30, fontWeight: '800' }}>{pr.nextSolat ? pr.nextSolat.name : '—'}</Text>
                  <Text style={{ color: W, fontSize: 22, fontWeight: '700' }}>{pr.nextSolat ? pr.nextSolat.time12 : ''}</Text>
                </View>
                <Text style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, marginTop: 6 }}>{pr.status === 'ready' ? 'Assalamualaikum · tap for all prayer times' : pr.status === 'loading' ? 'Loading prayer times…' : 'Tap to open prayer times'}</Text>
              </Glass>
            </Pressable>
            <Pressable onPress={() => go('/mathurat')}><Glass radius={22} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,196,107,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n={h >= 5 && h < 12 ? 'sunrise' : 'sunset'} size={24} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#ffd593', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{z[0]}</Text><Text style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>{z[1]}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 1 }}>{z[2]}</Text></View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>›</Text>
            </Glass></Pressable>
            <View style={{ height: CH }}>
            <Animated.View {...pan.panHandlers} style={{ opacity: fade, transform: [{ translateX: tx }] }}>
            {cur === 'read' ? (
            <Pressable onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)} onPress={() => go('/surah/' + lk + (lv ? '?v=' + lv : ''))}><Glass radius={22} style={{ padding: 14, paddingBottom: 26, height: CH }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(94,231,181,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n="book" size={24} /></View>
                <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>CONTINUE READING</Text><Text numberOfLines={1} style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>{SURAH[lk].title}</Text></View>
                <Text numberOfLines={1} style={{ color: W, fontFamily: QURAN_FONT, fontSize: 26, lineHeight: 44, maxWidth: 130 }}>{SURAH[lk].ar}</Text>
              </View>
              <View style={{ marginTop: 18 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 }}>
                  <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, fontWeight: '600' }}>{lv ? 'Verse ' + lv + ' of ' + lkTotal : lkTotal + ' verses'}</Text>
                  <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '700' }}>{lv && lkTotal ? Math.round((lv / lkTotal) * 100) + '%' : ''}</Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.18)', overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, backgroundColor: '#5ee7b5', width: (lv && lkTotal ? Math.min(100, (lv / lkTotal) * 100) : 0) + '%' }} /></View>
              </View>
              <View style={{ marginTop: 14, alignSelf: 'flex-start', backgroundColor: 'rgba(94,231,181,.28)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 16 }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{lv ? 'Resume' : 'Start reading'}</Text></View>
            </Glass></Pressable>
            ) : cur === 'ins' ? (
            <Pressable onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)}><Glass radius={22} style={{ padding: 14, paddingBottom: 26, height: CH }}>
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>YOUR WEEK · INSIGHT</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                <View style={{ width: 62 }} />
                {[0, 1, 2, 3, 4, 5, 6].map((k) => 'SMTWTFS'[(weekStart() + k) % 7]).map((d, i) => (<Text key={i} style={{ flex: 1, textAlign: 'center', color: rowQ[i].today ? '#5ee7df' : 'rgba(255,255,255,.55)', fontSize: 11, fontWeight: '700' }}>{d}</Text>))}
              </View>
              {([['Quran', rowQ, '#5ee7b5'], ['Zikir', rowZ, '#ffd593'], ['Fasting', rowF, '#7c9cff']] as [string, ReturnType<typeof weekRow>, string][]).map(([lb, row, c]) => (
                <View key={lb} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                  <Text style={{ width: 62, color: 'rgba(255,255,255,.85)', fontSize: 12.5, fontWeight: '700' }}>{lb}</Text>
                  {row.map((d, i) => (<View key={i} style={{ flex: 1, alignItems: 'center' }}><View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: d.on ? c : 'transparent', borderWidth: d.on ? 0 : 1.5, borderColor: d.today ? c : 'rgba(255,255,255,' + (d.future ? '.1' : '.22') + ')' }} /></View>))}
                </View>
              ))}
              <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)', flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700' }}>{stk.cur > 0 ? 'Streak ' + stk.cur + (stk.cur === 1 ? ' day' : ' days') : 'No streak yet'}{stk.best > 1 ? ' · Best ' + stk.best : ''}</Text>
                <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, fontWeight: '600' }}>Tasbih today {tasToday}</Text>
              </View>
            </Glass></Pressable>
            ) : cur === 'verse' ? (
            <Pressable onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)} onPress={() => go('/surah/' + ay.key + '?v=' + ay.n)}><Glass radius={22} style={{ padding: 14, paddingBottom: 26, height: CH }}>
              <Text numberOfLines={1} style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{ay.why.toUpperCase()}{ayv ? ' · ' + SURAH[ay.key].title.replace('Surah ', '') + ' ' + SURAH[ay.key].num + ':' + ay.n : ''}</Text>
              {ayv ? (<View style={{ flex: 1, justifyContent: 'center' }}>
                <Text numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: W, fontFamily: QURAN_FONT, fontSize: 23, lineHeight: 42, textAlign: 'right' }}>{ayv.ar}</Text>
                <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>{ayv.en}</Text>
              </View>) : null}
            </Glass></Pressable>
            ) : ev0 ? (
            <Pressable onPressIn={() => setHeld(true)} onPressOut={() => setHeld(false)} onPress={() => setOpenEv((v) => !v)}><Glass radius={22} style={{ padding: 14, paddingBottom: 26, height: CH }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(52,211,153,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n="moon" size={24} /></View>
                <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>UPCOMING · ISLAMIC CALENDAR</Text><Text style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>{ev0.n}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 1 }}>{ev0.days === 0 ? 'Today' : ev0.days === 1 ? 'Tomorrow' : 'In ' + ev0.days + ' days'} · {ev0.hText}</Text></View>
                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>{openEv ? '⌃' : '⌄'}</Text>
              </View>
              <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, lineHeight: 18, marginTop: 8 }}>{ev0.tip}</Text>
              <View style={{ marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.14)' }}>
                {evs.slice(1, 3).map((e) => (<View key={e.n + e.hText} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{e.n}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12 }}>{e.days === 1 ? 'Tomorrow' : 'In ' + e.days + ' days'}</Text></View>))}
              </View>
            </Glass></Pressable>
            ) : null}
            </Animated.View>
            {kinds.length > 1 ? (<View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 10, flexDirection: 'row', gap: 6 }}>{kinds.map((_k, i) => (<View key={i} style={{ flex: 1, height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.2)' }}>{slide === i ? <Animated.View style={{ height: 3, borderRadius: 2, backgroundColor: '#5ee7df', width: '100%', transformOrigin: 'left', transform: [{ scaleX: prog }] }} /> : null}</View>))}</View>) : null}
            </View>
            {openEv && cur === 'ev' ? (<Glass radius={22} style={{ padding: 14 }}>
              {evs.slice(3).map((e) => (<View key={e.n + e.hText} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}><Text style={{ color: W, fontSize: 13, fontWeight: '700' }}>{e.n}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12 }}>{e.days === 1 ? 'Tomorrow' : 'In ' + e.days + ' days'}</Text></View>))}
              <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, marginTop: 6 }}>Dates are estimates and follow JAKIM when you are online. The final date depends on the moon sighting.</Text>
            </Glass>) : null}
            <Pressable onPress={() => go('/puasa')}><Glass radius={22} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(52,211,153,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n="moon" size={24} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>RAMADAN · SUNNAH</Text><Text style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>{pst.h}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 2 }}>{pst.b}</Text></View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>›</Text>
            </Glass></Pressable>
          </>)}
          {tab === 1 && (<>
            <Pressable onPress={() => go('/quran-audio')}><Glass radius={22} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(94,231,181,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n="book" size={24} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>LISTEN</Text><Text style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>Quran Audio</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 1 }}>{qres && qres.title ? 'Continue · ' + qres.title + ' · ' + qres.label : 'All 30 juz and 114 surahs, 4 reciters'}</Text></View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>›</Text>
            </Glass></Pressable>
            <Pressable onPress={() => go('/hafazan')}><Glass radius={22} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(124,156,255,.4)', alignItems: 'center', justifyContent: 'center' }}><Ic n="book" size={24} /></View>
              <View style={{ flex: 1 }}><Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>MEMORISE</Text><Text style={{ color: W, fontSize: 14.5, fontWeight: '700', marginTop: 2 }}>Hafazan Check</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 1 }}>Recite from memory and see your mistakes</Text></View>
              <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 20 }}>›</Text>
            </Glass></Pressable>
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }}>FEATURED READINGS</Text>
            {FEATURED.map((k) => <Item key={k} ic="star" t={SURAH[k].title} s={SURAH[k].sub + (isl.bm[k] ? ' · Saved' : '')} c="rgba(255,196,107,.4)" onPress={() => go('/surah/' + k)} />)}
            <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginTop: 6 }}>ALL 114 SURAHS</Text>
            <SearchField value={q} onChangeText={setQ} placeholder="Search surah name or number" />
            {(() => { const t = q.trim().toLowerCase(); const hits = SURAH_LIST.filter((x) => matchSurah(t, x)).slice(0, many || t ? 114 : 12); return [...hits.map((x) => (
              <Pressable key={x.key} onPress={() => go('/surah/' + x.key)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)', ...rz }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(94,231,181,.3)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{x.num}</Text></View>
                  <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: W, fontSize: 14.5, fontWeight: '700' }}>{x.title}{isl.bm[x.key] ? '  ★' : ''}</Text><Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.7)', fontSize: 11.5, marginTop: 2 }}>{x.sub} · {x.place}</Text></View>
                  <Text numberOfLines={1} style={{ color: W, fontSize: 19, lineHeight: 38, fontFamily: QURAN_FONT, flexShrink: 0 }}>{x.ar}</Text>
                </View>
              </Pressable>
            )),
            // While searching, keep the page at least a screen taller than the search box, so a short result list never shrinks the page and scrolls the box away from the keyboard.
            t ? <View key="search-room" pointerEvents="none" style={{ height: Math.max(0, winH - hits.length * 74) }} /> : null]; })()}
          </>)}
          {tab === 2 && (<>
            <Item ic="beads" t="Tasbih Counter" s="Count your zikir" c="rgba(255,196,107,.4)" onPress={() => go('/tasbih')} />
            <Item ic="scroll" t="Tahlil Arwah" s="Standard reading · 25 parts" c="rgba(124,156,255,.4)" onPress={() => go('/tahlil')} />
            <Item ic="sun" t="Al-Ma'thurat" s="Sughra · 31 parts" c="rgba(255,143,171,.4)" onPress={() => go('/mathurat')} />
            <Item ic="mosque" t="Prayer Times" s="Alerts & Qibla" c="rgba(94,231,223,.4)" onPress={() => go('/prayer')} />
          </>)}
          {tab === 3 && (() => {
            const OTHER: Record<string, [string, string, string]> = { tahlil: ['Tahlil Arwah', 'Standard reading', '/tahlil'], mathurat: ["Al-Ma'thurat", 'Sughra', '/mathurat'] };
            const keys = Object.keys(isl.bm).filter((k) => isl.bm[k] && (SURAH[k] || OTHER[k]));
            const verses: { k: string; n: number }[] = []; Object.keys(isl.vb || {}).forEach((k) => { if (SURAH[k]) ((isl.vb || {})[k] || []).forEach((n) => verses.push({ k, n })); });
            if (!keys.length && !verses.length) return <Glass radius={22} style={{ padding: 20 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>No bookmarks yet</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 13, marginTop: 6, lineHeight: 19 }}>Open a surah, Tahlil or Al-Ma'thurat and tap the bookmark button. Your saved items will appear here.</Text></Glass>;
            const vrows = verses.map(({ k, n }) => { const vs = SURAH[k].verses.find((x) => x.n === n); return (
              <View key={k + ':' + n} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable style={{ flex: 1 }} onPress={() => go('/surah/' + k + '?v=' + n)}><Glass radius={22} style={{ padding: 14 }}>
                  <Text style={{ color: '#ffd593', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>★ {SURAH[k].title.toUpperCase()} · VERSE {n}</Text>
                  <Text numberOfLines={2} style={{ color: 'rgba(255,255,255,.85)', fontSize: 13, lineHeight: 18, marginTop: 4 }}>{vs ? vs.ms : ''}</Text>
                </Glass></Pressable>
                <Pressable onPress={() => confirmDelete('this bookmark', () => setIsl({ ...isl, vb: { ...(isl.vb || {}), [k]: ((isl.vb || {})[k] || []).filter((x) => x !== n) } }), { title: 'Remove this bookmark?', yes: 'Remove' })} accessibilityLabel="Remove verse bookmark"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffb3bf', fontSize: 15 }}>✕</Text></Glass></Pressable>
              </View>); });
            return [...vrows, ...keys.map((k) => {
              const t = SURAH[k] ? SURAH[k].title : OTHER[k][0], sub = SURAH[k] ? SURAH[k].sub : OTHER[k][1], path = SURAH[k] ? '/surah/' + k : OTHER[k][2];
              return (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1 }}><Item t={t} s={sub} c="rgba(255,196,107,.4)" ic={SURAH[k] ? "book" : k === "tahlil" ? "scroll" : "sun"} onPress={() => go(path)} /></View>
                  <Pressable onPress={() => confirmDelete('this bookmark', () => setIsl({ ...isl, bm: { ...isl.bm, [k]: false } }), { title: 'Remove this bookmark?', yes: 'Remove' })} accessibilityLabel="Remove bookmark"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#ffb3bf', fontSize: 15 }}>✕</Text></Glass></Pressable>
                </View>
              );
            })];
          })()}
          </Cascade>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
