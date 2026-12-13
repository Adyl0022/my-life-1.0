import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '../Txt';
import { Pressable } from '../Press';
import { LineIcon } from '../LineIcon';
import { ProTag } from '../Paywall';
import { usePro } from '../../lib/pro';

// The way into Forecast, under the month review card in Insights.
export function ForecastEntry() {
  const pro = usePro();
  const router = useRouter();
  return (
    <View style={{ marginBottom: 12 }}>
      <Pressable onPress={() => router.push('/forecast' as any)} accessibilityLabel="Open Forecast" style={({ pressed }: any) => ({ transform: [{ scale: pressed ? 0.985 : 1 }], borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', borderTopColor: 'rgba(255,255,255,.4)' })}>
        <LinearGradient colors={['rgba(124,156,255,.4)', 'rgba(183,148,255,.3)', 'rgba(255,180,94,.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}><LineIcon name="trend" c="#fff" size={22} /></View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text numberOfLines={1} style={{ flexShrink: 1, color: '#fff', fontSize: 15, fontWeight: '800' }}>Forecast</Text>{pro ? null : <ProTag s={9} />}</View>
            <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 11.5, lineHeight: 16, marginTop: 2 }}>See where you are heading, and try a what-if to change it.</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 22 }}>›</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}
