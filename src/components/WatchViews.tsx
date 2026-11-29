import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from './Press';
import { Text } from './Txt';
import { monthGrid, dayKey, niceDay, MONTHS, type WLog, type WItem, type WStats } from '../lib/watch';

const CARD = '#14141c', RED = '#ff3d57', GOLD = '#ffc83d', INK2 = 'rgba(255,255,255,.62)';

// A drawn play mark for the buttons (the plain play character turns into a coloured emoji box on some phones): a round red-to-orange tile with a soft white triangle, or a white tile with a red triangle on dark buttons.
export function WPlay({ size = 28, onRed = false }: { size?: number; onRed?: boolean }) {
  const i = Math.round(size * 0.46);
  const tri = (c: string) => (<Svg width={i} height={i} viewBox="0 0 24 24"><Path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l10.6-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z" fill={c} stroke={c} strokeWidth={1.6} strokeLinejoin="round" /></Svg>);
  if (onRed) return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingLeft: 1.5 }}>{tri('#ff3d57')}</View>;
  return <LinearGradient colors={['#ff3d57', '#ff8a3d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', paddingLeft: 1.5 }}>{tri('#fff')}</LinearGradient>;
}

// Drawn icons for the Watchlist: a television for series and a film strip for movies, on a soft gradient tile.
export function WIcon({ kind, size = 42, c = '#fff' }: { kind: 'tv' | 'movie'; size?: number; c?: string }) {
  const g: [string, string] = kind === 'tv' ? ['#2dd4bf', '#3b82f6'] : ['#ff3d57', '#ff8a3d']; const i = Math.round(size * 0.52);
  return (
    <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.34, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={i} height={i} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {kind === 'tv' ? (<>
          <Rect x={3} y={7} width={18} height={13} rx={3} />
          <Path d="M8 3l4 3.4L16 3" />
          <Path d="M10.5 11.2v4.6l4-2.3z" fill={c} />
        </>) : (<>
          <Rect x={3} y={4} width={18} height={16} rx={2.5} />
          <Path d="M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21" />
        </>)}
      </Svg>
    </LinearGradient>
  );
}
const Head = ({ t, s }: { t: string; s?: string }) => <View style={{ marginTop: 24, marginBottom: 12 }}><Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{t}</Text>{s ? <Text style={{ color: INK2, fontSize: 12, marginTop: 2 }}>{s}</Text> : null}</View>;

// History: a month calendar with a dot on every day you watched something, and the list under it.
export function HistoryView({ logs, today, onRemove }: { logs: WLog[]; today: string; onRemove: (l: WLog) => void }) {
  const t = new Date(today + 'T12:00:00'); const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() }); const [sel, setSel] = useState('');
  const days: Record<string, WLog[]> = {}; logs.forEach((l) => { (days[l.at] = days[l.at] || []).push(l); });
  const rows = monthGrid(ym.y, ym.m); const go = (d: number) => { const x = new Date(ym.y, ym.m + d, 1); setYm({ y: x.getFullYear(), m: x.getMonth() }); setSel(''); };
  const monthKey = ym.y + '-' + String(ym.m + 1).padStart(2, '0');
  const inMonth = Object.keys(days).filter((k) => k.startsWith(monthKey)).sort().reverse();
  const show = sel ? [sel] : inMonth;
  const watchedDays = inMonth.length;
  return (
    <View>
      <Head t="Watch calendar" s={watchedDays ? 'You watched on ' + watchedDays + (watchedDays === 1 ? ' day' : ' days') + ' this month.' : 'Nothing logged this month yet.'} />
      <View style={{ borderRadius: 20, backgroundColor: CARD, padding: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Pressable onPress={() => go(-1)} accessibilityLabel="Previous month" hitSlop={10}><View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 20, marginTop: -2 }}>‹</Text></View></Pressable>
          <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '800' }}>{MONTHS[ym.m] + ' ' + ym.y}</Text>
          <Pressable onPress={() => go(1)} accessibilityLabel="Next month" hitSlop={10}><View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.08)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 20, marginTop: -2 }}>›</Text></View></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: INK2, fontSize: 11, fontWeight: '700' }}>{d}</Text>)}</View>
        {rows.map((r, ri) => (
          <View key={ri} style={{ flexDirection: 'row', marginTop: 4 }}>
            {r.map((d, ci) => {
              if (!d) return <View key={ci} style={{ flex: 1, height: 44 }} />;
              const k = dayKey(ym.y, ym.m, d); const n = (days[k] || []).length; const on = sel === k; const isT = k === today;
              return (
                <Pressable key={ci} onPress={() => setSel(on ? '' : k)} accessibilityLabel={d + ' ' + MONTHS[ym.m] + (n ? ', ' + n + ' watched' : '')} style={{ flex: 1 }}>
                  <View style={{ height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: on ? RED : n ? 'rgba(255,61,87,.16)' : 'transparent', borderWidth: isT && !on ? 1 : 0, borderColor: GOLD }}>
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: n || isT ? '800' : '500' }}>{d}</Text>
                    {n ? <View style={{ flexDirection: 'row', gap: 2, marginTop: 2 }}>{Array.from({ length: Math.min(n, 3) }).map((_, i) => <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? '#fff' : RED }} />)}</View> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Head t={sel ? niceDay(sel) : 'This month'} />
      {show.length ? show.map((k) => (
        <View key={k} style={{ marginBottom: 6 }}>
          {!sel ? <Text style={{ color: INK2, fontSize: 12, fontWeight: '700', marginTop: 6, marginBottom: 6 }}>{niceDay(k)}</Text> : null}
          {(days[k] || []).map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: CARD, marginBottom: 8 }}>
              <WIcon kind={l.kind} size={42} />
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{l.title}</Text><Text style={{ color: INK2, fontSize: 12, marginTop: 1 }}>{l.label}</Text></View>
              <Pressable onPress={() => onRemove(l)} accessibilityLabel={'Remove ' + l.title + ' ' + l.label + ' from history'} hitSlop={8}><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.07)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: INK2, fontSize: 15 }}>✕</Text></View></Pressable>
            </View>
          ))}
        </View>
      )) : <View style={{ padding: 20, borderRadius: 16, backgroundColor: CARD, alignItems: 'center' }}><Text style={{ color: INK2, fontSize: 13, textAlign: 'center', lineHeight: 19 }}>{sel ? 'Nothing watched on this day.' : 'When you tap "Watched episode" or finish a movie, it shows up here.'}</Text></View>}
    </View>
  );
}

const Tile = ({ v, l }: { v: string; l: string }) => <View style={{ width: '48%', flexGrow: 1, padding: 14, borderRadius: 16, backgroundColor: CARD }}><Text style={{ color: '#fff', fontSize: 26, fontWeight: '900' }}>{v}</Text><Text style={{ color: INK2, fontSize: 12, marginTop: 3 }}>{l}</Text></View>;
const Bar = ({ v, max, c, h = 8 }: { v: number; max: number; c: string; h?: number }) => <View style={{ height: h, borderRadius: h / 2, backgroundColor: 'rgba(255,255,255,.08)', overflow: 'hidden' }}><View style={{ width: (max ? Math.max(v ? 4 : 0, Math.round((v / max) * 100)) : 0) + '%', height: h, borderRadius: h / 2, backgroundColor: c }} /></View>;

// Statistics: totals, your ratings, where you watch and how much you watched each month.
export function StatsView({ s }: { s: WStats }) {
  const mm = Math.max(1, ...s.months.map((m) => m.v)); const rm = Math.max(1, ...s.ratingBars); const pm = Math.max(1, ...s.platforms.map((p) => p[1]));
  return (
    <View>
      <Head t="Your numbers" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Tile v={String(s.eps)} l="Episodes watched" /><Tile v={String(s.moviesSeen)} l="Movies watched" />
        <Tile v={s.rated ? s.avg.toFixed(1) : '–'} l="Average rating" /><Tile v={s.eps + s.moviesSeen ? '~' + s.hours + ' h' : '–'} l="Time watched (estimate)" />
      </View>
      <Text style={{ color: INK2, fontSize: 11.5, marginTop: 8, lineHeight: 16 }}>Time is a guess: about 45 minutes an episode and 2 hours a movie. Only what you log from now on is counted.</Text>
      <Head t="Last 6 months" s={s.thisMonth ? s.thisMonth + ' watched this month' : 'Nothing logged this month yet'} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 130, padding: 14, paddingBottom: 10, borderRadius: 18, backgroundColor: CARD }}>
        {s.months.map((m, i) => (
          <View key={m.k} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Text style={{ color: m.v ? '#fff' : INK2, fontSize: 11, fontWeight: '700', marginBottom: 4 }}>{m.v || ''}</Text>
            <View style={{ width: '100%', height: Math.max(m.v ? 6 : 3, Math.round((m.v / mm) * 64)), borderRadius: 6, backgroundColor: i === 5 ? RED : 'rgba(255,255,255,.22)' }} />
            <Text style={{ color: INK2, fontSize: 11, marginTop: 6 }}>{m.n}</Text>
          </View>
        ))}
      </View>
      <Head t="My ratings" s={s.rated ? s.rated + ' rated titles' : 'Rate a title to see this'} />
      {s.rated ? <View style={{ padding: 14, borderRadius: 18, backgroundColor: CARD, gap: 7 }}>
        {s.ratingBars.map((v, i) => ({ v, n: i + 1 })).reverse().map((r) => <View key={r.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={{ color: GOLD, width: 22, fontSize: 12, fontWeight: '800' }}>{r.n}</Text><View style={{ flex: 1 }}><Bar v={r.v} max={rm} c={GOLD} h={7} /></View><Text style={{ color: INK2, width: 18, fontSize: 12, textAlign: 'right' }}>{r.v || ''}</Text></View>)}
      </View> : null}
      {s.top.length ? <><Head t="Top rated" />{s.top.map((x: WItem, i) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: CARD, marginBottom: 8 }}><Text style={{ color: RED, fontSize: 18, fontWeight: '900', width: 22 }}>{i + 1}</Text><Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{x.title}</Text><Text style={{ color: GOLD, fontSize: 14, fontWeight: '800' }}>{'★ ' + x.rating}</Text></View>)}</> : null}
      {s.platforms.length ? <><Head t="Where you watch" /><View style={{ padding: 14, borderRadius: 18, backgroundColor: CARD, gap: 10 }}>{s.platforms.map((p) => <View key={p[0]}><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}><Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>{p[0]}</Text><Text style={{ color: INK2, fontSize: 12 }}>{p[1] + (p[1] === 1 ? ' title' : ' titles')}</Text></View><Bar v={p[1]} max={pm} c={RED} /></View>)}</View></> : null}
      <Head t="Your library" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Tile v={String(s.titles)} l="Titles" /><Tile v={String(s.done)} l="Completed" /><Tile v={String(s.series)} l="Series" /><Tile v={String(s.movies)} l="Movies" /></View>
    </View>
  );
}
