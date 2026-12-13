import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { QadhaCard, SunnahCard, DaysCard, KhatamCard, HubRunCard, ZakatCard } from '../components/forecast/FaithCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useStored } from '../lib/store';
import { useHidden } from '../lib/hidden';
import { HubLog } from '../lib/hubInsight';
import { moneyBase } from '../lib/forecastData';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Faith. Shown only while Islamic Hub is on. The page you are on and the nisab stay on this phone (key not in the sync list).
function ForecastFaithMain() {
  useRegion();
  const core = useCore(); const hid = useHidden();
  const [log] = useStored<HubLog>('ml_hub_log', {});
  const [fp, setFp] = useStored<{ by?: number; qp?: number; nisab?: number }>('ml_forecast', {});
  const p = core.puasa;
  return (
    <FScreen title="Faith" sub="Each card shows its working. Tap How to use or Why this result for help.">
      <Head t="Fasting" />
      <Rise i={1}><QadhaCard p={p} /></Rise>
      <Rise i={2}><SunnahCard p={p} /></Rise>
      <Head t="Quran and zikir" />
      <Rise i={3}><KhatamCard p={p} log={log} page={fp.qp || 0} setPage={(n) => setFp({ ...fp, qp: n })} /></Rise>
      <Rise i={4}><HubRunCard log={log} /></Rise>
      <Head t="Dates and zakat" />
      <Rise i={5}><DaysCard p={p} /></Rise>
      {hid.on('finance') ? <Rise i={6}><ZakatCard b={moneyBase(core)} nisab={fp.nisab || 0} setNisab={(n) => setFp({ ...fp, nisab: n })} /></Rise> : null}
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function ForecastFaith() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastFaithMain />;
}
