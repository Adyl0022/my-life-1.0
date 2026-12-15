import React from 'react';
import { Text } from '../components/Txt';
import { Glass } from '../components/Glass';
import { Rise } from '../components/Anim';
import { FScreen } from '../components/forecast/Screen';
import { DebtSlip } from '../components/DebtSlip';
import { useCore } from '../lib/insights';
import { useRegion } from '../lib/region';
import { useToday } from '../lib/useToday';
import { remaining } from '../lib/debts';

// Forecast > If I slip: what a stretch of missed payments does, and the way back. Debts first; other areas can be added here later.
export default function ForecastSlip() {
  useRegion(); useToday();
  const core = useCore();
  const hasDebt = ((core.debts && core.debts.debts) || []).some((x) => !x.fixed && x.monthly > 0 && remaining(x) > 0);
  return (
    <FScreen title="If I slip" sub="What a stretch of missed payments does, and the way back.">
      {hasDebt ? <Rise i={0}><DebtSlip data={core.debts} /></Rise> : (
        <Glass style={{ marginTop: 16, padding: 16 }}>
          <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>No debt to look at</Text>
          <Text style={{ color: 'rgba(255,255,255,.72)', fontSize: 12, marginTop: 4, lineHeight: 17 }}>Add a debt with a monthly payment in My Finance, then come back to see what missing payments would do.</Text>
        </Glass>
      )}
    </FScreen>
  );
}
