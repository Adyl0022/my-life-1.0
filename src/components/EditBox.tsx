import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Platform, UIManager } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

try { if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) UIManager.setLayoutAnimationEnabledExperimental(true); } catch (e) { /* ignore */ }

/** The box drawn round a row while it is being edited, so you can see which one it is. */
export const editBoxStyle: ViewStyle = { marginVertical: 6, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,196,107,.65)', backgroundColor: 'rgba(255,255,255,.07)', paddingHorizontal: 12 };
/** A thin line between the row and its form, inside the box. */
export const editDivider: ViewStyle = { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.16)', paddingTop: 12, paddingBottom: 8 };

/** Slides the list smoothly the next time it changes. */
export const slideOpen = () => LayoutAnimation.configureNext({ duration: 520, update: { type: 'easeInEaseOut' }, create: { type: 'easeInEaseOut', property: 'opacity' }, delete: { type: 'easeInEaseOut', property: 'opacity' } });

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
