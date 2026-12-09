import React, { useMemo, useRef, useState } from 'react';
import { View, ScrollView, Modal, TextInput, Animated, Easing, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, G } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { EqPills } from './TabSlide';
import { StillBg } from './RecordHubUi';
import { LEGAL_META, Sec } from '../lib/legal';
import { Cat, Glance, Icon } from '../lib/legalView';

// A reader for the Privacy Policy and Terms: a short summary on top, the full text split into topics you can open, and a search box.
// The full text is the same text as before (legal.ts), only laid out so it is easier to read. Nothing is removed.
const W = '#fff';
const ICO: Record<Icon, string> = {
  phone: 'M8.5 3h7A1.5 1.5 0 0 1 17 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5v-15A1.5 1.5 0 0 1 8.5 3zM11 18h2',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  spark: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
  ban: 'M6 6l12 12M18 6L6 18',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5.5M14 11v5.5',
  doc: 'M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5zM13.5 3.5V8H18M9.5 12h5M9.5 15.5h5',
  folder: 'M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-10z',
  chat: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z',
  family: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16.5 11a2.5 2.5 0 1 0 0-5M17 14.7c2 .4 3.5 2 3.5 4.8',
  lock: 'M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  tag: 'M3.5 12.2V5.5a1 1 0 0 1 1-1h6.7a1 1 0 0 1 .7.3l8 8a1 1 0 0 1 0 1.4l-6.7 6.7a1 1 0 0 1-1.4 0l-8-8a1 1 0 0 1-.3-.7zM8 8.5h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.8h.01',
  scale: 'M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0L5 7zM19 7l-2.5 6a3 3 0 0 0 5 0L19 7z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6',
};
function Ico({ k, size = 22, color = W }: { k: Icon; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICO[k]} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}
const Chev = ({ up }: { up?: boolean }) => <Svg width={16} height={16} viewBox="0 0 24 24"><Path d={up ? 'M6 15l6-6 6 6' : 'M9 6l6 6-6 6'} fill="none" stroke="rgba(255,255,255,.6)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const Badge = ({ c, k, size = 40 }: { c: [string, string]; k: Icon; size?: number }) => (
  <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.33, alignItems: 'center', justifyContent: 'center' }}>
    <Ico k={k} size={size * 0.5} />
  </LinearGradient>
);

// Fine geometric line art (a guilloche rosette), drawn once.
function rosette(R: number, r: number, d: number, rot: number) {
  let out = ''; const n = 160;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2 * r;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t + rot);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t + rot);
    out += (i ? 'L' : 'M') + (x * 0.9).toFixed(1) + ' ' + (y * 0.9).toFixed(1);
  }
  return out;
}
function Art() {
  const paths = useMemo(() => Array.from({ length: 14 }, (_, i) => rosette(10, 3, 5.5 + (i % 4) * 0.5, (i * Math.PI) / 7)), []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <Svg width={300} height={300} viewBox="-100 -100 200 200" style={{ position: 'absolute', right: -120, top: -90 }}>
        <G fill="none" stroke="#9fd8ff" strokeOpacity={0.22} strokeWidth={0.5}>{paths.map((d, i) => <Path key={i} d={d} />)}</G>
      </Svg>
      <Svg width={260} height={260} viewBox="-100 -100 200 200" style={{ position: 'absolute', left: -120, bottom: 40 }}>
        <G fill="none" stroke="#f1d79a" strokeOpacity={0.2} strokeWidth={0.5}>{paths.map((d, i) => <Path key={i} d={d} />)}</G>
      </Svg>
    </View>
  );
}

const glass = { borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.16)', backgroundColor: 'rgba(255,255,255,.08)' } as const;

function FadeIn({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  React.useEffect(() => { Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }}>{children}</Animated.View>;
}

function Row({ s, open, onToggle }: { s: Sec; open: boolean; onToggle: () => void }) {
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.1)' }}>
      <Pressable onPress={onToggle} buzz style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 4 }}>
        <Text style={{ flex: 1, color: open ? '#8fe9e2' : W, fontSize: 14, fontWeight: '700', paddingRight: 10 }}>{s.h}</Text>
        <Chev up={open} />
      </Pressable>
      {open ? <FadeIn><Text style={{ color: 'rgba(255,255,255,.86)', fontSize: 13.5, lineHeight: 21, paddingHorizontal: 4, paddingBottom: 14 }}>{s.p}</Text></FadeIn> : null}
    </View>
  );
}

type Props = { title: string; titleMs: string; subEn: string; subMs: string; en: Sec[]; ms: Sec[]; glance: Glance[]; cats: Cat[]; onClose: () => void };

export function LegalReader({ title, titleMs, subEn, subMs, en, ms, glance, cats, onClose }: Props) {
  const [lang, setLang] = useState(0); const bm = lang === 1;
  const secs = bm ? ms : en;
  const [q, setQ] = useState('');
  const [openCat, setOpenCat] = useState('');
  const [openSec, setOpenSec] = useState<Record<number, boolean>>({});
  const [full, setFull] = useState(false);
  const sc = useRef<any>(null); const ys = useRef<Record<string, number>>({});
  // Any section that is in no group is still shown, under "More".
  const groups = useMemo(() => {
    const used = new Set<number>(); cats.forEach((c) => c.ids.forEach((i) => used.add(i)));
    const rest = secs.map((_, i) => i).filter((i) => !used.has(i));
    return rest.length ? [...cats, { k: 'more', icon: 'info' as Icon, c: ['#8fa8c0', '#5f7a96'] as [string, string], en: 'More', ms: 'Lain-lain', subEn: '', subMs: '', ids: rest }] : cats;
  }, [cats, secs]);
  const catOf = (i: number) => groups.find((c) => c.ids.indexOf(i) >= 0)?.k || '';
  const toggle = (i: number) => setOpenSec((o) => ({ ...o, [i]: !o[i] }));
  const jump = (i: number) => {
    const k = catOf(i); setQ(''); setFull(false); setOpenCat(k); setOpenSec((o) => ({ ...o, [i]: true }));
    setTimeout(() => sc.current?.scrollTo({ y: Math.max(0, (ys.current[k] || 0) - 12), animated: true }), 60);
  };
  const needle = q.trim().toLowerCase();
  const hits = needle ? secs.map((s, i) => ({ s, i })).filter(({ s }) => s.h.toLowerCase().indexOf(needle) >= 0 || s.p.toLowerCase().indexOf(needle) >= 0) : [];
  const L = (a: string, b: string) => (bm ? b : a);
  const total = secs.length;

  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent={Platform.OS === 'android'}>
      <View style={{ flex: 1, backgroundColor: '#0b1430' }}>
        <StillBg />
        <Art />
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView ref={sc} contentContainerStyle={{ padding: 18, paddingBottom: 40 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
              <Pressable onPress={onClose} buzz style={{ ...glass, width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" fill="none" stroke={W} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Pressable>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: W, fontSize: 27, fontWeight: '800' }}>{bm ? titleMs : title}</Text>
                <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 13.5, marginTop: 1 }}>{bm ? subMs : subEn}</Text>
              </View>
            </View>

            <EqPills tabs={['English', 'Bahasa Melayu']} index={lang} onChange={(i) => { setLang(i); setOpenSec({}); setOpenCat(''); }} colors={['#8fa3ff', '#b794ff']} fontSize={13} />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
              <View style={{ paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(111,227,210,.55)', backgroundColor: 'rgba(111,227,210,.1)', marginRight: 8, marginBottom: 8 }}>
                <Text style={{ color: '#9ff0e2', fontSize: 12.5, fontWeight: '700' }}>{L('Policy version ', 'Versi dasar ')}{LEGAL_META.version}</Text>
              </View>
              <View style={{ paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,196,107,.55)', backgroundColor: 'rgba(255,196,107,.1)', marginRight: 8, marginBottom: 8 }}>
                <Text style={{ color: '#ffd593', fontSize: 12.5, fontWeight: '700' }}>{L('Updated ', 'Dikemas kini ')}{bm ? LEGAL_META.updatedMs : LEGAL_META.updated}</Text>
              </View>
              <View style={{ paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,.28)', backgroundColor: 'rgba(255,255,255,.06)', marginBottom: 8 }}>
                <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, fontWeight: '700' }}>{L('Applies to My Life ', 'Terpakai untuk My Life ')}{LEGAL_META.app}</Text>
              </View>
            </View>

            <View style={{ ...glass, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginTop: 6, borderColor: needle ? 'rgba(143,233,226,.6)' : 'rgba(255,255,255,.2)' }}>
              <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" fill="none" stroke="rgba(255,255,255,.65)" strokeWidth={2} strokeLinecap="round" /></Svg>
              <TextInput value={q} onChangeText={setQ} placeholder={bm ? 'Cari dalam dokumen' : 'Search the policy'} placeholderTextColor="rgba(255,255,255,.5)" style={{ flex: 1, color: W, fontSize: 15, paddingVertical: 13, paddingHorizontal: 10, outlineStyle: 'none' } as any} />
              {q ? <Pressable onPress={() => setQ('')} buzz><Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 18, paddingHorizontal: 6 }}>×</Text></Pressable> : null}
            </View>

            {needle ? (
              <View style={{ marginTop: 18 }}>
                <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800', letterSpacing: 1, marginBottom: 8 }}>{hits.length ? (bm ? hits.length + ' HASIL' : hits.length + (hits.length === 1 ? ' RESULT' : ' RESULTS')) : (bm ? 'TIADA HASIL' : 'NO RESULTS')}</Text>
                {hits.length ? <View style={{ ...glass, paddingHorizontal: 14 }}>{hits.map(({ s, i }, n) => <View key={i} style={n === 0 ? { marginTop: -1 } : undefined}><Row s={s} open={!!openSec[i]} onToggle={() => toggle(i)} /></View>)}</View> : <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13.5 }}>{L('Try another word, such as "delete", "AI" or "health".', 'Cuba perkataan lain, seperti "padam", "AI" atau "kesihatan".')}</Text>}
              </View>
            ) : full ? (
              <View style={{ marginTop: 18 }}>
                <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800', letterSpacing: 1, marginBottom: 10 }}>{L('FULL DOCUMENT', 'DOKUMEN PENUH')}</Text>
                {secs.map((s, i) => (
                  <View key={i} style={{ ...glass, padding: 16, marginBottom: 10 }}>
                    <Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>{(i + 1) + '. ' + s.h}</Text>
                    <Text style={{ color: W, fontSize: 13.5, lineHeight: 21, marginTop: 4 }}>{s.p}</Text>
                  </View>
                ))}
                <Pressable onPress={() => setFull(false)} buzz style={{ alignSelf: 'center', marginTop: 6 }}><Text style={{ color: '#9ff0e2', fontSize: 14, fontWeight: '700' }}>{L('Back to topics', 'Kembali ke topik')}</Text></Pressable>
              </View>
            ) : (
              <>
                <View style={{ ...glass, borderColor: 'rgba(167,139,250,.45)', backgroundColor: 'rgba(110,90,200,.22)', padding: 18, marginTop: 18 }}>
                  <Text style={{ color: '#9ff0e2', fontSize: 12.5, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 }}>{L('AT A GLANCE', 'RINGKASAN')}</Text>
                  {glance.map((g, i) => (
                    <Pressable key={i} onPress={() => jump(g.to)} buzz style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.1)' }}>
                      <Badge c={g.c} k={g.icon} />
                      <Text style={{ flex: 1, color: W, fontSize: 15, lineHeight: 21, marginHorizontal: 14 }}>{bm ? g.ms : g.en}</Text>
                      <Chev />
                    </Pressable>
                  ))}
                </View>

                <Text style={{ color: '#8fe9e2', fontSize: 12.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 24, marginBottom: 10 }}>{L('BROWSE BY TOPIC', 'LAYARI IKUT TOPIK')}</Text>
                {groups.map((c) => {
                  const on = openCat === c.k;
                  return (
                    <View key={c.k} onLayout={(e) => { ys.current[c.k] = e.nativeEvent.layout.y; }} style={{ ...glass, marginBottom: 10, paddingHorizontal: 14, borderColor: on ? c.c[0] + '99' : 'rgba(255,255,255,.16)' }}>
                      <Pressable onPress={() => setOpenCat(on ? '' : c.k)} buzz style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
                        <Badge c={c.c} k={c.icon} size={46} />
                        <View style={{ flex: 1, marginHorizontal: 14 }}>
                          <Text style={{ color: W, fontSize: 17, fontWeight: '800' }}>{bm ? c.ms : c.en}</Text>
                          {(bm ? c.subMs : c.subEn) ? <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 13, marginTop: 1 }}>{bm ? c.subMs : c.subEn}</Text> : null}
                        </View>
                        <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 14, marginRight: 8 }}>{c.ids.length}</Text>
                        <Chev up={on} />
                      </Pressable>
                      {on ? <FadeIn><View>{c.ids.map((i) => secs[i] ? <Row key={i} s={secs[i]} open={!!openSec[i]} onToggle={() => toggle(i)} /> : null)}</View></FadeIn> : null}
                    </View>
                  );
                })}

                <Pressable onPress={() => setFull(true)} buzz style={{ marginTop: 6 }}>
                  <LinearGradient colors={['#34d3a0', '#22b8d8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 14, borderRadius: 16, alignItems: 'center' }}>
                    <Text style={{ color: '#04201c', fontSize: 15, fontWeight: '800' }}>{L('Read the full document', 'Baca dokumen penuh')}</Text>
                  </LinearGradient>
                </Pressable>
                <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 12, textAlign: 'center', marginTop: 10 }}>{L(total + ' sections. The full document is the official text.', total + ' bahagian. Dokumen penuh ialah teks rasmi.')}</Text>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
