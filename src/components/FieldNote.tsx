import React from 'react';
import { Text } from './Txt';

/** A short warning under a box: something to check, but it does not stop saving. */
export function FieldNote({ t }: { t: string }) {
  return t ? <Text style={{ color: '#ffd593', fontSize: 11.5, fontWeight: '700', marginTop: 4, marginLeft: 4 }}>{t}</Text> : null;
}
