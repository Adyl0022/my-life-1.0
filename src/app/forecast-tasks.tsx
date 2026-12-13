import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { LateCard, WeekLoadCard, RateCard, RepeatCard, PrioCard, BestDayCard, DoneRunCard } from '../components/forecast/TaskCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { FTask } from '../lib/forecastTasks';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Tasks, from Daily Planner. Shown while Daily Planner is on, whatever Islamic Hub is set to.
function ForecastTasksMain() {
  useRegion();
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


/** Forecast is for subscribers in the Play edition. */
export default function ForecastTasks() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastTasksMain />;
}
