import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaView as SAV, useSafeAreaInsets, initialWindowMetrics } from 'react-native-safe-area-context';

export { useSafeAreaInsets };
// iPhone only: pages run to the bottom edge of the screen, as on Android. Without this, the iPhone's home-bar space is left
// empty under every page and the content looks cut off. A page that sets its own edges keeps them. Every other platform is unchanged.
export function SafeAreaView(p: React.ComponentProps<typeof SAV>) {
  if (Platform.OS === 'ios' && !p.edges) return <SAV {...p} edges={['top', 'left', 'right']} />;
  return <SAV {...p} />;
}

// iPhone only: the space above the header of a full screen popup. A fixed number sits too close to the camera on tall iPhones,
// so the phone's own top gap is used (the same spacing as the normal pages). Every other platform keeps the number it had.
export function topPad(base: number) {
  return Platform.OS === 'ios' ? Math.max(base, (initialWindowMetrics?.insets.top ?? 59) + 16) : base;
}
