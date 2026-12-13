// AI Studio > "How it works". It opens and closes smoothly, and the page remembers how the person left it.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Chevron } from './Chevron';
import { useStored } from '../lib/store';
import { useReduceMotion } from './artMotion';
import * as Haptics from '../lib/haptics';

const STEPS: [string, string][] = [['Pick a tool', 'Choose what you want to do from the list below.'], ['Scan or upload', 'Do it inside the tool you picked.'], ['Read on this phone', 'The words are read on your phone first.'], ['See the result', 'Check it, then save it or copy it.']];
export function AiStudioHow() {
  const [open, setOpen] = useStored<boolean>('ml_aistudio_how', true);
  const [h, setH] = useState(0); const v = useRef(new Animated.Value(open ? 1 : 0)).current; const calm = useReduceMotion(); const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; v.setValue(open ? 1 : 0); return; }
    if (calm) { v.setValue(open ? 1 : 0); return; }
    Animated.timing(v, { toValue: open ? 1 : 0, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [open]);
  return (
    <View style={{ marginTop: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', overflow: 'hidden' }}>
      <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); setOpen(!open); }} accessibilityLabel={open ? 'Hide how it works' : 'Show how it works'}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, minHeight: 50 }}>
          <Text style={{ flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '800' }}>How it works</Text>
          <Chevron open={open} size={26} />
        </View>
      </Pressable>
      <Animated.View style={{ height: h ? v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) : undefined, opacity: v, overflow: 'hidden' }}>
        <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={{ position: h ? 'absolute' : 'relative', left: 0, right: 0, top: 0, paddingHorizontal: 14, paddingBottom: 14 }}>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.12)', marginBottom: 14 }} />
          {STEPS.map(([t, d], k) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ alignItems: 'center', width: 30 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(142,168,255,.3)', borderWidth: 1, borderColor: '#8ea8ff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>{k + 1}</Text></View>
                {k < STEPS.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 14, marginVertical: 3, borderRadius: 1, backgroundColor: 'rgba(142,168,255,.35)' }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: k < STEPS.length - 1 ? 14 : 0, paddingTop: 2 }}>
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>{t}</Text>
                <Text style={{ color: 'rgba(255,255,255,.66)', fontSize: 12, lineHeight: 17, marginTop: 2 }}>{d}</Text>
              </View>
            </View>
          ))}
          <Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 11.5, marginTop: 12, lineHeight: 16 }}>Files you pick stay on this phone, and their temporary copies are removed a few minutes after you leave a tool. Something is sent out only if you choose an online option (the Adobe converter or Online AI), and you are asked first. A tool with Adobe can also be done online with Adobe, for a closer match. A tool with AI can use the AI model. Reads Latin, Chinese, Japanese, Korean and Hindi writing.</Text>
        </View>
      </Animated.View>
    </View>
  );
}
