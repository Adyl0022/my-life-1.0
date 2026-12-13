import React, { useEffect, useRef, useState } from 'react';
import { View, TextInput, Animated, Easing, Platform } from 'react-native';
import { Text } from './Txt';
import { W } from './Ui';
import { cs } from '../lib/region';
import { MAX_DIGITS, decimalsFor, textFromDigits, minorFromText, formatMinor } from '../lib/amountFmt';
import { onTryForm } from '../lib/num';

// Money box that works like a bank app: you type only digits and the cents fill in from the right,
// so 3, 0, 5, 2, 0 shows 305.20 and a backspace takes off the last digit. Commas for thousands appear by themselves.
// It hands back the number as plain text such as "305.20" (or "" when empty), so every screen that reads the amount keeps working.
// How many decimals, what the digits become and how the number is grouped all live in lib/amountFmt.ts (tested).
export function AmountField({ value, onChangeText, form, zeroOk, autoFocus, label, symbol, currency }: { value: string; onChangeText: (v: string) => void; form?: string; zeroOk?: boolean; autoFocus?: boolean; label?: string; symbol?: string; currency?: string }) {
  const [focus, setFocus] = useState(false); const [tried, setTried] = useState(false);
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => (form ? onTryForm(form, () => setTried(true)) : undefined), [form]);
  useEffect(() => {
    if (!focus) return;
    const a = Animated.loop(Animated.sequence([Animated.timing(blink, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }), Animated.timing(blink, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' })]));
    a.start(); return () => a.stop();
  }, [focus]);
  // A document can be in another currency than the app: then its code decides the decimals and the sign.
  const dec = decimalsFor(currency);
  const has = String(value || '').trim() !== '';
  const cents = has ? minorFromText(value, dec) : 0;
  const err = tried && form ? (!has ? 'Please enter an amount.' : !zeroOk && cents === 0 ? 'This must be more than 0.' : '') : '';
  const onType = (t: string) => onChangeText(textFromDigits(t, dec));
  const shown = formatMinor(cents, dec);
  const size = shown.length > 12 ? 26 : shown.length > 9 ? 31 : 36;
  return (
    <View>
      <View style={{ borderRadius: 18, borderWidth: 1.5, borderColor: err ? '#ff6b81' : focus ? '#7c9cff' : 'rgba(255,255,255,.18)', backgroundColor: 'rgba(0,0,0,.28)', paddingVertical: 16, paddingHorizontal: 14, alignItems: 'center', overflow: 'hidden' }}>
        {label ? <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 11.5, fontWeight: '700', marginBottom: 4 }}>{label}</Text> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
          <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 17, fontWeight: '800', marginRight: 8, marginBottom: Math.round(size * 0.2) }}>{(symbol || (currency ? currency.toUpperCase() : cs())).trim()}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: has ? W : 'rgba(255,255,255,.3)', fontSize: size, fontWeight: '800', letterSpacing: -0.5 }}>{shown}</Text>
          {focus ? <Animated.View style={{ width: 2.5, height: size * 0.76, borderRadius: 2, backgroundColor: '#7c9cff', marginLeft: 3, marginBottom: Math.round(size * 0.3), opacity: blink }} /> : null}
        </View>
        <TextInput
          value={has ? String(cents) : ''} onChangeText={onType} keyboardType="number-pad" autoFocus={autoFocus} caretHidden maxLength={MAX_DIGITS + 1}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} accessibilityLabel={label || 'Amount'}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: 0.02, color: 'transparent', fontSize: 40 } as any}
        />
      </View>
      {err ? <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 6 }}>{err}</Text> : null}
    </View>
  );
}
