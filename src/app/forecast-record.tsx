import React, { useState } from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { Chips, Empty } from '../components/forecast/Parts';
import { ServiceCard, PartsCard, RenewCard, FuelCard, CostCard, DistanceCard } from '../components/forecast/RecordCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;
const used = (v: any) => !!v && ((v.readings || []).length || (v.fuel || []).length || (v.tasks || []).length || (v.parts || []).length || (v.exps || []).length || (v.renew && Object.keys(v.renew).length));

// Forecast > Record, from My Vehicle. With more than one vehicle, pick one at the top.
function ForecastRecordMain() {
  useRegion();
  const data = ((useCore().rec || {}) as any).data || {};
  const keys = Object.keys(data).filter((k) => used(data[k]));
  const [sel, setSel] = useState(0); const k = keys[Math.min(sel, keys.length - 1)]; const v = k ? data[k] : null;
  const name = (x: string) => (data[x] && data[x].profile && data[x].profile.model) || x;
  return (
    <FScreen title="Record" sub="Each card shows its working. Tap How to use or Why this result for help.">
      {!v ? <Empty t="Add a vehicle in My Vehicle, with an odometer reading, to see forecasts here." /> : <>
        {keys.length > 1 ? <Chips items={keys.map(name)} sel={Math.min(sel, keys.length - 1)} onSel={setSel} /> : null}
        <Head t="Upkeep" />
        <Rise i={0}><ServiceCard v={v} /></Rise>
        <Rise i={1}><PartsCard v={v} /></Rise>
        <Rise i={2}><RenewCard v={v} /></Rise>
        <Head t="Costs" />
        <Rise i={3}><FuelCard v={v} /></Rise>
        <Rise i={4}><CostCard v={v} /></Rise>
        <Head t="Distance" />
        <Rise i={5}><DistanceCard v={v} /></Rise>
      </>}
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function ForecastRecord() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastRecordMain />;
}
