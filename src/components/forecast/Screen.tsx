import React from 'react';
import { View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '../Txt';
import { Pressable } from '../Press';
import { Glass } from '../Glass';
import { Blob } from '../Bg';
import { RadarArt } from './RadarArt';
import { TOP } from '../../lib/layout';

// The frame shared by the Forecast screens: Insights background, a back button, a title and a short line under it.
export function FScreen({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: '#241038' }}>
      <LinearGradient colors={['#241038', '#3a1a52', '#4d2060']} locations={[0, 0.55, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,196,107,0)', 'rgba(255,196,107,.05)', 'rgba(255,196,107,.13)']} locations={[0, 0.55, 1]} start={{ x: 0.3, y: 0 }} end={{ x: 0.1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '75%' }} />
      <Blob size={380} color="rgba(255,196,107,.14)" style={{ left: -150, bottom: -90 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}><RadarArt /></View>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 24, marginTop: -3 }}>‹</Text></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 16 }}>{sub}</Text></View>
          </View>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
