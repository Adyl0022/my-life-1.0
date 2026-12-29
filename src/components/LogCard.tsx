import React, { useEffect, useRef, useState } from 'react';
import { View, Keyboard, TextInput } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { OrbSvg } from './Orb';
import { OrbThink } from './ChatFx';
import { Box, Receive } from './DayCard';
import { CATS, type Item } from '../lib/manyLog';
import { forgotten } from '../lib/forgot';
import { MOODS } from '../lib/habit';
import { getItem } from '../lib/store';
import { rm } from '../lib/subs';
import type { Real } from '../lib/assistantData';

const W = '#fff', DIM = 'rgba(255,255,255,.66)', LINE = 'rgba(255,255,255,.12)';
const MOOD_MS = ['Teruk', 'Rendah', 'Biasa', 'Baik', 'Hebat'];
const X = () => <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke="rgba(255,255,255,.7)" strokeWidth={2.6} strokeLinecap="round" /></Svg>;
export function Frame({ busy, uid, children, onReveal }: { busy: boolean; uid: string; children: React.ReactNode; onReveal?: (bottom: number) => void }) {
  // Typing a time inside the card: bring the box above the keyboard once the page has settled.
  const inside = useRef(false);
  const reveal = () => setTimeout(() => { if (!inside.current || !onReveal) return; const f: any = (TextInput as any).State?.currentlyFocusedInput?.(); if (f && f.measureInWindow) f.measureInWindow((_x: number, y: number, _w: number, h: number) => onReveal(y + h + 30)); }, 260);
  useEffect(() => { if (!onReveal) return; const s = Keyboard.addListener('keyboardDidShow', reveal); return () => s.remove(); }, []);
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><View style={{ paddingTop: 8 }}>{busy ? <OrbThink /> : <OrbSvg size={32} uid={uid} spin={10} />}</View><View style={{ flex: 1, gap: 10 }} onFocus={() => { inside.current = true; reveal(); }} onBlur={() => { inside.current = false; }}>{children}</View></View>
  );
}
const say = (x: Item, ms: boolean): [string, string, string] => (x.k === 'spend' ? ['#ffc46b', x.name, rm(x.amt)] : x.k === 'inc' ? ['#34d399', x.name, '+' + rm(x.amt)] : x.k === 'cups' ? ['#5ee7df', ms ? 'Air' : 'Water', '+' + x.n + (ms ? ' gelas' : x.n === 1 ? ' glass' : ' glasses')]
  : x.k === 'sleep' ? ['#b794ff', ms ? 'Tidur' : 'Sleep', x.h + (ms ? ' jam' : x.h === 1 ? ' hour' : ' hours')] : x.k === 'steps' ? ['#5ee7df', ms ? 'Langkah' : 'Steps', '+' + x.n] : x.k === 'mood' ? ['#ff8fab', 'Mood', ms ? MOOD_MS[x.v - 1] : MOODS[x.v - 1][0]] : ['#8ea8ff', x.name, ms ? 'Tugasan' : 'Task']);
const under = (x: Item, ms: boolean) => (x.k === 'inc' ? (ms ? 'Pendapatan bulan ini' : 'Income this month') : x.k === 'task' && x.tmr ? (ms ? 'Esok' : 'Tomorrow') : '');

/** Several entries read from one message. One tidy list to check, then one button saves everything. */
export function LogCard({ items, unread, ms, name, persist, onGrow }: { items: Item[]; unread: string[]; ms: boolean; name: string; persist: (a: any) => any; onGrow: () => void }) {
  const L = (en: string, bm: string) => (ms ? bm : en);
  const [list, setList] = useState(items); const [st, setSt] = useState<'write' | 'check' | 'saving' | 'saved' | 'off'>('write'); const [pick, setPick] = useState(-1); const [text, setText] = useState(''); const [seen, setSeen] = useState(false); const [step, setStep] = useState(0);
  const open = st === 'write' || st === 'check';
  const save = async () => {
    if (!list.length || st !== 'check') return; setSt('saving'); setPick(-1); setTimeout(onGrow, 60);
    const sp = list.filter((x) => x.k === 'spend').length, tk = list.filter((x) => x.k === 'task').length; const len = (d: any, k: string) => ((d && d[k]) || []).length;
    const f0 = len(await getItem<any>('ml_finance', {}), 'spends'), p0 = len(await getItem<any>('ml_planner', {}), 'tasks'); let ok = true;
    try { await persist({ type: 'many', items: list }); ok = len(await getItem<any>('ml_finance', {}), 'spends') >= f0 + sp && len(await getItem<any>('ml_planner', {}), 'tasks') >= p0 + tk; } catch (e) { ok = false; }
    const who = name ? ', ' + name : '';
    setText(ok ? L('Got it, all ' + (list.length === 1 ? '' : list.length + ' ') + 'saved. Thanks' + who + '! Anything else, just tell me.', 'Dah terima, ' + (list.length === 1 ? '' : 'semua ' + list.length + ' ') + 'dah disimpan. Terima kasih' + who + '! Ada lagi, bagitahu je.') : L('Hmm, I could not save everything' + who + '. Please check the list in each module.', 'Hmm, saya tak dapat simpan semuanya' + who + '. Tolong semak dalam modulnya.'));
  };
  const intro = list.length || !open ? L('Here is what I got. Check it, then save.', 'Ini yang saya faham. Semak dulu, kemudian simpan.') : L('Nothing left to save.', 'Tiada lagi untuk disimpan.');
  return (
    <Frame busy={st === 'write' || st === 'saving'} uid="log">
      <Box all={false} step={1} note={intro + (unread.length ? L(' I could not read: ', ' Yang saya tak faham: ') + unread.map((x) => '"' + x + '"').join(', ') + '.' : '')} onDone={() => { setStep(1); onGrow(); }} />
      {step > 0 && list.length && st !== 'off' ? <Box all={false} step={1} onDone={() => { setSt((s) => (s === 'write' ? 'check' : s)); setTimeout(onGrow, 60); }}>
        {list.map((x, i) => { const [c, n, v] = say(x, ms); const u = under(x, ms); return (
          <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: LINE, paddingVertical: 9 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={2} style={{ color: W, fontSize: 14, fontWeight: '700' }}>{n}</Text>
                {x.k === 'spend' ? <Pressable disabled={!open} hitSlop={8} onPress={() => setPick(pick === i ? -1 : i)} accessibilityLabel={L('Change category of ', 'Tukar kategori ') + n}><Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>{x.cat + (x.ydy ? L(', yesterday', ', semalam') : '') + (open ? '  ▾' : '')}</Text></Pressable> : u ? <Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>{u}</Text> : null}
              </View>
              <Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{v}</Text>
              {open ? <Pressable hitSlop={10} onPress={() => { setPick(-1); setList(list.filter((_, k) => k !== i)); }} accessibilityLabel={L('Leave out ', 'Buang ') + n}><View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><X /></View></Pressable> : null}
            </View>
            {pick === i && x.k === 'spend' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 10, marginLeft: 18 }}>{CATS.map((q) => <Pressable key={q} hitSlop={6} onPress={() => { setList(list.map((y, k) => (k === i ? { ...y, cat: q } as Item : y))); setPick(-1); }} accessibilityLabel={q}><Text style={{ color: x.cat === q ? '#8fe9e2' : W, fontSize: 13, fontWeight: '700', paddingVertical: 4 }}>{q}</Text></Pressable>)}</View> : null}
          </View>); })}
        {st === 'check' ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 8 }}>
          <Pressable onPress={save} buzz accessibilityLabel={L('Save all', 'Simpan semua')} style={{ flex: 1 }}><LinearGradient colors={['#34d399', '#5ee7df']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#04201f', fontSize: 14.5, fontWeight: '800' }}>{list.length === 1 ? L('Save', 'Simpan') : L('Save all', 'Simpan semua')}</Text></LinearGradient></Pressable>
          <Pressable onPress={() => setSt('off')} hitSlop={8} accessibilityLabel={L('Cancel', 'Batal')}><Text style={{ color: DIM, fontSize: 13.5, fontWeight: '700', paddingHorizontal: 4 }}>{L('Cancel', 'Batal')}</Text></Pressable>
        </View> : null}
      </Box> : null}
      {st === 'off' ? <Box all={false} step={1} note={L('Okay, I did not save anything.', 'Baik, saya tak simpan apa-apa.')} onDone={onGrow} /> : null}
      {st === 'saving' || st === 'saved' ? <Receive onEnd={() => { setSeen(true); setTimeout(onGrow, 60); }} /> : null}
      {seen && text ? <Box all={false} step={1} note={text} onDone={() => { setSt('saved'); onGrow(); }} /> : null}
    </Frame>
  );
}

/** Only what was left behind. One list, tap a line to open it. */
export function ForgotCard({ real, ms, onOpen, onGrow }: { real: Real; ms: boolean; onOpen: (r: string) => void; onGrow: () => void }) {
  const L = (en: string, bm: string) => (ms ? bm : en);
  const [step, setStep] = useState(0); const [more, setMore] = useState(false); const l = forgotten(real, ms); const MAX = 6; const show = more ? l : l.slice(0, MAX);
  const [note] = useState(() => (l.length ? L('I checked everything. ' + l.length + (l.length === 1 ? ' thing needs a look.' : ' things need a look.'), 'Saya dah semak semuanya. ' + l.length + ' perkara perlu awak tengok.') : L('I checked everything. All clear, you have not missed anything.', 'Saya dah semak semuanya. Tiada apa yang tertinggal.')));
  return (
    <Frame busy={!step} uid="fgt">
      <Box all={false} step={1} note={note} onDone={() => { setStep(1); setTimeout(onGrow, 60); }} />
      {step && l.length ? <Box all={false} step={1} onDone={onGrow}>
        {show.map((x, i) => (
          <Pressable key={x.to + x.n + i} onPress={() => onOpen(x.to)} accessibilityLabel={L('Open ', 'Buka ') + x.n}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: LINE }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.c }} />
              <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={2} style={{ color: W, fontSize: 14, fontWeight: '700' }}>{x.n}</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 2 }}>{x.s}</Text></View>
              <Svg width={15} height={15} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" stroke="rgba(255,255,255,.6)" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </View>
          </Pressable>))}
        {l.length > MAX ? <Pressable onPress={() => setMore(!more)} accessibilityLabel={more ? L('Show less', 'Tutup') : L('Show all', 'Tunjuk semua')}><Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800', textAlign: 'center', paddingTop: 12, paddingBottom: 4 }}>{more ? L('Show less', 'Tutup') : L((l.length - MAX) + ' more', (l.length - MAX) + ' lagi')}</Text></Pressable> : null}
      </Box> : null}
    </Frame>
  );
}
