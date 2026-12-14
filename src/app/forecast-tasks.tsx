import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { LateCard, WeekLoadCard, RateCard, RepeatCard, PrioCard, BestDayCard, DoneRunCard } from '../components/forecast/TaskCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { FTask } from '../lib/forecastTasks';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Tasks, from Daily Planner. Shown while Daily Planner is on, whatever Islamic Hub is set to.
export default function ForecastTasks() {
  useRegion(); useToday();
  const ts = (((useCore().pl || {}) as any).tasks || []) as FTask[];
  return (
    <FScreen title="Tasks" sub="Each card shows its working. Tap How to use or Why this result for help.">
      <Head t="Catch up" />
      <Rise i={0}><LateCard ts={ts} /></Rise>
      <Rise i={1}><PrioCard ts={ts} /></Rise>
      <Head t="The days ahead" />
      <Rise i={2}><WeekLoadCard ts={ts} /></Rise>
      <Rise i={3}><RepeatCard ts={ts} /></Rise>
      <Head t="How you work" />
      <Rise i={4}><RateCard ts={ts} /></Rise>
      <Rise i={5}><BestDayCard ts={ts} /></Rise>
      <Rise i={6}><DoneRunCard ts={ts} /></Rise>
    </FScreen>
  );
}
