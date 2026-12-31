import { BackIcon } from '../components/BackIcon';
import { SlidePills } from '../components/TabSlide';
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, AccessibilityInfo, Animated, Easing, useWindowDimensions } from 'react-native';
import { Pressable } from '../components/Press';
import { Text } from '../components/Txt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as Haptics from '../lib/haptics';
import { Glass } from '../components/Glass';
import { Blob } from '../components/Bg';
import { W } from '../components/Ui';
import { Hologram } from '../components/Hologram';
import { HologramSpin } from '../components/HologramSpin';
import { HeartLog } from '../components/HeartLog';
import { usePro } from '../lib/pro';
import { HologramUnlock } from '../components/ThemedUnlock';
class Guard extends React.Component<{ onFail: () => void; children: React.ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.bad ? null : this.props.children; }
}
import { useStored } from '../lib/store';
import { TOP } from '../lib/layout';
import { HData, HEMPTY, dateOf, WD, MON, cupsGoal } from '../lib/habit';
import { REGIONS, Region, Row, rowsFor, glowOf, hasRecords, FMETRICS, guess, weightGuess } from '../lib/twin';
import { Platform } from 'react-native';
import { mark, readMark, stoppedAt } from '../lib/tmTrace';

const T = '#5ee7df'; const DIM = 'rgba(255,255,255,.7)';
const buzz = () => { if (Platform.OS === 'web') return; try { Haptics.selectionAsync(); } catch (e) {} };
const dl = (off: number) => { const d = dateOf(off); return off === 0 ? 'Today' : off === -1 ? 'Yesterday' : WD[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()]; };
const Chip = ({ on, t, onPress, c }: { on: boolean; t: string; onPress: () => void; c?: string }) => (
  <Pressable onPress={onPress} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? (c || T) : 'rgba(255,255,255,.12)' }}><Text style={{ color: on ? '#06222a' : W, fontSize: 12.5, fontWeight: '800' }}>{t}</Text></Pressable>
);


// Compact on/off pill that shares the row with the Past/Future capsule and stretches to the same height. No icon and no glow: when on it has a fine two-colour gradient ring around a soft tinted fill, when off it is plain glass. The text sits in the exact centre, across and up-down.
const Tg = ({ on, t, onPress, g, tint, ink }: { on: boolean; t: string; onPress: () => void; g: [string, string]; tint: string; ink: string }) => (
  <Pressable onPress={onPress} accessibilityLabel={t} style={{ flex: 1, borderRadius: 999, overflow: 'hidden', borderWidth: on ? 0 : 1, borderColor: 'rgba(255,255,255,.2)', backgroundColor: on ? 'transparent' : 'rgba(255,255,255,.07)' }}>
    {on ? <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 1.6, borderRadius: 999 }}>
      <View style={{ flex: 1, borderRadius: 999, backgroundColor: tint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
        <Text numberOfLines={1} style={{ color: ink, fontSize: 12.5, lineHeight: 16, fontWeight: '800', textAlign: 'center', includeFontPadding: false, letterSpacing: 0.2 }}>{t}</Text>
      </View>
    </LinearGradient> : (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
        <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,.88)', fontSize: 12.5, lineHeight: 16, fontWeight: '800', textAlign: 'center', includeFontPadding: false, letterSpacing: 0.2 }}>{t}</Text>
      </View>
    )}
  </Pressable>
);

// Small readouts around the 3D body. Only real records; a missing record shows a dash.
const Hud = ({ rows, goal, cg }: { rows: Row[]; goal: number; cg: number }) => {
  const g = (l: string) => rows.find((r) => r.l === l);
  const Cell = ({ l, c, pct }: { l: string; c: string; pct?: number }) => {
    const r = g(l); return (
      <View pointerEvents="none" style={{ marginBottom: 7, minWidth: 74 }}>
        <Text style={{ color: 'rgba(143,233,226,.75)', fontSize: 9.5, fontWeight: '800', letterSpacing: 1 }}>{l.toUpperCase()}</Text>
        <Text style={{ color: r && r.v != null ? W : 'rgba(255,255,255,.35)', fontSize: 13, fontWeight: '800', marginTop: 1 }}>{r && r.v != null ? r.t : '-'}</Text>
        {pct != null ? <View style={{ height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,.12)', marginTop: 3, width: 62 }}><View style={{ height: 2, borderRadius: 1, width: Math.round(62 * Math.max(0, Math.min(1, pct))), backgroundColor: c }} /></View> : null}
      </View>
    );
  };
  const st = g('Steps'), wa = g('Water'), sl = g('Sleep');
  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginBottom: 2 }}>
      <View style={{ width: '33.3%' }}><Cell l="Steps" c="#5ee7df" pct={st && st.v != null ? st.v / goal : 0} /></View>
      <View style={{ width: '33.3%' }}><Cell l="Water" c="#7c9cff" pct={wa && wa.v != null ? wa.v / cg : 0} /></View>
      <View style={{ width: '33.3%' }}><Cell l="Sleep" c="#b794ff" pct={sl && sl.v != null ? sl.v / 7 : 0} /></View>
      <View style={{ width: '33.3%' }}><Cell l="Mood" c="#ff8fab" /></View>
      <View style={{ width: '33.3%' }}><Cell l="Weight" c="#ffc46b" /></View>
      <View style={{ width: '33.3%' }}><Cell l="BMI" c="#8fe9e2" /></View>
    </View>
  );
};

function TimeMachinePageInner() {
  const router = useRouter(); const { width } = useWindowDimensions();
  const [h, setH] = useStored<HData>('ml_habit', HEMPTY);
  const [mode, setMode] = useState<'past' | 'future'>('past');
  const [reg, setReg] = useState<Region>('body');
  const [a, setA] = useState(0); const [b, setB] = useState<number | null>(null); const [cmp, setCmp] = useState(false);
  const [use3d, setUse3d] = useStored<boolean>('ml_tm3d3', false); const [failed, setFailed] = useState(false);
  const [hz, setHz] = useState(7); const [reduce, setReduce] = useState(false);
  useEffect(() => { try { AccessibilityInfo.isReduceMotionEnabled().then(setReduce); } catch (e) {} }, []);
  // If the last visit stopped partway, the hologram picture stays off this time and says where it stopped.
  const [prev, setPrev] = useState<string | null | undefined>(undefined); const [note, setNote] = useState<string | null>(null);
  useEffect(() => { let on = true; readMark().then((m) => { if (!on) return; const x = stoppedAt(m); if (x && !x.startsWith('2d')) { setNote(x); setUse3d(false); setPrev(null); } else setPrev(x); }); return () => { on = false; }; }, []);
  useEffect(() => { if (prev !== null) return; mark('opened'); const t = setTimeout(() => mark('ok'), 3500); return () => { clearTimeout(t); mark('left'); }; }, [prev]);
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => { rise.setValue(0); Animated.timing(rise, { toValue: 1, duration: reduce ? 0 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [reg, mode, a, b, hz]);
  const hw = Math.min(360, width - 32);
  const R = REGIONS.find((x) => x.k === reg)!;
  const pick = (r: Region) => { buzz(); setReg(r); };
  const [pg, setPg] = useState(0);
  const tap = (o: number) => { buzz(); if (cmp && o !== a) setB(o); else { setA(o); if (cmp && b === o) setB(null); } };

  const Panel = () => {
    const rowsA = rowsFor(h, a, reg); const rowsB = cmp && b != null ? rowsFor(h, b, reg) : null;
    if (reg === 'heart') {
      const hr = rowsFor(h, a, 'heart');
      return (
        <View style={{ marginTop: 10 }}>
          {hasRecords(h, a) && hr[2].v != null ? hr.map((r, k) => (
            <View key={r.l} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: k ? 1 : 0, borderTopColor: 'rgba(255,255,255,.08)' }}>
              <Text style={{ flex: 1.3, color: DIM, fontSize: 12.5 }}>{r.l}</Text>
              <Text style={{ flex: 1, color: r.v == null ? 'rgba(255,255,255,.4)' : W, fontSize: 13.5, fontWeight: '800' }}>{r.t}</Text>
            </View>
          )) : <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18 }}>No heart readings on this day. Type your own pulse or blood pressure below. Nothing is measured or made up.</Text>}
          <View style={{ marginTop: 10 }}><HeartLog h={h} setH={setH} off={a} /></View>
        </View>
      );
    }
    return (
      <View style={{ marginTop: 10 }}>
        {rowsB ? <View style={{ flexDirection: 'row', marginBottom: 4 }}><View style={{ flex: 1.3 }} /><Text style={{ flex: 1, color: '#9fb0d0', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 }}>{dl(a).toUpperCase()}</Text><Text style={{ flex: 1, color: '#9fb0d0', fontSize: 10.5, fontWeight: '800', letterSpacing: 1 }}>{dl(b as number).toUpperCase()}</Text></View> : null}
        {rowsA.map((r, i) => {
          const o = rowsB ? rowsB[i] : null; const up = o && r.v != null && o.v != null ? (r.v > o.v ? '▲' : r.v < o.v ? '▼' : '=') : '';
          return (
            <View key={r.l} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.08)' }}>
              <Text style={{ flex: 1.3, color: DIM, fontSize: 12.5 }}>{r.l}</Text>
              <Text style={{ flex: 1, color: r.v == null ? 'rgba(255,255,255,.4)' : W, fontSize: 13.5, fontWeight: '800' }}>{r.t}{o ? ' ' + up : ''}</Text>
              {o ? <Text style={{ flex: 1, color: o.v == null ? 'rgba(255,255,255,.4)' : W, fontSize: 13.5, fontWeight: '800' }}>{o.t}</Text> : null}
            </View>
          );
        })}
        {!hasRecords(h, a) ? <Text style={{ color: DIM, fontSize: 12, marginTop: 8 }}>Nothing was recorded on this day.</Text> : null}
        {cmp && b == null ? <Text style={{ color: T, fontSize: 12, marginTop: 8 }}>Now tap a second day on the timeline to compare.</Text> : null}
      </View>
    );
  };

  const Future = () => {
    const ms = FMETRICS[reg];
    if (reg === 'heart') return <View style={{ marginTop: 12 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Nothing to estimate</Text><Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>My Life 1.0 does not guess pulse or blood pressure. A straight line through vital signs would not be honest or safe, so there is no estimate for this part. Ask a doctor or nurse about your readings.</Text></View>;
    const gs = ms.map((m) => ({ m, g: guess(h, m, hz) }));
    const wg = reg === 'body' ? weightGuess(h, hz) : null;
    const any = gs.some((x) => x.g) || !!wg;
    if (!any) return <View style={{ marginTop: 12 }}><Text style={{ color: W, fontSize: 15, fontWeight: '800' }}>Not enough records yet</Text><Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>An honest estimate needs about 3 weeks of your own records for this part. Keep logging and it will appear here.</Text></View>;
    const arrow = (l: string) => (l === 'Rising' ? '▲' : l === 'Falling' ? '▼' : '=');
    return (
      <View style={{ marginTop: 10 }}>
        {gs.map(({ m, g }, i) => (
          <View key={m.k} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,.08)' }}>
            <Text style={{ color: DIM, fontSize: 12.5 }}>{m.l}</Text>
            {g ? <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 3 }}>{m.fmt(g.now)} now → about {m.fmt(g.at)} in {hz} days {arrow(g.line)} <Text style={{ color: R.c, fontSize: 12 }}>{g.line}</Text></Text> : <Text style={{ color: 'rgba(255,255,255,.45)', fontSize: 12.5, marginTop: 3 }}>Not enough records yet</Text>}
          </View>
        ))}
        {wg ? (
          <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.08)' }}>
            <Text style={{ color: DIM, fontSize: 12.5 }}>Weight</Text>
            <Text style={{ color: W, fontSize: 14, fontWeight: '800', marginTop: 3 }}>{Math.round(wg.now * 10) / 10} kg now → about {Math.round(wg.at * 10) / 10} kg in {hz} days {arrow(wg.line)} <Text style={{ color: R.c, fontSize: 12 }}>{wg.line}</Text></Text>
          </View>
        ) : null}
        {hz >= 90 ? <Text style={{ color: DIM, fontSize: 12, lineHeight: 17, marginTop: 6 }}>90 days is a long way. Treat it as a rough direction only.</Text> : null}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#070b22' }}>
      <LinearGradient colors={['#070b22', '#0e1346', '#0b2347']} locations={[0, 0.55, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <Blob size={300} color="rgba(124,156,255,.35)" style={{ right: -110, top: 60 }} />
      <Blob size={320} color="rgba(94,231,223,.22)" style={{ left: -130, bottom: 120 }} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 16 + TOP }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Back"><Glass radius={16} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><BackIcon c={W} /></Glass></Pressable>
            <View style={{ flex: 1 }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 }}>Time Machine</Text><Text style={{ color: DIM, fontSize: 12, marginTop: 6 }}>Your body, then and ahead</Text></View>
          </View>
          <View style={{ marginTop: 18 }}>
            {mode === 'past' ? (
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'stretch' }}>
                <Pressable onPress={() => { buzz(); setPg(Math.min(9, pg + 1)); }} disabled={pg >= 9} accessibilityLabel="Earlier days" style={{ width: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,156,255,.28)', opacity: pg >= 9 ? 0.35 : 1 }}>
                  <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: -2 }}>‹</Text><Text style={{ color: W, fontSize: 9, fontWeight: '800' }}>More</Text>
                </Pressable>
                {[-5, -4, -3, -2, -1, 0].map((k) => {
                  const o = k - pg * 6; const d = dateOf(o); const isA = o === a; const isB = o === b; const rec = hasRecords(h, o);
                  return (
                    <Pressable key={o} onPress={() => tap(o)} accessibilityLabel={dl(o)} style={{ flex: 1, paddingVertical: 6, borderRadius: 14, alignItems: 'center', backgroundColor: isA ? T : isB ? '#ffc46b' : 'rgba(255,255,255,.09)', borderWidth: 1, borderColor: isA || isB ? 'transparent' : 'rgba(255,255,255,.1)' }}>
                      <Text style={{ color: isA || isB ? '#06222a' : DIM, fontSize: 10, fontWeight: '700' }}>{WD[d.getDay()]}</Text>
                      <Text style={{ color: isA || isB ? '#06222a' : W, fontSize: 15, fontWeight: '800', marginTop: 1 }}>{d.getDate()}</Text>
                      <Text style={{ color: isA || isB ? '#06222a' : 'rgba(255,255,255,.45)', fontSize: 9 }}>{MON[d.getMonth()]}</Text>
                      <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: rec ? (isA || isB ? '#06222a' : T) : 'transparent' }} />
                    </Pressable>
                  );
                })}
                {pg > 0 ? (
                  <Pressable onPress={() => { buzz(); setPg(pg - 1); }} accessibilityLabel="Later days" style={{ width: 30, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,156,255,.28)' }}>
                    <Text style={{ color: W, fontSize: 18, fontWeight: '800', marginTop: -2 }}>›</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[7, 30, 90].map((n) => <Pressable key={n} onPress={() => { buzz(); setHz(n); }} style={{ flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center', backgroundColor: hz === n ? '#b794ff' : 'rgba(255,255,255,.09)' }}><Text style={{ color: hz === n ? '#1a0b3a' : W, fontSize: 14, fontWeight: '800' }}>{n} days</Text><Text style={{ color: hz === n ? '#1a0b3a' : DIM, fontSize: 10.5, marginTop: 2 }}>ahead</Text></Pressable>)}
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8, marginTop: 14 }}>
            <SlidePills tabs={['Past', 'Future']} index={mode === 'past' ? 0 : 1} onChange={(i) => setMode(i === 0 ? 'past' : 'future')} colors={['#7c9cff', '#b794ff']} fontSize={12.5} padX={4} tabW={64} padY={8} style={{ flexShrink: 0, alignSelf: 'stretch' }} />
            <Tg on={use3d && !failed} t="3D view" g={['#7c9cff', '#b794ff']} tint="#232c58" ink="#c9d6ff" onPress={() => { buzz(); mark(use3d ? 'tapped 2D' : 'tapped 3D'); setTimeout(() => mark('ok'), 3000); setNote(null); setFailed(false); setUse3d(!use3d); }} />
            {mode === 'past' ? <Tg on={cmp} t="Compare" g={['#ffc46b', '#ff9ab0']} tint="#3b3048" ink="#ffe2b8" onPress={() => { buzz(); setCmp(!cmp); setB(null); }} /> : null}
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
          {(() => { const c = mode === 'past' ? T : '#c9b0ff'; const d = dateOf(a); const full = WD[d.getDay()] + ', ' + d.getDate() + ' ' + MON[d.getMonth()];
            const big = mode === 'past' ? (a === 0 ? 'TODAY' : a === -1 ? 'YESTERDAY' : full.toUpperCase()) : 'ESTIMATE · IN ' + hz + ' DAYS';
            const small = mode === 'past' && a >= -1 ? full : '';
            return (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: c, opacity: 0.3 }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: c + '88', backgroundColor: c + '22' }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }} />
                  <Text style={{ color: c, fontSize: 12.5, fontWeight: '800', letterSpacing: 1.4 }}>{big}</Text>
                  {small ? <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, fontWeight: '600' }}>{small}</Text> : null}
                </View>
                <View style={{ flex: 1, height: 1, backgroundColor: c, opacity: 0.3 }} />
              </View>
            ); })()}
          {prev === undefined ? <View style={{ height: 330 }} /> : prev ? (
            <View style={{ alignSelf: 'center', width: hw, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,213,147,.12)', marginTop: 10 }}>
              <Text style={{ color: '#ffd593', fontSize: 13, fontWeight: '800' }}>The hologram picture is off this time</Text>
              <Text style={{ color: DIM, fontSize: 12.5, lineHeight: 18, marginTop: 6 }}>{'The last visit stopped at: ' + prev + '. Everything else on this page still works.'}</Text>
              <Pressable onPress={() => { setPrev(null); }} style={{ alignSelf: 'flex-start', marginTop: 10, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.12)' }}><Text style={{ color: W, fontSize: 12.5, fontWeight: '800' }}>Try the hologram again</Text></Pressable>
            </View>
          ) : use3d && !failed
            ? (
              <View style={{ width: Math.min(360, width - 32), alignSelf: 'center' }}>
                {mode === 'past' ? <Hud rows={rowsFor(h, a, 'body')} goal={h.goal || 8000} cg={cupsGoal(h)} /> : null}
                <Guard onFail={() => setFailed(true)}><HologramSpin w={Math.min(360, width - 32)} onTap={() => pick('body')} glow={mode === 'past' ? glowOf(h, a) : 0.6} reduce={reduce} /></Guard>
              </View>
            )
            : <Guard onFail={() => setFailed(true)}><Hologram w={hw} sel={reg} onPick={pick} glow={mode === 'past' ? glowOf(h, a) : 0.6} reduce={reduce} /></Guard>}
          {prev === null && note ? <Text style={{ color: '#ffd593', fontSize: 11.5, lineHeight: 16, textAlign: 'center', marginTop: 6 }}>{'3D stopped last time at: ' + note + '. The flat hologram is shown. Tap 3D view to try again.'}</Text> : null}
          {prev === null && use3d && failed ? <Text style={{ color: '#ffd593', fontSize: 11.5, textAlign: 'center', marginTop: 4 }}>3D is not available on this phone, so the flat hologram is shown.</Text> : null}
          {prev === null && use3d && !failed ? <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, textAlign: 'center', marginBottom: 12 }}>Drag to turn. Pick a part with the buttons below.</Text> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingVertical: 6, paddingHorizontal: 20 }}>
            {REGIONS.map((r) => <Chip key={r.k} on={reg === r.k} t={r.l} onPress={() => pick(r.k)} c={r.c} />)}
          </ScrollView>
          <Animated.View style={{ opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
            <Glass radius={22} style={{ padding: 16, marginTop: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: R.c }} />
                <Text style={{ color: W, fontSize: 16, fontWeight: '800' }}>{R.l}</Text>
                <Text style={{ color: DIM, fontSize: 12 }}>{R.sub}</Text>
              </View>
              {mode === 'past' ? Panel() : Future()}
              {mode === 'future' ? <Text style={{ color: '#ffd593', fontSize: 11.5, lineHeight: 16, marginTop: 10 }}>These are estimates from the last 28 days of your own records. Steps, water and breathing leave today out because the day is not finished. Weight uses your weigh-ins from the last 90 days. The trend fades a little each week. They are not medical predictions and nothing is guaranteed.</Text> : null}
            </Glass>
          </Animated.View>
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 12 }}>Only records you or your phone saved are shown. It all stays on your phone and your backup.</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export default function TimeMachinePage() {
  const pro = usePro();
  return pro ? <TimeMachinePageInner /> : <HologramUnlock />;
}
