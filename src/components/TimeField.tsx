import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Inp } from './Ui';
import { Pressable } from './Press';
import { Text } from './Txt';

// A time box you can type in 12-hour time (3:30) and then pick AM or PM. It hands back 24-hour time (15:30), the same as before,
// so everything that saves or counts the time keeps working. Typing 15:30 directly also still works.
const fmt = (s: string) => { const d = s.replace(/\D/g, '').slice(0, 4); return d.length <= 2 ? d : d.length === 3 ? d[0] + ':' + d.slice(1) : d.slice(0, 2) + ':' + d.slice(2); };
const to24 = (txt: string, pm: boolean): string | null => {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(txt); if (!m) return null; const h = +m[1]; if (h > 23) return null;
  const hh = h >= 13 || h === 0 ? h : (h % 12) + (pm ? 12 : 0);
  return String(hh).padStart(2, '0') + ':' + m[2];
};
const say = (t: string) => { const h = +t.slice(0, 2); return (h % 12 || 12) + t.slice(2) + (h < 12 ? ' AM' : ' PM'); };
const PG = ['#ff8fab', '#b794ff'] as [string, string];

export function TimeField({ value, onChange, placeholder, bad, style, accent = '#b794ff', ink = '#0d1030' }: { value: string; onChange: (v: string) => void; placeholder?: string; bad?: number; style?: any; accent?: string; ink?: string }) {
  const init = /^(\d{1,2}):(\d{2})$/.exec(value || '');
  const [txt, setTxt] = useState(init ? String(+init[1] % 12 || 12) + ':' + init[2] : '');
  const [pm, setPm] = useState(init ? +init[1] >= 12 : false);
  const sl = useRef(new Animated.Value(pm ? 1 : 0)).current;
  useEffect(() => { Animated.timing(sl, { toValue: pm ? 1 : 0, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(); }, [pm]);
  // Follow the saved value when it changes from outside (cleared, or loaded for another day).
  useEffect(() => {
    const cur = to24(txt, pm) ?? txt; if (value === cur) return;
    const m = /^(\d{1,2}):(\d{2})$/.exec(value || '');
    if (m) { setTxt(String(+m[1] % 12 || 12) + ':' + m[2]); setPm(+m[1] >= 12); } else { setTxt(value || ''); }
  }, [value]);
  const out = to24(txt, pm);
  const onText = (v: string) => { const t = fmt(v); const m = /^(\d{1,2}):/.exec(t); const p = m && +m[1] >= 13 ? true : pm; setTxt(t); if (p !== pm) setPm(p); onChange(to24(t, p) ?? t); };
  const pick = (p: boolean) => { if (p === pm) return; setPm(p); onChange(to24(txt, p) ?? txt); };
  return (
    <View style={style}>
      <View>
        <Inp value={txt} onChangeText={onText} keyboardType="number-pad" maxLength={5} placeholder={placeholder || 'e.g. 8:30'} bad={bad} style={{ marginTop: 4, paddingRight: 86, height: 44, paddingTop: 0, paddingBottom: 0, textAlignVertical: 'center' }} />
        <View style={{ position: 'absolute', right: 7, top: 13, width: 74, height: 26, borderRadius: 13, backgroundColor: 'rgba(10,8,40,.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', flexDirection: 'row', overflow: 'hidden' }}>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 2, top: 2, width: 34, height: 20, borderRadius: 10, overflow: 'hidden', transform: [{ translateX: sl.interpolate({ inputRange: [0, 1], outputRange: [0, 34] }) }] }}>
            <View style={{ flex: 1, backgroundColor: accent }} />
          </Animated.View>
          <Pressable buzz accessibilityLabel="AM" onPress={() => pick(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: pm ? 'rgba(255,255,255,.8)' : ink, fontSize: 11, fontWeight: '800' }}>AM</Text></Pressable>
          <Pressable buzz accessibilityLabel="PM" onPress={() => pick(true)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: pm ? ink : 'rgba(255,255,255,.8)', fontSize: 11, fontWeight: '800' }}>PM</Text></Pressable>
        </View>
      </View>
      <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 11, marginTop: 6, marginLeft: 14 }}>{out ? say(out) + ' = ' + out : 'Type the time, then pick AM or PM'}</Text>
    </View>
  );
}
