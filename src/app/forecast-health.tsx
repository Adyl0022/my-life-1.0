import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { SleepCard, StepsCard, WaterCard, MoveCard, WeightCard, HeartCard, StreakCard } from '../components/forecast/HealthCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Health. Everything comes from Habit & Health; weight and heart cards show only when you have added those.
function ForecastHealthMain() {
  useRegion();
  const h = useCore().hd;
  const hasKg = (h.kg || []).length > 0; const hasHeart = (h.heart || []).length > 0;
  return (
    <FScreen title="Health" sub="Each card shows its working. Tap How to use or Why this result for help.">
      <Head t="Rest" />
      <Rise i={0}><SleepCard h={h} /></Rise>
      <Head t="Moving" />
      <Rise i={1}><StepsCard h={h} /></Rise>
      <Rise i={2}><MoveCard h={h} /></Rise>
      <Head t="Daily habits" />
      <Rise i={3}><WaterCard h={h} /></Rise>
      <Rise i={4}><StreakCard h={h} /></Rise>
      {hasKg || hasHeart ? <Head t="Body" /> : null}
      {hasKg ? <Rise i={5}><WeightCard h={h} /></Rise> : null}
      {hasHeart ? <Rise i={6}><HeartCard h={h} /></Rise> : null}
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function ForecastHealth() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastHealthMain />;
}
