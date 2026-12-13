import { useMemo } from 'react';
import { useCore, Core } from './insights';
import { useHidden } from './hidden';
import { cupsGoal } from './habit';
import { cs, useRegion } from './region';
import { useStored } from './store';
import { incomeFeed } from './accounts';
import { buildMonth, ymKey, lastMonthOf, MIn, MSum, MTax, DASH_DAYS } from './monthSummary';
import { CATS, catKeyOf, kindOf } from './docCats';
import { summarise } from './taxRelief';
import type { Doc } from './documents';
import { numLoc } from './numLoc';

const EMPTY = (y: number, m0: number): MSum => ({ ym: ymKey(y, m0), label: '', name: '', partial: false, daysIn: 30, upto: 0, logged: 0, hasData: false, score: null, headline: '', story: '', daily: [], stats: [], sections: [], wins: [], improve: [], advice: [], focus: [], prevScore: null, prevName: '', tiles: [], best: null, worst: null, weeks: [], cats: [], awards: [], trend: [], money: null, goalCheck: null, patterns: [], budgets: [], debtList: [], savings: [], position: null, parts: [], scoreNote: '', coverage: [], cmpLabel: '', spendOnly: [], stepDays: 0, notes: [] });
// Tax Records receipts for the report: what was kept in that month and the totals for its year, using the same rules as the Relief summary.
const TAX = CATS.find((x) => x.key === 'tax');
function taxOf(docs: Doc[], limits: Record<string, number>) {
  const rec = TAX ? docs.filter((d) => catKeyOf(d) === 'tax' && kindOf(d, TAX) === 'Receipt') : [];
  if (!rec.length) return undefined;
  return (y: number, m0: number): MTax | null => {
    const ym = ymKey(y, m0); const year = String(y);
    const sum = summarise(rec, year, limits || {});
    const inMonth = rec.filter((d) => { const fx = d.fx || {}; return (fx.pdate || '').slice(0, 7) === ym && fx.elig !== 'I checked, it does not qualify'; });
    const monthAmt = inMonth.reduce((t, d) => { const n = parseFloat(String((d.fx || {}).amount || '').replace(/,/g, '')); return t + (isFinite(n) && n > 0 ? n : 0); }, 0);
    if (!inMonth.length && !sum.counted) return null;
    return { year, monthN: inMonth.length, monthAmt, total: sum.total, counted: sum.counted, lines: sum.lines.map((l) => ({ k: l.k, total: l.total, limit: l.limit })) };
  };
}

const rm = (n: number) => cs() + (Math.round(n * 100) / 100).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "Your month": last month's summary and the month so far, worked out on this phone. Modules the person turned off are left out. */
export function useMonths() { return useMonthsFrom(useCore()); }
/** Same, for a screen that already has the core data (the Dashboard card), so it is not read twice. */
export function useMonthsFrom(c: Core): { last: MSum; cur: MSum; day: number } {
  const [reg] = useRegion();
  const hid = useHidden();
  const [docs] = useStored<{ docs: any[] }>('ml_documents', { docs: [] }); const [col] = useStored<{ items: any[]; loans: any[] }>('ml_collection', { items: [], loans: [] }); const [notes] = useStored<{ notes: any[] }>('ml_notes', { notes: [] }); const [rlim] = useStored<Record<string, number>>('ml_relief_limits', {});
  const today = new Date(); const dk = today.getFullYear() + '-' + today.getMonth() + '-' + today.getDate();
  const off = hid.off.join();
  return useMemo(() => {
    const t = new Date();
    const i: MIn = {
      hd: c.hd, fin: c.fin, pl: c.pl, rec: c.rec, debts: c.debts, puasa: c.puasa, sav: c.sav, cg: cupsGoal(c.hd), goal: c.hd.goal || 8000, rm, today: t,
      on: { habit: hid.on('habit'), finance: hid.on('finance'), planner: hid.on('planner'), islamic: hid.on('islamic'), record: hid.on('record'), documents: hid.on('documents') },
      docs, col, subs: c.subs, notes, acc: c.acc, tax: taxOf(((docs && docs.docs) || []) as Doc[], rlim || {}), feeds: { debts: ((c.debts && c.debts.debts) || []) as any, incomes: incomeFeed((c.fin && c.fin.inc) || {}, (c.fin as any) && (c.fin as any).incAcc) },
    };
    const [ly, lm] = lastMonthOf(t);
    // The summary is a bonus: if odd saved data ever makes it fail, it stays empty and the rest of the app still opens.
    const safe = (y: number, m0: number): MSum => { try { return buildMonth(i, y, m0); } catch { return EMPTY(y, m0); } };
    return { last: safe(ly, lm), cur: safe(t.getFullYear(), t.getMonth()), day: t.getDate() };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.hd, c.fin, c.pl, c.rec, c.debts, c.puasa, c.sav, c.subs, c.acc, docs, col, notes, rlim, off, dk, reg.cur, reg.cc]);
}

/** The Dashboard card shows from the 1st for a week, until the person opens the summary. The choice is kept on this phone only. */
export function useMonthSeen(): [string, (ym: string) => void] {
  const [seen, setSeen] = useStored<string>('ml_month_seen', '');
  return [seen, setSeen];
}
// TEMPORARY preview so the card can be looked at any day of the month. Set to false to go back to days 1 to 7 only.
export const PREVIEW_MONTH_CARD = false;
export const showOnDash = (m: { last: MSum; cur?: MSum; day: number }, seen: string) =>
  PREVIEW_MONTH_CARD ? m.last.hasData || !!(m.cur && m.cur.hasData) : m.day <= DASH_DAYS && m.last.hasData && seen !== m.last.ym;
