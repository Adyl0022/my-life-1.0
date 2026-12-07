import React from 'react';
import { View, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';

/** The Add spending button in My Finance. Same look as Add account in My Accounts: warm gradient, soft glow, round plus and a gentle press. Used on the Money Left card and in the Spending Tracker so both match. */
export function AddSpendBtn({ onPress, style }: { onPress: () => void; style?: any }) {
  return (
    <Pressable
      onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); onPress(); }}
      accessibilityLabel="Add spending"
      style={({ pressed }: { pressed: boolean }) => [{ borderRadius: 18, shadowColor: '#ff8fab', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }, style, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}
    >
      <LinearGradient colors={['#ffc46b', '#ff8fab']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(42,16,48,.16)', alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#2a1030" strokeWidth={3} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg>
        </View>
        <Text style={{ color: '#2a1030', fontSize: 14.5, fontWeight: '800' }}>Add spending</Text>
      </LinearGradient>
    </Pressable>
  );
}
