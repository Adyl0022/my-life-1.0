import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { GP, W } from './Ui';
import { SOFT_BOLD, SOFT_MED, useSoftFont } from '../lib/softFont';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.72)';

// The top of each Getting Started page: a two-part progress bar, a small label, a large title with one coloured word, and a short line under it.
// Each part slides in one after the other, slowly.
export function ObHead({ step, label, lead, accent, tail, sub }: { step: 1 | 2; label: string; lead: string; accent: string; tail?: string; sub: string }) {
  const soft = useSoftFont();
  const a = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current; const bar = useRef(new Animated.Value(step === 1 ? 0.5 : 0)).current;
  useEffect(() => {
    Animated.stagger(90, a.map((v) => Animated.timing(v, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: ND }))).start();
    Animated.timing(bar, { toValue: step === 1 ? 0.5 : 1, duration: 900, delay: 200, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, []);
  const rise = (v: Animated.Value) => ({ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] });
  return (
    <View>
      <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, rise(a[0])]}>
        <View style={{ flex: 1, maxWidth: 120, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.16)', overflow: 'hidden' }}>
          <Animated.View style={{ height: 5, borderRadius: 3, width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}>
            <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 3 }} />
          </Animated.View>
        </View>
        <Text style={{ color: '#8fe9e2', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>{label.toUpperCase()}</Text>
      </Animated.View>
      <Animated.View style={rise(a[1])}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ color: W, fontSize: 29, lineHeight: 37, ...(soft ? { fontFamily: SOFT_BOLD } : { fontWeight: '800' as const }), letterSpacing: -0.3, marginTop: 14 }}>
          {lead}<Text style={{ color: '#9fb6ff' }}>{accent}</Text>{tail || ''}
        </Text>
      </Animated.View>
      <Animated.View style={rise(a[2])}>
        <Text style={{ color: DIM, fontSize: 15.5, lineHeight: 23, marginTop: 8, ...(soft ? { fontFamily: SOFT_MED } : null) }}>{sub}</Text>
      </Animated.View>
    </View>
  );
}
