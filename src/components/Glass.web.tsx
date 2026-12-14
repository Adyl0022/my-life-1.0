import React from 'react';
import { View, ViewStyle, StyleProp, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useRaised, RAISED_STYLE } from '../lib/useRaised';

// iPhone web version only. On My Finance, My Accounts, Forecast, Daily Planner and Habit & Health the cards use the same raised look as Your Memories
// (a soft white tint with a bright top edge) and drop their extra colour washes. Every other screen keeps the glass look it had.
const RAISED = RAISED_STYLE;
const isWash = (c: any) => React.isValidElement(c) && (c as any).type === LinearGradient && (c as any).props && (c as any).props.style && (c as any).props.style.position === 'absolute';

export function Glass({ style, children, radius = 24, blur = 30, solid, flat, plain }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode; radius?: number; blur?: number; solid?: boolean; flat?: boolean; plain?: boolean }) {
  const raised = useRaised();
  // A card with its own border colour (for example the yellow Gentle Day card) keeps it on all four sides, including the top.
  const own: any = raised && !plain ? (StyleSheet.flatten(style) || {}).borderColor : undefined;
  if (raised && !plain) return <View style={[{ borderRadius: radius, overflow: 'hidden' }, RAISED, style, own ? { borderTopColor: own } : null]}>{React.Children.toArray(children).filter((c) => !isWash(c))}</View>;
  if (solid) return <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(30,42,92,.74)' }, style]}>{children}</View>;
  if (flat) return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(40,52,112,.5)' }, style]}>
      <LinearGradient colors={['rgba(255,255,255,.14)', 'rgba(255,255,255,.03)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {children}
    </View>
  );
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', zIndex: 0, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(40,52,112,.5)' }, style]}>
      <BlurView intensity={blur} tint="default" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
      <LinearGradient colors={['rgba(255,255,255,.16)', 'rgba(255,255,255,.05)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1 }} />
      {children}
    </View>
  );
}
