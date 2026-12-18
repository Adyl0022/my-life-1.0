import { useEffect, useRef, useState } from 'react';
import { View, Text } from 'react-native';

export default function TestScreen() {
  const t0 = useRef(Date.now());
  const [s, setS] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setS(Math.round((Date.now() - t0.current) / 1000)), 1000);
    return () => clearInterval(i);
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#10104a', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <Text style={{ color: '#ffffff', fontSize: 24, fontWeight: '700' }}>ML Test</Text>
      <Text style={{ color: '#8fe9e2', fontSize: 72, marginTop: 16 }}>{s}s</Text>
      <Text style={{ color: '#ffffff', fontSize: 16, marginTop: 8 }}>Opened at {new Date(t0.current).toTimeString().slice(0, 8)}</Text>
      <Text style={{ color: '#c9c9ff', fontSize: 14, marginTop: 24, textAlign: 'center' }}>Plain test screen. Nothing else runs. Note the seconds when it closes.</Text>
    </View>
  );
}
