import React, { useEffect, useState } from 'react';
import { View, ScrollView, Linking, ActivityIndicator } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { useSession } from '../lib/auth';
import { useLicense } from '../lib/license';
import { PRIVACY_URL } from '../lib/legal';
import { loadConsent, setConsent, useConsent } from '../lib/consent';

// Flat, quiet colours on purpose: this screen is about trust, not decoration.
const BG = '#13113a', CARD = '#1b1950', LINE = 'rgba(255,255,255,.09)', TXT = '#eef0ff', DIM = '#aeb4e2', ACC = '#7b7cf5', TEAL = '#8fe9e2';

const Ic = ({ k, c }: { k: 'shield' | 'heart' | 'moon' | 'lock' | 'undo'; c: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    {k === 'shield' ? <><Path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /><Path d="M9 12l2 2 4-4" /></> : null}
    {k === 'heart' ? <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM7 12h3l1.5-2 2 4 1.5-2H17" /> : null}
    {k === 'moon' ? <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /> : null}
    {k === 'lock' ? <><Path d="M6 11h12v9H6z" /><Path d="M9 11V8a3 3 0 0 1 6 0v3" /><Circle cx={12} cy={15.5} r={0.6} /></> : null}
    {k === 'undo' ? <Path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 8h-3" /> : null}
  </Svg>
);
const Row = ({ ic, tint, bg, t, d, last }: { ic: 'heart' | 'moon' | 'lock' | 'undo'; tint: string; bg: string; t: string; d: string; last?: boolean }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 11, borderBottomWidth: last ? 0 : 1, borderBottomColor: LINE }}>
    <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}><Ic k={ic} c={tint} /></View>
    <View style={{ flex: 1 }}>
      <Text style={{ color: TXT, fontSize: 14, fontWeight: '700' }}>{t}</Text>
      <Text style={{ color: DIM, fontSize: 12, lineHeight: 16.5, marginTop: 2 }}>{d}</Text>
    </View>
  </View>
);
const Group = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <>
    <Text style={{ color: '#9ea6d6', fontSize: 11, letterSpacing: 0.9, marginTop: 14, marginBottom: 8, marginLeft: 4 }}>{label}</Text>
    <View style={{ borderRadius: 20, backgroundColor: CARD, borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', paddingHorizontal: 14 }}>{children}</View>
  </>
);

/** Shown once, after sign-in and activation, until this account has answered. Nothing sensitive goes online before then. */
export function SensitiveConsent() {
  const [sess] = useSession(); const lic = useLicense(); const st = useConsent();
  const [ready, setReady] = useState(false); const [busy, setBusy] = useState<'' | 'yes' | 'no'>('');
  useEffect(() => { loadConsent().then(() => setReady(true)); }, []);
  if (!ready || !sess || lic.status !== 'active' || st !== 'unset') return null;
  const answer = async (a: 'granted' | 'declined') => { if (busy) return; setBusy(a === 'granted' ? 'yes' : 'no'); await setConsent(a); setBusy(''); };
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: BG, zIndex: 50 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginBottom: 6 }}>
          <View style={{ width: 64, height: 64, borderRadius: 21, backgroundColor: '#24226a', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><Ic k="shield" c="#cfd8ff" /></View>
          <Text style={{ color: TXT, fontSize: 23, fontWeight: '800', textAlign: 'center' }}>Your health and faith data</Text>
          <Text style={{ color: '#c3c8f0', fontSize: 13.5, lineHeight: 20, textAlign: 'center', marginTop: 8, maxWidth: 330 }}>Keep these records in your online account so they are on every phone you use. We only do this if you say yes.</Text>
        </View>
        <Group label="WHAT THIS COVERS">
          <Row ic="heart" tint="#7fe3d4" bg="rgba(95,212,196,.15)" t="Health" d="Habits, sleep, workouts and Health Insights" />
          <Row ic="moon" tint="#cdb0ff" bg="rgba(183,148,255,.15)" t="Faith" d="Prayer, fasting, tasbih and Quran records" last />
        </Group>
        <Group label="YOUR CONTROL">
          <Row ic="lock" tint="#a9b8ff" bg="rgba(124,156,255,.15)" t="Private to you" d="Only you can see it. Our service providers store it for us." />
          <Row ic="undo" tint="#cfd6ff" bg="rgba(255,255,255,.08)" t="Change your mind any time" d="In Settings, Privacy. Turning it off deletes the online copy." last />
        </Group>
        <Text style={{ color: '#9ea6d6', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 12 }}>Your notes and planner already sync with your account, as before.</Text>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: 34, paddingTop: 8 }}>
        <Pressable onPress={() => answer('granted')} disabled={!!busy} style={{ height: 52, borderRadius: 16, backgroundColor: ACC, alignItems: 'center', justifyContent: 'center' }}>
          {busy === 'yes' ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Allow sync</Text>}
        </Pressable>
        <Pressable onPress={() => answer('declined')} disabled={!!busy} style={{ height: 52, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
          {busy === 'no' ? <ActivityIndicator color="#fff" /> : <Text style={{ color: TXT, fontSize: 15, fontWeight: '700' }}>Keep on this phone only</Text>}
        </Pressable>
        <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={8} style={{ alignItems: 'center', marginTop: 22, paddingVertical: 6 }}>
          <Text style={{ color: TEAL, fontSize: 13, fontWeight: '700' }}>Read the Privacy Policy</Text>
        </Pressable>
      </View>
    </View>
  );
}
