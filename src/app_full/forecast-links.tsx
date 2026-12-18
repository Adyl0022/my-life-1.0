import React from 'react';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { LinksCard } from '../components/forecast/PlusCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';

// Forecast > Links between areas: what tends to go together in your own logged days. Never a cause, never a diagnosis.
export default function ForecastLinks() {
  useRegion(); useToday();
  const core = useCore();
  return (
    <FScreen title="Links between areas" sub="What tends to go together in your own days.">
      <Rise i={0}><LinksCard core={core} /></Rise>
    </FScreen>
  );
}
