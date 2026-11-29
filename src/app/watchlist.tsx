import React, { useEffect, useMemo, useState } from 'react';
import { View, Platform, ScrollView, Image, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { Inp, W } from '../components/Ui';
import { SheetFrame, chip, dim, BigBtn } from '../components/ColUi';
import { RecordPage } from '../components/RecordHubUi';
import { EqPills } from '../components/TabSlide';
import { LineIcon } from '../components/LineIcon';
import * as Haptics from '../lib/haptics';
import { useStored } from '../lib/store';
import { photoSyncOn } from '../lib/sync';
import { confirmDelete } from '../lib/dialog';
import { takePhoto } from '../lib/photo';
import { W_EMPTY, W_STATUS, PLATFORMS, statusOf, blankItem, progressOf, wholeNum, yearError, ymd, type WStore, type WItem, type WStatus } from '../lib/watch';

const GP: [string, string] = ['#8ea8ff', '#b794ff'];
const INK2 = 'rgba(255,255,255,.66)';
const Sec = ({ children }: { children?: React.ReactNode }) => <View style={{ marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.045)' }}>{children}</View>;
const L2 = ({ t }: { t: string }) => <Text style={{ color: '#8fe9e2', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 10 }}>{t}</Text>;
const Err = ({ t }: { t: string }) => <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>{t}</Text>;
const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const initials = (n: string) => { const w = n.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + (w.length > 1 ? w[1][0] : '')).toUpperCase(); };

// A poster: your own picture if you added one, otherwise a soft colour card with the first letters of the title.
function Poster({ x, w = 58 }: { x: Pick<WItem, 'title' | 'photo' | 'kind'>; w?: number }) {
  const [bad, setBad] = useState(false); useEffect(() => { setBad(false); }, [x.photo]);
  const h = Math.round(w * 1.5);
  return (
    <View style={{ width: w, height: h, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }}>
      {x.photo && !bad ? <Image source={{ uri: x.photo }} onError={() => setBad(true)} style={{ width: w, height: h }} resizeMode="cover" /> : (
        <LinearGradient colors={x.kind === 'tv' ? ['#3b3f9c', '#7a4bd8'] : ['#9c3b6e', '#d8744b']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: w * 0.34, fontWeight: '800' }}>{initials(x.title)}</Text>
        </LinearGradient>
      )}
    </View>
  );
}

function Pane({ style, children }: { style?: any; children?: React.ReactNode }) {
  return (
    <View style={[{ borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)' }, style]}>
      <LinearGradient colors={['rgba(124,156,255,.34)', 'rgba(183,148,255,.26)', 'rgba(255,180,94,.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {children}
    </View>
  );
}

type Form = Omit<WItem, 'season' | 'episode'> & { season: string; episode: string };
const toForm = (x: WItem): Form => ({ ...x, season: String(x.season), episode: String(x.episode) });

function Sheet({ f, setF, onSave, onDelete, onClose }: { f: Form; setF: (x: Form) => void; onSave: (x: WItem) => void; onDelete?: () => void; onClose: () => void }) {
  const [tried, setTried] = useState(false); const [msg, setMsg] = useState('');
  const set = (p: Partial<Form>) => setF({ ...f, ...p });
  const tv = f.kind === 'tv';
  const se = wholeNum(f.season), ep = wholeNum(f.episode);
  const yErr = yearError(f.year);
  const save = () => {
    setTried(true);
    if (!f.title.trim() || yErr || (tv && (se == null || se < 1 || ep == null))) return;
    onSave({ ...f, title: f.title.trim(), note: f.note.trim(), season: tv ? (se as number) : 1, episode: tv ? (ep as number) : 0, rating: f.rating, updated: ymd(), added: f.added || ymd(), status: f.status });
  };
  const sync = photoSyncOn();
  return (
    <SheetFrame title={f.id ? 'Edit title' : 'Add title'} sub="A movie or a series you follow" onClose={onClose} noNote>
      <Sec><L2 t="TYPE" />
        <EqPills tabs={['Series', 'Movie']} index={tv ? 0 : 1} onChange={(i) => set({ kind: i === 0 ? 'tv' : 'movie' })} colors={GP} fontSize={13.5} />
      </Sec>
      <Sec><L2 t="DETAILS" />
        <Inp value={f.title} onChangeText={(x: string) => set({ title: x })} placeholder="Title, e.g. Planet Earth" maxLength={80} />
        {tried && !f.title.trim() ? <Err t="Please enter a title." /> : null}
        <Inp style={{ marginTop: 9 }} value={f.year} onChangeText={(x: string) => set({ year: x })} keyboardType="number-pad" placeholder="Year (optional)" maxLength={4} />
        {f.year.trim() && yErr ? <Err t={yErr} /> : null}
      </Sec>
      <Sec><L2 t="STATUS" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {W_STATUS.map((s) => { const on = f.status === s.k; return <Pressable key={s.k} onPress={() => { if (!on) buzz(); set({ status: s.k }); }} accessibilityLabel={s.n}><View style={chip(on, s.c)}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{s.n}</Text></View></Pressable>; })}
        </View>
      </Sec>
      {tv ? <Sec><L2 t="WHERE YOU ARE" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Text style={{ color: dim, fontSize: 12, marginBottom: 5 }}>Season</Text><Inp value={f.season} onChangeText={(x: string) => set({ season: x })} keyboardType="number-pad" placeholder="1" maxLength={4} /></View>
          <View style={{ flex: 1 }}><Text style={{ color: dim, fontSize: 12, marginBottom: 5 }}>Last episode watched</Text><Inp value={f.episode} onChangeText={(x: string) => set({ episode: x })} keyboardType="number-pad" placeholder="0" maxLength={4} /></View>
        </View>
        {tried && (se == null || se < 1) ? <Err t="Please enter a season number, 1 or more." /> : null}
        {tried && ep == null ? <Err t="Please enter a whole number for the episode. Use 0 if you have not started." /> : null}
      </Sec> : null}
      <Sec><L2 t="WHERE TO WATCH (OPTIONAL)" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PLATFORMS.map((p) => { const on = f.platform === p; return <Pressable key={p} onPress={() => { buzz(); set({ platform: on ? '' : p }); }} accessibilityLabel={p}><View style={chip(on, '#8ea8ff')}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{p}</Text></View></Pressable>; })}
        </View>
      </Sec>
      <Sec><L2 t="MY RATING (OPTIONAL)" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => { const on = f.rating === n; return <Pressable key={n} onPress={() => { buzz(); set({ rating: on ? 0 : n }); }} accessibilityLabel={'Rate ' + n + ' out of 10'} style={{ width: '17.6%' }}><View style={{ ...chip(on, '#ffd24a'), paddingHorizontal: 0 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{n}</Text></View></Pressable>; })}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Out of 10. Tap the same number again to clear it.</Text>
      </Sec>
      <Sec><L2 t="NOTE (OPTIONAL)" />
        <Inp value={f.note} onChangeText={(x: string) => set({ note: x })} placeholder="e.g. Great ending" maxLength={300} multiline />
      </Sec>
      <Sec><L2 t="POSTER (OPTIONAL)" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Poster x={f} w={62} />
          <View style={{ flex: 1, gap: 8 }}>
            <Pressable onPress={async () => { try { const u = await takePhoto(false); if (u) set({ photo: u }); } catch (e) { setMsg('Could not open the photo. Please try again.'); } }} accessibilityLabel="Choose a poster"><View style={{ height: 40, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{f.photo ? 'Change poster' : 'Choose a poster'}</Text></View></Pressable>
            {f.photo ? <Pressable onPress={() => set({ photo: '' })} accessibilityLabel="Remove poster"><Text style={{ color: dim, fontSize: 12.5, textAlign: 'center' }}>Use letters instead</Text></Pressable> : null}
          </View>
        </View>
        {msg ? <Err t={msg} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{sync ? 'Your titles, episodes, ratings and notes are saved to your account. The poster is saved to your account too.' : 'Your titles stay on this phone. The poster stays on this phone only.'}</Text>
      </Sec>
      <BigBtn t="Save" onPress={save} a11y="Save title" />
      {onDelete ? <BigBtn t="Delete" outline="#ff8da1" onPress={onDelete} a11y="Delete title" /> : null}
    </SheetFrame>
  );
}

function Row({ x, onPress, onPlus }: { x: WItem; onPress: () => void; onPlus?: () => void }) {
  const s = statusOf(x.status); const pr = progressOf(x);
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + x.title} style={({ pressed }) => ({ marginTop: 10, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <Pane style={{ flexDirection: 'row', gap: 13, padding: 11, alignItems: 'center' }}>
        <Poster x={x} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>{x.title}</Text>
          <Text numberOfLines={1} style={{ color: INK2, fontSize: 12, marginTop: 2 }}>{(x.kind === 'tv' ? 'Series' : 'Movie') + (x.year ? ' · ' + x.year : '') + (x.platform ? ' · ' + x.platform : '')}</Text>
          {pr ? <Text numberOfLines={1} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', marginTop: 5 }}>{pr}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 2.5, paddingHorizontal: 8, borderRadius: 999, backgroundColor: s.c + '2a' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s.c }} /><Text style={{ color: s.c, fontSize: 10.5, fontWeight: '800' }}>{s.n}</Text></View>
            {x.rating ? <Text style={{ color: '#ffd24a', fontSize: 12, fontWeight: '800' }}>{'★ ' + x.rating + '/10'}</Text> : null}
          </View>
        </View>
        {onPlus ? <Pressable onPress={onPlus} accessibilityLabel={'Watched one more episode of ' + x.title} hitSlop={8}><LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 12, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>+1 ep</Text></LinearGradient></Pressable> : null}
      </Pane>
    </Pressable>
  );
}


// A poster in the grid: rating on the corner, status colour at the bottom, title underneath.
function GridItem({ x, w, onPress }: { x: WItem; w: number; onPress: () => void }) {
  const s = statusOf(x.status); const h = Math.round(w * 1.5);
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + x.title} style={({ pressed }) => ({ width: w, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View>
        <Poster x={x} w={w} />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(8,10,30,.78)']} pointerEvents="none" style={{ position: 'absolute', left: 1, right: 1, bottom: 1, height: h * 0.38, borderBottomLeftRadius: 11, borderBottomRightRadius: 11 }} />
        <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.c }} /><Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>{x.kind === 'tv' ? (x.episode > 0 ? 'S' + x.season + ' · E' + x.episode : s.n) : s.n}</Text></View>
        {x.rating ? <View style={{ position: 'absolute', right: 6, top: 6, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(10,12,34,.72)', borderWidth: 1, borderColor: 'rgba(255,210,74,.5)' }}><Text style={{ color: '#ffd24a', fontSize: 11, fontWeight: '800' }}>{'★ ' + x.rating}</Text></View> : null}
      </View>
      <Text numberOfLines={2} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', marginTop: 6 }}>{x.title}</Text>
      <Text numberOfLines={1} style={{ color: INK2, fontSize: 11, marginTop: 1 }}>{(x.kind === 'tv' ? 'Series' : 'Movie') + (x.year ? ' · ' + x.year : '')}</Text>
    </Pressable>
  );
}

// "Continue watching": a big card for each series you are in the middle of, with one tap for the next episode.
function Continue({ x, onOpen, onPlus }: { x: WItem; onOpen: () => void; onPlus: () => void }) {
  return (
    <Pressable onPress={onOpen} accessibilityLabel={'Open ' + x.title} style={({ pressed }) => ({ width: 290, marginRight: 12, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <View style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,.24)' }}>
        <LinearGradient colors={['#3a3f9a', '#5a3aa8', '#8a3f7a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
        {x.photo ? <Image source={{ uri: x.photo }} blurRadius={Platform.OS === 'web' ? 0 : 18} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: 0.35 }} /> : null}
        <View style={{ flexDirection: 'row', gap: 14, padding: 14 }}>
          <Poster x={x} w={84} />
          <View style={{ flex: 1, minWidth: 0, justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: '#d9d2ff', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 }}>NEXT UP</Text>
              <Text numberOfLines={2} style={{ color: '#fff', fontSize: 16.5, fontWeight: '800', marginTop: 3 }}>{x.title}</Text>
              <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.78)', fontSize: 12, marginTop: 3 }}>{'Season ' + x.season + ' · Episode ' + x.episode + (x.platform ? ' · ' + x.platform : '')}</Text>
            </View>
            <Pressable onPress={onPlus} accessibilityLabel={'Watched episode ' + (x.episode + 1) + ' of ' + x.title} hitSlop={6}>
              <View style={{ height: 38, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#2a1a5e', fontSize: 13, fontWeight: '800' }}>{'Watched episode ' + (x.episode + 1)}</Text></View>
            </Pressable>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function Screen() {
  const router = useRouter();
  const [st, setSt] = useStored<WStore>('ml_watch', W_EMPTY);
  const items = (st && st.items) || [];
  const [tab, setTab] = useState(0); const [f, setF] = useState<Form | null>(null);
  const mine = photoSyncOn(); const { width: sw } = useWindowDimensions(); const gw = Math.floor((sw - 40 - 24) / 3);
  const count = (k: WStatus) => items.filter((x) => x.status === k).length;
  const list = useMemo(() => {
    const pick = tab === 0 ? ['watching', 'want', 'done', 'hold', 'drop'] : tab === 1 ? ['want'] : tab === 2 ? ['done'] : ['hold', 'drop'];
    return items.filter((x) => pick.includes(x.status)).sort((a, b) => (a.updated < b.updated ? 1 : a.updated > b.updated ? -1 : b.id - a.id));
  }, [st, tab]);
  const cw = items.filter((x) => x.kind === 'tv' && x.status === 'watching').sort((a, b) => (a.updated < b.updated ? 1 : -1));
  const save = (x: WItem) => {
    if (x.id) setSt({ ...st, items: items.map((y) => (y.id === x.id ? x : y)) }); else setSt({ ...st, items: [...items, { ...x, id: st.next }], next: st.next + 1 });
    setF(null);
  };
  const del = () => { if (!f || !f.id) return; confirmDelete(f.title || 'this title', () => { setSt({ ...st, items: items.filter((x) => x.id !== f.id) }); setF(null); }, { title: 'Delete this title?', message: 'It will be removed from your Watchlist. This cannot be undone.' }); };
  const plus = (x: WItem) => { buzz(); setSt({ ...st, items: items.map((y) => (y.id === x.id ? { ...y, episode: y.episode + 1, updated: ymd() } : y)) }); };
  if (!mine) return <View style={{ flex: 1, backgroundColor: '#10152e', alignItems: 'center', justifyContent: 'center', padding: 30 }}><Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>Not available</Text><Pressable onPress={() => router.back()} accessibilityLabel="Go back"><Text style={{ color: '#8fe9e2', marginTop: 12, fontSize: 14 }}>Go back</Text></Pressable></View>;
  const empty = ['Nothing here yet.', 'Nothing waiting. Add something you want to watch.', 'Nothing finished yet.', 'Nothing on hold or dropped.'][tab];
  return (
    <View style={{ flex: 1 }}>
      <RecordPage title="Watchlist" sub="Movies and series, in one place" tone={{ base: '#10152e', grad: ['#10152e', '#1d1a47', '#2a1747'], a: 'rgba(255,180,94,.26)', b: 'rgba(124,156,255,.3)' }}>
        <View style={{ height: 6 }} />
        <View style={{ flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 6, marginTop: 6, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.17)' }}>
          {[['Watching', count('watching')], ['Want to watch', count('want')], ['Completed', count('done')]].map((a, i) => <View key={String(a[0])} style={{ flex: 1, alignItems: 'center', borderRightWidth: i < 2 ? 1 : 0, borderRightColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{a[1]}</Text><Text numberOfLines={1} style={{ color: INK2, fontSize: 11.5, marginTop: 2 }}>{a[0]}</Text></View>)}
        </View>
        {cw.length ? <><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 18, marginBottom: 10, marginHorizontal: 2 }}>Continue watching</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>{cw.map((x) => <Continue key={x.id} x={x} onOpen={() => setF(toForm(x))} onPlus={() => plus(x)} />)}</ScrollView></> : null}
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 20, marginHorizontal: 2 }}>My library</Text>
        <View style={{ marginTop: 10 }}><EqPills tabs={['All', 'Want', 'Done', 'Other']} index={tab} onChange={setTab} colors={GP} fontSize={13} /></View>
        {tab === 3 ? <Text style={{ color: INK2, fontSize: 12, marginTop: 8, marginLeft: 4 }}>On hold and dropped titles.</Text> : null}
        {list.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>{list.map((x) => <GridItem key={x.id} x={x} w={gw} onPress={() => setF(toForm(x))} />)}</View> : null}
        {!list.length ? <Pane style={{ marginTop: 14, padding: 22, alignItems: 'center' }}><LineIcon name="play" c="#b9a6ff" size={34} /><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 10 }}>{items.length ? 'Nothing here' : 'No titles yet'}</Text><Text style={{ color: INK2, fontSize: 12.5, textAlign: 'center', lineHeight: 18, marginTop: 4 }}>{items.length ? empty : 'Tap Add title to start your list.'}</Text></Pane> : null}
        <View style={{ height: 90 }} />
      </RecordPage>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, right: 18, bottom: 18 }}>
        <Pressable onPress={() => setF(toForm({ ...blankItem(), status: tab === 2 ? 'done' : 'want' }))} accessibilityLabel="Add title"><LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>+ Add title</Text></LinearGradient></Pressable>
      </View>
      {f ? <Sheet f={f} setF={setF} onSave={save} onDelete={f.id ? del : undefined} onClose={() => setF(null)} /> : null}
    </View>
  );
}
