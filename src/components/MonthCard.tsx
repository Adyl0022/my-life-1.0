import React from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { useMonths } from '../lib/useMonth';

// Entry card at the top of Smart suggestions in Insights (styled like the Memories card): opens the full "Your month" summary. Shows last month when there is one, otherwise the month so far.
export function MonthCard() {
  const router = useRouter(); const m = useMonths();
  const s = m.last.hasData ? m.last : m.cur;
  const title = !s.hasData ? 'Your month in review' : s.partial ? s.name + ' so far' : s.name + ' in review';
  const sub = !s.hasData ? 'Log a few days and your summary will appear here' : 'See how your month went and what to aim for next to keep improving.';
  return (
    <Pressable onPress={() => router.push('/monthly' as any)} accessibilityLabel="Open your month in review" style={({ pressed }) => ({ marginBottom: 12, transform: [{ scale: pressed ? 0.985 : 1 }], borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', borderTopColor: 'rgba(255,255,255,.4)' })}>
      <LinearGradient colors={['rgba(124,156,255,.4)', 'rgba(183,148,255,.3)', 'rgba(94,231,223,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
          {s.score !== null ? <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{s.score}</Text> : <Text style={{ fontSize: 20 }}>📅</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>{title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, marginTop: 2, lineHeight: 16 }}>{sub}</Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
      </LinearGradient>
    </Pressable>
  );
}
