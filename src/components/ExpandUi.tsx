import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import RA, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const T = { duration: 420, easing: Easing.bezier(0.33, 1, 0.68, 1), reduceMotion: ReduceMotion.Never };

/** Opens and closes downwards, moved by the phone's own drawing thread instead of JavaScript.
 *  Once fully open the box has no fixed height, so a card that opens inside another list moves everything below it in the same frame. */
export function ExpandUi({ open, children }: { open: boolean; children: React.ReactNode }) {
  const p = useSharedValue(open ? 1 : 0); const h = useSharedValue(0); const free = useSharedValue(open); const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    free.value = false;
    p.value = withTiming(open ? 1 : 0, T, (done) => { 'worklet'; if (done && open) free.value = true; });
  }, [open]);
  const box = useAnimatedStyle(() => ({ height: free.value ? 'auto' : h.value * p.value, opacity: p.value }));
  const inner = useAnimatedStyle(() => ({ position: free.value ? 'relative' : 'absolute' }));
  return (
    <RA.View style={[{ overflow: 'hidden' }, box]}>
      <RA.View style={[{ left: 0, right: 0, top: 0 }, inner]}>
        <View onLayout={(e) => { h.value = e.nativeEvent.layout.height; }}>{children}</View>
      </RA.View>
    </RA.View>
  );
}
