import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaView as SAV, useSafeAreaInsets } from 'react-native-safe-area-context';

export { useSafeAreaInsets };
// iPhone only: pages run to the bottom edge of the screen, as on Android. Without this, the iPhone's home-bar space is left
// empty under every page and the content looks cut off. A page that sets its own edges keeps them. Every other platform is unchanged.
export function SafeAreaView(p: React.ComponentProps<typeof SAV>) {
  if (Platform.OS === 'ios' && !p.edges) return <SAV {...p} edges={['top', 'left', 'right']} />;
  return <SAV {...p} />;
}
