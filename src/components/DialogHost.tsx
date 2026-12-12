import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, View, Easing } from 'react-native';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Txt';
import { onDialog, DialogState, DialogButton } from '../lib/dialog';
import { PopCard } from './PopCard';

// A small drawn padlock for the badge of a box about something that is locked.
const LockMark = () => (
  <View style={{ alignItems: 'center', marginTop: -1 }}>
    <View style={{ width: 14, height: 11, borderWidth: 3, borderBottomWidth: 0, borderColor: '#06242a', borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
    <View style={{ width: 22, height: 15, borderRadius: 4, backgroundColor: '#06242a' }} />
  </View>
);

// One nice confirmation box for the whole app: dark card, rounded, with the app's buttons (pink-gold, red for delete).
export function DialogHost() {
  const [d, setD] = useState<DialogState | null>(null);
  const a = useRef(new Animated.Value(0)).current; const [fading, setFading] = useState(false);
  const gen = useRef(0); const closing = useRef(false);
  // Opens softly (the dim background and the box fade in, the box grows a touch) and closes the same way, quicker; nothing pops in or out.
  useEffect(() => { onDialog((x) => { gen.current++; closing.current = false; setD(x); if (x) { a.setValue(0); setFading(true); Animated.timing(a, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setFading(false)); } }); return () => onDialog(null); }, [a]);
  if (!d) return null;
  // The chosen action runs once the box has gone, so a second box it may open never meets the first one.
  const close = (b?: DialogButton) => {
    if (closing.current) return; closing.current = true; const g = gen.current; setFading(true);
    Animated.timing(a, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      if (gen.current !== g) return; closing.current = false; setFading(false); setD(null); if (b && b.onPress) b.onPress();
    });
  };
  const stack = !!d.stack || d.buttons.length > 2; // three choices do not fit side by side, so they sit one under another (Cancel last)
  const cancel = d.buttons.find((b) => b.style === 'cancel');
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => close(cancel)}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(5,8,24,.72)', opacity: a }} />
      <Pressable onPress={() => close(cancel)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        {/* While it fades in, the box is drawn as one picture and that picture fades. Otherwise Android fades each layer on its own and the
            card's glow shows through the half-clear card as a dark box. The 24 px margin keeps the glow inside the picture. */}
        <Animated.View needsOffscreenAlphaCompositing={fading} renderToHardwareTextureAndroid={fading} style={{ width: '100%', maxWidth: 380 + 48, padding: 24, margin: -24, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
          <Pressable fx={false} onPress={() => {}}><PopCard tone={d.buttons.some((b) => b.style === 'destructive') ? 'danger' : 'info'} icon={d.lock ? <LockMark /> : undefined}>
            <Text style={{ color: '#fff', fontSize: 19, fontWeight: '800', textAlign: 'center' }}>{d.title}</Text>
            {d.pill ? <View style={{ alignSelf: 'center', marginTop: 10, paddingVertical: 4, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(111,214,200,.16)', borderWidth: 1, borderColor: 'rgba(111,214,200,.4)' }}><Text style={{ color: '#9fe8de', fontSize: 13, fontWeight: '800' }}>{d.pill}</Text></View> : null}
            {d.message ? <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 14, lineHeight: 21, marginTop: 8, textAlign: 'center' }}>{d.message}</Text> : null}
            {d.more ? <Text style={{ color: '#fff', fontSize: 14, lineHeight: 21, marginTop: 6, textAlign: 'center' }}>{d.more}</Text> : null}
            <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: 10, marginTop: 22 }}>
              {d.buttons.map((b, i) => {
                const main = b.style !== 'cancel' && b.style !== 'destructive'; const red = b.style === 'destructive';
                const inner = <Text style={{ color: main ? (b.tone === 'violet' ? '#fff' : b.tone === 'teal' ? '#06242a' : '#2a1030') : red ? '#ffb3bf' : '#fff', fontSize: 14, fontWeight: '800', textAlign: 'center' }}>{b.text || 'OK'}</Text>;
                return (
                  <Pressable buzz key={i} onPress={() => close(b)} style={({ pressed }) => ({ flex: stack ? undefined : 1, opacity: pressed ? 0.72 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                    {main
                      ? <LinearGradient colors={b.tone === 'violet' ? ['#7c6cf0', '#b794ff'] : b.tone === 'teal' ? ['#2dd4bf', '#7fe3ff'] : ['#ff8fab', '#ffc46b']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center' }}>{inner}</LinearGradient>
                      : <View style={{ paddingVertical: 13, borderRadius: 999, alignItems: 'center', backgroundColor: red ? 'rgba(255,107,129,.2)' : 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: red ? 'rgba(255,120,140,.5)' : 'rgba(255,255,255,.16)' }}>{inner}</View>}
                  </Pressable>
                );
              })}
            </View>
          </PopCard></Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
