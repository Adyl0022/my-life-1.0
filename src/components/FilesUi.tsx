import React, { useEffect, useRef } from 'react';
import { PopCard } from './PopCard';
import { Animated, Easing } from 'react-native';
import { StillBg } from './RecordHubUi';
import { SafeImage } from './SafeImage';
import { View, Modal, ScrollView, useWindowDimensions } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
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
export function Sheet({ title, onClose, children, sub, footer, round }: { title: string; onClose: () => void; children: React.ReactNode; sub?: string; footer?: React.ReactNode; round?: boolean }) {
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0f1a33' }}>
        <StillBg />
        <SafeAreaView style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 6 }}>
            {round ? <RoundBtn k="back" label="Back" onPress={onClose} /> : <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" {...stroke} /></Svg></View></Pressable>}
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: round ? 17 : 19, fontWeight: '800' }}>{title}</Text>{sub ? <Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 1 }}>{sub}</Text> : null}</View>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: footer ? 130 : 40 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer ? <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, right: 18, bottom: 16 }}>{footer}</View> : null}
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
        : kind === 'eye' ? <><Path d="M3.5 12S7 6.5 12 6.5 20.5 12 20.5 12 17 17.5 12 17.5 3.5 12 3.5 12z" {...p} /><Circle cx="12" cy="12" r="2.6" {...p} /></>
        : kind === 'share' ? <Path d="M12 15V4.5M8 8l4-4 4 4M6 12v6.5h12V12" {...p} />
        : kind === 'pencil' ? <Path d="M5 19l1-4L16.5 4.5l3 3L9 18zM14.5 6.5l3 3" {...p} />
        : kind === 'info' ? <><Circle cx="12" cy="12" r="8" {...p} /><Path d="M12 11v5M12 8v.2" {...p} /></>
        : kind === 'check' ? <><Rect x="4.5" y="4.5" width="15" height="15" rx="3" {...p} /><Path d="M8.5 12.2l2.4 2.4 4.6-5" {...p} /></>
        : kind === 'clock' ? <><Circle cx="12" cy="12" r="7.5" {...p} /><Path d="M12 8v4.2l3 1.8" {...p} /></>
        : kind === 'open' ? <Path d="M14 4.5h5.5V10M19.5 4.5L11 13M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V9a1.5 1.5 0 0 1 1.5-1.5H10" {...p} />
        : kind === 'save' ? <Path d="M12 4.5v10M8 11l4 4 4-4M5.5 19.5h13" {...p} />
        : kind === 'copy' ? <><Rect x="8.5" y="8.5" width="11" height="11" rx="2.2" {...p} /><Path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" {...p} /></>
        : kind === 'plus' ? <Path d="M12 5v14M5 12h14" {...p} strokeWidth={2.2} />
        : kind === 'app' ? <><Path d="M12 4.5l7 3.8v7.4l-7 3.8-7-3.8V8.3z" {...p} /><Path d="M5 8.3l7 3.9 7-3.9M12 12.2v7.3" {...p} /></>
        : kind === 'pack' ? <><Path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h8A1.5 1.5 0 0 1 19 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16" {...p} /><Rect x="5" y="8" width="11" height="12" rx="2" {...p} /><Path d="M8 12.5h5M8 16h3" {...p} /></>
        : kind === 'clip' ? <Path d="M15.5 8.5l-5.7 5.7a2 2 0 0 0 2.8 2.8l6-6a3.5 3.5 0 0 0-5-5l-6 6a5 5 0 0 0 7 7" {...p} />
        : kind === 'clean' ? <Path d="M12 5l1.5 4 4 1.5-4 1.5L12 16l-1.5-4-4-1.5 4-1.5z" {...p} />
        : kind === 'id' ? <><Rect x="3.5" y="6.5" width="17" height="11" rx="2.2" {...p} /><Circle cx="9" cy="12" r="1.7" {...p} /><Path d="M13 10.5h4.5M13 13.5h3.5" {...p} /></>
        : kind === 'tax' ? <Path d="M6.5 3.5h11v17l-2-1.4-1.8 1.4-1.7-1.4-1.7 1.4-1.8-1.4-2 1.4z M9.5 8.5h5M9.5 12h5" {...p} />
        : kind === 'car' ? <><Path d="M4.5 14l1.8-5h11.4l1.8 5v3.5h-15z" {...p} /><Circle cx="8.5" cy="17.5" r="1.4" {...p} /><Circle cx="15.5" cy="17.5" r="1.4" {...p} /></>
        : kind === 'coll' ? <><Rect x="4.5" y="4.5" width="6.5" height="6.5" rx="1.4" {...p} /><Rect x="13" y="4.5" width="6.5" height="6.5" rx="1.4" {...p} /><Rect x="4.5" y="13" width="6.5" height="6.5" rx="1.4" {...p} /><Rect x="13" y="13" width="6.5" height="6.5" rx="1.4" {...p} /></>
        : kind === 'bank' ? <Path d="M4 10l8-5 8 5z M6.5 11.5v6M12 11.5v6M17.5 11.5v6M4.5 19.5h15" {...p} />
        : kind === 'rep' ? <Path d="M6.5 11V9.5A2.5 2.5 0 0 1 9 7h8l-2.2-2.2M17.5 13v1.5A2.5 2.5 0 0 1 15 17H7l2.2 2.2" {...p} />
        : kind === 'watch' ? <><Rect x="3.5" y="5.5" width="17" height="11" rx="2.2" {...p} /><Path d="M9 20h6M12 16.5V20M10.5 9.5l4 2-4 2z" {...p} /></>
        : kind === 'zip' ? <>{page}<Path d="M12 3v2.2M12 7v2M12 11v2" {...p} /><Rect x="10" y="14" width="4" height="4.5" rx="1" {...p} /></>
        : <>{page}</>}
    </Svg>
  );
}

// Things in Documents open softly: they fade in and drift up a little, slowly, so nothing pops onto the screen.
export function Soft({ children, delay = 0, off }: { children: React.ReactNode; delay?: number; off?: boolean }) {
  const v = useRef(new Animated.Value(off ? 1 : 0)).current;
  useEffect(() => { if (off) return; const a = Animated.timing(v, { toValue: 1, duration: 720, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }); a.start(); return () => a.stop(); }, []);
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


/** The menu that opens when a file is held down: a card from the bottom with the file on top and one action per row. */
export type PopAction = { k: string; t: string; g: string; note?: string; danger?: boolean; onPress: () => void };
export function ActionSheet({ head, sub, badge, actions, onClose }: { head: string; sub: string; badge: React.ReactNode; actions: PopAction[]; onClose: () => void }) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="Close menu" style={{ flex: 1, backgroundColor: 'rgba(5,8,24,.62)' }}><View style={{ flex: 1 }} /></Pressable>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden', borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,.22)' }}>
        <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 26, backgroundColor: '#1c2458' }}>
          <LinearGradient colors={['#3d3290', '#2b3580', '#1b4d6c']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
          <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.3)', marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {badge}
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: W, fontSize: 16, fontWeight: '800' }}>{head}</Text><Text numberOfLines={1} style={{ color: dim, fontSize: 12, marginTop: 2 }}>{sub}</Text></View>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.14)' }}><Text style={{ color: W, fontSize: 15 }}>✕</Text></View></Pressable>
          </View>
          <ScrollView style={{ marginTop: 10, maxHeight: Math.round(height * 0.62) }} showsVerticalScrollIndicator={false}>
            {actions.map((a) => (
              <Pressable key={a.k} onPress={a.onPress} accessibilityLabel={a.t} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, height: 48, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.09)' }}>
                  <View style={{ width: 28, alignItems: 'center' }}><FileGlyph kind={a.g} s={22} color={a.danger ? '#ff9db5' : '#fff'} /></View>
                  <Text style={{ flex: 1, color: a.danger ? '#ff9db5' : W, fontSize: 14.5, fontWeight: '700' }}>{a.t}</Text>
                  {a.note ? <Text style={{ color: a.danger ? '#ffd593' : 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700' }}>{a.note}</Text> : null}
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}


/** A small centred popup in the app's card style: title with an icon, a round close button, then the content. */
export function CardPop({ title, g, onClose, children, tone = 'info' }: { title: string; g: string; onClose: () => void; children: React.ReactNode; tone?: 'info' | 'danger' | 'ok' }) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(5,8,24,.72)', justifyContent: 'center', paddingHorizontal: 24 }}>
        <PopCard tone={tone} badge={false} rings pad={18} style={{ maxHeight: Math.round(height * 0.86) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <FileGlyph kind={g} s={24} /><Text numberOfLines={1} style={{ flex: 1, color: W, fontSize: 17, fontWeight: '800' }}>{title}</Text>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.14)' }}><Text style={{ color: W, fontSize: 15 }}>✕</Text></View></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </PopCard>
      </View>
    </Modal>
  );
}

// Round icon button used in the Files list header (back, search, add, filter) and the grid/list switch.
export function RoundBtn({ k, onPress, label, on, dot }: { k: 'back' | 'search' | 'plus' | 'filter' | 'grid' | 'list' | 'pencil' | 'zip' | 'newfile' | 'gear'; onPress: () => void; label: string; on?: boolean; dot?: boolean }) {
  const p = { stroke: '#fff', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4}>
      <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.28)', backgroundColor: on ? 'rgba(143,233,226,.18)' : 'rgba(255,255,255,.12)' }}>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          {k === 'back' ? <Path d="M14.5 5.5L8 12l6.5 6.5" {...p} stroke="#8fe9e2" strokeWidth={2.4} />
            : k === 'search' ? <><Circle cx="11" cy="11" r="6.5" {...p} /><Path d="M16 16l4 4" {...p} /></>
            : k === 'plus' ? <Path d="M12 5v14M5 12h14" {...p} />
            : k === 'newfile' ? <><Path d="M11 4.5H7a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-4" {...p} /><Path d="M10 14l.7-3L18 3.7a1.6 1.6 0 0 1 2.3 2.3L13 13.3z" {...p} /></>
            : k === 'gear' ? <><Path d="M12 3.5l7.3 4.2v8.6L12 20.5l-7.3-4.2V7.7z" {...p} /><Circle cx="12" cy="12" r="3" {...p} /></>
            : k === 'pencil' ? <Path d="M5 19l1-4L16.5 4.5l3 3L9 18zM14.5 6.5l3 3" {...p} />
            : k === 'zip' ? <Path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M11 11h2M11 14h2M11 17h2" {...p} />
            : k === 'filter' ? <Path d="M4 5.5h16l-6 7.2V19l-4-2v-4.3z" {...p} />
            : k === 'grid' ? <><Rect x="4.5" y="4.5" width="6" height="6" rx="1.4" {...p} /><Rect x="13.5" y="4.5" width="6" height="6" rx="1.4" {...p} /><Rect x="4.5" y="13.5" width="6" height="6" rx="1.4" {...p} /><Rect x="13.5" y="13.5" width="6" height="6" rx="1.4" {...p} /></>
            : <Path d="M5 7h14M5 12h14M5 17h14" {...p} />}
        </Svg>
        {dot ? <View style={{ position: 'absolute', top: 7, right: 7, width: 9, height: 9, borderRadius: 5, backgroundColor: '#8fe9e2' }} /> : null}
      </View>
    </Pressable>
  );
}

/** The glass bar at the bottom of the file viewer: a few round-icon actions in one row. */
export function ActionBar({ items }: { items: { k: string; label: string; onPress: () => void; on?: boolean; danger?: boolean }[] }) {
  return (
    <View style={{ height: 66, borderRadius: 33, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.38)' }}>
      <BlurView intensity={40} tint="dark" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(30,48,92,.72)' }} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
        {items.map((it) => (
          <Pressable key={it.label} onPress={it.onPress} accessibilityLabel={it.label} style={{ flex: 1 }}>
            <View style={{ alignItems: 'center', gap: 3 }}>
              <FileGlyph kind={it.k} s={22} color={it.danger ? '#ffb3c6' : it.on ? '#ffd24a' : '#fff'} />
              <Text style={{ color: it.danger ? '#ffb3c6' : '#fff', fontSize: 11, fontWeight: '800' }}>{it.label}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
