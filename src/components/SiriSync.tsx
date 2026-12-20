import React, { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { useSession } from '../lib/auth';
import { photoSyncOn } from '../lib/sync';
import { getItemStrict, setItem, useStored } from '../lib/store';
import { HEMPTY, getDay } from '../lib/habit';
import { useReal } from '../lib/assistantData';
import { ymOf, debtSummary } from '../lib/debts';
import { calcLeft } from '../lib/moneyLeft';
import { cw } from '../lib/region';
import { savedPrayerTimes } from '../lib/prayer';
import { ACC_EMPTY, AccData, balanceOf, incomeFeed, isLiab } from '../lib/accounts';
import { cleanRow, addSpend, addTask, addNote, addWater, setSleep, addWorkout, dayKey, seen, remember, SiriRow } from '../lib/siriInbox';
import { buildSnapshot, SnapIn, Avg, periodsOf, sumSpends } from '../lib/siriSnapshot';

// iPhone app version, owner account only. Picks up what was said to Siri (through the Shortcut) and saves it the way the app saves it, and keeps a short
// summary online so Siri can answer questions. Both only happen while the app is open, so a spoken item shows up the next time the app is opened.
// One runner only, started last. The summary is worked out once a minute by a timer (never on every redraw), and the prayer times are read from the month
// already saved on the phone (no second prayer screen logic, no location, no network).
const DONE_KEY = 'mylife-siri-done';
const IPA_NOTE = 'This result is from the My Life iPhone app.';
const readDone = async (): Promise<string[]> => { try { return JSON.parse((await AsyncStorage.getItem(DONE_KEY)) || '[]'); } catch { return []; } };
const writeDone = async (a: string[]) => { try { await AsyncStorage.setItem(DONE_KEY, JSON.stringify(a)); } catch { /* the list is only a safety net */ } };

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
    let done = await readDone(); const finished: number[] = [];
    for (const row of data as SiriRow[]) {
      const ref = String(row.id); const it = cleanRow(row);
      if (!it || seen(done, ref)) { finished.push(Number(row.id)); continue; }   // not valid, or already saved before
      if (!(await save(it))) break;                                               // could not read the saved data: try again later
      done = remember(done, ref); await writeDone(done); finished.push(Number(row.id));
    }
    if (finished.length) await supabase.rpc('siri_done', { ids: finished });
  } catch { /* tried again at the next check */ } finally { busy = false; }
}

export default function SiriSync() {
  const [sess] = useSession(); const on = Platform.OS === 'ios' && !!sess && photoSyncOn();
  return on ? <SiriOn /> : null;
}

type Live = { r: ReturnType<typeof useReal>; accD: AccData; accOk: boolean };
// Works out the summary from what the app holds right now.
async function makeSnapshot({ r, accD, accOk }: Live) {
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
  const pray = await savedPrayerTimes();
  const inp: SnapIn = {
    spendYest: sumSpends(sp, pr.yest, pr.yest), spendWeek: sumSpends(sp, pr.thisFrom, today), spendLastWeek: sumSpends(sp, pr.lastFrom, pr.lastTo),
    prayer: pray && pray.today.length ? { today: pray.today, tomorrow: pray.tomorrow } : undefined,
    yest: avgOf([-1]), weekAvg: avgOf(thisOffs), lastWeekAvg: avgOf(lastOffs), accounts,
    unit: cw(), today, spendToday: r.spendToday, spendMonth: r.spendMonth, topCat: top ? top[0] : '', topCatAmt: top ? top[1] : 0, left,
    unpaid: sum.unpaid.map((d) => ({ name: d.name, day: d.due, amt: d.monthly })),
    subs: r.subs.map((s) => ({ name: s.name, days: s.n, price: s.price })), docs: r.docs.filter((d) => d.n != null).map((d) => ({ title: d.title, days: d.n as number })),
    loans: r.loans.filter((l) => !l.done).map((l) => ({ who: l.who, what: l.what, amount: l.amount, due: l.due, dir: l.dir })),
    tasks: r.tasks, events: r.events, cups: r.cups, cupGoal: r.cupGoal, sleep: r.sleep, steps: r.steps,
    workoutMin: ((r.hd.wk || []) as any[]).filter((w) => w.d === today).reduce((a, w) => a + (w.m || 0), 0),
  };
  const body: any = buildSnapshot(inp);
  // The server reads topics out as one text and adds its own "last updated" line at the very end. So the note goes only on the last part of the two long
  // answers (today summary ends with healthShort, full report ends with accounts), and is said once there instead of after every sentence group.
  // A blank line (one space) is put between the parts, so the long answers read in groups: planner, prayer, money, health, accounts. The server keeps it as a line.
  const GAP = ' ';
  const lead = (k: string) => { const v = body[k]; if (Array.isArray(v) && v.length) body[k] = [GAP, ...v]; };
  if (Array.isArray(body.tasks) && body.tasks.length) body.tasks = [...body.tasks, GAP];
  ['spend', 'health', 'healthShort', 'accounts'].forEach(lead);
  (['healthShort', 'accounts'] as const).forEach((k) => { const v = body[k]; if (Array.isArray(v) && v.length) body[k] = [...v, IPA_NOTE]; });
  return body;
}

function SiriOn() {
  const r = useReal([]); const [accD, , accOk] = useStored<AccData>('ml_accounts', ACC_EMPTY);
  const live = useRef<Live>({ r, accD, accOk }); live.current = { r, accD, accOk };
  const last = useRef(''); const lastAt = useRef(0); const sending = useRef(false);
  // Picks up what was said to Siri: shortly after the app opens, every 45 seconds while it is open, and each time it comes back to the front.
  useEffect(() => {
    const go = () => { if (AppState.currentState === 'active') pull(); };
    const first = setTimeout(go, 3000); const t = setInterval(go, 45000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') go(); });
    return () => { clearTimeout(first); clearInterval(t); sub.remove(); };
  }, []);
  // Keeps the short summary online: worked out by a timer, and sent only when it changed and at most once a minute.
  useEffect(() => {
    const send = async () => {
      if (sending.current || AppState.currentState !== 'active' || !live.current.r.ready) return;
      sending.current = true;
      try {
        const body = await makeSnapshot(live.current); const text = JSON.stringify(body);
        if (text === last.current || Date.now() - lastAt.current < 55000) return;
        const { error } = await supabase.rpc('siri_set_snapshot', { p_body: body });
        if (!error) { last.current = text; lastAt.current = Date.now(); }
      } catch { /* tried again at the next turn of the timer */ } finally { sending.current = false; }
    };
    const first = setTimeout(send, 15000); const t = setInterval(send, 60000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  return null;
}
