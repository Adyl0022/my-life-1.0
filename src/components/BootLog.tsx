import { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { BOOT_ON, bootLines, bootSub } from '../lib/bootlog';

// iPhone only: a small box with the start-up notes. Tap it to hide it.
export function BootLog() {
  const [, tick] = useState(0); const [hide, setHide] = useState(false);
  useEffect(() => bootSub(() => tick((n) => n + 1)), []);
  if (!BOOT_ON || hide) return null;
  const all = bootLines();
  // The first 7 notes stay on top (they say how the earlier start went); the rest show the newest ones.
  const ls = all.length > 17 ? [...all.slice(0, 7), '...', ...all.slice(-9)] : all;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, right: 8, bottom: 34, zIndex: 999 }}>
      <Pressable onPress={() => setHide(true)} style={{ backgroundColor: 'rgba(0,0,0,.82)', borderRadius: 12, padding: 8 }}>
        {ls.map((l, i) => <Text key={i} style={{ color: '#8fe9e2', fontSize: 12 }}>{l}</Text>)}
      </Pressable>
    </View>
  );
}
