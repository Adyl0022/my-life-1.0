import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Text } from './Txt';

// The look shared by every popup box: deep blue glass with a soft coloured glow at the top, a coloured edge, and a round badge with a symbol.
// tone: danger (red, for delete and reset), info (blue-teal, for questions), ok (green, for done).
export type PopTone = 'danger' | 'info' | 'ok';
const TONE: Record<PopTone, { c: string; g: [string, string]; sym: string; edge: string }> = {
  danger: { c: '#ff6b81', g: ['#ff8fab', '#ff6b81'], sym: '!', edge: 'rgba(255,107,129,.45)' },
  info: { c: '#8fe9e2', g: ['#8fe9e2', '#7c9cff'], sym: '?', edge: 'rgba(143,233,226,.38)' },
  ok: { c: '#7df0c6', g: ['#7df0c6', '#5ee7df'], sym: '✓', edge: 'rgba(125,240,198,.42)' },
};
export function PopCard({ tone = 'info', sym, badge = true, icon, pad = 22, rings, flat, children, style, inner }: { tone?: PopTone; sym?: string; badge?: boolean; icon?: React.ReactNode; pad?: number; rings?: boolean; flat?: boolean; children: React.ReactNode; style?: any; inner?: any }) {
  const t = TONE[tone];
  return (
    <View style={[rings ? { flexShrink: 1 } : { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: t.edge, shadowColor: t.c, shadowOpacity: flat ? 0 : 0.28, shadowRadius: 22, shadowOffset: { width: 0, height: 0 }, elevation: flat ? 0 : 12, flexShrink: 1 }, style]}>
      {/* rings: the same glow drawn as see-through rings (no Android shadow), for a popup that fades in and out, where the real shadow would flash black */}
      {rings ? <View pointerEvents="none" style={{ position: 'absolute', left: -12, right: -12, top: -12, bottom: -12, borderRadius: 40, backgroundColor: t.c, opacity: 0.05 }} /> : null}
      {rings ? <View pointerEvents="none" style={{ position: 'absolute', left: -6, right: -6, top: -6, bottom: -6, borderRadius: 34, backgroundColor: t.c, opacity: 0.09 }} /> : null}
      <View style={rings ? { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: t.edge, flexShrink: 1 } : { flexShrink: 1 }}>
      <LinearGradient colors={['#2b3180', '#1a2058', '#141a4a']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={[t.c + '47', t.c + '00']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 130 }} />
      <View style={[{ padding: pad, paddingTop: badge ? 20 : pad, flexShrink: 1 }, inner]}>
        {badge ? (
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <LinearGradient colors={t.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,.22)' }}>
              {icon ? icon : <Text style={{ color: '#1a1040', fontSize: sym && sym.length > 1 ? 24 : 26, fontWeight: '900', marginTop: -1 }}>{sym || t.sym}</Text>}
            </LinearGradient>
          </View>
        ) : null}
        {children}
      </View>
      </View>
    </View>
  );
}

// A drawn icon for backup and restore: one arrow up, one arrow down, over a tray.
export const BackupIcon = () => (
  <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#1a1040" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4.5 15.5v2.2a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3v-2.2" />
    <Path d="M8.5 13.5V4.5M5.8 7.2l2.7-2.7 2.7 2.7" />
    <Path d="M15.5 4.5v9M12.8 10.8l2.7 2.7 2.7-2.7" />
  </Svg>
);

// A drawn icon for log out: an open door frame with an arrow leaving it.
export const LogoutIcon = () => (
  <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#1a1040" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M10 4H7.2A2.2 2.2 0 0 0 5 6.2v11.6A2.2 2.2 0 0 0 7.2 20H10" />
    <Path d="M9.5 12h10M16 8.3l3.7 3.7-3.7 3.7" />
  </Svg>
);
