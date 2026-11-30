import React, { useState } from 'react';
import { View } from 'react-native';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Inp, W } from './Ui';
import { HeadIcon } from './HabitIcons';
import { HData, Hab, dateOf, keyOfDate, WD } from '../lib/habit';
import { confirmDelete } from '../lib/dialog';

// Habits the person makes up themselves ("Read 10 minutes", "No sugar", "Gym"). A tick for today, the days it counts on, and a streak.
const G = '#7df0c6'; const DIM = 'rgba(255,255,255,.7)'; const MAX = 12;
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const COLORS = ['#7df0c6', '#8fe9e2', '#7c9cff', '#b794ff', '#ff8fab', '#ffc46b'];
const sched = (x: Hab, off: number) => !x.dw || x.dw.length === 0 || x.dw.includes(dateOf(off).getDay());
const doneOn = (x: Hab, off: number) => x.dn.includes(keyOfDate(dateOf(off)));
// Days in a row it was done, counting only the days it was planned for. If today is not ticked yet, counting starts from yesterday.
export const habStreak = (x: Hab) => {
  let n = 0;
  for (let o = 0; o > -400; o--) {
    if (!sched(x, o)) continue;
    if (doneOn(x, o)) n++; else if (o !== 0) break;
  }
  return n;
};
export const habToday = (h: HData) => { const l = (h.habits || []).filter((x) => sched(x, 0)); return { total: l.length, done: l.filter((x) => doneOn(x, 0)).length }; };

export function MyHabits({ h, setH }: { h: HData; setH: (v: HData) => void }) {
  const list = h.habits || [];
  const [adding, setAdding] = useState(false); const [nm, setNm] = useState(''); const [days, setDays] = useState<number[]>([]); const [err, setErr] = useState(''); const [col, setCol] = useState(COLORS[0]);
  const today = list.filter((x) => sched(x, 0)); const later = list.filter((x) => !sched(x, 0));
  const dn = today.filter((x) => doneOn(x, 0)).length;
  const tick = (id: string) => {
    const k = keyOfDate(dateOf(0));
    setH({ ...h, habits: list.map((x) => (x.id === id ? { ...x, dn: x.dn.includes(k) ? x.dn.filter((d) => d !== k) : [...x.dn, k].slice(-500) } : x)) });
  };
  const save = () => {
    const name = nm.trim().replace(/\s+/g, ' ');
    if (!name) { setErr('Type a name for your habit.'); return; }
    if (list.length >= MAX) { setErr('You can keep up to ' + MAX + ' habits. Delete one to add another.'); return; }
    if (list.some((x) => x.n.toLowerCase() === name.toLowerCase())) { setErr('You already have a habit with this name.'); return; }
    const hb: Hab = { id: String(Date.now()), n: name.slice(0, 40), dw: days.length === 7 ? [] : days.slice().sort(), c: col, s: keyOfDate(dateOf(0)), dn: [] };
    setH({ ...h, habits: [...list, hb] });
    setNm(''); setDays([]); setErr(''); setAdding(false);
  };
  const drop = (id: string) => setH({ ...h, habits: list.filter((x) => x.id !== id) });
  const row = (x: Hab, dim: boolean) => {
    const d = doneOn(x, 0); const st = habStreak(x);
    return (
      <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.08)', opacity: dim ? 0.6 : 1 }}>
        <Pressable onPress={() => tick(x.id)} accessibilityLabel={(d ? 'Untick ' : 'Tick ') + x.n} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 }}>
          <View style={{ width: 28, height: 28, borderRadius: 10, borderWidth: 1.6, borderColor: d ? x.c : 'rgba(255,255,255,.42)', backgroundColor: d ? x.c : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {d ? <Text style={{ color: '#06231c', fontSize: 15, fontWeight: '900' }}>✓</Text> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: W, fontSize: 14.5, fontWeight: '700', textDecorationLine: d ? 'line-through' : 'none', opacity: d ? 0.7 : 1 }}>{x.n}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              {ORDER.map((w) => {
                const o = ((w - new Date().getDay() + 7) % 7); const back = o === 0 ? 0 : o - 7; // the most recent such weekday, today or earlier
                const pl = !x.dw || x.dw.length === 0 || x.dw.includes(w);
                const dd = doneOn(x, back);
                return <View key={w} style={{ width: 16, height: 16, borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: pl ? (dd ? x.c : 'rgba(255,255,255,.12)') : 'transparent', borderWidth: pl ? 0 : 1, borderColor: 'rgba(255,255,255,.14)' }}><Text style={{ color: pl && dd ? '#06231c' : 'rgba(255,255,255,.55)', fontSize: 8.5, fontWeight: '800' }}>{WD[w].slice(0, 1)}</Text></View>;
              })}
              <Text style={{ color: st > 0 ? x.c : DIM, fontSize: 11.5, fontWeight: '700', marginLeft: 6 }}>{st > 0 ? st + (st === 1 ? ' day in a row' : ' days in a row') : (!x.dw || !x.dw.length ? 'Every day' : x.dw.slice().sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map((w) => WD[w]).join(', '))}</Text>
            </View>
          </View>
        </Pressable>
        <Pressable onPress={() => confirmDelete('this habit', () => drop(x.id), { message: 'Its ticks and streak will be deleted too. This cannot be undone.' })} hitSlop={10} accessibilityLabel={'Delete ' + x.n}><Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 18, paddingHorizontal: 6 }}>×</Text></Pressable>
      </View>
    );
  };
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <HeadIcon k="streak" />
        <Text style={{ color: W, fontSize: 15, fontWeight: '800', flex: 1 }}>My Habits</Text>
        {today.length ? <Text style={{ color: dn === today.length ? G : DIM, fontSize: 12.5, fontWeight: '800' }}>{dn} of {today.length} today</Text> : null}
      </View>
      {list.length === 0 && !adding ? <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 10 }}>Add the small things you want to do often, like reading, stretching or no sugar. Tick them off each day and watch the streak grow.</Text> : null}
      {today.length ? <View style={{ marginTop: 8 }}>{today.map((x) => row(x, false))}</View> : null}
      {later.length ? (<>
        <Text style={{ color: DIM, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.8, marginTop: 12 }}>NOT PLANNED FOR TODAY</Text>
        {later.map((x) => row(x, true))}
      </>) : null}
      {adding ? (
        <View style={{ marginTop: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.05)' }}>
          <Text style={{ color: DIM, fontSize: 12, fontWeight: '700' }}>Name</Text>
          <Inp value={nm} onChangeText={(v: string) => { setNm(v); setErr(''); }} placeholder="e.g. Read for 10 minutes" maxLength={40} style={{ marginTop: 6 }} />
          <Text style={{ color: DIM, fontSize: 12, fontWeight: '700', marginTop: 12 }}>Days</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            {ORDER.map((w) => { const on = days.includes(w); return (
              <Pressable key={w} onPress={() => setDays(on ? days.filter((x) => x !== w) : [...days, w])} accessibilityLabel={WD[w]} style={{ flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center', backgroundColor: on ? G : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: on ? G : 'rgba(255,255,255,.16)' }}>
                <Text style={{ color: on ? '#06231c' : W, fontSize: 11.5, fontWeight: '800' }}>{WD[w]}</Text>
              </Pressable>
            ); })}
          </View>
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, marginTop: 5 }}>{days.length === 0 || days.length === 7 ? 'Every day. Tap days to pick only some.' : 'Only on the days you picked.'}</Text>
          <Text style={{ color: DIM, fontSize: 12, fontWeight: '700', marginTop: 12 }}>Colour</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            {COLORS.map((c) => <Pressable key={c} onPress={() => setCol(c)} accessibilityLabel="Colour" hitSlop={4} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c, borderWidth: col === c ? 3 : 0, borderColor: '#fff' }} />)}
          </View>
          {err ? <Text style={{ color: '#ffd593', fontSize: 12, marginTop: 8 }}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={save} style={{ paddingVertical: 10, paddingHorizontal: 20, borderRadius: 999, backgroundColor: G }}><Text style={{ color: '#06231c', fontWeight: '800', fontSize: 13 }}>Save habit</Text></Pressable>
            <Pressable onPress={() => { setAdding(false); setErr(''); setNm(''); setDays([]); }} style={{ paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontWeight: '700', fontSize: 13 }}>Cancel</Text></Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setAdding(true)} accessibilityLabel="Add a habit" style={{ alignSelf: 'flex-start', marginTop: 12, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, backgroundColor: G }}><Text style={{ color: '#06231c', fontWeight: '800', fontSize: 13 }}>+ Add habit</Text></Pressable>
      )}
    </View>
  );
}
