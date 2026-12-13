import React from 'react';
import { Text } from '../components/Txt';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { DebtFinish, DebtWhatIf } from '../components/DebtPlan';
import { GoalsCard, MonthEndCard, SafetyCard, AgeCard, LaterCard } from '../components/forecast/MoneyCards';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useStored } from '../lib/store';
import { moneyBase } from '../lib/forecastData';
import { UnlockPage } from '../components/Paywall';
import { usePro } from '../lib/pro';

const Head = ({ t }: { t: string }) => <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', marginTop: 20, marginHorizontal: 4 }}>{t}</Text>;

// Forecast > Money. Your birth year is kept on this phone only (key not in the sync list).
function ForecastMoneyMain() {
  useRegion();
  const core = useCore(); const b = moneyBase(core);
  const [fp, setFp] = useStored<{ by?: number }>('ml_forecast', {});
  const by = fp.by || 0; const setBy = (n: number) => setFp({ ...fp, by: n });
  const hasDebt = ((core.debts && core.debts.debts) || []).some((x) => !x.fixed && x.monthly > 0 && x.bal - Object.values(x.paid || {}).reduce((a, c) => a + c, 0) > 0);
  return (
    <FScreen title="Money" sub="Each card shows its working. Tap How to use or Why this result for help.">
      <Head t="This month" />
      <Rise i={0}><MonthEndCard b={b} /></Rise>
      {hasDebt ? <><Head t="Debts" /><Rise i={1}><DebtFinish data={core.debts} /></Rise><Rise i={2}><DebtWhatIf data={core.debts} /></Rise></> : null}
      {b.goals.some((x) => x.g.target > 0) ? <><Head t="Savings goals" /><Rise i={3}><GoalsCard b={b} /></Rise></> : null}
      <Head t="Safety and later life" />
      <Rise i={4}><SafetyCard b={b} /></Rise>
      <Rise i={5}><AgeCard b={b} by={by} setBy={setBy} /></Rise>
      <Rise i={6}><LaterCard b={b} by={by} setBy={setBy} /></Rise>
    </FScreen>
  );
}


/** Forecast is for subscribers in the Play edition. */
export default function ForecastMoney() {
  const pro = usePro();
  if (!pro) return <UnlockPage title="Forecast" text="See where your money, health, faith, tasks, vehicle and papers are heading, and try a what-if to change it." />;
  return <ForecastMoneyMain />;
}
