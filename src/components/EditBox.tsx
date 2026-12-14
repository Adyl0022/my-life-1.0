import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Platform, Pressable, UIManager, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

try { if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true); } catch (e) { /* ignore */ }

/** The box drawn round a row while it is being edited, so you can see which one it is. */
export const editBoxStyle: ViewStyle = { marginVertical: 6, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,196,107,.65)', backgroundColor: 'rgba(255,255,255,.07)', paddingHorizontal: 12 };
/** A thin line between the row and its form, inside the box. */
export const editDivider: ViewStyle = { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.16)', paddingTop: 12, paddingBottom: 8 };

/** Slides the list smoothly the next time it changes. */
// On the web the form already grows and shrinks by itself (Collapse), so a second slide on top of it made the close look doubled.
export const slideOpen = () => { if (Platform.OS === 'web') return; LayoutAnimation.configureNext({ duration: 520, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } }); };

/** Like useState, for the value that says which row is being edited. When it changes, the rows slide open or closed.
 *  The slide is set up just before the change, which the new React Native needs for the animation to play. */
export function useSlideState<T>(init: T): [T, (n: T) => void] {
  const [v, set] = useState<T>(init); const cur = useRef(init);
  const setS = useCallback((n: T) => { if (n !== cur.current) { cur.current = n; slideOpen(); } set(n); }, []);
  return [v, setS];
}

/** Fades and eases the form in a moment after the box opens, so it appears smoothly. */
export function EaseIn({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 420, delay: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] }, style]}>{children}</Animated.View>;
}

/** Opens and closes an inline form smoothly: the height grows to the form and shrinks back to nothing, with a soft fade.
 *  While it closes it keeps showing the last form, so nothing jumps or disappears at once. */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  const h = useRef(new Animated.Value(0)).current; const [ch, setCh] = useState(0); const [show, setShow] = useState(open);
  const last = useRef<React.ReactNode>(children); if (open && children) last.current = children;
  useEffect(() => {
    if (open) { setShow(true); return; }
    Animated.timing(h, { toValue: 0, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(({ finished }) => { if (finished) setShow(false); });
  }, [open]);
  useEffect(() => { if (open && ch > 0) Animated.timing(h, { toValue: ch, duration: 460, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [open, ch]);
  if (!show) return null;
  return (
    <Animated.View style={{ height: h, overflow: 'hidden', opacity: h.interpolate({ inputRange: [0, Math.max(1, ch * 0.6), Math.max(2, ch)], outputRange: [0, 0.6, 1], extrapolate: 'clamp' }) }}>
      <View onLayout={(e) => { const v = Math.ceil(e.nativeEvent.layout.height); if (v !== ch) setCh(v); }} style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>{open ? children : last.current}</View>
    </Animated.View>
  );
}

/** Round close button. The cross is drawn from two bars, so it sits exactly in the middle on every phone and font. */
export function CloseX({ onPress, label = 'Close', size = 34 }: { onPress: () => void; label?: string; size?: number }) {
  const bar = { position: 'absolute' as const, width: Math.round(size * 0.4), height: 2, borderRadius: 1, backgroundColor: '#fff' };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,196,107,.28)' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: pressed ? 'rgba(255,196,107,.8)' : 'rgba(255,255,255,.22)', transform: [{ scale: pressed ? 0.9 : 1 }] })}>
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </Pressable>
  );
}
