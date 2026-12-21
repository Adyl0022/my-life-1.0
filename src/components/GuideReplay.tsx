import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { Modal } from './AppModal';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StillBg } from './RecordHubUi';
import { Guide } from './OnboardingGate';
import { ModKey, EXTRAS } from '../lib/modIntro';

const ND = Platform.OS !== 'web';
const ALL: ModKey[] = ['planner', 'finance', 'habit', 'documents', 'record', 'islamic', ...EXTRAS];

// Opens the same module guide again from Settings. It only reads: it never changes the saved Getting Started answer.
export function GuideReplay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ins = useSafeAreaInsets(); const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (open) { a.setValue(0); Animated.timing(a, { toValue: 1, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); } }, [open]);
  const done = (path?: string) => {
    Animated.timing(a, { toValue: 0, duration: 320, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }).start(() => {
      onClose();
      if (path) setTimeout(() => { try { router.push(path as any); } catch (e) { /* stays in Settings */ } }, 120);
    });
  };
  return (
    <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={() => done()}>
      <Animated.View style={{ flex: 1, backgroundColor: '#0a0f2c', opacity: a, overflow: 'hidden' }}>
        <StillBg />
        <View style={{ flex: 1 }}><Guide list={ALL} ins={ins} onDone={done} /></View>
      </Animated.View>
    </Modal>
  );
}
