import React, { useState } from 'react';
import { View, TextInput } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';

// The words the camera or AI found on the paper: three lines at first, all of it after See all.
export function Detected({ text, label, soft, onSave }: { text: string; label: string; soft?: () => void; onSave?: (t: string) => void }) {
  const [all, setAll] = useState(false); const [ed, setEd] = useState(false); const [v, setV] = useState('');
  const t = text.replace(/\t/g, '    ').replace(/[ ]+$/gm, '').replace(/^\s*\n/, '').replace(/\s+$/, '');
  if (!t) return null;
  const long = t.length > 150 || t.split('\n').length > 3;
  return (
    <View style={{ marginTop: 10, marginBottom: 6, padding: 11, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
      <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>{label}</Text>
      {ed ? (
        <View>
          <TextInput value={v} onChangeText={setV} multiline autoFocus placeholderTextColor="rgba(255,255,255,.4)" style={{ color: '#fff', fontSize: 13, lineHeight: 19, minHeight: 90, maxHeight: 260, textAlignVertical: 'top', padding: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(142,168,255,.7)', backgroundColor: 'rgba(255,255,255,.06)' }} />
          <View style={{ flexDirection: 'row', gap: 18, paddingTop: 10 }}>
            <Pressable onPress={() => { if (soft) soft(); if (!v.trim()) return; if (onSave) onSave(v.replace(/\s+$/, '').replace(/^\s*\n/, '')); setEd(false); }} accessibilityLabel="Save the words"><Text style={{ color: '#5ee7b5', fontSize: 12.5, fontWeight: '800' }}>Save</Text></Pressable>
            <Pressable onPress={() => { if (soft) soft(); setEd(false); }} accessibilityLabel="Cancel"><Text style={{ color: 'rgba(255,255,255,.62)', fontSize: 12.5, fontWeight: '800' }}>Cancel</Text></Pressable>
          </View>
        </View>
      ) : (
        <>
          <Text numberOfLines={all ? undefined : 3} style={{ color: 'rgba(255,255,255,.78)', fontSize: 12.5, lineHeight: 18 }}>{t}</Text>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            {long ? <Pressable onPress={() => { if (soft) soft(); setAll(!all); }} accessibilityLabel={all ? 'Show less' : 'See all'} style={{ paddingTop: 8 }}><Text style={{ color: '#b9a0ff', fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show less' : 'See all'}</Text></Pressable> : null}
            {onSave ? <Pressable onPress={() => { if (soft) soft(); setV(text); setEd(true); }} accessibilityLabel="Edit the words" style={{ paddingTop: 8 }}><Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800' }}>Edit</Text></Pressable> : null}
          </View>
        </>
      )}
    </View>
  );
}
