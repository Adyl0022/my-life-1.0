import React from 'react';
import { View, Linking } from 'react-native';
import * as Haptics from '../lib/haptics';
import { Text } from '../components/Txt';
import { Pressable } from '../components/Press';
import { Glass } from '../components/Glass';
import { Rise } from '../components/Anim';
import { Toggle } from '../components/Toggle';
import { TimeField } from '../components/TimeField';
import { FScreen } from '../components/forecast/Screen';
import { LineIcon } from '../components/LineIcon';
import { FCard, Step, Row, Result } from '../components/forecast/Parts';
import { slideOpen } from '../components/EditBox';
import { useCore } from '../lib/insights';
import { useHidden } from '../lib/hidden';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { ForecastUnlock } from '../components/ProPreview';
import { usePro } from '../lib/pro';
import { useStored } from '../lib/store';
import { getDay, dateOf, keyOfDate } from '../lib/habit';
import { gentleSteps, dayCounts, weekLine, smallWins, restRun, to12h, GMode, GStep } from '../lib/gentleDay';

const GOLD = '#ffc46b', GREEN = '#7df0c6', SOFT = '#b794ff';
type GS = { rest?: string[]; manual?: Record<string, string[]>; mode?: Record<string, GMode>; nudge?: { on?: boolean; time?: string } };
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const StepRow = ({ s, onPress }: { s: GStep; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: s.done }} accessibilityLabel={s.title + '. ' + s.sub}>
    {({ pressed }: any) => (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12, marginTop: 8, borderRadius: 18, backgroundColor: s.done ? 'rgba(125,240,198,.12)' : 'rgba(255,255,255,.07)', borderWidth: 1, borderColor: s.done ? 'rgba(125,240,198,.5)' : 'rgba(255,255,255,.2)', transform: [{ scale: pressed ? 0.98 : 1 }] }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? GREEN : 'transparent', borderWidth: 2, borderColor: s.done ? GREEN : 'rgba(255,255,255,.45)' }}>
          {s.done ? <LineIcon name="check" c="#10261f" size={16} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', lineHeight: 19 }}>{s.title}</Text>
          <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, lineHeight: 16, marginTop: 1 }}>{s.sub}</Text>
        </View>
        {s.done && s.auto ? <Text style={{ color: GREEN, fontSize: 10.5, fontWeight: '800' }}>Done</Text> : null}
      </View>
    )}
  </Pressable>
);

// Forecast > Gentle Day: a few small steps for today. Nothing to fill in; steps tick from what is already saved.
// What is kept here (rest days, hand ticks, the nudge) stays on this phone and is not synced.
function ForecastGentleMain() {
  useRegion(); useToday();
  const core = useCore(); const hid = useHidden();
  const [gs, setGs] = useStored<GS>('ml_gentle', {});
  const now = new Date(); const today = keyOfDate(now);
  const rest = gs.rest || []; const isRest = rest.indexOf(today) >= 0;
  const mode: GMode = (gs.mode || {})[today] || 'normal';
  const manual = (gs.manual || {})[today] || [];
  const tasks = hid.on('planner') ? ((((core.pl || {}) as any).tasks || []) as any[]) : [];
  const h = getDay(core.hd, 0);
  const steps = gentleSteps({ today, cups: h.cups, note: !!(h.note && h.note.trim()), steps: h.steps, tasks, manual, rest: isRest, mode, faithOn: hid.on('islamic') });
  const left = steps.filter((s) => !s.done).length;

  // The last 7 days, oldest first: a day counts when anything was done, or it was a rest day.
  const days = [-6, -5, -4, -3, -2, -1, 0].map((o) => {
    const d = dateOf(o); const k = keyOfDate(d); const x = getDay(core.hd, o);
    const done = tasks.filter((t) => t.status === 'done' && t.doneAt === k).length;
    const m = ((gs.manual || {})[k] || []).length; const r = rest.indexOf(k) >= 0;
    return { k, wd: WD[d.getDay()], counts: dayCounts({ cups: x.cups, note: !!(x.note && x.note.trim()), doneTasks: done, manual: m, rest: r }), rest: r, today: o === 0 };
  });
  const wl = weekLine(days.map((d) => d.counts));
  const wins = smallWins({ cups: h.cups, tasksDone: tasks.filter((t) => t.status === 'done' && t.doneAt === today).length, note: !!(h.note && h.note.trim()) });
  const run = restRun(rest, today);

  const tick = (s: GStep) => {
    if (s.auto) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const cur = manual.indexOf(s.k) >= 0 ? manual.filter((x) => x !== s.k) : [...manual, s.k];
    setGs({ ...gs, manual: { ...(gs.manual || {}), [today]: cur } });
  };
  const setMode = (m: GMode) => { slideOpen(); setGs({ ...gs, mode: { ...(gs.mode || {}), [today]: m } }); };
  const setRest = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); slideOpen();
    setGs({ ...gs, rest: isRest ? rest.filter((k) => k !== today) : [...rest.filter((k) => k >= keyOfDate(dateOf(-60))), today] });
  };
  const nudge = gs.nudge || {}; const nTime = nudge.time || '20:30'; const timeOk = /^([01]\d|2[0-3]):[0-5]\d$/.test(nTime); const t12 = to12h(+nTime.slice(0, 2) || 0, +nTime.slice(3) || 0);
  const setNudge = (p: Partial<NonNullable<GS['nudge']>>) => setGs({ ...gs, nudge: { ...nudge, ...p } });
  const callSomeone = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); Linking.openURL('tel:').catch(() => {}); };
  const small = (t: string, on: () => void) => (<Pressable onPress={on} accessibilityRole="button" accessibilityLabel={t}><Text style={{ color: GOLD, fontSize: 12.5, fontWeight: '800', paddingVertical: 6 }}>{t}</Text></Pressable>);

  return (
    <FScreen title="Gentle Day" sub="A few small things for today. Nothing to fill in.">
      <Rise i={0}>
        <FCard icon="heart" color={GOLD} title={isRest ? 'Rest day' : 'Today'} headC={isRest ? SOFT : left === 0 && steps.length ? GREEN : 'rgba(255,255,255,.78)'}
          head={isRest ? 'Nothing is asked of you today.' : steps.length === 0 ? 'Nothing to do yet.' : left === 0 ? 'All done. That is a good day.' : left + (left === 1 ? ' small thing left' : ' small things left')}
          how={['Nothing to type. A step ticks itself when it sees it in what you logged: water in Habit & Health, the task done in Daily Planner, a line in today\'s note.', 'You can also tap a step to tick it by hand. Tap again to untick.', 'Make it lighter leaves one step. Add a bit more adds a short walk' + (hid.on('islamic') ? ' and a quiet moment' : '') + '.', 'The task is one due today in Daily Planner, high priority first. With no task today, there is no task step.']}
          why={[
            'Small, doable steps are the core of behavioural activation, a well studied way to help low mood. A review of 16 trials found that planning everyday activities works (Cuijpers and others, Clinical Psychology Review, 2007).',
            'Seeing a small step done can lift how a day feels. Teresa Amabile and Steven Kramer called this the power of small wins (Harvard Business Review, 2011).',
            'Gentle Day is made on your phone from what you already saved. It is not a treatment, and not a replacement for a doctor or counsellor.',
          ]}>
          {isRest ? (
            <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>Tasks due today are not counted as late in Forecast, today still counts, and no nudge comes today. Tasks stay where they are, and nothing is deleted or hidden.{run >= 3 ? ' Rest is fine. If it has been a few days, talking to someone you trust can help too.' : ''}</Text>
          ) : (<>
            {steps.map((st) => <StepRow key={st.k} s={st} onPress={() => tick(st)} />)}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              {mode !== 'light' ? small('Make it lighter', () => setMode(mode === 'more' ? 'normal' : 'light')) : small('Back to the usual steps', () => setMode('normal'))}
              {mode !== 'more' ? small('Add a bit more', () => setMode(mode === 'light' ? 'normal' : 'more')) : small('Back to the usual steps', () => setMode('normal'))}
            </View>
          </>)}
        </FCard>
      </Rise>

      <Rise i={1}>
        <FCard icon="check" color={GREEN} title="Today counts" head={wl.counted + ' of the last 7 days counted'} headC={GREEN}
          how={['A day counts when you did even one small thing (water, a task, a note or a step you ticked), or it was a rest day.', 'The gold ring is today. A moon is a rest day.']}
          why={['It takes the share of the last 7 days that counted and carries it over the next 7 days.', 'Rest days count on purpose, so taking a break never breaks your run.', 'It is a simple carry-over of your own days, not a prediction of how you will feel.']}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            {days.map((d) => (
              <View key={d.k} style={{ alignItems: 'center', gap: 6 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: d.counts ? (d.rest ? SOFT + '55' : GREEN) : 'rgba(255,255,255,.08)', borderWidth: d.today ? 2 : 1, borderColor: d.today ? GOLD : d.counts ? 'transparent' : 'rgba(255,255,255,.22)' }}>
                  {d.counts ? <LineIcon name={d.rest ? 'moon' : 'check'} c={d.rest ? '#e4d7ff' : '#10261f'} size={15} /> : null}
                </View>
                <Text style={{ color: d.today ? GOLD : 'rgba(255,255,255,.6)', fontSize: 11, fontWeight: '700' }}>{d.wd}</Text>
              </View>
            ))}
          </View>
          {wl.line ? (<>
            <Step t="Step 1 · Days that counted, last 7 days"><Row a="Including today so far" b={wl.counted + ' of 7 days'} /></Step>
            <Step t="Step 2 · Carried over the next 7 days"><Row a={wl.counted + ' ÷ 7 × 7, rounded'} b={wl.next + (wl.next === 1 ? ' day' : ' days')} /></Step>
            <Result t={'About ' + wl.next + ' of the next 7 days will count'} s="If you keep going the way you are." />
          </>) : <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, lineHeight: 17, marginTop: 10 }}>Do one small thing today and it starts here.</Text>}
        </FCard>
      </Rise>

      {wins.length ? (
        <Rise i={2}>
          <Glass radius={24} style={{ marginTop: 12, padding: 16 }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Small wins today</Text>
            {wins.map((w) => <Text key={w} style={{ color: 'rgba(255,255,255,.85)', fontSize: 12.5, lineHeight: 19, marginTop: 4 }}>{'•  ' + w}</Text>)}
            <Text style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 8 }}>Collected from what you already logged.</Text>
          </Glass>
        </Rise>
      ) : null}

      <Rise i={3}>
        <Glass radius={24} style={{ marginTop: 12, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Rest day</Text>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, lineHeight: 16, marginTop: 2 }}>Switch on when you cannot do anything today. It counts as a day.</Text>
            </View>
            <Toggle on={isRest} onPress={setRest} label="Rest day" colors={[SOFT, SOFT]} />
          </View>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,.1)', marginVertical: 14 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Gentle nudge</Text>
              <Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 12, lineHeight: 16, marginTop: 2 }}>One quiet reminder a day. Never on a rest day.</Text>
            </View>
            <Toggle on={!!nudge.on} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setNudge({ on: !nudge.on, time: nTime }); }} label="Gentle nudge" />
          </View>
          {nudge.on ? (
            <View style={{ marginTop: 10 }}>
              <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, fontWeight: '700' }}>Time</Text>
              <TimeField value={nTime} onChange={(v) => setNudge({ time: v })} placeholder="e.g. 8:30" bad={timeOk ? 0 : 1} accent={GOLD} />
              <Text style={{ color: timeOk ? 'rgba(255,255,255,.6)' : '#ff8fa3', fontSize: 11.5, marginTop: 6 }}>{timeOk ? 'Every day at ' + t12.h + ':' + nTime.slice(3) + ' ' + t12.ap + ' (' + nTime + ' in 24-hour time). It is set again each time you open My Life 1.0.' : 'Not a valid time. Use a time like 8:30 and choose AM or PM.'}</Text>
            </View>
          ) : null}
        </Glass>
      </Rise>

      <Rise i={4}>
        <Glass radius={24} style={{ marginTop: 12, padding: 16 }}>
          <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Feeling heavy for a few days?</Text>
          <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 12, lineHeight: 17, marginTop: 3 }}>Talking to someone you trust can help.</Text>
          <Pressable onPress={callSomeone} accessibilityRole="button" accessibilityLabel="Call someone I trust" style={({ pressed }: any) => ({ marginTop: 10, alignSelf: 'flex-start', borderRadius: 14, paddingVertical: 9, paddingHorizontal: 14, backgroundColor: SOFT + (pressed ? '44' : '26'), borderWidth: 1, borderColor: SOFT + '88' })}>
            <Text style={{ color: '#e4d7ff', fontSize: 12.5, fontWeight: '800' }}>Call someone I trust</Text>
          </Pressable>
          <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 15, marginTop: 10 }}>This only opens your phone. Nothing about how you feel is saved or sent.</Text>
        </Glass>
      </Rise>

      <Text style={{ color: 'rgba(255,255,255,.5)', fontSize: 11, lineHeight: 15, marginTop: 14, marginHorizontal: 4 }}>Made on your phone from what you already saved. Not a replacement for a doctor or counsellor. Rest days, the steps you tick by hand and the nudge time stay on this phone only.</Text>
    </FScreen>
  );
}

export default function ForecastGentle() {
  const pro = usePro();
  if (!pro) return <ForecastUnlock />;
  return <ForecastGentleMain />;
}
