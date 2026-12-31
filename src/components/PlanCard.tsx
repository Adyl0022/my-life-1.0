import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Box, Receive } from './DayCard';
import { Frame } from './LogCard';
import { TimeField } from './TimeField';
import { planTomorrow, sortRows, clock, hhmm, type Day, type Plan, type Row } from '../lib/planDay';
import { getItem, setItem } from '../lib/store';
import { WD, MON } from '../lib/habit';
import type { Real } from '../lib/assistantData';

const W = '#fff', DIM = 'rgba(255,255,255,.62)', T = '#8fe9e2';
const COL: Record<Row['k'], string> = { wake: '#ffd27a', work: '#ffb378', pray: '#5ee7b5', event: '#ff8fab', fixed: '#8ea8ff', task: '#8ea8ff', idea: '#ffc46b', habit: '#7df0c6', sleep: '#b794ff' };
const DAY_MS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const Pill = ({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityLabel={t} style={{ flex: 1 }}><View style={{ height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: on ? '#8ea8ff' : 'rgba(255,255,255,.18)', backgroundColor: on ? 'rgba(124,156,255,.36)' : 'rgba(255,255,255,.07)' }}><Text style={{ color: W, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{t}</Text></View></Pressable>
);
const Go = ({ t, onPress }: { t: string; onPress: () => void }) => (
  <Pressable onPress={onPress} buzz accessibilityLabel={t} style={{ flex: 1 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#04201f', fontSize: 14.5, fontWeight: '800' }}>{t}</Text></LinearGradient></Pressable>
);

/** "Plan my tomorrow": one question about work, then the whole day as one quiet timeline. Tasks can be moved or left out before it is saved. */
export function PlanCard({ real, ms, name, persist, onOpen, onGrow, onReveal }: { real: Real; ms: boolean; name: string; persist: (a: any) => any; onOpen: (r: string) => void; onGrow: () => void; onReveal: (bottom: number) => void }) {
  const L = (en: string, bm: string) => (ms ? bm : en);
  const [ask, setAsk] = useState(false); const [kind, setKind] = useState<Day | null>(null); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [err, setErr] = useState(''); const [bad, setBad] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null); const [ready, setReady] = useState(0); const [sel, setSel] = useState(-1); const [st, setSt] = useState<'edit' | 'saving' | 'saved'>('edit'); const [text, setText] = useState(''); const [seen, setSeen] = useState(false);
  useEffect(() => { getItem<any>('ml_plan_work', null).then((v) => { if (v && v.f && v.t) { setFrom(v.f); setTo(v.t); } }); }, []);
  const make = (k: Day) => {
    if (k === 'work') { if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to) || from === to) { setErr(L('Type when you start and finish, then pick AM or PM.', 'Taip masa mula dan habis, kemudian pilih AM atau PM.')); setBad((x) => x + 1); return; } setItem('ml_plan_work', { f: from, t: to }); }
    setErr(''); setSel(-1); setReady(0); setPlan(planTomorrow(real, k, from, to, ms)); setTimeout(onGrow, 80);
  };
  const choose = (k: Day) => { setKind(k); setPlan(null); if (k !== 'work') make(k); else setTimeout(onGrow, 80); };
  const tasks = plan ? plan.rows.filter((r) => r.k === 'task' || r.k === 'idea') : []; // tasks and suggestions can both be moved or left out
  const move = (id: number, by: number) => setPlan((p) => (p ? { ...p, rows: sortRows(p.rows.map((r) => ((r.k === 'task' || r.k === 'idea') && r.id === id ? { ...r, t: Math.max(0, Math.min(1425, r.t + by)) } : r))) } : p));
  const drop = (id: number) => { setSel(-1); setPlan((p) => (p ? { ...p, rows: p.rows.filter((r) => !((r.k === 'task' || r.k === 'idea') && r.id === id)) } : p)); };
  const save = async () => {
    if (!plan || st !== 'edit' || !tasks.length) return; setSt('saving'); setSel(-1); setTimeout(onGrow, 60); let ok = true;
    const items = tasks.filter((r) => r.k === 'task').map((r) => ({ id: r.id!, time: hhmm(r.t) })); const add = tasks.filter((r) => r.k === 'idea').map((r) => ({ name: r.n, time: hhmm(r.t) }));
    try { await persist({ type: 'plan', date: plan.date, items, add }); const p: any = await getItem('ml_planner', {}); ok = items.every((x) => ((p && p.tasks) || []).some((y: any) => y.id === x.id && y.due === plan.date && y.time === x.time)) && add.every((x) => ((p && p.tasks) || []).some((y: any) => y.name === x.name && y.due === plan.date && y.time === x.time)); } catch (e) { ok = false; }
    const who = name ? ', ' + name : '';
    setText(ok ? L('Your tomorrow is set' + who + '. It is all in Daily Planner. Rest well, and tell me if anything changes.', 'Esok awak dah tersusun' + who + '. Semuanya ada dalam Daily Planner. Rehat elok-elok, dan bagitahu saya kalau ada perubahan.') : L('Hmm, I could not save the whole plan' + who + '. Please check Daily Planner.', 'Hmm, saya tak dapat simpan semua rancangan' + who + '. Tolong semak Daily Planner.'));
  };
  const day = plan ? new Date(plan.date + 'T12:00:00') : null; const title = day ? (ms ? DAY_MS[day.getDay()] : WD[day.getDay()]) + ', ' + day.getDate() + ' ' + MON[day.getMonth()] : '';
  const note = plan ? (tasks.length ? L('Here is your tomorrow. Tap a task to move it.', 'Ini esok awak. Tekan satu tugasan untuk ubah masanya.') + (tasks.some((r) => r.k === 'idea') ? L(' The yellow ones are my suggestions.', ' Yang kuning tu cadangan saya.') : '') : L('Here is your tomorrow. You have no tasks to fit in, so enjoy the space.', 'Ini esok awak. Tiada tugasan perlu disusun, jadi lapang sikit.')) + (plan.left.length ? L(' No room for: ', ' Tak muat: ') + plan.left.join(', ') + '.' : '') + (plan.wait ? L(' Left for another day: ' + plan.wait + '.', ' Ditinggalkan untuk hari lain: ' + plan.wait + '.') : '') + (plan.why.length ? '\n\n' + L('Why it looks like this:', 'Kenapa saya susun begini:') + '\n' + plan.why.map((x) => '•  ' + x).join('\n') : '') : '';
  return (
    <Frame busy={!ask || (!!plan && ready < 2) || st === 'saving'} uid="pln" onReveal={onReveal}>
      <Box all={false} note={L('Let me plan your tomorrow. What kind of day is it?', 'Jom saya susun esok awak. Esok macam mana?')} onDone={() => { setAsk(true); setTimeout(onGrow, 60); }}>
        {ask && st === 'edit' ? <View style={{ gap: 8, marginTop: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}><Pill t={L('Day off', 'Cuti')} on={kind === 'off'} onPress={() => choose('off')} /><Pill t={L('I work', 'Kerja')} on={kind === 'work'} onPress={() => choose('work')} /></View>
          <View style={{ flexDirection: 'row' }}><Pill t={L('After a night shift', 'Lepas syif malam')} on={kind === 'after'} onPress={() => choose('after')} /></View>
        </View> : null}
        {kind === 'work' && !plan ? <View style={{ marginTop: 14 }}>
          <Text style={{ color: DIM, fontSize: 12 }}>{L('Start work', 'Mula kerja')}</Text><TimeField value={from} onChange={(x) => { setFrom(x); setErr(''); }} placeholder="e.g. 7:00" bad={err ? bad : 0} />
          <Text style={{ color: DIM, fontSize: 12, marginTop: 10 }}>{L('Finish work', 'Habis kerja')}</Text><TimeField value={to} onChange={(x) => { setTo(x); setErr(''); }} placeholder="e.g. 5:00" bad={err ? bad : 0} />
          {err ? <Text style={{ color: '#ff8fa3', fontSize: 12, fontWeight: '700', marginTop: 8, lineHeight: 17 }}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', marginTop: 12 }}><Go t={L('Make my plan', 'Susun esok saya')} onPress={() => make('work')} /></View>
        </View> : null}
      </Box>
      {plan ? <Box key={'n' + kind} all={false} note={note} onDone={() => { setReady(1); setTimeout(onGrow, 60); }} /> : null}
      {plan && ready ? <Box key={'p' + kind} all={false} title={title} onDone={() => { setReady(2); setTimeout(onGrow, 60); }}>
        <View style={{ marginTop: 8 }}>{plan.rows.map((r, i) => { const big = r.k === 'task' || r.k === 'idea' || r.k === 'fixed' || r.k === 'event' || r.k === 'work'; const c = COL[r.k]; const mine = (r.k === 'task' || r.k === 'idea') && st === 'edit'; const open = mine && sel === r.id;
          const line = (
            <View style={{ flexDirection: 'row', alignItems: 'stretch', minHeight: mine ? 44 : big ? 38 : 30 }}>
              <View style={{ width: 70, justifyContent: 'center' }}><Text style={{ color: big ? W : DIM, fontSize: 12.5, fontWeight: big ? '700' : '500' }}>{clock(r.t)}</Text></View>
              <View style={{ width: 18, alignItems: 'center' }}><View style={{ position: 'absolute', top: i ? 0 : '50%', bottom: i === plan.rows.length - 1 ? '50%' : 0, width: 1.5, backgroundColor: 'rgba(255,255,255,.16)' }} /><View style={{ flex: 1, justifyContent: 'center' }}><View style={{ width: big ? 10 : 6, height: big ? 10 : 6, borderRadius: 5, backgroundColor: c }} /></View></View>
              <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 8, paddingVertical: 4 }}><Text numberOfLines={2} style={{ color: big ? W : DIM, fontSize: big ? 14 : 13, fontWeight: big ? '700' : '500' }}>{r.n}</Text>{r.end || r.s ? <Text style={{ color: DIM, fontSize: 11.5, marginTop: 1 }}>{r.end ? L('until ', 'sampai ') + clock(r.end) : r.s}</Text> : null}</View>
            </View>);
          return (
            <View key={r.k + (r.id || r.n) + (r.k === 'sleep' ? r.t : '')}>
              {mine ? <Pressable onPress={() => setSel(open ? -1 : r.id!)} accessibilityLabel={L('Change ', 'Ubah ') + r.n}>{line}</Pressable> : line}
              {open ? <View style={{ flexDirection: 'row', gap: 20, paddingLeft: 96, paddingBottom: 10 }}><View style={{ position: 'absolute', left: 78.25, top: 0, bottom: 0, width: 1.5, backgroundColor: 'rgba(255,255,255,.16)' }} />
                <Pressable hitSlop={8} onPress={() => move(r.id!, -30)} accessibilityLabel={L('30 minutes earlier', '30 minit awal')}><Text style={{ color: T, fontSize: 13, fontWeight: '800' }}>{L('Earlier', 'Awal')}</Text></Pressable>
                <Pressable hitSlop={8} onPress={() => move(r.id!, 30)} accessibilityLabel={L('30 minutes later', '30 minit lewat')}><Text style={{ color: T, fontSize: 13, fontWeight: '800' }}>{L('Later', 'Lewat')}</Text></Pressable>
                <Pressable hitSlop={8} onPress={() => drop(r.id!)} accessibilityLabel={L('Leave out ', 'Buang ') + r.n}><Text style={{ color: DIM, fontSize: 13, fontWeight: '700' }}>{L('Remove', 'Buang')}</Text></Pressable>
              </View> : null}
            </View>); })}</View>
        {ready > 1 && st === 'edit' && tasks.length ? <View style={{ flexDirection: 'row', marginTop: 12 }}><Go t={L('Use this plan', 'Guna rancangan ini')} onPress={save} /></View> : null}
      </Box> : null}
      {st !== 'edit' ? <Receive onEnd={() => { setSeen(true); setTimeout(onGrow, 60); }} /> : null}
      {seen && text ? <Box all={false} note={text} onDone={() => { setSt('saved'); setTimeout(onGrow, 60); }}>{st === 'saved' ? <Pressable onPress={() => onOpen('/planner')} accessibilityLabel={L('Open Daily Planner', 'Buka Daily Planner')}><Text style={{ color: T, fontSize: 13.5, fontWeight: '800', marginTop: 10 }}>{L('Open Daily Planner', 'Buka Daily Planner')}</Text></Pressable> : null}</Box> : null}
    </Frame>
  );
}
