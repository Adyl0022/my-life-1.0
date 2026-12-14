import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useStored } from '../lib/store';
import { useSubsG } from '../lib/subs';
import { DEBT_EMPTY, type DebtData } from '../lib/debts';
import { ACC_EMPTY, type AccData, type AccDebt, incomeFeed, type Feeds } from '../lib/accounts';
import { freeAfterBills, availOf } from '../lib/freeAfter';
import { syncShortAlerts } from '../lib/shortAlert';
import { canNotify } from '../lib/notif';

/** Keeps the "not enough money" notifications up to date. It does nothing until the person turns the warning on in My Accounts. */
export function ShortAlertRunner() {
  useSubsG();
  const [on, , okOn] = useStored<number>('ml_short_alert', 0);
  const [data, , okA] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const [fin, , okF] = useStored<any>('ml_finance', {});
  const [dbt, , okD] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const [fSubs, , okS] = useStored<number>('ml_free_subs', 1);
  const ready = okOn && okA && okF && okD && okS;
  const now = new Date();
  let sig = 'off'; let risky: any[] = []; let accs: any[] = [];
  if (!ready) sig = 'wait'; else if (on === 1 && canNotify()) {
    const spends = (fin && fin.spends) || []; const debts = (((dbt && dbt.debts) || []) as unknown) as AccDebt[];
    const feeds: Feeds = { debts, incomes: incomeFeed((fin && fin.inc) || {}, fin && fin.incAcc) };
    const av = availOf(data, spends, feeds, debts); accs = av.accs;
    const r = freeAfterBills(av.canSpend, dbt, now, av.accs, fSubs !== 0); risky = r.risky;
    sig = risky.map((b) => b.kind + b.name + b.date + b.amount + (b.acc ?? '')).join('|') + '#' + now.toDateString() + '#' + (dbt && dbt.ahead) + '#' + fSubs;
  }
  useEffect(() => { if (!ready) return; syncShortAlerts(risky, accs, on === 1, (dbt && dbt.ahead) || 1); }, [sig]);
  return null;
}
