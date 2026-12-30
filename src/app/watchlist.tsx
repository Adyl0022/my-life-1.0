import { topPad } from '../components/SafeArea';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Platform, ScrollView, Image, Animated, Easing, useWindowDimensions } from 'react-native';
import { Modal } from '../components/AppModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KbScroll } from '../components/KbScroll';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { Chevron } from '../components/Chevron';
import { Inp, W } from '../components/Ui';
import { EqPills } from '../components/TabSlide';
import * as Haptics from '../lib/haptics';
import { useStored } from '../lib/store';
import { photoSyncOn } from '../lib/sync';
import { confirmDelete } from '../lib/dialog';
import { takePhoto } from '../lib/photo';
import { W_EMPTY, W_STATUS, PLATFORMS, statusOf, blankItem, wholeNum, yearError, ymd, logsFor, logPlus, statsOf, seasonDone, type WLog, type WStore, type WItem, type WStatus } from '../lib/watch';
import { HistoryView, StatsView, WIcon, WPlay } from '../components/WatchViews';
import { WatchPicker } from '../components/WatchPicker';
import { SearchField } from '../components/Shine';
import { searchTmdb, seasonsOf, infoOf, posterOf, type TmdbHit } from '../lib/tmdb';

// The Watchlist has its own look, like a film app: near-black, big posters, one warm accent. No background patterns.
const BG = '#07070b', CARD = '#14141c', RED = '#ff3d57', GOLD = '#ffc83d';
const GP: [string, string] = ['#ff3d57', '#ff7a45'];
const INK2 = 'rgba(255,255,255,.62)'; const dim = 'rgba(255,255,255,.6)';
const chip = (on: boolean, c = RED) => ({ paddingVertical: 10, paddingHorizontal: 13, borderRadius: 999, alignItems: 'center' as const, backgroundColor: on ? c + '33' : 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: on ? c : 'rgba(255,255,255,.12)' });
const Sec = ({ children }: { children?: React.ReactNode }) => <View style={{ marginTop: 14, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,.1)', backgroundColor: 'rgba(255,255,255,.04)' }}>{children}</View>;
const L2 = ({ t }: { t: string }) => <Text style={{ color: RED, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 10 }}>{t}</Text>;
const Err = ({ t }: { t: string }) => <Text style={{ color: '#ff9aa9', fontSize: 12, marginTop: 5 }}>{t}</Text>;
const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const initials = (n: string) => { const w = n.replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + (w.length > 1 ? w[1][0] : '')).toUpperCase(); };
const PAL: [string, string][] = [['#2a5d8a', '#0b1a2b'], ['#8a2a45', '#240a14'], ['#2d7a5e', '#0a1f18'], ['#9a5a1c', '#24130a'], ['#5e3a9a', '#140c26'], ['#1d6a80', '#082028']];
const palOf = (t: string): [string, string] => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return PAL[h % PAL.length]; };
const BigBtn = ({ t, onPress, a11y, outline }: { t: string; onPress: () => void; a11y?: string; outline?: string }) => (
  <Pressable buzz onPress={onPress} accessibilityLabel={a11y || t} style={{ marginTop: 12 }}>
    {outline ? <View style={{ height: 50, borderRadius: 16, borderWidth: 1, borderColor: outline, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: outline, fontSize: 15, fontWeight: '800' }}>{t}</Text></View>
      : <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{t}</Text></LinearGradient>}
  </Pressable>
);
// The add / edit page, in the same near-black look.
function Frame({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: BG }}>
        <KbScroll contentContainerStyle={{ padding: 20, paddingTop: topPad(52), paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={onClose} accessibilityLabel="Close"><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 22, marginTop: -2 }}>‹</Text></View></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{title}</Text><Text style={{ color: dim, fontSize: 12 }}>{sub}</Text></View>
          </View>
          {children}
        </KbScroll>
      </View>
    </Modal>
  );
}

// A poster: your own picture if you added one, otherwise a deep colour card with the first letters of the title.
function Poster({ x, w = 58, big }: { x: Pick<WItem, 'title' | 'photo' | 'kind' | 'tmdb'>; w?: number; big?: boolean }) {
  const src = posterOf(x); const [bad, setBad] = useState(false); useEffect(() => { setBad(false); }, [src]);
  const h = Math.round(w * 1.5); const pal = palOf(x.title);
  return (
    <View style={{ width: w, height: h, borderRadius: big ? 14 : 10, overflow: 'hidden', backgroundColor: CARD }}>
      {src && !bad ? <Image source={{ uri: src }} onError={() => setBad(true)} style={{ width: w, height: h }} resizeMode="cover" /> : (
        <LinearGradient colors={pal} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: 'rgba(255,255,255,.92)', fontSize: w * 0.34, fontWeight: '800', letterSpacing: 1 }}>{initials(x.title)}</Text>
        </LinearGradient>
      )}
    </View>
  );
}

type Form = Omit<WItem, 'season' | 'episode' | 'eps'> & { season: string; episode: string; eps: string };
const toForm = (x: WItem): Form => ({ ...x, season: String(x.season), episode: String(x.episode), eps: x.eps ? String(x.eps) : '' });

function Sheet({ f, setF, onSave, onDelete, onClose }: { f: Form; setF: (x: Form) => void; onSave: (x: WItem) => void; onDelete?: () => void; onClose: () => void }) {
  const [tried, setTried] = useState(false); const [msg, setMsg] = useState('');
  const [tq, setTq] = useState(''); const [hits, setHits] = useState<TmdbHit[] | null>(null); const [tmsg, setTmsg] = useState(''); const [busy, setBusy] = useState(false);
  const fr = useRef(f); fr.current = f;
  const set = (p: Partial<Form>) => setF({ ...f, ...p });
  useEffect(() => {
    const t = tq.trim(); if (t.length < 2) { setHits(null); setTmsg(''); setBusy(false); return; }
    let alive = true; setBusy(true); setTmsg('');
    const h = setTimeout(() => { searchTmdb(t).then((r) => { if (!alive) return; setBusy(false); if (r.ok) { setHits(r.results); setTmsg(r.results.length ? '' : 'Nothing found. Try another spelling, or type it yourself below.'); } else { setHits(null); setTmsg(r.msg); } }); }, 650);
    return () => { alive = false; clearTimeout(h); };
  }, [tq]);
  const choose = (h: TmdbHit) => {
    setF({ ...f, kind: h.kind, title: h.title, year: h.year, tmdb: { id: h.id, path: h.path }, sEps: [], eps: '' }); setTq(''); setHits(null); setTmsg('');
    infoOf(h.id, h.kind).then((inf) => { if (inf) setF({ ...fr.current, info: inf }); });
    if (h.kind === 'tv') seasonsOf(h.id).then((a) => { if (!a.length) return; const c = fr.current; const sn = wholeNum(c.season) || 1; setF({ ...c, sEps: a, eps: a[sn - 1] ? String(a[sn - 1]) : c.eps }); });
  };
  const tv = f.kind === 'tv';
  const se = wholeNum(f.season), ep = wholeNum(f.episode); const et = f.eps.trim() ? wholeNum(f.eps) : 0;
  const yErr = yearError(f.year);
  const save = () => {
    setTried(true);
    if (!f.title.trim() || yErr || (tv && (se == null || se < 1 || ep == null || et == null || (et > 0 && (ep as number) > et)))) return;
    onSave({ ...f, title: f.title.trim(), note: f.note.trim(), season: tv ? (se as number) : 1, episode: tv ? (ep as number) : 0, eps: tv ? (et || 0) : 0, rating: f.rating, updated: ymd(), added: f.added || ymd(), status: f.status });
  };
  const sync = photoSyncOn();
  return (
    <Frame title={f.id ? 'Edit title' : 'Add title'} sub="A movie or a series you follow" onClose={onClose}>
      <Sec><L2 t="FIND IT ONLINE (OPTIONAL)" />
        <SearchField value={tq} onChangeText={setTq} placeholder="Search a movie or series" />
        {busy ? <Text style={{ color: dim, fontSize: 12.5, marginTop: 10 }}>Searching…</Text> : null}
        {tmsg ? <Text style={{ color: '#ffd593', fontSize: 12.5, marginTop: 10, lineHeight: 18 }}>{tmsg}</Text> : null}
        {hits && hits.length ? <View style={{ marginTop: 10, gap: 8 }}>{hits.map((h) => (
          <Pressable key={h.kind + h.id} onPress={() => choose(h)} accessibilityLabel={'Use ' + h.title}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.05)' }}>
              <View style={{ width: 42, height: 63, borderRadius: 8, overflow: 'hidden', backgroundColor: CARD }}>{h.path ? <Image source={{ uri: 'https://image.tmdb.org/t/p/w92' + h.path }} style={{ width: 42, height: 63 }} resizeMode="cover" /> : null}</View>
              <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{h.title}</Text><Text style={{ color: INK2, fontSize: 12, marginTop: 2 }}>{(h.kind === 'tv' ? 'Series' : 'Movie') + (h.year ? ' · ' + h.year : '')}</Text></View>
            </View>
          </Pressable>))}</View> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 10, lineHeight: 16 }}>Fills in the title, year, poster and episodes for you. Only your account can use this search. This product uses the TMDB API but is not endorsed or certified by TMDB.</Text>
      </Sec>
      <Sec><L2 t="TYPE" />
        <EqPills track="#1a1a24" tabs={['Series', 'Movie']} index={tv ? 0 : 1} onChange={(i) => set({ kind: i === 0 ? 'tv' : 'movie' })} colors={GP} fontSize={13.5} />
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
        <View style={{ marginTop: 10 }}><Text style={{ color: dim, fontSize: 12, marginBottom: 5 }}>Episodes in this season (optional)</Text><Inp value={f.eps} onChangeText={(x: string) => set({ eps: x })} keyboardType="number-pad" placeholder="e.g. 10" maxLength={4} /></View>
        {tried && et == null ? <Err t="Please enter a whole number of episodes, or leave it empty." /> : null}
        {tried && et != null && et > 0 && ep != null && ep > et ? <Err t="The last episode watched is more than the episodes in this season." /> : null}
        {tried && (se == null || se < 1) ? <Err t="Please enter a season number, 1 or more." /> : null}
        {tried && ep == null ? <Err t="Please enter a whole number for the episode. Use 0 if you have not started." /> : null}
      </Sec> : null}
      <Sec><L2 t="WHERE TO WATCH (OPTIONAL)" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PLATFORMS.map((p) => { const on = f.platform === p; return <Pressable key={p} onPress={() => { buzz(); set({ platform: on ? '' : p }); }} accessibilityLabel={p}><View style={chip(on, '#ff7a45')}><Text style={{ color: W, fontSize: 12.5, fontWeight: '700' }}>{p}</Text></View></Pressable>; })}
        </View>
      </Sec>
      <Sec><L2 t="MY RATING (OPTIONAL)" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => { const on = f.rating === n; return <Pressable key={n} onPress={() => { buzz(); set({ rating: on ? 0 : n }); }} accessibilityLabel={'Rate ' + n + ' out of 10'} style={{ width: '17.6%' }}><View style={{ ...chip(on, GOLD), paddingHorizontal: 0 }}><Text style={{ color: W, fontSize: 14, fontWeight: '800' }}>{n}</Text></View></Pressable>; })}
        </View>
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8 }}>Out of 10. Tap the same number again to clear it.</Text>
      </Sec>
      <Sec><L2 t="NOTE (OPTIONAL)" />
        <Inp value={f.note} onChangeText={(x: string) => set({ note: x })} placeholder="e.g. Great ending" maxLength={300} multiline />
      </Sec>
      <Sec><L2 t="POSTER (OPTIONAL)" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Poster x={f} w={62} big />
          <View style={{ flex: 1, gap: 8 }}>
            <Pressable onPress={async () => { try { const u = await takePhoto(false); if (u) set({ photo: u }); } catch (e) { setMsg('Could not open the photo. Please try again.'); } }} accessibilityLabel="Choose a poster"><View style={{ height: 40, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: 'rgba(255,255,255,.06)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 13.5, fontWeight: '700' }}>{f.photo ? 'Change poster' : 'Choose a poster'}</Text></View></Pressable>
            {f.photo ? <Pressable onPress={() => set({ photo: '' })} accessibilityLabel="Remove poster"><Text style={{ color: dim, fontSize: 12.5, textAlign: 'center' }}>Use letters instead</Text></Pressable> : null}
          </View>
        </View>
        {msg ? <Err t={msg} /> : null}
        <Text style={{ color: dim, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>{sync ? 'Your titles, episodes, ratings and notes are saved to your account. The poster is saved to your account too.' : 'Your titles stay on this phone. The poster stays on this phone only.'}</Text>
      </Sec>
      <BigBtn t="Save" onPress={save} a11y="Save title" />
      {onDelete ? <BigBtn t="Delete" outline="#ff8da1" onPress={onDelete} a11y="Delete title" /> : null}
    </Frame>
  );
}


// A poster in the grid: rating on the corner, status colour at the bottom, title underneath.
function GridItem({ x, w, onPress, onDone }: { x: WItem; w: number; onPress: () => void; onDone?: () => void }) {
  const s = statusOf(x.status); const h = Math.round(w * 1.5);
  return (
    <Pressable onPress={onPress} accessibilityLabel={'Open ' + x.title} style={({ pressed }) => ({ width: w, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View>
        <Poster x={x} w={w} />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.82)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.4, borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }} />
        <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: s.c }} /><Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '800' }}>{x.kind === 'tv' ? (x.episode > 0 ? 'S' + x.season + ' · E' + x.episode : s.n) : s.n}</Text></View>
        {onDone && x.kind === 'movie' && x.status !== 'done' ? <Pressable onPress={onDone} accessibilityLabel={'Mark ' + x.title + ' as watched'} hitSlop={6} style={{ position: 'absolute', left: 6, top: 6 }}><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>✓</Text></View></Pressable> : null}
        {x.rating ? <View style={{ position: 'absolute', right: 6, top: 6, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7, backgroundColor: 'rgba(0,0,0,.72)' }}><Text style={{ color: GOLD, fontSize: 11, fontWeight: '800' }}>{'★ ' + x.rating}</Text></View> : null}
      </View>
      <Text numberOfLines={2} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', marginTop: 7 }}>{x.title}</Text>
      <Text numberOfLines={1} style={{ color: INK2, fontSize: 11, marginTop: 1 }}>{(x.kind === 'tv' ? 'Series' : 'Movie') + (x.year ? ' · ' + x.year : '')}</Text>
    </Pressable>
  );
}

// The quick panel when you tap a poster: the things you do most (start, one more episode, mark watched) without opening the long form.
function QuickSheet({ x, loading, onClose, onStatus, onPlus, onNext, onFinish, onDone, onEdit }: { x: WItem; loading?: boolean; onClose: () => void; onStatus: (k: WStatus) => void; onPlus: () => void; onNext: () => void; onFinish: () => void; onDone: () => void; onEdit: () => void }) {
  const ins = useSafeAreaInsets(); const s = statusOf(x.status); const sd = seasonDone(x); const { height: wh } = useWindowDimensions(); const [more, setMore] = useState(false); const inf = x.info;
  // Opens and closes slowly: the dark backdrop fades in while the panel rises, and both reverse on the way out.
  const [ph, setPh] = useState(520); const ay = useRef(new Animated.Value(0)).current; const bd = useRef(new Animated.Value(0)).current; const gone = useRef(false);
  useEffect(() => { Animated.parallel([Animated.timing(bd, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true }), Animated.timing(ay, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true })]).start(); }, []);
  const leave = (fn: () => void) => { if (gone.current) return; gone.current = true; Animated.parallel([Animated.timing(bd, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(ay, { toValue: 0, duration: 460, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })]).start(() => fn()); };
  const Act = ({ t, onPress, primary, icon }: { t: string; onPress: () => void; primary?: boolean; icon?: React.ReactNode }) => (
    <Pressable buzz onPress={onPress} accessibilityLabel={t} style={{ marginTop: 10 }}>
      <View style={{ height: 50, borderRadius: 14, backgroundColor: primary ? '#fff' : 'rgba(255,255,255,.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {icon}<Text style={{ color: primary ? '#0b0b10' : '#fff', fontSize: 15, fontWeight: '800' }}>{t}</Text>
      </View>
    </Pressable>
  );
  const check = <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#0b0b10', alignItems: 'center', justifyContent: 'center' }}><Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
  const idle = x.status === 'want' || x.status === 'hold' || x.status === 'drop';
  const acts: React.ReactNode[] = [];
  if (x.kind === 'tv') {
    if (x.status === 'watching') {
      acts.push(sd ? <Act key="n" primary t={'Start season ' + (x.season + 1)} onPress={onNext} icon={<WPlay size={26} />} /> : <Act key="p" primary t={'Watched episode ' + (x.episode + 1)} onPress={onPlus} icon={<WPlay size={26} />} />);
      acts.push(<Act key="f" t="Finished" onPress={() => leave(onFinish)} />);
    } else if (idle) acts.push(<Act key="s" primary t="Start watching" onPress={() => leave(() => onStatus('watching'))} icon={<WPlay size={26} />} />);
  } else if (x.status !== 'done') {
    if (idle) acts.push(<Act key="s" primary t="Start watching" onPress={() => leave(() => onStatus('watching'))} icon={<WPlay size={26} />} />);
    acts.push(<Act key="d" primary={!idle} t="Mark as watched" onPress={() => leave(onDone)} icon={!idle ? check : undefined} />);
  }
  return (
    <Modal transparent animationType="none" onRequestClose={() => leave(onClose)} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable onPress={() => leave(onClose)} accessibilityLabel="Close" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Animated.View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.62)', opacity: bd }} /></Pressable>
        <Animated.View onLayout={(e) => setPh(e.nativeEvent.layout.height)} style={{ transform: [{ translateY: ay.interpolate({ inputRange: [0, 1], outputRange: [ph + 40, 0] }) }], backgroundColor: '#14141c', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,.12)', paddingHorizontal: 20, paddingTop: 10, paddingBottom: ins.bottom + 18 }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.22)', marginBottom: 14 }} />
          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: wh * 0.74 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Poster x={x} w={62} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={{ color: '#fff', fontSize: 20, fontWeight: '900', lineHeight: 24 }}>{x.title}</Text>
              <Text numberOfLines={1} style={{ color: INK2, fontSize: 12.5, marginTop: 3 }}>{(x.kind === 'tv' ? 'Series' : 'Movie') + (x.year ? ' · ' + x.year : '') + (x.platform ? ' · ' + x.platform : '')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.c }} /><Text numberOfLines={1} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', flexShrink: 1 }}>{s.n + (x.kind === 'tv' && x.episode > 0 ? ' · Season ' + x.season + ' · Episode ' + x.episode + (x.eps ? ' of ' + x.eps : '') : '')}</Text></View>
            </View>
          </View>
          {inf && (inf.g.length || inf.o || inf.rt || inf.v) ? (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {inf.g.slice(0, 3).map((g) => <View key={g} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}><Text style={{ color: '#fff', fontSize: 11.5, fontWeight: '700' }}>{g}</Text></View>)}
                {inf.rt ? <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)' }}><Text style={{ color: INK2, fontSize: 11.5, fontWeight: '700' }}>{inf.rt}</Text></View> : null}
                {inf.v ? <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: GOLD + '26' }}><Text style={{ color: GOLD, fontSize: 11.5, fontWeight: '800' }}>{'★ ' + inf.v.toFixed(1)}</Text></View> : null}
              </View>
              {inf.o ? <Text numberOfLines={more ? undefined : 3} style={{ color: 'rgba(255,255,255,.78)', fontSize: 13.5, lineHeight: 20, marginTop: 10 }}>{inf.o}</Text> : null}
              {more && inf.tg ? <Text style={{ color: INK2, fontSize: 12.5, fontStyle: 'italic', marginTop: 8 }}>{'“' + inf.tg + '”'}</Text> : null}
              {more && inf.d.length ? <View style={{ marginTop: 10 }}><Text style={{ color: RED, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>{x.kind === 'tv' ? 'CREATED BY' : 'DIRECTOR'}</Text><Text style={{ color: '#fff', fontSize: 13.5, marginTop: 3 }}>{inf.d.join(', ')}</Text></View> : null}
              {more && inf.c.length ? <View style={{ marginTop: 10 }}><Text style={{ color: RED, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2 }}>CAST</Text><Text style={{ color: '#fff', fontSize: 13.5, lineHeight: 19, marginTop: 3 }}>{inf.c.join(', ')}</Text></View> : null}
              {inf.o.length > 130 || inf.c.length || inf.d.length ? <Pressable buzz onPress={() => setMore(!more)} accessibilityLabel={more ? 'Show less' : 'Show more'} style={{ alignSelf: 'flex-start', marginTop: 8 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ color: RED, fontSize: 12.5, fontWeight: '800' }}>{more ? 'Show less' : 'Story, cast and more'}</Text><Chevron open={more} size={18} color={RED} /></View></Pressable> : null}
            </View>
          ) : loading ? <Text style={{ color: INK2, fontSize: 12, marginTop: 14 }}>Loading the story and cast…</Text> : null}
          {acts}
          <Text style={{ color: RED, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 18, marginBottom: 8 }}>MOVE TO</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {W_STATUS.map((o) => <Pressable buzz key={o.k} onPress={() => leave(() => onStatus(o.k))} accessibilityLabel={'Move to ' + o.n}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: o.k === x.status ? o.c + '33' : 'rgba(255,255,255,.06)', borderWidth: 1, borderColor: o.k === x.status ? o.c : 'rgba(255,255,255,.12)' }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: o.c }} /><Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>{o.n}</Text></View></Pressable>)}
          </View>
          <Pressable onPress={() => leave(onEdit)} accessibilityLabel="Edit details" style={{ marginTop: 16 }}><View style={{ height: 46, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>Edit details</Text></View></Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// The big top card: the series you watched most recently, with one tap for the next episode.
function Hero({ x, top, onOpen, onPlus, onNext, onFinish }: { x: WItem; top: number; onOpen: () => void; onPlus: () => void; onNext: () => void; onFinish: () => void }) {
  const sd = seasonDone(x);
  const pal = palOf(x.title);
  return (
    <View style={{ height: 400 + top, marginHorizontal: -20, marginTop: -top - 4 }}>
      {posterOf(x) ? <Image source={{ uri: posterOf(x) }} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /> : <LinearGradient colors={[pal[0], pal[1]]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />}
      {!posterOf(x) ? <Text style={{ position: 'absolute', right: -10, top: top + 40, color: 'rgba(255,255,255,.1)', fontSize: 190, fontWeight: '900' }}>{initials(x.title)}</Text> : null}
      <LinearGradient colors={['rgba(7,7,11,.55)', 'rgba(7,7,11,0)']} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: top + 90 }} />
      <LinearGradient colors={['rgba(7,7,11,0)', 'rgba(7,7,11,.85)', BG]} locations={[0, 0.62, 1]} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 270 }} />
      <Pressable onPress={onOpen} accessibilityLabel={'Open ' + x.title} style={{ position: 'absolute', left: 20, right: 20, bottom: 14 }}>
        <Text style={{ color: RED, fontSize: 11, fontWeight: '800', letterSpacing: 1.6 }}>CONTINUE WATCHING</Text>
        <Text numberOfLines={2} style={{ color: '#fff', fontSize: 32, fontWeight: '900', marginTop: 4, lineHeight: 36 }}>{x.title}</Text>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.8)', fontSize: 13.5, marginTop: 5 }}>{'Season ' + x.season + ' · Episode ' + x.episode + (x.eps ? ' of ' + x.eps : '') + (x.platform ? ' · ' + x.platform : '') + (x.rating ? ' · ★ ' + x.rating : '')}</Text>
        {x.eps ? <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.2)', marginTop: 12, overflow: 'hidden' }}><View style={{ width: Math.min(100, Math.round((x.episode / x.eps) * 100)) + '%', height: 4, borderRadius: 2, backgroundColor: RED }} /></View> : null}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          {sd ? <>
            <Pressable onPress={onNext} accessibilityLabel={'Start season ' + (x.season + 1)} style={{ flex: 1 }}><View style={{ height: 48, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}><WPlay size={26} /><Text style={{ color: '#0b0b10', fontSize: 15, fontWeight: '800' }}>{'Start season ' + (x.season + 1)}</Text></View></Pressable>
            <Pressable onPress={onFinish} accessibilityLabel="Mark as completed"><View style={{ height: 48, paddingHorizontal: 18, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>Finished</Text></View></Pressable>
          </> : <>
            <Pressable onPress={onPlus} accessibilityLabel={'Watched episode ' + (x.episode + 1) + ' of ' + x.title} style={{ flex: 1 }}><View style={{ height: 48, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }}><WPlay size={26} /><Text style={{ color: '#0b0b10', fontSize: 15, fontWeight: '800' }}>{'Watched episode ' + (x.episode + 1)}</Text></View></Pressable>
            <Pressable onPress={onOpen} accessibilityLabel="Details"><View style={{ height: 48, paddingHorizontal: 20, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>Details</Text></View></Pressable>
          </>}
        </View>
      </Pressable>
    </View>
  );
}

export default function Screen() {
  const router = useRouter(); const ins = useSafeAreaInsets();
  const [st, setSt] = useStored<WStore>('ml_watch', W_EMPTY);
  const items = (st && st.items) || []; const hist = (st && st.history) || [];
  const [q, setQ] = useState(''); const [pickOpen, setPickOpen] = useState(false); const [page, setPage] = useState(0); const [tab, setTab] = useState(0); const [f, setF] = useState<Form | null>(null); const [qid, setQid] = useState(0);
  const mine = photoSyncOn(); const { width: sw } = useWindowDimensions(); const gw = Math.floor((sw - 40 - 24) / 3);
  const count = (k: WStatus) => items.filter((x) => x.status === k).length;
  const list = useMemo(() => {
    const pick = tab === 3 ? ['watching', 'want', 'done', 'hold', 'drop'] : tab === 0 ? ['want'] : tab === 1 ? ['done'] : ['hold', 'drop'];
    const qq = q.trim().toLowerCase();
    return items.filter((x) => (qq ? x.title.toLowerCase().includes(qq) : pick.includes(x.status))).sort((a, b) => (a.updated < b.updated ? 1 : a.updated > b.updated ? -1 : b.id - a.id));
  }, [st, tab, q]);
  const cw = items.filter((x) => x.kind === 'tv' && x.status === 'watching').sort((a, b) => (a.updated < b.updated ? 1 : -1));
  const save = (x: WItem) => {
    const id = x.id || st.next; const logs = logsFor(items.find((y) => y.id === x.id), { ...x, id }, id, ymd());
    if (x.id) setSt({ ...st, items: items.map((y) => (y.id === x.id ? x : y)), history: [...hist, ...logs] }); else setSt({ ...st, items: [...items, { ...x, id }], next: st.next + 1, history: [...hist, ...logs] });
    setF(null);
  };
  const del = () => { if (!f || !f.id) return; confirmDelete(f.title || 'this title', () => { setSt({ ...st, items: items.filter((x) => x.id !== f.id) }); setF(null); }, { title: 'Delete this title?', message: 'It will be removed from your Watchlist. This cannot be undone.' }); };
  // Takes one line out of the history. For a series it also steps the episode back, so the count stays honest.
  const removeLog = (l: WLog) => {
    const it = items.find((y) => y.id === l.itemId); const back = l.kind === 'tv' && l.n > 0 && !!it && it.episode >= l.n && /^S(\d+)/.test(l.label) && it.season === Number((/^S(\d+)/.exec(l.label) || [])[1]);
    confirmDelete(l.title + ' · ' + l.label, () => setSt({ ...st, history: hist.filter((h) => h.id !== l.id), items: back && it ? items.map((y) => (y.id === it.id ? { ...y, episode: y.episode - l.n } : y)) : items }), { title: 'Remove from history?', message: back ? 'This line is removed and ' + it!.title + ' goes back ' + l.n + (l.n === 1 ? ' episode' : ' episodes') + '. This cannot be undone.' : 'This line is removed from your history. This cannot be undone.', yes: 'Remove' });
  };
  const nextSeason = (x: WItem) => { buzz(); setSt({ ...st, items: items.map((y) => (y.id === x.id ? { ...y, season: y.season + 1, episode: 0, eps: (y.sEps && y.sEps[y.season]) || 0, updated: ymd() } : y)) }); };
  const finish = (x: WItem) => { buzz(); const u = { ...x, status: 'done' as WStatus, updated: ymd() }; setSt({ ...st, items: items.map((y) => (y.id === x.id ? u : y)), history: [...hist, ...logsFor(x, u, x.id, ymd())] }); };
  const watchedMovie = (x: WItem) => { buzz(); const u = { ...x, status: 'done' as WStatus, updated: ymd() }; setSt({ ...st, items: items.map((y) => (y.id === x.id ? u : y)), history: [...hist, ...logsFor(x, u, x.id, ymd())] }); };
  const plus = (x: WItem) => { if (seasonDone(x)) return; buzz(); setSt({ ...st, items: items.map((y) => (y.id === x.id ? { ...y, episode: y.episode + 1, updated: ymd() } : y)), history: [...hist, logPlus(x, ymd())] }); };
  const setStatus = (x: WItem, k: WStatus) => { buzz(); const u = { ...x, status: k, updated: ymd() }; setSt({ ...st, items: items.map((y) => (y.id === x.id ? u : y)), history: [...hist, ...logsFor(x, u, x.id, ymd())] }); };
  const qx = qid ? items.find((y) => y.id === qid) : undefined;
  // A title picked from the search earlier has no story yet: fetch it once when you open its panel, then keep it.
  const stRef = useRef(st); stRef.current = st; const tried = useRef<Record<number, boolean>>({}); const [ldInfo, setLdInfo] = useState(0);
  useEffect(() => {
    if (!qx || !qx.tmdb || qx.info || tried.current[qx.id]) return; tried.current[qx.id] = true; setLdInfo(qx.id);
    infoOf(qx.tmdb.id, qx.kind).then((inf) => { setLdInfo(0); if (inf) { const c = stRef.current; setSt({ ...c, items: c.items.map((y) => (y.id === qx.id ? { ...y, info: inf } : y)) }); } });
  }, [qid]);
  if (!mine) return <View style={{ flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', padding: 30 }}><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>Not available</Text><Pressable onPress={() => router.back()} accessibilityLabel="Go back"><Text style={{ color: RED, marginTop: 12, fontSize: 14 }}>Go back</Text></Pressable></View>;
  const empty = ['Nothing waiting. Add something you want to watch.', 'Nothing finished yet.', 'Nothing on hold or dropped.', 'Nothing here yet.'][tab];
  const hero = cw[0]; const rest = cw.slice(1);
  const top = ins.top + 8;
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 110 }}>
        {hero ? <Hero x={hero} top={top} onOpen={() => setF(toForm(hero))} onPlus={() => plus(hero)} onNext={() => nextSeason(hero)} onFinish={() => finish(hero)} /> : <View style={{ height: top + 70 }} />}
        {!hero ? <View style={{ marginTop: 0 }}><Text style={{ color: '#fff', fontSize: 34, fontWeight: '900' }}>Watchlist</Text><Text style={{ color: INK2, fontSize: 13.5, marginTop: 3 }}>Movies and series, in one place</Text></View> : null}
        <View style={{ marginTop: 18 }}><EqPills track="#1a1a24" tabs={['Library', 'History', 'Stats']} index={page} onChange={setPage} colors={GP} fontSize={13.5} /></View>
        {page === 1 ? <HistoryView logs={hist} today={ymd()} onRemove={removeLog} /> : page === 2 ? <StatsView s={statsOf(items, hist, ymd())} /> : <View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          {[['Watching', count('watching')], ['Want to watch', count('want')], ['Completed', count('done')]].map((a) => <View key={String(a[0])} style={{ flex: 1, paddingVertical: 12, borderRadius: 14, backgroundColor: CARD, alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{a[1]}</Text><Text numberOfLines={1} style={{ color: INK2, fontSize: 11, marginTop: 2 }}>{a[0]}</Text></View>)}
        </View>
        {rest.length ? <><Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 24, marginBottom: 12 }}>Also watching</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {rest.map((x) => <View key={x.id} style={{ width: 118 }}><GridItem x={x} w={118} onPress={() => setQid(x.id)} /><Pressable onPress={() => (seasonDone(x) ? nextSeason(x) : plus(x))} accessibilityLabel={seasonDone(x) ? 'Start season ' + (x.season + 1) + ' of ' + x.title : 'Watched one more episode of ' + x.title} style={{ marginTop: 8 }}><View style={{ height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,.1)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{seasonDone(x) ? 'Season ' + (x.season + 1) : '+1 episode'}</Text></View></Pressable></View>)}
          </ScrollView></> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 12 }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>My library</Text>
          <Pressable onPress={() => setPickOpen(true)} accessibilityLabel="Pick something to watch"><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,61,87,.16)', borderWidth: 1, borderColor: 'rgba(255,61,87,.55)' }}><Text style={{ color: RED, fontSize: 14, fontWeight: '900' }}>?</Text><Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>What to watch?</Text></View></Pressable>
        </View>
        <SearchField value={q} onChangeText={setQ} placeholder="Search your titles" />
        <View style={{ marginTop: 12 }}><EqPills track="#1a1a24" tabs={['Want', 'Done', 'Other', 'All']} index={tab} onChange={setTab} colors={GP} fontSize={13} /></View>
        {q.trim() ? <Text style={{ color: INK2, fontSize: 12, marginTop: 8, marginLeft: 4 }}>{'Searching all your titles. ' + list.length + (list.length === 1 ? ' match.' : ' matches.')}</Text> : null}
        {list.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 }}>{list.map((x) => <GridItem key={x.id} x={x} w={gw} onPress={() => setQid(x.id)} onDone={() => watchedMovie(x)} />)}</View> : null}
        {!list.length ? <View style={{ marginTop: 16, padding: 24, borderRadius: 18, backgroundColor: CARD, alignItems: 'center' }}><WIcon kind="movie" size={54} /><Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 8 }}>{items.length ? 'Nothing here' : 'No titles yet'}</Text><Text style={{ color: INK2, fontSize: 12.5, textAlign: 'center', lineHeight: 18, marginTop: 4 }}>{q.trim() ? 'No title matches "' + q.trim() + '".' : items.length ? empty : 'Tap Add title to start your list.'}</Text></View> : null}
          {items.some((x) => x.tmdb) ? <Text style={{ color: 'rgba(255,255,255,.4)', fontSize: 10.5, textAlign: 'center', lineHeight: 15, marginTop: 24 }}>This product uses the TMDB API but is not endorsed or certified by TMDB.</Text> : null}
        </View>}
      </ScrollView>
      <Pressable onPress={() => router.back()} accessibilityLabel="Go back" style={{ position: 'absolute', left: 16, top: ins.top + 8, zIndex: 10, elevation: 10 }}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(40,40,52,.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 26, fontWeight: '700', marginTop: -3 }}>‹</Text></View></Pressable>
      {hero ? <View pointerEvents="none" style={{ position: 'absolute', top: ins.top + 16, left: 0, right: 0, alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 15, fontWeight: '800' }}>Watchlist</Text></View> : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 18, bottom: 22 }}>
        <Pressable onPress={() => setF(toForm({ ...blankItem(), status: tab === 1 ? 'done' : 'want' }))} accessibilityLabel="Add title"><LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 52, paddingHorizontal: 24, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>+ Add title</Text></LinearGradient></Pressable>
      </View>
      {pickOpen ? <WatchPicker items={items} poster={(x, w) => <Poster x={x} w={w} big />} onClose={() => setPickOpen(false)} onStart={(x) => { setSt({ ...st, items: items.map((y) => (y.id === x.id ? { ...y, status: 'watching', updated: ymd() } : y)) }); setPickOpen(false); }} /> : null}
      {qx ? <QuickSheet x={qx} loading={ldInfo === qx.id} onClose={() => setQid(0)} onStatus={(k) => { setStatus(qx, k); setQid(0); }} onPlus={() => plus(qx)} onNext={() => nextSeason(qx)} onFinish={() => { finish(qx); setQid(0); }} onDone={() => { watchedMovie(qx); setQid(0); }} onEdit={() => { setQid(0); setF(toForm(qx)); }} /> : null}
      {f ? <Sheet f={f} setF={setF} onSave={save} onDelete={f.id ? del : undefined} onClose={() => setF(null)} /> : null}
    </View>
  );
}
