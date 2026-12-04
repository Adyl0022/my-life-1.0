import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, Animated, Easing, Platform, Keyboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { GP, W } from './Ui';
import { SearchField } from './Shine';
import { COUNTRIES, CURRENCIES, curOf, useRegion } from '../lib/region';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.74)';
const TEAL = '#8fe9e2';

type Row = { id: string; flag: string; title: string; sub: string; pill: string };

// The country the phone itself says it is in, only used as a suggestion the person can ignore.
function deviceCC(): string {
  try {
    const l = (Intl.DateTimeFormat().resolvedOptions().locale || '').split(/[-_]/);
    const r = (l.length > 1 ? l[l.length - 1] : '').toUpperCase();
    return COUNTRIES.some((c) => c.cc === r) ? r : '';
  } catch (e) { return ''; }
}

function Item({ r, on, suggested, i, onPress }: { r: Row; on: boolean; suggested?: boolean; i: number; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current; const s = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 480, delay: Math.min(i, 9) * 45, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, []);
  useEffect(() => { Animated.spring(s, { toValue: on ? 1 : 0, friction: 8, tension: 90, useNativeDriver: ND }).start(); }, [on]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }], marginTop: 8 }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={r.title + ', ' + r.sub} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14, borderRadius: 20, borderWidth: 1.5, borderColor: on ? '#7c9cff' : 'rgba(255,255,255,.16)', backgroundColor: on ? 'rgba(124,156,255,.22)' : 'rgba(255,255,255,.07)' }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 23 }}>{r.flag}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{r.title}</Text>
            <Text style={{ color: DIM, fontSize: 12, marginTop: 1 }}>{r.sub}</Text>
          </View>
          {suggested && !on ? <View style={{ paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: 'rgba(94,231,223,.16)', borderWidth: 1, borderColor: 'rgba(94,231,223,.4)' }}><Text style={{ color: TEAL, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 }}>SUGGESTED</Text></View> : null}
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? '#7c9cff' : 'rgba(255,255,255,.4)', backgroundColor: on ? '#7c9cff' : 'rgba(255,255,255,.06)', alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
              <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#0a0f2c" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </Animated.View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// Step 1 of Getting Started: the country. It also sets the currency, the public holidays and the first day of the week.
export function ObRegion({ ins, onNext }: { ins: { top: number; bottom: number }; onNext: () => void }) {
  const [reg, setReg] = useRegion();
  const sug = useMemo(deviceCC, []);
  const [cc, setCc] = useState('');             // chosen country, '' = none yet
  const [mode, setMode] = useState<'country' | 'currency'>('country');
  const [cur, setCur] = useState('');           // chosen currency when the country is not in the list
  const [q, setQ] = useState(''); const sc = useRef<any>(null);
  const chip = useRef(new Animated.Value(0)).current; const note = useRef(new Animated.Value(0)).current;
  const k = q.trim().toLowerCase();

  const countries: Row[] = useMemo(() => {
    const all = COUNTRIES.map((c) => ({ id: c.cc, flag: c.flag, title: c.name, sub: curOf(c.cur).name + ' · ' + curOf(c.cur).sym, pill: curOf(c.cur).sym }));
    const top = sug ? all.filter((r) => r.id === sug) : [];
    return [...top, ...all.filter((r) => r.id !== sug)];
  }, [sug]);
  const currencies: Row[] = useMemo(() => CURRENCIES.map((c) => ({ id: c.code, flag: c.flag, title: c.name, sub: c.where + ' · ' + c.code, pill: c.sym })), []);
  const list = (mode === 'country' ? countries : currencies).filter((r) => !k || (r.title + ' ' + r.sub).toLowerCase().includes(k));

  const chosenCur = mode === 'currency' ? cur : cc ? (COUNTRIES.find((c) => c.cc === cc) || COUNTRIES[0]).cur : '';
  const ready = !!chosenCur;
  useEffect(() => { Animated.timing(chip, { toValue: ready ? 1 : 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, [ready]);
  useEffect(() => { Animated.timing(note, { toValue: mode === 'currency' ? 1 : 0, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, [mode]);

  const pick = (id: string) => { Keyboard.dismiss(); if (mode === 'country') setCc(id); else setCur(id); };
  const go = () => {
    if (!ready) return;
    if (mode === 'country') {
      const c = COUNTRIES.find((x) => x.cc === cc) || COUNTRIES[0];
      setReg({ ...reg, cc: c.cc, cur: c.cur });
    } else {
      // Country not in the app: keep the currency they chose; the country stays the app's neutral default so nothing wrong is guessed.
      const own = COUNTRIES.find((x) => x.cur === cur);
      setReg({ ...reg, cc: own ? own.cc : reg.cc, cur });
    }
    onNext();
  };
  const cu = ready ? curOf(chosenCur) : null;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: Math.max(ins.top, 12) + 26, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Svg width={15} height={15} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={9} stroke={TEAL} strokeWidth={2} fill="none" /><Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" stroke={TEAL} strokeWidth={2} fill="none" strokeLinecap="round" /></Svg>
          <Text style={{ color: TEAL, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>STEP 1 OF 2  ·  YOUR REGION</Text>
        </View>
        <Text style={{ color: W, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginTop: 10 }}>{mode === 'country' ? 'Where are you from?' : 'Choose your currency'}</Text>
        <Text style={{ color: DIM, fontSize: 14.5, lineHeight: 21, marginTop: 8 }}>{mode === 'country' ? 'We set your currency, public holidays and first day of the week to match your country.' : 'Amounts will be shown in this currency.'}</Text>
        <Animated.View style={{ opacity: note, maxHeight: mode === 'currency' ? 120 : 0, overflow: 'hidden', transform: [{ translateY: note.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }}>
          <View style={{ marginTop: 12, flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(94,231,223,.1)', borderWidth: 1, borderColor: 'rgba(94,231,223,.32)' }}>
            <Text style={{ fontSize: 16 }}>{'\u{1F30D}'}</Text>
            <Text style={{ flex: 1, color: 'rgba(255,255,255,.88)', fontSize: 12.5, lineHeight: 18 }}>Your country is not in My Life 1.0 yet. We suggest English for now. You can change the language and region any time in Settings.</Text>
          </View>
        </Animated.View>
        <View style={{ marginTop: 14 }}><SearchField value={q} onChangeText={setQ} placeholder={mode === 'country' ? 'Search country' : 'Search currency or country'} /></View>
      </View>
      <ScrollView ref={sc} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(ins.bottom, 14) + 190 }}>
        {list.map((r, i) => <Item key={mode + r.id} r={r} i={i} on={(mode === 'country' ? cc : cur) === r.id} suggested={mode === 'country' && r.id === sug && !k} onPress={() => pick(r.id)} />)}
        {!list.length ? <Text style={{ color: DIM, fontSize: 13, textAlign: 'center', marginTop: 30 }}>Nothing found</Text> : null}
        <Pressable onPress={() => { setQ(''); sc.current && sc.current.scrollTo({ y: 0, animated: false }); setMode(mode === 'country' ? 'currency' : 'country'); }} accessibilityRole="button" hitSlop={6} style={({ pressed }) => ({ alignSelf: 'center', paddingVertical: 18, paddingHorizontal: 14, opacity: pressed ? 0.6 : 1 })}>
          <Text style={{ color: TEAL, fontSize: 14, fontWeight: '800' }}>{mode === 'country' ? 'My country is not listed' : 'Back to the country list'}</Text>
        </Pressable>
      </ScrollView>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(11,20,48,0)', 'rgba(11,20,48,.92)', 'rgba(11,20,48,.98)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View style={{ paddingHorizontal: 20, paddingTop: 34, paddingBottom: Math.max(ins.bottom, 14) + 4 }}>
          <Animated.View style={{ alignSelf: 'center', opacity: chip, marginBottom: 10, transform: [{ translateY: chip.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }, { scale: chip.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(124,156,255,.2)', borderWidth: 1, borderColor: 'rgba(124,156,255,.45)' }}>
              <Text style={{ color: DIM, fontSize: 12.5 }}>Currency</Text>
              <Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{cu ? cu.sym + '  ·  ' + cu.name : ' '}</Text>
            </View>
          </Animated.View>
          <Pressable onPress={go} disabled={!ready} accessibilityRole="button" accessibilityLabel="Continue" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <View style={{ borderRadius: 28, shadowColor: '#7c9cff', shadowOpacity: ready ? 0.5 : 0, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: ready ? 10 : 0 }}>
              <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', opacity: ready ? 1 : 0.45 }}>
                <Text style={{ color: W, fontSize: 16.5, fontWeight: '800' }}>Continue</Text>
              </LinearGradient>
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
