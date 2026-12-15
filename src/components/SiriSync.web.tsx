import React, { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useSession } from '../lib/auth';
import { photoSyncOn } from '../lib/sync';
import { getItemStrict, setItem, useStored } from '../lib/store';
import { HEMPTY, getDay } from '../lib/habit';
import { useReal } from '../lib/assistantData';
import { ymOf, debtSummary } from '../lib/debts';
import { calcLeft } from '../lib/moneyLeft';
import { cw } from '../lib/region';
import { usePrayer } from '../lib/prayer';
import { ACC_EMPTY, AccData, balanceOf, incomeFeed, isLiab } from '../lib/accounts';
import { cleanRow, addSpend, addTask, addNote, addWater, setSleep, addWorkout, dayKey, seen, remember, SiriRow } from '../lib/siriInbox';
import { buildSnapshot, SnapIn, Avg, periodsOf, sumSpends } from '../lib/siriSnapshot';

// iPhone web version, owner account only. Picks up what was said to Siri (through the Shortcut) and saves it the way the app saves it, and keeps a short
// summary online so Siri can answer questions. Both only happen while the app is open, so a spoken item shows up the next time the app is opened.
const DONE_KEY = 'ml_siri_done';
const readDone = (): string[] => { try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch { return []; } };
const writeDone = (a: string[]) => { try { localStorage.setItem(DONE_KEY, JSON.stringify(a)); } catch { /* the list is only a safety net */ } };

let busy = false;
// Returns false when something could not be saved, so the row stays in the inbox and is tried again.
async function save(it: NonNullable<ReturnType<typeof cleanRow>>): Promise<boolean> {
  const now = new Date(); const today = dayKey(now);
  if (it.kind === 'spend') { const f: any = await getItemStrict('ml_finance', { inc: {}, cnt: {}, spends: [], nextId: 1 }); if (f === null) return false; await setItem('ml_finance', addSpend(f, it, today)); return true; }
  if (it.kind === 'task') { const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return false; await setItem('ml_planner', addTask(p, it)); return true; }
  if (it.kind === 'note') { const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return false; await setItem('ml_notes', addNote(n, it, Date.now())); return true; }
  const h: any = await getItemStrict('ml_habit', HEMPTY); if (h === null) return false;
  if (it.kind === 'water') await setItem('ml_habit', addWater(h, it, today));
  else if (it.kind === 'sleep') await setItem('ml_habit', setSleep(h, it, today));
  else await setItem('ml_habit', addWorkout(h, it, now));
  return true;
}
async function pull(): Promise<void> {
  if (busy) return; busy = true;
  try {
    const { data, error } = await supabase.rpc('siri_take'); if (error || !Array.isArray(data) || !data.length) return;
    let done = readDone(); const finished: number[] = [];
    for (const row of data as SiriRow[]) {
      const ref = String(row.id); const it = cleanRow(row);
      if (!it || seen(done, ref)) { finished.push(Number(row.id)); continue; }   // not valid, or already saved before
      if (!(await save(it))) break;                                               // could not read the saved data: try again later
      done = remember(done, ref); writeDone(done); finished.push(Number(row.id));
    }
    if (finished.length) await supabase.rpc('siri_done', { ids: finished });
  } catch { /* tried again at the next check */ } finally { busy = false; }
}

export default function SiriSync() {
  const [sess] = useSession(); const on = !!sess && photoSyncOn();
  return on ? <SiriOn uid={sess!.user.id} /> : null;
}
function SiriOn({ uid }: { uid: string }) {
  const on = true; const sess = { user: { id: uid } };
  const r = useReal([]); const [accD, , accOk] = useStored<AccData>('ml_accounts', ACC_EMPTY); const pray = usePrayer(true); const [lastPl] = useStored<{ lat: number; lon: number; zone: string } | null>('ml_prayer_last', null); const prRetry = useRef(0); const last = useRef(''); const pend = useRef(''); const lastAt = useRef(0); const timer = useRef<any>(null);
  useEffect(() => {
    if (!on) return;
    const go = () => { if (typeof document === 'undefined' || document.visibilityState === 'visible') pull(); };
    go(); const t = setInterval(go, 45000); document.addEventListener('visibilitychange', go);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', go); };
  }, [on, sess?.user?.id]);
  // This starts at the very top of the app, before the last known place is read from storage, so the first try can fail. Try again once the place is there (at most 3 times).
  useEffect(() => {
    if (!on || !lastPl || pray.times.length || pray.status === 'loading' || pray.status === 'ready' || prRetry.current >= 3) return;
    prRetry.current += 1; pray.retry();
  }, [on, lastPl && lastPl.zone, pray.status, pray.times.length]);
  useEffect(() => {
    if (!on || !r.ready) return;
    const today = dayKey(new Date()); const ym = ymOf(new Date());
    let left: number | null = null; try { if (r.income > 0) left = calcLeft({ ym, income: r.income, commit: r.commit, spends: r.spends as any }).left; } catch { left = null; }
    const top = Object.entries(r.cats || {}).sort((a, b) => b[1] - a[1])[0];
    const sum = debtSummary(r.debts);
    // Yesterday, and this week (Monday to today) against the same days last week.
    const pr = periodsOf(today); const sp = (r.spends || []) as any[];
    const avgOf = (offs: number[]): Avg => { const l = offs.map((o) => getDay(r.hd, o)); const m = (f: (x: any) => number) => { const v = l.map(f).filter((n) => n > 0); return v.length ? v.reduce((a, n) => a + n, 0) / v.length : 0; }; return { cups: m((x) => x.cups), sleep: m((x) => x.sleep), steps: m((x) => x.steps) }; };
    const thisOffs: number[] = []; const lastOffs: number[] = []; for (let i = 0; i < pr.days; i++) { thisOffs.push(-i); lastOffs.push(-i - 7); }
    let accounts: SnapIn['accounts'];
    try {
      if (accOk && r.fin) { const feeds = { debts: (r.debts && r.debts.debts) || [], incomes: incomeFeed((r.fin as any).inc || {}, (r.fin as any).incAcc) }; accounts = accD.accs.map((a) => ({ name: a.name, bal: balanceOf(a, accD, sp as any, feeds), owe: isLiab(a) })); }
    } catch { accounts = undefined; }
    const inp: SnapIn = {
      spendYest: sumSpends(sp, pr.yest, pr.yest), spendWeek: sumSpends(sp, pr.thisFrom, today), spendLastWeek: sumSpends(sp, pr.lastFrom, pr.lastTo),
      prayer: pray.times.length ? { today: pray.times.filter((t) => t.key !== 'syuruk'), tomorrow: (pray.tomorrow || []).filter((t) => t.key !== 'syuruk') } : undefined,
      yest: avgOf([-1]), weekAvg: avgOf(thisOffs), lastWeekAvg: avgOf(lastOffs), accounts,
      unit: cw(), today, spendToday: r.spendToday, spendMonth: r.spendMonth, topCat: top ? top[0] : '', topCatAmt: top ? top[1] : 0, left,
      unpaid: sum.unpaid.map((d) => ({ name: d.name, day: d.due, amt: d.monthly })),
      subs: r.subs.map((s) => ({ name: s.name, days: s.n, price: s.price })), docs: r.docs.filter((d) => d.n != null).map((d) => ({ title: d.title, days: d.n as number })),
      loans: r.loans.filter((l) => !l.done).map((l) => ({ who: l.who, what: l.what, amount: l.amount, due: l.due, dir: l.dir })),
      tasks: r.tasks, events: r.events, cups: r.cups, cupGoal: r.cupGoal, sleep: r.sleep, steps: r.steps,
      workoutMin: ((r.hd.wk || []) as any[]).filter((w) => w.d === today).reduce((a, w) => a + (w.m || 0), 0),
    };
    const body = buildSnapshot(inp); const text = JSON.stringify(body);
    if (text === last.current || text === pend.current) return;
    if (timer.current) clearTimeout(timer.current); pend.current = text;
    // Wait a little, and never upload more than once a minute, so typing in the app does not keep sending.
    const wait = Math.max(5000, 60000 - (Date.now() - lastAt.current));
    timer.current = setTimeout(async () => { try { const { error } = await supabase.rpc('siri_set_snapshot', { p_body: body }); if (!error) { last.current = text; lastAt.current = Date.now(); } } catch { /* tried again at the next change */ } pend.current = ''; }, wait);
  });
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return null;
}
