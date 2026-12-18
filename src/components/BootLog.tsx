import { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { BOOT_ON, bootLines, bootPrev, bootSub, bootMark } from '../lib/bootlog';

// iPhone only: a small box with the start-up notes. Tap it to see the notes of the last start, tap again to hide it.
export function BootLog() {
  const [, tick] = useState(0); const [view, setView] = useState(0);
  useEffect(() => { bootMark('first screen drawn'); return bootSub(() => tick((n) => n + 1)); }, []);
  if (!BOOT_ON || view === 2) return null;
  const last = view === 1;
  const ls = (last ? bootPrev() : bootLines()).slice(-16);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, right: 8, bottom: 34, zIndex: 999 }}>
      <Pressable onPress={() => setView((v) => (v === 0 && bootPrev().length ? 1 : 2))} style={{ backgroundColor: last ? 'rgba(60,0,0,.88)' : 'rgba(0,0,0,.82)', borderRadius: 12, padding: 8 }}>
        <Text style={{ color: '#ffd28f', fontSize: 12 }}>{last ? 'LAST START (tap to hide)' : 'THIS START (tap for last start)'}</Text>
        {ls.map((l, i) => <Text key={i} style={{ color: '#8fe9e2', fontSize: 12 }}>{l}</Text>)}
      </Pressable>
    </View>
  );
}
