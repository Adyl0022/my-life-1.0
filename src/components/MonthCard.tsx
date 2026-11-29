import React from 'react';
import { View, Animated, Easing, useWindowDimensions } from 'react-native';
import { Pressable } from './Press';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { useMonths, useMonthSeen } from '../lib/useMonth';
import { useSway } from './artMotion';
import Svg, { Rect, Polyline, Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';

// Entry card at the top of Smart suggestions in Insights (styled like the Memories card): opens the full "Your month" summary. Shows last month when there is one, otherwise the month so far.
export function MonthCard() {
  const router = useRouter(); const m = useMonths(); const [seen] = useMonthSeen(); const { width: W } = useWindowDimensions();
  const s = m.last.hasData ? m.last : m.cur;
  // A new report is ready until you open it: the card glows, a light sweeps across it, and a NEW tag pulses.
  const isNew = m.last.hasData && seen !== m.last.ym;
  const pulse = useSway(2.4), sweep = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (!isNew) return;
    const a = Animated.loop(Animated.sequence([Animated.timing(sweep, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(2200), Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: true })]));
    a.start(); return () => a.stop();
  }, [isNew]);
  const glow = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const ring = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });
  const ringS = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.2] });
  const sx = sweep.interpolate({ inputRange: [0, 1], outputRange: [-120, W] });
  const title = !s.hasData ? 'Your month in review' : s.partial ? s.label + ' so far' : s.label + ' in review';
  const sub = !s.hasData ? 'Log a few days and your summary will appear here' : 'See how your month went and what to aim for next to keep improving.';
  return (
    <View style={{ marginBottom: 12 }}>
      {isNew ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: 4, bottom: 4, borderRadius: 22, backgroundColor: '#243a6e', shadowColor: '#8fe9e2', shadowOpacity: 0.7, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 10, opacity: glow }} /> : null}
    <Pressable onPress={() => router.push('/monthly' as any)} accessibilityLabel="Open your month in review" style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], borderRadius: 22, overflow: 'hidden', backgroundColor: '#232a5e', borderWidth: 1, borderColor: isNew ? 'rgba(143,233,226,.7)' : 'rgba(255,255,255,.22)', borderTopColor: isNew ? 'rgba(143,233,226,.7)' : 'rgba(255,255,255,.22)' })}>
      <LinearGradient colors={['rgba(124,156,255,.34)', 'rgba(160,150,255,.3)', 'rgba(94,200,223,.28)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
          {s.score !== null ? <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{s.score}</Text> : <Svg width={26} height={24} viewBox="0 0 96 90"><Defs><SvgGrad id="mc" x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#8fe9e2" stopOpacity="0.7" /><Stop offset="1" stopColor="#c6d4ff" stopOpacity="1" /></SvgGrad></Defs><Rect x={10} y={50} width={17} height={32} rx={6} fill="url(#mc)" /><Rect x={34} y={36} width={17} height={46} rx={6} fill="url(#mc)" /><Rect x={58} y={20} width={17} height={62} rx={6} fill="url(#mc)" /><Polyline points="6,44 30,28 52,34 82,6" fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /><Circle cx={82} cy={6} r={5} fill="#ffffff" /></Svg>}
        </View>
        <View style={{ flex: 1 }}>
          {isNew ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
                <Animated.View style={{ position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: '#8fe9e2', opacity: ring, transform: [{ scale: ringS }] }} />
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#8fe9e2' }} />
              </View>
              <Text style={{ color: '#8fe9e2', fontSize: 9.5, fontWeight: '800', letterSpacing: 1.5 }}>NEW REPORT</Text>
            </View>
          ) : null}
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 2, lineHeight: 16 }}>{sub}</Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
      </LinearGradient>
      {isNew ? (
        <>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: 0, opacity: 0 }} />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 90, transform: [{ translateX: sx }, { skewX: '-20deg' }] }}>
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
          </Animated.View>
        </>
      ) : null}
    </Pressable>
    </View>
  );
}
