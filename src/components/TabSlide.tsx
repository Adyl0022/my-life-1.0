import React, { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, View, Pressable, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text } from './Txt';
import { LinearGradient } from 'expo-linear-gradient';
import { useRaised, RAISED_STYLE } from '../lib/useRaised';

/** Slide and fade for the content under a tab bar. Give it the index of the current tab and wrap the content in `slide`. */
// Use as <Animated.View style={slide.style} {...slide.layer}>. While the new tab fades in, Android fades it as one picture of the visible part of the
// screen, so a card's shadow never shows through it as a dark box (the 14 px side margin, given back as padding, keeps shadows inside).
// It is not kept as a full-size picture (renderToHardwareTexture): a long tab such as the 114 surahs made a picture too big to draw, so the tab
// stayed blank while it faded and then appeared all at once. Nothing here re-renders the page when the fade starts or ends.
export function useTabSlide(index: number) {
  const fx = useRef(new Animated.Value(1)).current; const prev = useRef(index); const dir = useRef(1);
  useLayoutEffect(() => {
    if (prev.current === index) return;
    dir.current = index > prev.current ? 1 : -1; prev.current = index;
    fx.setValue(0); Animated.timing(fx, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index]);
  return {
    // starts at 30 % so there is never an empty frame between the old tab and the new one
    style: { marginHorizontal: -14, paddingHorizontal: 14, opacity: fx.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }), transform: [{ translateX: fx.interpolate({ inputRange: [0, 1], outputRange: [dir.current * 24, 0] }) }] },
    layer: { needsOffscreenAlphaCompositing: true }, // used by Android only while the tab is fading (below full opacity)
  };
}

/** A coloured pill that glides between equal-width tabs. Put `indicator` first inside the bar (padding 3) and spread `onLayout` on the bar. */
export function useTabPill(index: number, count: number, colors: [string, string], pad = 3) {
  const pos = useRef(new Animated.Value(index)).current; const [w, setW] = useState(0);
  useLayoutEffect(() => { Animated.spring(pos, { toValue: index, useNativeDriver: true, friction: 8, tension: 90 }).start(); }, [index]);
  const tw = w ? (w - pad * 2) / count : 0;
  const indicator = tw ? (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: pad, top: pad, bottom: pad, width: tw, transform: [{ translateX: Animated.multiply(pos, tw) }] }}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 999 }} />
    </Animated.View>
  ) : null;
  return { indicator, onLayout: (e: any) => setW(e.nativeEvent.layout.width) };
}

/** Tabs of different widths with one coloured pill that glides to the tab you press, with a light vibration. */
export function SlidePills({ tabs, index, onChange, colors, textOn = '#fff', textOff = 'rgba(255,255,255,.8)', pad = 3, gap = 0, fontSize = 13, padX = 16, padY = 7, bar, style, tabW }: {
  tabs: string[]; index: number; onChange: (i: number) => void; colors: [string, string]; textOn?: string; textOff?: string; pad?: number; gap?: number; fontSize?: number; padX?: number; padY?: number; bar?: any; style?: any; tabW?: number;
}) {
  const lay = useRef<{ x: number; w: number }[]>([]); const [, bump] = useState(0);
  const left = useRef(new Animated.Value(0)).current; const wid = useRef(new Animated.Value(0)).current; const ready = useRef(false);
  const go = (i: number, jump: boolean) => {
    const l = lay.current[i]; if (!l) return;
    if (jump) { left.setValue(l.x); wid.setValue(l.w); return; }
    Animated.spring(left, { toValue: l.x, useNativeDriver: false, friction: 8, tension: 90 }).start();
    Animated.spring(wid, { toValue: l.w, useNativeDriver: false, friction: 8, tension: 90 }).start();
  };
  useLayoutEffect(() => { go(index, !ready.current && !!lay.current[index]); if (lay.current[index]) ready.current = true; }, [index]);
  return (
    <View style={[{ flexDirection: 'row', alignSelf: 'flex-start', padding: pad, borderRadius: 999, backgroundColor: 'rgba(0,0,0,.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,.15)', gap }, bar, style]}>
      {ready.current || lay.current[index] ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: pad, bottom: pad, left, width: wid }}>
          <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 999 }} />
        </Animated.View>
      ) : null}
      {tabs.map((t, i) => (
        <Pressable key={t + i} accessibilityLabel={t}
          onLayout={(e) => { const { x, width } = e.nativeEvent.layout; const first = !lay.current[i]; lay.current[i] = { x, w: width }; if (i === index) { go(i, !ready.current); ready.current = true; } if (first) bump((n) => n + 1); }}
          onPress={() => { if (i !== index) { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); } onChange(i); }}
          style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
          <View style={{ paddingVertical: padY, paddingHorizontal: padX, width: tabW, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: i === index ? textOn : textOff, fontSize, fontWeight: i === index ? '800' : '600', textAlign: 'center' }}>{t}</Text></View>
        </Pressable>
      ))}
    </View>
  );
}

/** Equal-width tabs that fill the row, with one pill that glides to the tab you press, and a light vibration. */
export function EqPills({ tabs, index, onChange, colors, textOn = '#fff', fontSize = 12.5, width, track }: { tabs: string[]; index: number; onChange: (i: number) => void; colors: [string, string]; textOn?: string; fontSize?: number; width?: number; track?: string }) {
  const pill = useTabPill(index, tabs.length, colors, 3); const raised = useRaised();
  return (
    <View onLayout={pill.onLayout} style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: track || 'rgba(0,0,0,.28)', ...(raised ? RAISED_STYLE : {}), width: width || undefined, ...(track ? { borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' } : {}) }}>
      {pill.indicator}
      {tabs.map((t, i) => (
        <Pressable key={t} onPress={() => { if (i === index) return; if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onChange(i); }} accessibilityLabel={t} style={{ flex: 1 }}>
          <View style={{ paddingVertical: 9, alignItems: 'center', justifyContent: 'center' }}><Text numberOfLines={1} style={{ color: i === index ? textOn : 'rgba(255,255,255,.85)', fontSize, fontWeight: i === index ? '800' : '600', textAlign: 'center' }}>{t}</Text></View>
        </Pressable>
      ))}
    </View>
  );
}
