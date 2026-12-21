import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Animated, Platform, Keyboard } from 'react-native';
import { Modal } from './AppModal';
import { Pressable } from './Press';
import { LinearGradient } from 'expo-linear-gradient';
import { Blur as BlurView } from './Blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Txt';
import { W, Sheet } from './Ui';
import { PopCard } from './PopCard';
import { SheetHead, BigBtn, FormScroll, Lbl } from './TaskSheet';
import { chip, Tile } from './ColUi';
import { LineIcon } from './LineIcon';
import { statusOf, type Doc } from '../lib/documents';
import type { Cat } from '../lib/docCats';
import * as Haptics from '../lib/haptics';

const dim = 'rgba(255,255,255,.62)';
const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

export type DocFilter = { cat: string; pic: '' | 'yes' | 'no'; status: '' | 'active' | 'expired' | 'soon'; sort: 'name' | 'added' | 'expiry' | 'updated' };
export const NO_FILTER: DocFilter = { cat: '', pic: '', status: '', sort: 'name' };
export const filterOn = (f: DocFilter) => !!(f.cat || f.pic || f.status || f.sort !== 'name');
export const passes = (d: Doc, catKey: string, f: DocFilter) => {
  if (f.cat && f.cat !== catKey) return false;
  const has = !!(d.photo || (d.photos && d.photos.length));
  if (f.pic === 'yes' && !has) return false; if (f.pic === 'no' && has) return false;
  if (f.status) { const n = statusOf(d).n; if (f.status === 'expired' && !(n != null && n < 0)) return false; if (f.status === 'soon' && !(n != null && n >= 0 && n <= 90)) return false; if (f.status === 'active' && n != null && n < 0) return false; }
  return true;
};
export const sorter = (sort: DocFilter['sort']) => (a: Doc, b: Doc) => {
  if (sort === 'added') return (b.at || 0) - (a.at || 0) || b.id - a.id;
  if (sort === 'updated') return (b.up || b.at || 0) - (a.up || a.at || 0) || b.id - a.id;
  if (sort === 'expiry') { const x = statusOf(a).n, y = statusOf(b).n; return (x == null ? 9e9 : x) - (y == null ? 9e9 : y); }
  return a.title.localeCompare(b.title);
};

/** How much room the pictures of your papers take on this phone. */
export function useStorageUsed(docs: Doc[]): string {
  const [txt, setTxt] = useState('…');
  const key = docs.map((d) => [d.photo || '', (d.photos || []).join('|')].join('|')).join(',');
  useEffect(() => {
    let live = true;
    (async () => {
      const uris = docs.flatMap((d) => [d.photo, ...(d.photos || [])]).filter(Boolean) as string[];
      if (!uris.length) { if (live) setTxt('0 KB'); return; }
      if (Platform.OS === 'web') { if (live) setTxt('—'); return; }
      try {
        const FS = await import('expo-file-system/legacy');
        let t = 0; for (const u of uris) { try { const i: any = await FS.getInfoAsync(u); if (i && i.exists && i.size) t += i.size; } catch (e) { /* skip */ } }
        if (live) setTxt(t >= 1073741824 ? (t / 1073741824).toFixed(1) + ' GB' : t >= 1048576 ? (t / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(t / 1024)) + ' KB');
      } catch (e) { if (live) setTxt('—'); }
    })();
    return () => { live = false; };
  }, [key]);
  return txt;
}

const ITEMS: { k: string; n: string; ic: string }[] = [{ k: 'home', n: 'Home', ic: 'house' }, { k: 'ai', n: 'AI Studio', ic: 'spark' }, { k: 'packs', n: 'Packs', ic: 'other' }, { k: 'settings', n: 'Settings', ic: 'tool' }];
/** Home, AI Studio, Packs and Settings: a floating pane of frosted glass. A lighter glass pill slides to the one you tap. */
export function DocNav({ tab, setTab }: { tab: number; setTab: (i: number) => void }) {
  const ins = useSafeAreaInsets(); const [w, setW] = useState(0); const pos = useRef(new Animated.Value(tab)).current;
  const stretch = useRef(new Animated.Value(0)).current;
  const pop = useRef(ITEMS.map((_, i) => new Animated.Value(i === tab ? 1 : 0))).current;
  useEffect(() => {
    Animated.spring(pos, { toValue: tab, useNativeDriver: true, friction: 10, tension: 58 }).start();
    // The glass lens stretches a little while it travels, then settles, like the iOS tab bar.
    stretch.setValue(0); Animated.sequence([Animated.timing(stretch, { toValue: 1, duration: 170, useNativeDriver: true }), Animated.spring(stretch, { toValue: 0, useNativeDriver: true, friction: 7, tension: 70 })]).start();
    pop.forEach((v, i) => Animated.spring(v, { toValue: i === tab ? 1 : 0, useNativeDriver: true, friction: 8, tension: 90 }).start());
  }, [tab]);
  const iw = w ? (w - 12) / 4 : 0;
  // The bar steps aside while you type, so it never sits over the keyboard or the box you are filling in.
  const [kb, setKb] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKb(true));
    const b = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKb(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  if (kb) return null;
  const full = (extra?: object) => ({ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, ...extra }) as const;
  return (
    <>
    {/* Content fades out softly behind the bar, so words never show through the glass. */}
    <LinearGradient colors={['rgba(24,12,46,0)', 'rgba(24,12,46,.78)', 'rgba(24,12,46,.96)']} locations={[0, 0.5, 1]} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(ins.bottom, 10) + 6 + 56 + 12 + 44 }} />
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, right: 18, bottom: Math.max(ins.bottom, 10) + 6 }}>
      <View style={{ borderRadius: 36, shadowColor: '#05061a', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 16 }}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', padding: 6, borderRadius: 36, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}>
          <BlurView intensity={40} tint="dark" pointerEvents="none" style={full()} />
          <View pointerEvents="none" style={full({ backgroundColor: 'rgba(30,18,58,.78)' })} />
          <LinearGradient colors={['rgba(255,255,255,.16)', 'rgba(255,255,255,.03)', 'rgba(255,255,255,.08)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={full()} />
          {iw ? (
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 6, top: 6, bottom: 6, width: iw, borderRadius: 30, transform: [{ translateX: Animated.multiply(pos, iw) }, { scaleX: stretch.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }, { scaleY: stretch.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] }) }], shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}>
              <View style={{ flex: 1, borderRadius: 30, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.34)' }}>
                <LinearGradient colors={['rgba(255,255,255,.3)', 'rgba(255,255,255,.14)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
                <LinearGradient colors={['rgba(255,255,255,.22)', 'rgba(255,255,255,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.6 }} pointerEvents="none" style={full()} />
              </View>
            </Animated.View>
          ) : null}
          {ITEMS.map((x, i) => (
            <Pressable key={x.k} onPress={() => { if (i !== tab) tap(); setTab(i); }} accessibilityLabel={x.n} style={{ flex: 1 }}>
              <Animated.View style={{ height: 56, alignItems: 'center', justifyContent: 'center', gap: 3, transform: [{ scale: pop[i].interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
                <LineIcon name={x.ic} c={tab === i ? '#fff' : 'rgba(255,255,255,.62)'} size={22} w={tab === i ? 2 : 1.6} />
                <Text numberOfLines={1} style={{ color: tab === i ? W : 'rgba(255,255,255,.62)', fontSize: 10.5, fontWeight: tab === i ? '800' : '600', letterSpacing: 0.2 }}>{x.n}</Text>
              </Animated.View>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
    </>
  );
}

const sheet = (onClose: () => void, title: React.ReactNode, children: React.ReactNode, foot?: React.ReactNode) => (
  <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
    <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(5,8,25,.7)', justifyContent: 'flex-end' }}>
      <Pressable fx={false} onPress={() => {}} style={{ maxHeight: '80%', backgroundColor: '#1c2458', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', padding: 18, paddingBottom: 28, overflow: 'hidden' }}>
        <LinearGradient colors={['#3d3290', '#2b3580', '#1b4d6c']} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        {typeof title === 'string' ? <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>{title}</Text> : <View style={{ marginBottom: 8 }}>{title}</View>}
        <ScrollView showsVerticalScrollIndicator={false}>{children}</ScrollView>
        {foot}
      </Pressable>
    </Pressable>
  </Modal>
);
const newSheet = (onClose: () => void, title: string, children: React.ReactNode, foot?: React.ReactNode, right?: React.ReactNode) => (
  <Sheet onClose={onClose}>
    <PopCard tone="info" badge={false} inner={{ gap: 0 }}>
      <SheetHead kind="filter" title={title} right={right} onClose={onClose} />
      <FormScroll>{children}</FormScroll>
      {foot}
    </PopCard>
  </Sheet>
);
const labF = (x: string) => <Lbl t={x.charAt(0) + x.slice(1).toLowerCase()} />;
const lab = (x: string) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14, marginBottom: 8 }}>{x}</Text>;
function Opts<T extends string>({ o, v, on, c = '#8ea8ff' }: { o: [T, string][]; v: T; on: (x: T) => void; c?: string }) {
  return (<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{o.map(([k, n]) => (<Pressable key={k} onPress={() => { tap(); on(k); }} accessibilityLabel={n}><View style={{ ...chip(v === k, c), paddingVertical: 8 }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{n}</Text></View></Pressable>))}</View>);
}
const doneBtn = (t: string, onPress: () => void) => (
  <Pressable onPress={onPress} accessibilityLabel={t} style={{ marginTop: 14 }}><LinearGradient colors={['#8ea8ff', '#b794ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>{t}</Text></LinearGradient></Pressable>
);

export function FilterSheet({ f, setF, cats, onClose }: { f: DocFilter; setF: (x: DocFilter) => void; cats: Cat[]; onClose: () => void }) {
  return newSheet(onClose, 'Filter and sort',
    <>
      {labF('CATEGORY')}
      <Opts o={[['', 'All'], ...cats.map((c): [string, string] => [c.key, c.name])]} v={f.cat} on={(x) => setF({ ...f, cat: x })} />
      {labF('FILE TYPE')}
      <Opts o={[['', 'All'], ['yes', 'Has pictures'], ['no', 'No pictures']]} v={f.pic} on={(x) => setF({ ...f, pic: x as DocFilter['pic'] })} />
      {labF('STATUS')}
      <Opts o={[['', 'All'], ['active', 'Active'], ['soon', 'Expiring soon'], ['expired', 'Expired']]} v={f.status} on={(x) => setF({ ...f, status: x as DocFilter['status'] })} c="#8fe9e2" />
      {labF('SORT BY')}
      <Opts o={[['name', 'Name'], ['added', 'Date added'], ['expiry', 'Expiry date'], ['updated', 'Last updated']]} v={f.sort} on={(x) => setF({ ...f, sort: x as DocFilter['sort'] })} c="#ffd593" />
    </>,
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Pressable onPress={() => setF(NO_FILTER)} accessibilityLabel="Reset filters" style={{ marginTop: 18 }}><View style={{ height: 54, paddingHorizontal: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 14, fontWeight: '700' }}>Reset</Text></View></Pressable>
      <View style={{ flex: 1 }}><BigBtn t="Show results" onPress={onClose} /></View>
    </View>);
}

/** One row of the Home picker: soft glass, a colour wash, and a round tick that pops in. */
function PickRow({ c, on, onPress }: { c: Cat; on: boolean; onPress: () => void }) {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(a, { toValue: on ? 1 : 0, duration: 320, useNativeDriver: true }).start(); }, [on]);
  return (
    <Pressable onPress={onPress} accessibilityLabel={c.name} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: on ? c.c + 'cc' : 'rgba(255,255,255,.22)' }}>
        <LinearGradient colors={on ? ['rgba(255,255,255,.2)', 'rgba(255,255,255,.08)'] : ['rgba(255,255,255,.12)', 'rgba(255,255,255,.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <LinearGradient colors={[c.c + (on ? '66' : '33'), 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 14 }}>
          <Tile icon={'gadget' as any} line={c.icon as any} c={c.c} size={42} breathe={on} />
          <Text style={{ flex: 1, color: W, fontSize: 15.5, fontWeight: '800' }}>{c.name}</Text>
          <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: on ? '#8fe9e2' : 'rgba(255,255,255,.55)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(143,233,226,.45)', opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }} />
            <Animated.Text style={{ color: W, fontSize: 15, fontWeight: '800', opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }}>✓</Animated.Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** Pick up to three categories to show on Home. */
export function HomePick({ cats, home, setHome, onClose }: { cats: Cat[]; home: string[]; setHome: (x: string[]) => void; onClose: () => void }) {
  const flip = (k: string) => { tap(); if (home.includes(k)) setHome(home.filter((x) => x !== k)); else setHome(home.length < 3 ? [...home, k] : [...home.slice(1), k]); };
  return sheet(onClose,
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color: W, fontSize: 18, fontWeight: '800' }}>Categories on Home</Text>
      <View style={{ paddingVertical: 4, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(143,233,226,.18)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)' }}><Text style={{ color: '#8fe9e2', fontSize: 12, fontWeight: '800' }}>{home.length} of 3 chosen</Text></View>
    </View>,
    <>
      <Text style={{ color: dim, fontSize: 12.5, lineHeight: 18 }}>Choose up to 3. The others stay under View All Categories.{home.length >= 3 ? ' You chose 3, so tapping another one replaces the first.' : ''}</Text>
      {cats.map((c) => <PickRow key={c.key} c={c} on={home.includes(c.key)} onPress={() => flip(c.key)} />)}
    </>, doneBtn('Done', onClose));
}

/** The two ways to add a paper. */
export function AddSheet({ onScan, onUpload, onClose }: { onScan: () => void; onUpload: () => void; onClose: () => void }) {
  const row = (ic: string, t: string, s: string, p: () => void) => (
    <Pressable onPress={p} accessibilityLabel={t} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.07)' }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(142,168,255,.22)', borderWidth: 1, borderColor: 'rgba(142,168,255,.6)', alignItems: 'center', justifyContent: 'center' }}><LineIcon name={ic} c="#fff" size={24} /></View>
        <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{t}</Text><Text style={{ color: dim, fontSize: 12, marginTop: 2 }}>{s}</Text></View>
        <Text style={{ color: W, fontSize: 22 }}>›</Text>
      </View>
    </Pressable>
  );
  return sheet(onClose, 'Add a document', <>{row('camera', 'Scan Document', 'Use the camera, one page or more', onScan)}{row('photo', 'Upload File', 'Choose a picture from your phone', onUpload)}</>);
}
