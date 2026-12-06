import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { StillBg } from './RecordHubUi';
import { SafeImage } from './SafeImage';
import { View, Modal, ScrollView } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from './Txt';
import { W } from './Ui';

export const dim = 'rgba(255,255,255,.62)';
const MNX = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dstrX = (t: number) => { const d = new Date(t); return d.getDate() + ' ' + MNX[d.getMonth()] + ' ' + d.getFullYear(); };
export const stroke = { stroke: '#fff', strokeWidth: 1.9, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const BOX = { marginTop: 12, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)' } as const;
export const LAB = { color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 } as const;

export const ScanIcon = ({ s = 22 }: { s?: number }) => (
  <Svg width={s} height={s} viewBox="0 0 24 24"><Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" {...stroke} /><Rect x="8" y="7" width="8" height="10" rx="1.2" {...stroke} /><Path d="M10 11h4M10 14h3" {...stroke} /></Svg>
);
export function Btn({ label, onPress, main, danger, disabled, flex }: { label: string; onPress: () => void; main?: boolean; danger?: boolean; disabled?: boolean; flex?: boolean }) {
  const inner = <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: main ? '#1a1030' : danger ? '#ffb3c6' : W, fontSize: 13.5, fontWeight: '800', textAlign: 'center' }}>{label}</Text>;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label} style={({ pressed }) => ({ flex: flex ? 1 : undefined, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      {main ? <LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>{inner}</LinearGradient>
        : <View style={{ height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: danger ? 'rgba(255,107,129,.55)' : 'rgba(255,255,255,.25)', backgroundColor: danger ? 'rgba(255,107,129,.12)' : 'rgba(255,255,255,.08)' }}>{inner}</View>}
    </Pressable>
  );
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0f1a33' }}>
        <StillBg />
        <SafeAreaView style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 6 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" {...stroke} /></Svg></View></Pressable>
            <Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 19, fontWeight: '800' }}>{title}</Text>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
export function Thumb({ uri, w, h, n, on, onPress }: { uri: string; w: number; h: number; n?: number; on?: boolean; onPress?: () => void }) {
  const body = (
    <View style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff', borderWidth: on ? 2.5 : 1, borderColor: on ? '#b794ff' : 'rgba(255,255,255,.3)' }}>
      <SafeImage source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      {n ? <View style={{ position: 'absolute', right: 4, bottom: 4, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8, backgroundColor: 'rgba(0,0,0,.6)' }}><Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>{n}</Text></View> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

/** A small drawn icon for each kind of file, so categories and cards look like a real file app. */
export function FileGlyph({ kind, s = 26, color = '#fff' }: { kind: string; s?: number; color?: string }) {
  const p = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const page = <Path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M14 3v5h5" {...p} />;
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      {kind === 'lock' ? <><Rect x="5" y="11" width="14" height="9" rx="2.2" {...p} /><Path d="M8 11V8a4 4 0 0 1 8 0v3M12 14.5v2" {...p} /></>
        : kind === 'star' ? <Path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" {...p} />
        : kind === 'folder' ? <Path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" {...p} />
        : kind === 'trash' ? <><Path d="M4.5 7h15M9.5 7V4.8h5V7" {...p} /><Path d="M6.5 7l1 12.2h9L17.5 7M10.3 11v5M13.7 11v5" {...p} /></>
        : kind === 'image' ? <><Rect x="3.5" y="5" width="17" height="14" rx="2.5" {...p} /><Circle cx="9" cy="10" r="1.6" {...p} /><Path d="M4 17l5-5 4 4 3-3 4 4" {...p} /></>
        : kind === 'scan' ? <><Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" {...p} /><Path d="M8 12h8" {...p} /></>
        : kind === 'pdf' ? <>{page}<Path d="M8.5 13.5h7M8.5 16.5h4" {...p} /></>
        : kind === 'word' ? <>{page}<Path d="M8 12l1.6 5 1.9-4.5 1.9 4.5L15 12" {...p} /></>
        : kind === 'sheet' ? <>{page}<Path d="M8 12.5h8M8 16h8M11.5 11v8" {...p} /></>
        : kind === 'slide' ? <>{page}<Rect x="8" y="12" width="8" height="5.5" rx="1" {...p} /></>
        : kind === 'text' ? <>{page}<Path d="M8.5 12h7M8.5 15h7M8.5 18h4" {...p} /></>
        : kind === 'zip' ? <>{page}<Path d="M12 3v2.2M12 7v2M12 11v2" {...p} /><Rect x="10" y="14" width="4" height="4.5" rx="1" {...p} /></>
        : <>{page}</>}
    </Svg>
  );
}

// Things in Documents open softly: they fade in and drift up a little, slowly, so nothing pops onto the screen.
export function Soft({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.timing(v, { toValue: 1, duration: 720, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }); a.start(); return () => a.stop(); }, []);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>{children}</Animated.View>;
}

// One back button for every inner page: a glass pill with a chevron and the name of where it goes.
export function BackChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Back to ' + label}>
      <View style={{ height: 44, paddingLeft: 10, paddingRight: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,.28)', backgroundColor: 'rgba(255,255,255,.12)' }}>
        <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M14.5 5.5L8 12l6.5 6.5" stroke="#8fe9e2" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
        <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{label}</Text>
      </View>
    </Pressable>
  );
}
