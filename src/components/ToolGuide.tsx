// A small panel at the top of each AI Studio > CREATE tool: what the tool does and how to use it, in a few short steps. Closed until tapped.
import React, { useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { W } from './Ui';
import * as Haptics from '../lib/haptics';

export function ToolGuide({ what, steps, note }: { what: string; steps: string[]; note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginTop: 12, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.28)' }}>
      <LinearGradient colors={['rgba(124,156,255,.28)', 'rgba(183,148,255,.28)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setOpen(!open); }} accessibilityLabel={open ? 'Hide what this does and how to use it' : 'What this does and how to use it'} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13, fontWeight: '800' }}>i</Text></View>
          <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginLeft: 10, flex: 1 }}>What this does and how to use it</Text>
          <Text style={{ color: W, fontSize: 20, fontWeight: '700', transform: [{ rotate: open ? '90deg' : '0deg' }] }}>{'›'}</Text>
        </Pressable>
        {open ? (
          <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 8 }}>
            <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.2)', marginBottom: 2 }} />
            <Text style={{ color: 'rgba(255,255,255,.92)', fontSize: 12.5, lineHeight: 18 }}>{what}</Text>
            {steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800', width: 20, lineHeight: 18 }}>{i + 1}</Text><Text style={{ color: 'rgba(255,255,255,.9)', fontSize: 12.5, lineHeight: 18, flex: 1 }}>{s}</Text></View>
            ))}
            {note ? <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, lineHeight: 16, marginTop: 2 }}>{note}</Text> : null}
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
}
