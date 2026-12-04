import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, Easing, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './Press';
import { Text } from './Txt';
import { GP, W } from './Ui';
import { Ico } from './ObIcons';
import { useSession } from '../lib/auth';
import { useStored } from '../lib/store';
import { OrbSvg } from './Orb';
import { OB_CARDS, OB_KEY, ObRec } from '../lib/onboarding';
import { MOD_INTRO, ROUTE_MOD, SEEN_KEY, Seen, ModKey, markSeen, modColor } from '../lib/modIntro';

const ND = Platform.OS !== 'web';
const DIM = 'rgba(255,255,255,.76)';

// A short "what this is for" sheet the first time a module is opened. Only for accounts that went through Getting Started
// (so people who already use the app never see it), once per module on this phone, and it never changes the module itself.
export function ModuleIntro() {
  const [sess] = useSession(); const path = usePathname(); const ins = useSafeAreaInsets();
  const [ob, , okO] = useStored<ObRec | null>(OB_KEY, null);
  const [seen, , okS] = useStored<Seen | null>(SEEN_KEY, null);
  const uid = sess ? sess.user.id : ''; const key = ROUTE_MOD[path];
  const eligible = !!uid && okO && okS && !!ob && ob.uid === uid && ob.done && !!key && !(seen && seen.uid === uid && seen.seen.includes(key));
  const [show, setShow] = useState<ModKey | null>(null);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { setShow(null); v.setValue(0); }, [path]);
  useEffect(() => {
    if (!eligible || show) return;
    const t = setTimeout(() => setShow(key), 700);   // let the module finish opening first
    return () => clearTimeout(t);
  }, [eligible, key, path, show]);
  useEffect(() => { if (show) Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start(); }, [show]);
  if (!show) return null;
  const m = MOD_INTRO[show]; const c = modColor(show);
  const close = () => { markSeen(uid, [show]).catch(() => {}); Animated.timing(v, { toValue: 0, duration: 340, easing: Easing.in(Easing.quad), useNativeDriver: ND }).start(() => setShow(null)); };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 51, justifyContent: 'flex-end' }}>
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,8,24,.62)', opacity: v }}><Pressable onPress={close} accessibilityLabel="Close" style={{ flex: 1 }} /></Animated.View>
      <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }], maxHeight: '78%', backgroundColor: '#13234a', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', overflow: 'hidden' }}>
        <LinearGradient colors={[c + '33', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 120 }} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: Math.max(ins.bottom, 14) + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            {show === 'assistant'
              ? <View style={{ width: 54, height: 54, alignItems: 'center', justifyContent: 'center' }}><OrbSvg size={52} uid="midorb" spin={7} /></View>
              : <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: c + '30', borderWidth: 1.5, borderColor: c + 'aa', alignItems: 'center', justifyContent: 'center' }}><Ico k={show} c="#fff" size={28} /></View>}
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.6 }}>WELCOME TO</Text>
              <Text style={{ color: W, fontSize: 21, fontWeight: '800', marginTop: 1 }}>{m.title}</Text>
            </View>
          </View>
          <Text style={{ color: DIM, fontSize: 14, lineHeight: 20, marginTop: 12 }}>{m.tag}</Text>
          {m.points.map((pt, j) => (
            <View key={pt[0]} style={{ flexDirection: 'row', gap: 11, marginTop: 11 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c + '38', borderWidth: 1, borderColor: c + 'aa', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{j + 1}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{pt[0]}</Text>
                <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>{pt[1]}</Text>
              </View>
            </View>
          ))}
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Got it" style={({ pressed }) => ({ marginTop: 18, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
            <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Got it</Text></LinearGradient>
          </Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  );
}
