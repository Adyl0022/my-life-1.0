import React, { useState } from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';

// The words the camera or AI found on the paper: three lines at first, all of it after See all.
export function Detected({ text, label, soft }: { text: string; label: string; soft?: () => void }) {
  const [all, setAll] = useState(false);
  const t = text.replace(/[ \t]+/g, ' ').trim();
  if (!t) return null;
  const long = t.length > 150 || t.split('\n').length > 3;
  return (
    <View style={{ marginTop: 10, padding: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>{label}</Text>
      <Text numberOfLines={all ? undefined : 3} style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18 }}>{t}</Text>
      {long ? <Pressable onPress={() => { if (soft) soft(); setAll(!all); }} accessibilityLabel={all ? 'Show less' : 'See all'} style={{ alignSelf: 'flex-start', paddingTop: 8 }}><Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show less' : 'See all'}</Text></Pressable> : null}
    </View>
  );
}

