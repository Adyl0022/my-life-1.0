import React, { useState } from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { HeadIcon } from './HabitIcons';
import { HData, Wk, dateOf, keyOfDate, WD } from '../lib/habit';
import { confirmDelete } from '../lib/dialog';

// A short notebook for exercise: what you did and for how many minutes. It only keeps your own numbers.
const O = '#ffb86b'; const DIM = 'rgba(255,255,255,.7)';
export const WK_TYPES = ['Walk', 'Run', 'Gym', 'Cycling', 'Swim', 'Yoga', 'Sports', 'Other'];
const num = (s: string) => { const n = parseInt(s.replace(/[^0-9]/g, ''), 10); return Number.isFinite(n) ? n : undefined; };
const dl = (k: string) => { const d = new Date(k + 'T12:00:00'); return d.getDate() + '/' + (d.getMonth() + 1); };
export const wkMinutes = (h: HData, off: number) => { const k = keyOfDate(dateOf(off)); return (h.wk || []).filter((x) => x.d === k).reduce((a, x) => a + x.m, 0); };

export function WorkoutLog({ h, setH, days }: { h: HData; setH: (v: HData) => void; days: number[] }) {
  const [k, setK] = useState('Walk'); const [cn, setCn] = useState(''); const [m, setM] = useState(''); const [err, setErr] = useState(''); const [all, setAll] = useState(false);
  const list = (h.wk || []).slice().sort((a, b) => (a.d + a.at < b.d + b.at ? 1 : -1));
  const today = wkMinutes(h, 0);
  const wk = days.map((o) => wkMinutes(h, o)); const wTot = wk.reduce((a, b) => a + b, 0); const wMax = Math.max(30, ...wk);
  const sessions = days.reduce((a, o) => a + (h.wk || []).filter((x) => x.d === keyOfDate(dateOf(o))).length, 0);
  // Names the person typed for "Other" before, newest first, so the same activity is one tap next time.
  const mine = Array.from(new Set(list.map((x) => x.k).filter((x) => !WK_TYPES.includes(x)))).slice(0, 6);
  const byKind: Record<string, number> = {}; days.forEach((o) => (h.wk || []).filter((x) => x.d === keyOfDate(dateOf(o))).forEach((x) => { byKind[x.k] = (byKind[x.k] || 0) + x.m; }));
  const kinds = Object.keys(byKind).sort((a, b) => byKind[b] - byKind[a]);
  const save = () => {
    const other = k === 'Other'; const nm = cn.trim().replace(/\s+/g, ' ');
    if (other && !nm) { setErr('Type the name of your activity, for example Badminton.'); return; }
    const n = num(m);
    if (n == null) { setErr('Type how many minutes you moved.'); return; }
    if (n < 1 || n > 600) { setErr('Minutes should be between 1 and 600. Please check the number.'); return; }
    const now = new Date(); const at = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const w: Wk = { id: String(Date.now()), d: keyOfDate(dateOf(0)), at, k: other ? nm.slice(0, 24) : k, m: n };
    setH({ ...h, wk: [...(h.wk || []), w].slice(-400) });
    setM(''); setCn(''); setErr('');
  };
  const drop = (id: string) => setH({ ...h, wk: (h.wk || []).filter((x) => x.id !== id) });
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <HeadIcon k="steps" />
        <Text style={{ color: W, fontSize: 15, fontWeight: '800', flex: 1 }}>Workout</Text>
        <Text style={{ color: today > 0 ? O : DIM, fontSize: 12.5, fontWeight: '800' }}>{today > 0 ? today + ' min today' : 'Nothing yet today'}</Text>
      </View>
      <Text style={{ color: DIM, fontSize: 12, marginTop: 14 }}>What did you do?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {WK_TYPES.map((t) => { const on = t === k; return (
          <Pressable key={t} onPress={() => setK(t)} accessibilityLabel={t} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? O : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: on ? O : 'rgba(255,255,255,.16)' }}>
            <Text style={{ color: on ? '#2b1600' : W, fontSize: 12.5, fontWeight: '800' }}>{t}</Text>
          </Pressable>
        ); })}
        {mine.map((t) => { const on = t === k; return (
          <Pressable key={'m' + t} onPress={() => { setK(t); setErr(''); }} accessibilityLabel={t} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? O : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: on ? O : 'rgba(255,184,107,.5)' }}>
            <Text style={{ color: on ? '#2b1600' : W, fontSize: 12.5, fontWeight: '800' }}>{t}</Text>
          </Pressable>
        ); })}
      </View>
      {k === 'Other' ? (
        <View style={{ marginTop: 10 }}>
          <Text style={{ color: DIM, fontSize: 12, fontWeight: '700' }}>Activity name</Text>
          <Inp value={cn} onChangeText={(v: string) => { setCn(v); setErr(''); }} placeholder="e.g. Badminton" maxLength={24} style={{ marginTop: 6 }} />
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, marginTop: 4 }}>It is saved as a quick button for next time.</Text>
        </View>
      ) : null}
      <Text style={{ color: DIM, fontSize: 12, fontWeight: '700', marginTop: 12 }}>How long?</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        {[15, 30, 45, 60].map((n) => { const on = m === String(n); return (
          <Pressable key={n} onPress={() => { setM(String(n)); setErr(''); }} accessibilityLabel={n + ' minutes'} style={{ flex: 1, paddingVertical: 8, borderRadius: 12, alignItems: 'center', backgroundColor: on ? 'rgba(255,184,107,.3)' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: on ? O : 'rgba(255,255,255,.16)' }}>
            <Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{n + ' min'}</Text>
          </Pressable>
        ); })}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'center' }}>
        <Inp form="workout" need="the minutes" min={1} max={600} value={m} onChangeText={(v: string) => { setM(v); setErr(''); }} keyboardType="number-pad" placeholder="Or type the minutes" maxLength={3} style={{ flex: 1 }} />
        <Pressable onPress={save} accessibilityLabel="Save workout" style={{ paddingVertical: 11, paddingHorizontal: 18, borderRadius: 14, backgroundColor: O }}><Text style={{ color: '#2b1600', fontWeight: '800', fontSize: 13 }}>Save</Text></Pressable>
      </View>
      {err ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 6 }}>{err}</Text> : null}
      <View style={{ marginTop: 14, height: 84 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', height: 62 }}>
          {wk.map((v, i) => <View key={i} style={{ flex: 1, height: Math.max(3, Math.min(v / wMax, 1) * 62), borderRadius: 7, backgroundColor: days[i] === 0 ? O : 'rgba(255,255,255,.28)' }} />)}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{days.map((o, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10.5, color: o === 0 ? W : 'rgba(255,255,255,.6)', fontWeight: o === 0 ? '800' : '600' }}>{o === 0 ? 'Today' : WD[dateOf(o).getDay()]}</Text>)}</View>
      </View>
      <Text style={{ color: DIM, fontSize: 12, marginTop: 4 }}>{wTot > 0 ? 'This week: ' + wTot + ' min in ' + sessions + (sessions === 1 ? ' session' : ' sessions') : 'Nothing logged this week yet.'}</Text>
      {kinds.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {kinds.map((t) => <View key={t} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,184,107,.18)' }}><Text style={{ color: W, fontSize: 11.5, fontWeight: '700' }}>{t + ' ' + byKind[t] + ' min'}</Text></View>)}
        </View>
      ) : null}
      {list.length ? (
        <View style={{ marginTop: 12 }}>
          <Text style={{ color: DIM, fontSize: 11.5, fontWeight: '700', marginBottom: 2 }}>RECENT</Text>
          {(all ? list : list.slice(0, 4)).map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.08)' }}>
              <Text style={{ color: DIM, fontSize: 12, width: 86 }}>{dl(x.d) + ' ' + x.at}</Text>
              <Text style={{ color: W, fontSize: 13, fontWeight: '800', flex: 1 }}>{x.k + '  ·  ' + x.m + ' min'}</Text>
              <Pressable onPress={() => confirmDelete('this workout', () => drop(x.id))} hitSlop={10} accessibilityLabel="Delete this workout"><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 18, paddingHorizontal: 6 }}>×</Text></Pressable>
            </View>
          ))}
          {list.length > 4 ? (
            <Pressable onPress={() => setAll(!all)} accessibilityRole="button" style={{ alignSelf: 'center', marginTop: 8, paddingVertical: 7, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', backgroundColor: 'rgba(255,255,255,.08)' }}>
              <Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>{all ? 'Show less' : 'Show all (' + list.length + ')'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 16, marginTop: 12 }}>Your own notes, kept with your Habit and Health data. Listen to your body and rest when you need to.</Text>
    </View>
  );
}
