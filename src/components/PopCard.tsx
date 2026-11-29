import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';

// The look shared by every popup box: deep blue glass with a soft coloured glow at the top, a coloured edge, and a round badge with a symbol.
// tone: danger (red, for delete and reset), info (blue-teal, for questions), ok (green, for done).
export type PopTone = 'danger' | 'info' | 'ok';
const TONE: Record<PopTone, { c: string; g: [string, string]; sym: string; edge: string }> = {
  danger: { c: '#ff6b81', g: ['#ff8fab', '#ff6b81'], sym: '!', edge: 'rgba(255,107,129,.45)' },
  info: { c: '#8fe9e2', g: ['#8fe9e2', '#7c9cff'], sym: '?', edge: 'rgba(143,233,226,.38)' },
  ok: { c: '#7df0c6', g: ['#7df0c6', '#5ee7df'], sym: '✓', edge: 'rgba(125,240,198,.42)' },
};
export function PopCard({ tone = 'info', sym, badge = true, pad = 22, children, style, inner }: { tone?: PopTone; sym?: string; badge?: boolean; pad?: number; children: React.ReactNode; style?: any; inner?: any }) {
  const t = TONE[tone];
  return (
    <View style={[{ borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: t.edge, shadowColor: t.c, shadowOpacity: 0.28, shadowRadius: 22, shadowOffset: { width: 0, height: 0 }, elevation: 12, flexShrink: 1 }, style]}>
      <LinearGradient colors={['#2b3180', '#1a2058', '#141a4a']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <LinearGradient colors={[t.c + '47', t.c + '00']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 130 }} />
      <View style={[{ padding: pad, paddingTop: badge ? Math.min(pad, 20) : pad, flexShrink: 1 }, inner]}>
        {badge ? (
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <LinearGradient colors={t.g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,.22)' }}>
              <Text style={{ color: '#1a1040', fontSize: sym && sym.length > 1 ? 24 : 26, fontWeight: '900', marginTop: -1 }}>{sym || t.sym}</Text>
            </LinearGradient>
          </View>
        ) : null}
        {children}
      </View>
    </View>
  );
}
