import { topPad } from './SafeArea';
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Platform } from 'react-native';
import { Modal } from './AppModal';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { EqPills } from './TabSlide';
import { WPlay } from './WatchViews';
import * as Haptics from '../lib/haptics';
import { PLATFORMS, type WItem } from '../lib/watch';

const BG = '#07070b', CARD = '#14141c', RED = '#ff3d57', INK2 = 'rgba(255,255,255,.62)';
const GP: [string, string] = ['#ff3d57', '#ff7a45'];

// "What to watch tonight?": picks one title at random from your Want to watch list. The poster flicks through your titles and slows down before it stops.
export function WatchPicker({ items, poster, onStart, onClose }: { items: WItem[]; poster: (x: WItem, w: number) => React.ReactNode; onStart: (x: WItem) => void; onClose: () => void }) {
  const [kind, setKind] = useState(0); const [plat, setPlat] = useState(''); const [shown, setShown] = useState<WItem | null>(null); const [spin, setSpin] = useState(false); const [tried, setTried] = useState(false);
  const timer = useRef<any>(null); useEffect(() => () => clearTimeout(timer.current), []);
  const want = items.filter((x) => x.status === 'want');
  const pool = want.filter((x) => (kind === 0 || (kind === 1 ? x.kind === 'movie' : x.kind === 'tv')) && (!plat || x.platform === plat));
  const plats = PLATFORMS.filter((p) => want.some((x) => x.platform === p));
  const pick = () => {
    if (!pool.length || spin) return;
    setTried(true); setSpin(true); let i = 0; const total = 14 + Math.floor(Math.random() * 5); const final = pool[Math.floor(Math.random() * pool.length)];
    const step = () => {
      i++;
      if (i >= total) { setShown(final); setSpin(false); if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); return; }
      setShown(pool.length > 1 ? pool.filter((x) => !shown || x.id !== (shown as WItem).id)[Math.floor(Math.random() * (pool.length - 1))] || pool[0] : pool[0]);
      timer.current = setTimeout(step, 70 + i * i * 2.2);
    };
    step();
  };
  const reset = (f: () => void) => { f(); setShown(null); setTried(false); };
  return (
    <Modal animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: BG }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: topPad(52), paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 22, marginTop: -2 }}>‹</Text></View></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>What to watch?</Text><Text style={{ color: INK2, fontSize: 12 }}>A random pick from your Want to watch list</Text></View>
          </View>
          <View style={{ marginTop: 18 }}><EqPills track="#1a1a24" tabs={['Anything', 'Movies', 'Series']} index={kind} onChange={(i) => reset(() => setKind(i))} colors={GP} fontSize={13.5} /></View>
          {plats.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
            {['', ...plats].map((p) => { const on = plat === p; return <Pressable key={p || 'all'} onPress={() => reset(() => setPlat(p))} accessibilityLabel={p || 'Any platform'}><View style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? 'rgba(255,61,87,.2)' : 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: on ? RED : 'rgba(255,255,255,.12)' }}><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>{p || 'Any platform'}</Text></View></Pressable>; })}
          </ScrollView> : null}
          <View style={{ alignItems: 'center', marginTop: 26 }}>
            {shown ? (
              <View style={{ alignItems: 'center', width: '100%' }}>
                <View style={{ opacity: spin ? 0.8 : 1, transform: [{ scale: spin ? 0.97 : 1 }] }}>{poster(shown, 190)}</View>
                <Text numberOfLines={3} style={{ color: '#fff', fontSize: 26, fontWeight: '900', textAlign: 'center', marginTop: 18 }}>{shown.title}</Text>
                <Text style={{ color: INK2, fontSize: 13.5, marginTop: 5 }}>{spin ? 'Choosing…' : (shown.kind === 'tv' ? 'Series' : 'Movie') + (shown.year ? ' · ' + shown.year : '') + (shown.platform ? ' · ' + shown.platform : '')}</Text>
              </View>
            ) : (
              <View style={{ width: 190, height: 285, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center', backgroundColor: CARD }}><Text style={{ color: INK2, fontSize: 56, fontWeight: '900' }}>?</Text></View>
            )}
          </View>
          {!pool.length ? <Text style={{ color: '#ffd593', fontSize: 13, textAlign: 'center', lineHeight: 19, marginTop: 20 }}>{want.length ? 'Nothing matches. Try another type or platform.' : 'Your Want to watch list is empty. Add a few titles first.'}</Text> : null}
          {shown && !spin ? (<>
            <Pressable buzz onPress={() => onStart(shown)} accessibilityLabel={'Start watching ' + shown.title} style={{ marginTop: 22 }}><LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}><WPlay size={28} onRed /><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Start watching</Text></LinearGradient></Pressable>
            <Pressable onPress={pick} accessibilityLabel="Pick again" style={{ marginTop: 10 }}><View style={{ height: 50, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Pick again</Text></View></Pressable>
          </>) : <Pressable buzz onPress={pick} disabled={!pool.length || spin} accessibilityLabel="Pick for me" style={{ marginTop: 22, opacity: !pool.length || spin ? 0.5 : 1 }}><LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{tried ? 'Choosing…' : 'Pick for me'}</Text></LinearGradient></Pressable>}
          <Text style={{ color: INK2, fontSize: 11.5, textAlign: 'center', marginTop: 16 }}>{pool.length + (pool.length === 1 ? ' title' : ' titles') + ' to choose from'}</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}
