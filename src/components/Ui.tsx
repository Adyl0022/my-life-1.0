import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React from 'react';
import { View, TextInput, Modal, StatusBar, Platform, Keyboard, Dimensions, ScrollView, StyleSheet, Animated } from 'react-native';
import { Pressable } from './Press';
import * as Haptics from '../lib/haptics';
import { Text } from './Txt';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useNextInput } from '../lib/nextInput';

export const W = '#fff';
export const GP = ['#7c9cff', '#b794ff'] as [string, string];
const LAYOUT = ['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'width', 'minWidth', 'maxWidth', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'alignSelf', 'position', 'left', 'right', 'top', 'bottom', 'zIndex'];
const NUMKB = ['decimal-pad', 'number-pad', 'numeric'];
export { numberError } from '../lib/num';
import { numberError, onTryForm } from '../lib/num';
// A password box with an eye button at the right end to show or hide what you typed. Any box that has secureTextEntry gets it.
export const PwField = ({ Base, ...p }: any) => {
  const [show, setShow] = React.useState(false);
  const flat: any = StyleSheet.flatten(p.style) || {}; const outer: any = {}; const inner: any = {};
  Object.keys(flat).forEach((k) => { if (LAYOUT.indexOf(k) >= 0) outer[k] = flat[k]; else inner[k] = flat[k]; });
  return (
    <View style={outer}>
      <Base {...p} __eye secureTextEntry={!show} style={[inner, { paddingRight: 46 }]} />
      <Pressable onPress={() => setShow(!show)} hitSlop={8} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 6, top: 0, bottom: 0, width: 38, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <Circle cx={12} cy={12} r={3} />
          {show ? null : <Path d="M4 4l16 16" />}
        </Svg>
      </Pressable>
    </View>
  );
};
export const Inp = (p: any) => (p.secureTextEntry && !p.__eye ? <PwField Base={InpBase} {...p} /> : <InpBase {...p} />);
const InpBase = (p: any) => {
  const n = useNextInput(p);
  const setRef = (el: any) => { n.ref.current = el; if (typeof p.ref === 'function') p.ref(el); else if (p.ref) p.ref.current = el; };
  const { min, max, noCheck, form, need, zeroOk, bad, ...rest0 } = p;
  const [tried, setTried] = React.useState(false);
  React.useEffect(() => (form ? onTryForm(form, () => setTried(true)) : undefined), [form]);
  React.useEffect(() => { if (tried && String(p.value || '').trim() !== '' && !(String(p.value).replace(',', '.') === '0' || parseFloat(String(p.value).replace(',', '.')) === 0)) setTried(false); }, [p.value, tried]);
  const [seen, setSeen] = React.useState(false);
  const rest = { ...rest0, onFocus: (e: any) => { setSeen(false); if (p.onFocus) p.onFocus(e); }, onBlur: (e: any) => { setSeen(true); if (p.onBlur) p.onBlur(e); } };
  const numeric = NUMKB.indexOf(p.keyboardType) >= 0 && !p.secureTextEntry && !noCheck && typeof p.value === 'string' && !/\d\d:\d\d/.test(String(p.placeholder || ''));
  const txt = String(p.value == null ? '' : p.value).trim();
  const need0 = tried && form && typeof p.value === 'string' ? (txt === '' ? 'Please enter ' + (need || 'a number') + '.' : !zeroOk && /^0*[.,]?0*$/.test(txt) ? 'This must be more than 0.' : '') : '';
  let err = numeric ? numberError(p.value, { min, max, ph: String(p.placeholder || '') }) : '';
  // "Too low" waits until you leave the box or have typed as many digits as the top limit, so typing 120 is not flagged at 1 and 12.
  if (err.indexOf('Too low') === 0 && !seen && String(p.value).replace(/\D/g, '').length < String(max != null ? max : min).length) err = '';
  // A lone "." or "," is just the start of a number: stay quiet until you leave the box.
  if (err === 'Not a valid number' && !seen && /^[.,]$/.test(txt)) err = '';
  if (!err && need0) err = need0;
  // `bad` lets a screen mark a box wrong by itself (a time that is not a real time). The reason is shown by the screen; a changing number makes it shake again.
  const shown = err;
  if (!err && bad) err = ' ';
  const base = { minWidth: 0, color: W, fontSize: 14, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.28)', borderWidth: 1, borderColor: err ? '#ff6b81' : 'rgba(255,255,255,.14)', outlineStyle: 'none' } as any;
  // A short side-to-side shake (plus a buzz on the phone) each time the box becomes wrong or you type another wrong thing.
  const sh = React.useRef(new Animated.Value(0)).current;
  const lastErr = React.useRef('');
  React.useEffect(() => {
    if (err && (err + '|' + (bad || '')) !== lastErr.current) {
      Animated.sequence([-7, 7, -5, 5, -2, 0].map((v) => Animated.timing(sh, { toValue: v, duration: 55, useNativeDriver: Platform.OS !== 'web' }))).start();
      if (Platform.OS !== 'web') { try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch (e) {} }
    }
    lastErr.current = err ? err + '|' + (bad || '') : '';
  }, [err, p.value, bad]);
  if (!numeric && bad === undefined && !err) return <TextInput placeholderTextColor="rgba(255,255,255,.4)" maxFontSizeMultiplier={1.12} {...rest} {...n.extra} ref={setRef} style={[base, p.style]} />;
  // Only while a number is wrong: the box gets a red edge and a short reason under it. The layout styles move to the wrapper so rows keep their shape.
  const flat: any = StyleSheet.flatten(p.style) || {}; const outer: any = {}; const inner: any = {};
  Object.keys(flat).forEach((k) => { if (LAYOUT.indexOf(k) >= 0) outer[k] = flat[k]; else inner[k] = flat[k]; });
  return (
    <Animated.View style={[outer, { transform: [{ translateX: sh }] }]}>
      <TextInput placeholderTextColor="rgba(255,255,255,.4)" maxFontSizeMultiplier={1.12} {...rest} {...n.extra} ref={setRef} accessibilityHint={err} style={[base, inner]} />
      {shown ? <Text style={{ color: '#ff8fa3', fontSize: 11.5, fontWeight: '700', marginTop: 4, marginLeft: 4 }}>{shown}</Text> : null}
    </Animated.View>
  );
};
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ' ' + m[1] : v; };
export function DateField({ value, onChange, style, past }: { value: string; onChange: (v: string) => void; style?: any; past?: boolean }) {
  if (Platform.OS === 'web') {
    return React.createElement('input', { type: 'date', value, max: past ? new Date().toISOString().slice(0, 10) : undefined, onChange: (e: any) => onChange(e.target.value), style: { color: '#fff', colorScheme: 'dark', fontSize: 14, height: 46, boxSizing: 'border-box', padding: '0 12px', borderRadius: 14, background: 'rgba(0,0,0,.28)', border: '1px solid rgba(255,255,255,.14)', outline: 'none', fontFamily: 'inherit', minWidth: 0, ...(style || {}) } });
  }
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00') : new Date();
  const fmt = (x: Date) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const box = { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', justifyContent: 'center' as const };
  if (Platform.OS === 'ios') {
    return <View style={[box, { paddingVertical: 4, alignItems: 'flex-start' }, style]}><DateTimePicker value={d} mode="date" display="compact" themeVariant="dark" maximumDate={past ? new Date() : undefined} onChange={(_: any, x?: Date) => x && onChange(fmt(x))} /></View>;
  }
  return (
    <Pressable style={[box, style]} onPress={() => DateTimePickerAndroid.open({ value: d, mode: 'date', maximumDate: past ? new Date() : undefined, onChange: (e: any, x?: Date) => { if (e.type === 'set' && x) onChange(fmt(x)); } })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#8fe9e2" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 6.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v3M16 3v3" /></Svg>
        <View style={{ flex: 1 }}>
          <Text style={{ color: value ? '#fff' : 'rgba(255,255,255,.55)', fontSize: 15, fontWeight: '700' }}>{value ? nice(value) : 'Pick a date'}</Text>
          <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>Tap to change the date</Text>
        </View>
      </View>
    </Pressable>
  );
}

// "17:30" -> "5:30 PM"
export const time12 = (v: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); if (!m) return ''; const h = +m[1]; return ((h % 12) || 12) + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM'); };
// An optional time of day, as "HH:MM". Empty means no time was set.
export function TimeField({ value, onChange, style, required }: { value: string; onChange: (v: string) => void; style?: any; required?: boolean }) {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const fmt = (x: Date) => pad2(x.getHours()) + ':' + pad2(x.getMinutes());
  const m = /^(\d{1,2}):(\d{2})$/.exec(value || '');
  const d = new Date(); d.setHours(m ? +m[1] : 12, m ? +m[2] : 0, 0, 0);
  const box = { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)', justifyContent: 'center' as const };
  const clr = value && !required ? (
    <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityLabel="Clear the time">
      <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, backgroundColor: 'rgba(143,233,226,.16)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>No time</Text></View>
    </Pressable>
  ) : null;
  if (Platform.OS === 'web') {
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>
        {React.createElement('input', { type: 'time', value: value || '', onChange: (e: any) => onChange(e.target.value), style: { flex: 1, color: '#fff', colorScheme: 'dark', fontSize: 14, padding: '10px 12px', borderRadius: 14, background: 'rgba(0,0,0,.28)', border: '1px solid rgba(255,255,255,.14)', outline: 'none', fontFamily: 'inherit', minWidth: 0 } })}
        {clr}
      </View>
    );
  }
  if (Platform.OS === 'ios') {
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>
        <View style={[box, { flex: 1, paddingVertical: 4, alignItems: 'flex-start' }]}><DateTimePicker value={d} mode="time" display="compact" themeVariant="dark" onChange={(_: any, x?: Date) => x && onChange(fmt(x))} /></View>
        {clr}
      </View>
    );
  }
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>
      <Pressable style={[box, { flex: 1 }]} onPress={() => DateTimePickerAndroid.open({ value: d, mode: 'time', is24Hour: false, onChange: (e: any, x?: Date) => { if (e.type === 'set' && x) onChange(fmt(x)); } })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#8fe9e2" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Circle cx={12} cy={12} r={9} /><Path d="M12 7v5l3 2" /></Svg>
          <View style={{ flex: 1 }}>
            <Text style={{ color: value ? '#fff' : 'rgba(255,255,255,.55)', fontSize: 15, fontWeight: '700' }}>{value ? time12(value) : 'No time set'}</Text>
            <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>Tap to choose a time</Text>
          </View>
        </View>
      </Pressable>
      {clr}
    </View>
  );
}
// Opens the date picker straight away (used when Enter is pressed on the name field: the next thing to fill in is the date).
export const pickDate = (value: string, onChange: (v: string) => void) => {
  if (Platform.OS !== 'android') { Keyboard.dismiss(); return; }
  Keyboard.dismiss();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00') : new Date();
  const fmt = (x: Date) => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  DateTimePickerAndroid.open({ value: d, mode: 'date', onChange: (e: any, x?: Date) => { if (e.type === 'set' && x) onChange(fmt(x)); } });
};
// Faint family motifs behind the Family Planner pill: little houses, birds in flight, sparkles.
const FP = 'rgba(255,255,255,.72)';
const Mo = ({ k, s, st }: { k: 'house' | 'bird' | 'spark' | 'dot'; s: number; st: any }) => (
  <View pointerEvents="none" style={[{ position: 'absolute' }, st]}>
    <Svg width={s} height={s} viewBox="0 0 24 24" fill="none">
      {k === 'house' ? <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" stroke={FP} strokeWidth={2} strokeLinejoin="round" /> : null}
      {k === 'bird' ? <Path d="M2 11Q7 4 12 11Q17 4 22 11" stroke={FP} strokeWidth={2.2} strokeLinecap="round" /> : null}
      {k === 'spark' ? <Path d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill={FP} /> : null}
      {k === 'dot' ? <Path d="M12 7a3 3 0 1 0 0.01 0zM6 21c0-4 2.5-6 6-6s6 2 6 6z" fill={FP} /> : null}
    </Svg>
  </View>
);
// Picnic-blanket check (soft squares) with a few little stars, behind the Family Planner pill.
const FamPattern = () => (
  <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
    {Array.from({ length: 14 }, (_, i) => <View key={'v' + i} style={{ position: 'absolute', left: i * 20, top: 0, bottom: 0, width: 10, backgroundColor: 'rgba(255,255,255,.10)' }} />)}
    {[5, 25].map((y) => <View key={'h' + y} style={{ position: 'absolute', left: 0, right: 0, top: y, height: 10, backgroundColor: 'rgba(255,255,255,.10)' }} />)}
    <Mo k="spark" s={9} st={{ left: 7, top: 4 }} />
    <Mo k="spark" s={6} st={{ left: 19, bottom: 4 }} />
    <Mo k="spark" s={11} st={{ right: 9, top: 3 }} />
    <Mo k="spark" s={6} st={{ right: 25, bottom: 4 }} />
  </View>
);
export const Pill = ({ t, onPress, on, style, warm, fam, tag, glass }: { t: string; onPress: () => void; on?: boolean; style?: any; warm?: boolean; fam?: boolean; tag?: React.ReactNode; glass?: boolean }) => (
  <Pressable onPress={onPress} style={style}>
    {fam ? <View style={{ borderRadius: 999, shadowColor: '#2dd4bf', shadowOpacity: 0.7, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 }}><LinearGradient colors={['#34d399', '#22b8c9', '#5b8def']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 9, paddingHorizontal: 20, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', borderWidth: 1.2, borderColor: 'rgba(190,255,240,.85)' }}><FamPattern /><Text style={{ color: W, fontSize: 13, fontWeight: '800', textShadowColor: 'rgba(20,120,140,.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } }}>{t}</Text>{tag ? <View style={{ marginLeft: 7 }}>{tag}</View> : null}</LinearGradient></View>
      : warm ? <View style={{ borderRadius: 999, shadowColor: '#ff4d2e', shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 }}><LinearGradient colors={['#ff9500', '#ff4d1f', '#ff1f5a']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', borderWidth: 1.2, borderColor: 'rgba(255,214,170,.9)' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800', textShadowColor: 'rgba(255,60,30,.9)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } }}>{t}</Text></LinearGradient></View>
      : on ? <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>{t}</Text></LinearGradient>
      : glass ? <View style={{ borderRadius: 999, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(40,52,112,.5)' }}><LinearGradient colors={['rgba(255,255,255,.16)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /><View style={{ paddingVertical: 8, paddingHorizontal: 13, alignItems: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '600' }}>{t}</Text></View></View>
      : <View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '600' }}>{t}</Text></View>}
  </Pressable>
);
export const SBtn = ({ t, onPress, kind = 'glass', style }: { t: string; onPress: () => void; kind?: 'glass' | 'danger' | 'primary'; style?: any }) => (
  <Pressable buzz={kind !== 'glass'} onPress={onPress} style={[{ flex: 1 }, style]}>
    <LinearGradient colors={kind === 'primary' ? GP : kind === 'danger' ? ['rgba(255,107,129,.28)', 'rgba(255,107,129,.28)'] : ['rgba(255,255,255,.12)', 'rgba(255,255,255,.12)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 11, borderRadius: 14, alignItems: 'center' }}>
      <Text style={{ color: kind === 'danger' ? '#ffb3bf' : W, fontSize: 13.5, fontWeight: '700' }}>{t}</Text>
    </LinearGradient>
  </Pressable>
);
export function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const [kb, setKb] = React.useState(0);
  const [h, setH] = React.useState(0);
  React.useEffect(() => {
    if (Platform.OS === 'web') return;
    const a = Keyboard.addListener('keyboardDidShow', (e: any) => setKb(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  const full = Dimensions.get('window').height;
  const pad = h >= full - 120 ? kb : 0;
  return (
    <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.72)', paddingBottom: pad }}>
        <Pressable onPress={onClose} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 20 + (Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 0) }} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}
export const Toast = ({ t }: { t: string }) => t ? <View pointerEvents="none" style={{ position: 'absolute', bottom: 40, alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.75)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '600' }}>{t}</Text></View> : null;
export const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
