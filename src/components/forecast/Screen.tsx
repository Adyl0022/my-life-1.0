import React from 'react';
import { View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Text } from '../Txt';
import { Pressable } from '../Press';
import { Glass } from '../Glass';
import { Blob } from '../Bg';
import { FinArt } from '../FinArt';
import { TOP } from '../../lib/layout';

// Lets a slider stop the page from scrolling while a finger drags it (Android can otherwise take the drag away half-way).
export const ScrollLock = React.createContext<(on: boolean) => void>(() => {});

// The frame shared by the Forecast screens: the same background as My Finance, a back button, a title and a short line under it.
export function FScreen({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const router = useRouter();
  const [lock, setLock] = React.useState(false);
  return (
    <ScrollLock.Provider value={setLock}>
    <View style={{ flex: 1, backgroundColor: '#1a1030' }}>
      <LinearGradient colors={['#1a1030', '#2a1747', '#3a1d3d']} locations={[0, 0.48, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={320} color="rgba(255,196,107,.34)" style={{ right: -100, top: -40 }} />
      <Blob size={340} color="rgba(183,148,255,.3)" style={{ left: -120, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}><FinArt /></View>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView scrollEnabled={!lock} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 + TOP, paddingBottom: 70 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 24, marginTop: -3 }}>‹</Text></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text><Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 16 }}>{sub}</Text></View>
          </View>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
    </ScrollLock.Provider>
  );
}
