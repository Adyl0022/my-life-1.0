import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, TextInput, ScrollView, Dimensions, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { Pressable } from './Press';
import { Text } from './Txt';
import { Chevron } from './Chevron';
import { GlowField } from './Shine';
import { Pill, W, GP, pickDate } from './Ui';
import { EqPills } from './TabSlide';
import { remParse, remText } from '../lib/taskRemind';

// The pieces of the Add task / Edit task popups in the Daily Planner.

const pd = (s: string) => { const p = (s || '').split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
const fd = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plus = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return fd(d); };

// Title row: a glossy gradient tile with a bold icon, a big title, and (optionally) a button at the right end.
export const SheetHead = ({ kind, title, right, onClose, icon }: { kind: 'add' | 'task' | 'edit' | 'event' | 'move' | 'filter' | 'limit'; title: string; right?: React.ReactNode; onClose?: () => void; icon?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <LinearGradient colors={['#a78bfa', '#6d7dff', '#38d6e8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', shadowColor: '#7c78ff', shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
      <LinearGradient colors={['rgba(255,255,255,.34)', 'rgba(255,255,255,0)']} pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 18, borderRadius: 13 }} />
      {icon ? icon : (
      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
        {kind === 'move' ? <Path d="M5 19v-5a5 5 0 015-5h10M16 4.5L20.5 9L16 13.5" /> : kind === 'event' ? <><Path d="M4 7a2.5 2.5 0 012.5-2.5h11A2.5 2.5 0 0120 7v11.5a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 18.5z" /><Path d="M4 10.5h16M8.5 2.8v3.4M15.5 2.8v3.4" /><Circle cx={12} cy={15.5} r={1.6} fill="#fff" /></> : kind === 'task' ? <><Path d="M3.5 6.2l1.6 1.6 2.9-3.2M3.5 12.2l1.6 1.6 2.9-3.2M3.5 18.2l1.6 1.6 2.9-3.2" strokeWidth={2.4} /><Path d="M11.5 6.5H21M11.5 12.5H21M11.5 18.5H21" /></> : kind === 'filter' ? <><Path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><Circle cx={15} cy={7} r={2.2} /><Circle cx={9} cy={17} r={2.2} /></> : kind === 'limit' ? <><Path d="M4 17a8 8 0 0116 0" /><Path d="M12 17l3.6-5" /><Circle cx={12} cy={17} r={1.4} fill="#fff" /></> : kind === 'add' ? <><Circle cx={12} cy={12} r={9} /><Path d="M12 7.5v9M7.5 12h9" strokeWidth={3.2} /></> : <><Path d="M3.5 20.5l1.2-5L16 4.2a2.4 2.4 0 013.4 3.4L8.2 19z" /><Path d="M14 6.4l3.4 3.4" strokeWidth={2.4} /></>}
      </Svg>
      )}
    </LinearGradient>
    <Text style={{ flex: 1, color: '#c4b8ff', fontSize: 22, fontWeight: '900' }}>{title}</Text>
    {right}
    {onClose ? (
      <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close">
        <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(143,233,226,.16)', borderWidth: 1, borderColor: 'rgba(143,233,226,.55)' }}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#8fe9e2" strokeWidth={2.8} strokeLinecap="round"><Path d="M6 6l12 12M18 6L6 18" /></Svg>
        </View>
      </Pressable>
    ) : null}
  </View>
);

export const Lbl = ({ t }: { t: string }) => <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 14, marginBottom: 6, marginLeft: 4 }}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>;

// A text box with the same glow and shine as the search boxes.
export const GInp = ({ value, onChangeText, placeholder, autoFocus, onSubmitEditing, returnKeyType, blurOnSubmit, maxLength, keyboardType }: { value: string; onChangeText: (t: string) => void; placeholder: string; autoFocus?: boolean; onSubmitEditing?: () => void; returnKeyType?: any; blurOnSubmit?: boolean; maxLength?: number; keyboardType?: any }) => {
  const [f, setF] = useState(false);
  return (
    <GlowField focused={f} radius={15}>
      <TextInput value={value} onChangeText={onChangeText} onFocus={() => setF(true)} onBlur={() => setF(false)} autoFocus={autoFocus} onSubmitEditing={onSubmitEditing} returnKeyType={returnKeyType} blurOnSubmit={blurOnSubmit} maxLength={maxLength} keyboardType={keyboardType} placeholder={placeholder} placeholderTextColor="rgba(255,255,255,.45)" accessibilityLabel={placeholder} style={{ flex: 1, color: '#fff', fontSize: 15, fontWeight: '700', paddingVertical: 13, outlineStyle: 'none' } as any} />
    </GlowField>
  );
};

// A tappable box with an arrow at the right (repeat, reminder, category).
export const Field = ({ t, onPress, teal, open, label }: { t: string; onPress: () => void; teal?: boolean; open?: boolean; label: string }) => (
  <Pressable onPress={onPress} accessibilityLabel={label}>
    <View style={{ height: 46, borderRadius: 15, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: teal ? 'rgba(45,212,191,.16)' : 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: teal ? 'rgba(143,233,226,.6)' : 'rgba(255,255,255,.16)' }}>
      <Text numberOfLines={1} style={{ flex: 1, color: teal ? '#8fe9e2' : W, fontSize: 15, fontWeight: '800' }}>{t}</Text>
      <Chevron open={open} size={26} />
    </View>
  </Pressable>
);


// Repeat: a box that opens to Never, every day, week or month, or your own number of hours or days ("h:6", "d:3").
export const rptText = (r?: string) => {
  if (!r || r === 'none') return 'Never';
  if (r === 'day') return 'Every day'; if (r === 'week') return 'Every week'; if (r === 'month') return 'Every month';
  const m = /^([hd]):(\d+)$/.exec(r); if (!m) return 'Never';
  const n = +m[2]; const u = m[1] === 'h' ? 'hour' : 'day';
  return n === 1 ? 'Every ' + u : 'Every ' + n + ' ' + u + 's';
};
export const RepeatPicker = ({ value, onChange }: { value?: string; onChange: (v: string) => void }) => {
  const v = value || 'none'; const [open, setOpen] = useState(false);
  const cm = /^([hd]):(\d+)$/.exec(v); const custom = !!cm; const unit = cm ? cm[1] : 'd'; const n = cm ? +cm[2] : 2;
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: open ? 1 : 0, duration: open ? 520 : 300, easing: Easing.bezier(0.33, 1, 0.68, 1), useNativeDriver: true }).start(); }, [open, a]);
  const [txt, setTxt] = useState(String(n)); useEffect(() => { setTxt(String(n)); }, [n]);
  const lim = unit === 'h' ? 72 : 60;
  const set = (u: string, k: number) => onChange(u + ':' + Math.max(1, Math.min(u === 'h' ? 72 : 60, k)));
  const chip = (id: string, label: string) => {
    const on = id === 'custom' ? custom : v === id;
    return (
      <Pressable key={id} buzz onPress={() => { if (id === 'custom') { if (!custom) onChange('d:2'); } else onChange(id); }} accessibilityLabel={label}>
        <View style={{ height: 38, paddingHorizontal: 15, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? 'rgba(45,212,191,.24)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: on ? 'rgba(143,233,226,.75)' : 'rgba(255,255,255,.16)' }}>
          <Text style={{ color: on ? '#8fe9e2' : W, fontSize: 13.5, fontWeight: '800' }}>{label}</Text>
        </View>
      </Pressable>
    );
  };
  const stp = (t: string, d: number, label: string) => (
    <Pressable buzz onPress={() => set(unit, n + d)} accessibilityLabel={label}>
      <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', marginTop: -2 }}>{t}</Text></View>
    </Pressable>
  );
  return (
    <View>
      <Field t={rptText(v)} teal={v !== 'none'} open={open} label="Repeat" onPress={() => setOpen(!open)} />
      {open ? (
        <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }], marginTop: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {chip('none', 'Never')}{chip('day', 'Every day')}{chip('week', 'Every week')}{chip('month', 'Every month')}{chip('custom', 'Custom')}
          </View>
          {custom ? (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 14, fontWeight: '700' }}>Every</Text>
                {stp('−', -1, 'Less')}
                <TextInput value={txt} onChangeText={(t) => { const c = t.replace(/[^0-9]/g, '').slice(0, 2); setTxt(c); if (c) set(unit, parseInt(c, 10)); }} onBlur={() => setTxt(String(n))} keyboardType="number-pad" accessibilityLabel="Repeat every" style={{ width: 62, height: 44, borderRadius: 14, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '800', backgroundColor: 'rgba(0,0,0,.2)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)', outlineStyle: 'none' } as any} />
                {stp('+', 1, 'More')}
              </View>
              <View style={{ marginTop: 12 }}><EqPills tabs={['Hours', 'Days']} index={unit === 'h' ? 0 : 1} onChange={(i) => set(i === 0 ? 'h' : 'd', n)} colors={GP} fontSize={13.5} /></View>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>{unit === 'h' ? 'Comes back ' + (n === 1 ? 'every hour' : 'every ' + n + ' hours') + ' after you tick it. Up to ' + lim + ' hours.' : 'Comes back ' + (n === 1 ? 'every day' : 'every ' + n + ' days') + ' after you tick it. Up to ' + lim + ' days.'}</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
};

// Reminder for a task: a box that opens to None, at the time, a few quick choices, or your own number of minutes, hours or days before.
export const ReminderPicker = ({ value, onChange, hasTime, event }: { value?: string; onChange: (v: string) => void; hasTime: boolean; event?: boolean }) => {
  const v = value || 'None'; const [open, setOpen] = useState(false);
  const p = remParse(v); const preset = ['None', 'At the time', 'm:10', 'm:30', 'h:1', 'd:1', 'd:7', 'On the day'];
  const custom = !!p && !preset.includes(v) && !['10 minutes before', '1 hour before', '1 day before', '1 week before'].includes(v);
  const norm = v === '10 minutes before' ? 'm:10' : v === '1 hour before' ? 'h:1' : v === '1 day before' ? 'd:1' : v === '1 week before' ? 'd:7' : v;
  const cm = /^([mhd]):(\d+)$/.exec(v); const unit = cm ? cm[1] : 'h'; const n = cm ? +cm[2] : 2;
  const max = unit === 'm' ? 120 : unit === 'h' ? 72 : 30;
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: open ? 1 : 0, duration: open ? 520 : 300, easing: Easing.bezier(0.33, 1, 0.68, 1), useNativeDriver: true }).start(); }, [open, a]);
  const [txt, setTxt] = useState(String(n)); useEffect(() => { setTxt(String(n)); }, [n]);
  const set = (u: string, k: number) => onChange(u + ':' + Math.max(1, Math.min(u === 'm' ? 120 : u === 'h' ? 72 : 30, k)));
  const chip = (id: string, label: string) => {
    const on = id === 'custom' ? custom : norm === id;
    return (
      <Pressable key={id} buzz onPress={() => { if (id === 'custom') { if (!custom) onChange('h:2'); } else onChange(id); }} accessibilityLabel={label}>
        <View style={{ height: 38, paddingHorizontal: 15, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? 'rgba(45,212,191,.24)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: on ? 'rgba(143,233,226,.75)' : 'rgba(255,255,255,.16)' }}>
          <Text style={{ color: on ? '#8fe9e2' : W, fontSize: 13.5, fontWeight: '800' }}>{label}</Text>
        </View>
      </Pressable>
    );
  };
  const stp = (t: string, d: number, label: string) => (
    <Pressable buzz onPress={() => set(unit, n + d)} accessibilityLabel={label}>
      <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,.2)' }}><Text style={{ color: W, fontSize: 22, fontWeight: '800', marginTop: -2 }}>{t}</Text></View>
    </Pressable>
  );
  return (
    <View>
      <Field t={remText(v)} teal={v !== 'None'} open={open} label="Reminder" onPress={() => setOpen(!open)} />
      {open ? (
        <Animated.View style={{ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }], marginTop: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.14)' }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {chip('None', 'None')}{chip('At the time', 'At the time')}{chip('m:10', '10 minutes')}{chip('m:30', '30 minutes')}{chip('h:1', '1 hour')}{chip('d:1', '1 day')}{event ? chip('d:7', '1 week') : null}{event ? chip('On the day', 'On the day') : null}{chip('custom', 'Custom')}
          </View>
          {custom ? (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                {stp('−', -1, 'Less')}
                <TextInput value={txt} onChangeText={(t) => { const c = t.replace(/[^0-9]/g, '').slice(0, 3); setTxt(c); if (c) set(unit, parseInt(c, 10)); }} onBlur={() => setTxt(String(n))} keyboardType="number-pad" accessibilityLabel="Remind me before" style={{ width: 70, height: 44, borderRadius: 14, textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: '800', backgroundColor: 'rgba(0,0,0,.2)', borderWidth: 1, borderColor: 'rgba(143,233,226,.5)', outlineStyle: 'none' } as any} />
                {stp('+', 1, 'More')}
                <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 14, fontWeight: '700' }}>before</Text>
              </View>
              <View style={{ marginTop: 12 }}><EqPills tabs={['Minutes', 'Hours', 'Days']} index={unit === 'm' ? 0 : unit === 'h' ? 1 : 2} onChange={(i) => set(i === 0 ? 'm' : i === 1 ? 'h' : 'd', n)} colors={GP} fontSize={13.5} /></View>
              <Text style={{ color: 'rgba(255,255,255,.6)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>{'Up to ' + max + ' ' + (unit === 'm' ? 'minutes' : unit === 'h' ? 'hours' : 'days') + ' before.'}</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
      {p && !hasTime ? <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11.5, lineHeight: 16, marginTop: 6, marginLeft: 4 }}>{p.day > 0 ? 'No time set, so it comes at 9:00 AM.' : 'No time set, so it comes at 9:00 AM that day.'}</Text> : null}
    </View>
  );
};

// Priority: on or off, with a switch that slides.
export const PrioToggle = ({ on, onPress }: { on: boolean; onPress: () => void }) => {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  const [w, setW] = useState(300);
  useEffect(() => { Animated.timing(a, { toValue: on ? 1 : 0, duration: 950, easing: Easing.bezier(0.33, 1, 0.68, 1), useNativeDriver: false }).start(); }, [on, a]);
  return (
    <Pressable buzz onPress={onPress} accessibilityLabel={on ? 'Priority on' : 'Priority off'}>
      <Animated.View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 46, borderRadius: 15, borderWidth: 1, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.1)', borderColor: a.interpolate({ inputRange: [0, 1], outputRange: ['rgba(255,255,255,.16)', 'rgba(255,170,140,.95)'] }) }}>
        {/* The warm colour glides in from the left, soft at its leading edge, and stays inside the box. */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: w * 1.4, transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-w * 1.4, 0] }) }] }}>
          <LinearGradient colors={['#ff5f7e', '#ff8a6b', '#ffb36b', 'rgba(255,179,107,0)']} locations={[0, 0.4, 0.72, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
        <View style={{ flex: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ width: 44, height: 22, justifyContent: 'center' }}>
            <Animated.Text numberOfLines={1} style={{ position: 'absolute', left: 0, width: 44, color: W, fontSize: 15, fontWeight: '800', opacity: a.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: 'clamp' }) }}>Off</Animated.Text>
            <Animated.Text numberOfLines={1} style={{ position: 'absolute', left: 0, width: 44, color: W, fontSize: 15, fontWeight: '800', opacity: a.interpolate({ inputRange: [0.35, 0.8], outputRange: [0, 1], extrapolate: 'clamp' }) }}>On</Animated.Text>
          </View>
          <Animated.View style={{ width: 50, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: a.interpolate({ inputRange: [0, 1], outputRange: ['rgba(255,255,255,.26)', 'rgba(120,20,40,.32)'] }) }}>
            <Animated.View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [3, 25] }) }, { scaleX: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.22, 1] }) }] }} />
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
};

// Four quick dates in a 2 x 2 grid.
export const QuickDays = ({ today, value, onPick, skip }: { today: string; value: string; onPick: (v: string) => void; skip?: string }) => {
  const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sub = (v: string) => { const d = pd(v); return DN[d.getDay()] + ', ' + d.getDate() + ' ' + MN[d.getMonth()]; };
  const dow = pd(today).getDay();
  const weekend = plus(today, dow === 6 ? 1 : dow === 0 ? 6 : 6 - dow);
  const nextWeek = plus(today, ((8 - dow) % 7) || 7);
  const items: { t: string; v: string }[] = [{ t: 'Today', v: today }, { t: 'Tomorrow', v: plus(today, 1) }, { t: 'This weekend', v: weekend }, { t: 'Next week', v: nextWeek }];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      {items.map((x) => {
        const on = !!x.v && x.v === value; const off = !!skip && x.v === skip;
        return (
          <Pressable key={x.t} onPress={() => { if (off) return; if (x.v) onPick(x.v); else pickDate(value, onPick); }} accessibilityLabel={x.t + (off ? ' (already here)' : '')} style={{ flexBasis: '47%', flexGrow: 1, opacity: off ? 0.4 : 1 }}>
            <View style={{ paddingVertical: 9, borderRadius: 14, alignItems: 'center', backgroundColor: on ? 'rgba(143,233,226,.2)' : 'rgba(255,255,255,.08)', borderWidth: 1, borderColor: on ? 'rgba(143,233,226,.8)' : 'rgba(255,255,255,.12)' }}>
              <Text style={{ color: on ? '#8fe9e2' : W, fontSize: 13, fontWeight: '700' }}>{x.t}</Text>
              {x.v ? <Text style={{ color: on ? 'rgba(143,233,226,.85)' : 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 1 }}>{off ? 'Already here' : sub(x.v)}</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

// Category chooser: pick one you have, make a new one with any name, or hold one to rename it.
export const CategoryPicker = ({ cats, value, onChange, onAdd, onRename }: { cats: string[]; value: string; onChange: (c: string) => void; onAdd: (n: string) => void; onRename: (from: string, to: string) => void }) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'' | 'new' | 'rename'>('');
  const [from, setFrom] = useState('');
  const [txt, setTxt] = useState('');
  const [err, setErr] = useState('');
  const close = () => { setMode(''); setTxt(''); setErr(''); setFrom(''); };
  const submit = () => {
    const n = txt.trim();
    if (!n) { setErr('Type a name first.'); return; }
    if (n.length > 24) { setErr('Keep the name under 24 characters.'); return; }
    if (cats.some((c) => c.toLowerCase() === n.toLowerCase() && c !== (mode === 'rename' ? from : ''))) { setErr('You already have a category called "' + n + '".'); return; }
    if (mode === 'rename') { if (n !== from) onRename(from, n); } else { onAdd(n); setOpen(false); }
    close();
  };
  return (
    <View>
      <Field t={value || 'Tasks'} open={open} label="Category" onPress={() => { setOpen(!open); close(); }} />
      {open ? (
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {cats.map((n) => (
              <Pressable key={n} onPress={() => { onChange(n); setOpen(false); close(); }} onLongPress={() => { setMode('rename'); setFrom(n); setTxt(n); setErr(''); }} delayLongPress={350} accessibilityLabel={'Category ' + n}>
                <View pointerEvents="none"><Pill t={n} on={n === value} onPress={() => {}} /></View>
              </Pressable>
            ))}
            <Pill t="+ New category" onPress={() => { setMode('new'); setFrom(''); setTxt(''); setErr(''); }} />
          </View>
          {mode === '' ? <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11.5, marginTop: 8, marginLeft: 4 }}>Hold a category to rename it.</Text> : (
            <View style={{ marginTop: 10, gap: 8 }}>
              <Text style={{ color: 'rgba(255,255,255,.65)', fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{mode === 'rename' ? 'Rename "' + from + '"' : 'New category'}</Text>
              <GInp autoFocus value={txt} onChangeText={(v) => { setTxt(v); setErr(''); }} placeholder="Any name, e.g. Shopping" onSubmitEditing={submit} maxLength={30} />
              {err ? <Text style={{ color: '#ff9fb0', fontSize: 12, marginLeft: 4 }}>{err}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pill t={mode === 'rename' ? 'Rename' : 'Add category'} on onPress={submit} />
                <Pill t="Cancel" onPress={close} />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
};

// Shown in the Add popup when the chosen day would hold more than you usually finish.
export const LoadHint = ({ planned, usual, dayName, btn, onTomorrow }: { planned: number; usual: number; dayName: string; btn: string; onTomorrow: () => void }) => {
  if (planned <= usual) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14, padding: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' }}>
      <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 6, borderColor: '#8fe9e2', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: W, fontSize: 20, fontWeight: '900' }}>{planned}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: W, fontSize: 15.5, fontWeight: '800' }}>{dayName} gets busier</Text>
        <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12.5, marginTop: 2 }}>{'You usually finish ' + usual + '. This makes ' + planned + '.'}</Text>
        <Pressable onPress={onTomorrow} style={{ alignSelf: 'flex-start', marginTop: 8 }} accessibilityLabel={btn}>
          <LinearGradient colors={GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99 }}><Text style={{ color: W, fontSize: 12, fontWeight: '800' }}>{btn}</Text></LinearGradient>
        </Pressable>
      </View>
    </View>
  );
};

// The big button at the bottom, with an optional round delete button beside it.
export const BigBtn = ({ t, onPress, dim, onTrash }: { t: string; onPress: () => void; dim?: boolean; onTrash?: () => void }) => (
  <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, alignItems: 'center' }}>
    {onTrash ? (
      <Pressable buzz onPress={onTrash} accessibilityLabel="Delete task">
        <View style={{ width: 54, height: 54, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,95,115,.18)', borderWidth: 1, borderColor: 'rgba(255,120,140,.5)' }}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#ff8fa3" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" /></Svg>
        </View>
      </Pressable>
    ) : null}
    <Pressable buzz onPress={onPress} style={{ flex: 1 }} accessibilityLabel={t}>
      <LinearGradient colors={dim ? ['#4a4f86', '#3f5f8a'] : GP} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={dim ? { height: 54, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 } : { height: 54, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, shadowColor: '#7c9cff', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
        <Text style={{ color: dim ? 'rgba(255,255,255,.6)' : W, fontSize: 16, fontWeight: '800' }}>{t}</Text>
      </LinearGradient>
    </Pressable>
  </View>
);

// The middle of a pop-up form scrolls by itself, so the title above and the big button below always stay on the screen.
// The form scrolls, so a small "More below" pill shows while there is more under the fold. It fades out near the bottom and a tap scrolls down.
export const FormScroll = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<any>(null); const m = useRef({ y: 0, c: 0, l: 0 }).current;
  const vis = useRef(new Animated.Value(0)).current; const bob = useRef(new Animated.Value(0)).current; const [on, setOn] = useState(false);
  const upd = () => { const more = m.c - m.l - m.y > 28 && m.l > 0; setOn(more); Animated.timing(vis, { toValue: more ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); };
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])); l.start(); return () => l.stop(); }, []);
  return (
    <View style={{ marginTop: 2, marginHorizontal: -10 }}>
      <ScrollView ref={ref} nestedScrollEnabled keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} scrollEventThrottle={16}
        onScroll={(e) => { m.y = e.nativeEvent.contentOffset.y; upd(); }} onContentSizeChange={(_w, h) => { m.c = h; upd(); }} onLayout={(e) => { m.l = e.nativeEvent.layout.height; upd(); }}
        style={{ maxHeight: Math.max(240, Dimensions.get('window').height * 0.82 - 190) }} contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 6 }}>{children}</ScrollView>
      <Animated.View pointerEvents={on ? 'auto' : 'none'} style={{ height: vis.interpolate({ inputRange: [0, 1], outputRange: [0, 30] }), opacity: vis, overflow: 'hidden' }}>
        <Pressable onPress={() => ref.current?.scrollToEnd({ animated: true })} accessibilityLabel="Scroll down for more" style={{ height: 30, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: '#8fe9e2', fontSize: 13, fontWeight: '800' }}>More below</Text>
            <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-1.5, 2.5] }) }] }}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#8fe9e2" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M6 9l6 6 6-6" /></Svg>
            </Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
};
