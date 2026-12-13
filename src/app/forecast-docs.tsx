import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { EndingCard, TravelCard, StartCard, WarrantyCard, MissingCard } from '../components/forecast/DocCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Documents, from My Documents and the warranty dates in Personal Collection.
function ForecastDocsMain() {
  useRegion();
  const core = useCore();
  const docs = (core.docs && core.docs.docs) || []; const items = (core.col && core.col.items) || [];
  return (
    <FScreen title="Documents" sub="Each card shows its working. Tap How to use or Why this result for help.">
      <Head t="Coming up" />
      <Rise i={0}><EndingCard docs={docs} items={items} /></Rise>
      <Rise i={1}><StartCard docs={docs} items={items} /></Rise>
      <Head t="Plans" />
      <Rise i={2}><TravelCard docs={docs} /></Rise>
      <Rise i={3}><WarrantyCard docs={docs} items={items} /></Rise>
      <Head t="Tidy up" />
      <Rise i={4}><MissingCard docs={docs} /></Rise>
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function ForecastDocs() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastDocsMain />;
}
