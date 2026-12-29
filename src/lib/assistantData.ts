import { mergeVeh, VEH_KEY, VMode } from './vehicleSpend';
import { partsOf } from './partsOf';
import { odoEstimate, taskState } from './maintTasks';
import { goalSaved } from './savings';
import { useEffect } from 'react';
import { useStored, getItem, getItemStrict, setItem } from './store';
import { HEMPTY, HData, keyOfDate, dateOf, cupsGoal, getDay, bestStreakAll, BLANK } from './habit';
import { DEBT_EMPTY, DebtData, debtSummary, ymOf } from './debts';
import { commitFor, calcLeft } from './moneyLeft';
import { PUASA_EMPTY, PuasaData } from './fasting';
import { Fin, Pl, scoreParts, lifeScore, incomeOf, Core } from './insights';
import { TG_DEFAULT, Toggles } from './adhan';
import { SUB_EMPTY, dueOf as subDue, monthlyTotal as subMonthly, type SubStore } from './subs';
import { leftOf } from './collection';
import { DocStore, EMPTY_DOCS, typeOf, daysLeft, validDate } from './documents';
import { ColStore, EMPTY_COL } from './collection';
import { LockCfg, LOCK_OFF, useLock, loadLock } from './lock';

// Everything the Assistant knows comes from here: the same saved data the rest of the app uses.
const ymdS = () => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
export type Real = {
  ready: boolean;
  hd: HData; goal: number; cupGoal: number; steps: number; cups: number; sleep: number; mood: number; // mood 1 to 5, 0 = not logged
  score: number; streak: number;
  fin: Fin; income: number; spendToday: number; spendMonth: number; cats: Record<string, number>; hasSpend: boolean;
  tasks: { n: string; d: string; s: string }[]; events: { n: string; d: string }[];
  hasVehicle: boolean; odo: number; kmMonth: number | null; kmLast: number | null; mtcMonth: number; nextSvc: number | null; nextSvcName: string;
  debts: DebtData; puasa: PuasaData;
  tg: Toggles; lock: LockCfg;
  P: [string, number, number][]; // prayer times today, empty when the place is not known yet
  spends: { id: number; name: string; cat: string; amt: number; date: string }[]; days: Record<string, { mood: number; cups: number; sleep: number; steps: number }>;
  noteList: { t: string; s: string; rm?: number; rd?: boolean }[];
  plTasks: { id: number; name: string; due: string; time: string; prio: string; status: string; doneAt: string; note: string; cat: string; steps: number; stepsDone: number; repeat: boolean }[]; plEvents: { id: number; name: string; date: string; time: string; done: boolean }[];
  parts: { k: string; label: string; pct: number; detail: string }[]; allow: number;
  subs: { name: string; price: number; cycle: string; next: string; n: number; trial: boolean }[]; subsMonth: number; docs: { title: string; type: string; expiry: string; n: number | null }[]; loans: { dir: string; what: string; who: string; title: string; amount: number; left?: number; due: string; done: boolean }[]; itemsN: number; lessons: { tag: string; title: string; text: string; id: number; date: string }[];
  renews: { t: string; v: string; d: string }[]; // road tax, insurance and licence of every vehicle
  jobs: { n: string; v: string; part: boolean; level: number; dueIn: number | null; kmLeft: number | null }[]; // every repeat job and part of every vehicle
  warr: { n: string; d: string }[]; // warranties of the things you own
  incomeLast: number; commit: number; limits: Record<string, number>; goals: { id: number; name: string; target: number; place: string; due: string; saved: number }[];
};

import { SERVICES } from './subs';
const td = () => keyOfDate(new Date());
function incomeLastMonth(fin: any): number { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); const row = (fin && fin.inc && fin.inc[k]) || {}; return Object.keys(row).reduce((a, n) => a + (Number(row[n]) || 0), 0); }
const num = (x: any) => (typeof x === 'number' && isFinite(x) ? x : 0);

type RecVeh = { readings?: { date: string; odo: number }[]; exps?: { name: string; amt: number; date: string }[]; parts?: { name: string; odo: number; life: number }[] };
type RecData = { cats: string[]; sel: number; data: Record<string, RecVeh>; nextId: number };

function kmBetween(sorted: { date: string; odo: number }[], from: string, to: string): number | null {
  const inR = sorted.filter((r) => r.date >= from && r.date < to); if (!inR.length) return null;
  const before = sorted.filter((r) => r.date < from);
  if (before.length) return Math.max(0, inR[inR.length - 1].odo - before[before.length - 1].odo);
  if (inR.length >= 2) return Math.max(0, inR[inR.length - 1].odo - inR[0].odo);
  return null;
}

export function useReal(P: [string, number, number][]): Real {
  const [hd, , o1] = useStored<HData>('ml_habit', HEMPTY);
  const [fin0, , o2] = useStored<Fin>('ml_finance', { inc: {}, spends: [] } as any);
  const [rec0] = useStored<any>('ml_record', { data: {} });
  const [vm0] = useStored<VMode>(VEH_KEY, 'ask');
  const fin = { ...fin0, spends: mergeVeh(fin0 && fin0.spends, rec0, vm0) } as Fin;
  const [nts] = useStored<{ notes: any[] }>('ml_notes', { notes: [] });
  const [pl, , o3] = useStored<Pl>('ml_planner', { events: [], tasks: [] } as any);
  const [rec, , o4] = useStored<RecData>('ml_record', { cats: ['Motorcycle'], sel: 0, data: {}, nextId: 1 });
  const [tas, , o5] = useStored<{ day: string; total: number }>('ml_tasbih', { day: '', total: 0 });
  const [debts, , o6] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const [sav, , o9] = useStored<any>('ml_savings', { goals: [], nextId: 1 });
  const [puasa, , o7] = useStored<PuasaData>('ml_puasa', PUASA_EMPTY);
  const [tgRaw, , o8] = useStored<Partial<Toggles>>('ml_toggles', {});
  const [dcs] = useStored<DocStore>('ml_documents', EMPTY_DOCS);
  const [col] = useStored<ColStore>('ml_collection', EMPTY_COL);
  const [sbs] = useStored<SubStore>('ml_subs', SUB_EMPTY);
  const { cfg: lockRaw } = useLock();
  useEffect(() => { loadLock(); }, []);
  const ready = o1 && o2 && o3 && o4 && o5 && o6 && o7 && o8 && o9;

  const t = getDay(hd, 0); const cg = cupsGoal(hd);
  const core: Core = { hd, fin, pl, rec: { data: (rec.data || {}) as any }, tas, debts, puasa, sav: ((sav && sav.goals) ? sav : { goals: [], nextId: 1 }), off: {}, setOff: () => {} };
  const spends = (fin && fin.spends) || [];
  const ym = ymOf(new Date()); const today = td();
  let spendToday = 0, spendMonth = 0; const cats: Record<string, number> = {};
  spends.filter((x) => x.cat !== 'Savings').forEach((x) => { const a = num(x.amt); if (x.date === today) spendToday += a; if ((x.date || '').slice(0, 7) === ym) { spendMonth += a; const c = x.cat || 'Other'; cats[c] = (cats[c] || 0) + a; } });

  const vname = (rec.cats && rec.cats[rec.sel]) || (rec.cats && rec.cats[0]) || 'Motorcycle';
  const v: RecVeh = (rec.data && rec.data[vname]) || {};
  const sorted = (v.readings || []).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const now = new Date(); const pad = (n: number) => String(n).padStart(2, '0');
  const a0 = new Date(now.getFullYear(), now.getMonth(), 1), a1 = new Date(now.getFullYear(), now.getMonth() + 1, 1), b0 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const k = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-01';
  const odo = sorted.length ? sorted[sorted.length - 1].odo : 0;
  const mtcMonth = (v.exps || []).filter((x) => (x.date || '').slice(0, 7) === ym).reduce((a, x) => a + num(x.amt), 0);
  let nextSvc: number | null = null, nextSvcName = '';
  partsOf(v).forEach((p) => { const due = num(p.odo) + num(p.life); if (p.life > 0 && (nextSvc == null || due < nextSvc)) { nextSvc = due; nextSvcName = p.name; } });

  return {
    ready, hd, goal: hd.goal || 8000, cupGoal: cg, steps: t.steps, cups: t.cups, sleep: t.sleep, mood: t.mood >= 0 ? t.mood + 1 : 0,
    score: lifeScore(scoreParts(core, false)), streak: bestStreakAll(hd),
    fin: fin as Fin, income: incomeOf(core), spendToday: Math.round(spendToday * 100) / 100, spendMonth: Math.round(spendMonth * 100) / 100, cats, hasSpend: spends.length > 0,
    tasks: ((pl && pl.tasks) || []).map((x: any) => ({ n: x.name, d: x.due || '', s: x.status })), events: ((pl && pl.events) || []).filter((e: any) => !e.done).map((e: any) => ({ n: e.name, d: e.date })),
    hasVehicle: sorted.length > 0, odo, kmMonth: kmBetween(sorted, k(a0), k(a1)), kmLast: kmBetween(sorted, k(b0), k(a0)), mtcMonth: Math.round(mtcMonth * 100) / 100, nextSvc, nextSvcName,
    debts, puasa, tg: { ...TG_DEFAULT, ...tgRaw }, lock: lockRaw, P,
    goals: ((sav && sav.goals) || []).map((g: any) => ({ id: g.id, name: g.name, target: g.target, place: g.place || '', due: g.due || '', saved: goalSaved(g, spends as any, debts) })),
    spends: spends as any, days: (hd.days || {}) as any,
    plTasks: ((pl && pl.tasks) || []).map((x: any) => ({ id: x.id, name: x.name, due: x.due || '', time: x.time || '', prio: x.prio || 'Medium', status: x.status, doneAt: x.doneAt || '', note: x.note || '', cat: x.cat || '', steps: (x.steps || []).length, stepsDone: (x.steps || []).filter((z: any) => z.done).length, repeat: !!x.repeat && x.repeat !== 'none' })),
    noteList: ((nts && nts.notes) || []).map((n: any) => ({ t: n.t || '', s: n.s || '', rm: n.rm, rd: n.rd })),
    plEvents: ((pl && pl.events) || []).map((e: any) => ({ id: e.id, name: e.name, date: e.date, time: e.time || '', done: !!e.done })),
    parts: scoreParts(core, false).map((x) => ({ k: x.k, label: x.label, pct: x.pct, detail: x.detail })), allow: (() => { try { const inc = incomeOf(core); return inc > 0 ? calcLeft({ ym, income: inc, commit: commitFor(debts, ym), spends: spends as any }).allowance : 0; } catch (e) { return 0; } })(),
    docs: ((dcs && dcs.docs) || []).map((d) => ({ title: d.title || '', type: typeOf(d.type).label, expiry: d.expiry || '', n: d.expiry && validDate(d.expiry) ? daysLeft(d.expiry) : null })),
    loans: ((col && col.loans) || []).map((l) => ({ dir: l.dir, what: l.what, who: l.who || '', title: l.title || '', left: leftOf(l), amount: parseFloat(String(l.amount || '0').replace(',', '.')) || 0, due: l.due || '', done: !!l.done })),
    renews: Object.keys((rec.data || {}) as any).flatMap((v) => { const r = ((rec.data as any)[v] || {}).renew || {}; return [['roadtax', 'Road tax'], ['insurance', 'Insurance'], ['licence', 'Driving licence']].filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(r[k] || '')).map(([k, t]) => ({ t, v, d: r[k] as string })); }),
    jobs: Object.keys((rec.data || {}) as any).flatMap((v) => {
      const d = (rec.data as any)[v] || {}; const oe = odoEstimate(d);
      const now2 = ((d.tasks || []) as any[]).filter((t) => t && t.name && t.last).map((t) => { const s = taskState(t, oe.odo, oe.est); return { n: t.name as string, v, part: t.kind === 'part', level: s.level as number, dueIn: t.days > 0 ? s.dueIn : null, kmLeft: s.kmLeft }; });
      const old = ((d.parts || []) as any[]).filter((p) => p && p.name && p.life > 0 && p.odo != null && oe.odo > 0).map((p) => { const left = p.life - (oe.odo - p.odo); return { n: p.name as string, v, part: true, level: left < 0 ? 2 : left <= 300 ? 1 : 0, dueIn: null, kmLeft: left as number | null }; });
      return [...now2, ...old];
    }),
    warr: ((col && col.items) || []).filter((x) => validDate(x.warranty || '')).map((x) => ({ n: x.name, d: x.warranty })),
    itemsN: ((col && col.items) || []).length,
    subs: ((sbs && sbs.subs) || []).filter((s) => !s.status || s.status === 'active').map((s) => { const d = subDue(s, ymdS()); return { name: s.name, price: parseFloat(s.price) || 0, cycle: s.cycle, next: d.date, n: d.days, trial: !!s.trial }; }), subsMonth: subMonthly((sbs && sbs.subs) || []),
    lessons: ((col && col.lessons) || []) as any,
    incomeLast: incomeLastMonth(fin), commit: commitFor(debts, ym), limits: ((fin as any).limits || {}) as Record<string, number>,
  };
}

// Writes what the Assistant was asked to save into the same places the screens use.
export async function persist(a: any): Promise<void> {
  const today = td(); const id = Date.now();
  if (a.type === 'spend') {
    const f: any = await getItemStrict('ml_finance', { inc: {}, cnt: {}, spends: [], nextId: 1 }); if (f === null) return;
    const nid = f.nextId || 1;
    await setItem('ml_finance', { ...f, spends: [{ id: nid, name: a.name, cat: a.cat, amt: a.amt, date: a.date || today, ...(a.note ? { note: a.note } : {}), ...(a.acc ? { acc: a.acc } : {}) }, ...(f.spends || [])], nextId: nid + 1 });
  } else if (a.type === 'plan') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    const at: Record<string, string> = {}; (a.items as any[]).forEach((x) => { at[x.id] = x.time; });
    await setItem('ml_planner', { ...p, tasks: (p.tasks || []).map((t: any) => (at[t.id] && t.status !== 'done' ? { ...t, due: a.date, time: at[t.id] } : t)).concat((a.add || []).map((x: any, i: number) => ({ id: (p.nextId || 1) + i, name: x.name, note: '', prio: 'Medium', due: a.date, time: x.time, cat: (p.cats && p.cats[0]) || 'Tasks', status: 'todo' }))), nextId: (p.nextId || 1) + (a.add || []).length });
  } else if (a.type === 'many') {
    // Several entries from one message, one after the other so none of them overwrites another.
    const y = new Date(); y.setDate(y.getDate() - 1); const tm = new Date(); tm.setDate(tm.getDate() + 1);
    for (const x of a.items as any[]) {
      if (x.k === 'spend') await persist({ type: 'spend', name: x.name, cat: x.cat, amt: x.amt, date: x.ydy ? keyOfDate(y) : today });
      else if (x.k === 'inc') await persist({ type: 'inc', name: x.name, amt: x.amt });
      else if (x.k === 'cups') { const h: any = await getItemStrict('ml_habit', HEMPTY); if (h !== null) await persist({ type: 'cups', c: ((((h.days || {})[today]) || {}).cups || 0) + x.n }); }
      else if (x.k === 'sleep') await persist({ type: 'sleep', h: x.h });
      else if (x.k === 'steps') await persist({ type: 'steps', n: x.n });
      else if (x.k === 'mood') await persist({ type: 'mood', v: x.v });
      else if (x.k === 'task') await persist({ type: 'task', name: x.name, due: x.tmr ? keyOfDate(tm) : '' });
    }
  } else if (a.type === 'inc') {
    const f: any = await getItemStrict('ml_finance', { inc: {}, cnt: {}, spends: [], nextId: 1 }); if (f === null) return;
    const ym = ymOf(new Date()); const inc = { ...(f.inc || {}) }; const row = { ...(inc[ym] || {}) };
    row[a.name] = (row[a.name] || 0) + a.amt; inc[ym] = row;
    await setItem('ml_finance', { ...f, inc });
  } else if (a.type === 'mtc' || a.type === 'odo') {
    const r: any = await getItemStrict('ml_record', { cats: ['Motorcycle'], sel: 0, data: {}, nextId: 1 }); if (r === null) return;
    const cats = r.cats && r.cats.length ? r.cats : ['Motorcycle']; const name = cats[r.sel] || cats[0];
    const v = { readings: [], yreadings: [], exps: [], ...(r.data && r.data[name] || {}) };
    let nid = r.nextId || 1;
    if (a.type === 'mtc') { v.exps = [...v.exps, { id: nid++, name: a.name, amt: a.amt, date: today }]; if (a.odo) v.readings = [...v.readings, { id: nid++, date: today, odo: a.odo }]; }
    else v.readings = [...v.readings, { id: nid++, date: today, odo: a.val }];
    await setItem('ml_record', { ...r, cats, data: { ...(r.data || {}), [name]: v }, nextId: nid });
  } else if (a.type === 'steps' || a.type === 'sleep' || a.type === 'mood' || a.type === 'cups') {
    const h: any = await getItemStrict('ml_habit', HEMPTY); if (h === null) return;
    const cur = { ...BLANK, ...((h.days || {})[today] || {}) };
    if (a.type === 'steps') cur.steps = (cur.steps || 0) + a.n;
    if (a.type === 'sleep') { cur.sleep = a.h; if (a.bed && a.wake) { (cur as any).bed = a.bed; (cur as any).wake = a.wake; } }
    if (a.type === 'mood') cur.mood = a.v - 1;
    if (a.type === 'cups') cur.cups = a.c;
    await setItem('ml_habit', { ...h, days: { ...(h.days || {}), [today]: cur } });
  } else if (a.type === 'hab') {
    const h: any = await getItemStrict('ml_habit', HEMPTY); if (h === null) return;
    await setItem('ml_habit', { ...h, habits: (h.habits || []).map((x: any) => (x.id === a.id ? { ...x, dn: a.on ? [...x.dn.filter((d: string) => d !== today), today].slice(-500) : x.dn.filter((d: string) => d !== today) } : x)) });
  } else if (a.type === 'heart') {
    const h: any = await getItemStrict('ml_habit', HEMPTY); if (h === null) return;
    const n = new Date(); const at = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
    const r: any = { id: String(id), d: today, at }; if (a.bpm != null) r.bpm = a.bpm; if (a.sys != null && a.dia != null) { r.sys = a.sys; r.dia = a.dia; }
    await setItem('ml_habit', { ...h, heart: [...(h.heart || []), r].slice(-400) });
  } else if (a.type === 'xfer') {
    const d: any = await getItemStrict('ml_accounts', { accs: [], moves: [], nextId: 1 }); if (d === null) return;
    const nid = d.nextId || 1;
    await setItem('ml_accounts', { ...d, moves: [...(d.moves || []), { id: nid, date: today, kind: 'transfer', from: a.from, to: a.to, amt: a.amt }], nextId: nid + 1 });
  } else if (a.type === 'sub') {
    const sb: any = await getItemStrict('ml_subs', { subs: [], next: 1, no: [] }); if (sb === null) return;
    const nid = sb.next || 1; const sv = SERVICES.find((x) => x.re.test(a.name));
    await setItem('ml_subs', { ...sb, subs: [...(sb.subs || []), { id: nid, name: a.name, cat: sv ? sv.cat : 'other', price: String(a.price), cycle: a.cycle, next: a.next, remind: 3, trial: false, note: '', status: 'active', pay: '' }], next: nid + 1 });
  } else if (a.type === 'loan') {
    const c: any = await getItemStrict('ml_collection', { items: [], loans: [], lessons: [], next: 1 }); if (c === null) return;
    const nid = c.next || 1;
    await setItem('ml_collection', { ...c, loans: [...(c.loans || []), { id: nid, dir: a.dir, what: a.what, who: a.who, title: a.title || '', amount: a.amount || '', date: today, due: a.due || '', done: false, doneAt: '', note: '' }], next: nid + 1 });
  } else if (a.type === 'task') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    const nid = p.nextId || 1;
    await setItem('ml_planner', { ...p, nextId: nid + 1, tasks: [...(p.tasks || []), { id: nid, name: a.name, note: '', prio: a.prio || 'Medium', due: a.due || '', cat: (p.cats && p.cats[0]) || 'Tasks', status: 'todo' }] });
  } else if (a.type === 'event') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    const nid = p.nextId || 1;
    await setItem('ml_planner', { ...p, nextId: nid + 1, events: [...(p.events || []), { id: nid, name: a.name, date: a.date, remind: a.remind || '1 day before', done: false }] });
  } else if (a.type === 'taskdone') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    await setItem('ml_planner', { ...p, tasks: (p.tasks || []).map((x: any) => (x.id === a.id ? { ...x, status: 'done' } : x)) });
  } else if (a.type === 'undoTask') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    const mine = (p.tasks || []).filter((x: any) => x.name === a.name).sort((x: any, y: any) => y.id - x.id)[0];
    if (mine) await setItem('ml_planner', { ...p, tasks: (p.tasks || []).filter((x: any) => x.id !== mine.id) });
  } else if (a.type === 'undoEvent') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    const mine = (p.events || []).filter((x: any) => x.name === a.name && x.date === a.date).sort((x: any, y: any) => y.id - x.id)[0];
    if (mine) await setItem('ml_planner', { ...p, events: (p.events || []).filter((x: any) => x.id !== mine.id) });
  } else if (a.type === 'taskstatus') {
    const p: any = await getItemStrict('ml_planner', { events: [], tasks: [], cats: ['Tasks'], nextId: 1 }); if (p === null) return;
    await setItem('ml_planner', { ...p, tasks: (p.tasks || []).map((x: any) => (x.id === a.id ? { ...x, status: a.status } : x)) });
  } else if (a.type === 'undoSpend') {
    const f: any = await getItemStrict('ml_finance', { inc: {}, cnt: {}, spends: [], nextId: 1 }); if (f === null) return;
    await setItem('ml_finance', { ...f, spends: (f.spends || []).filter((x: any) => x.id !== a.id) });
  } else if (a.type === 'remind') {
    const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return;
    const id = n.seq || 1;
    await setItem('ml_notes', { notes: [{ id, t: a.title, s: '', c: 2, pin: false, u: Date.now(), r: '', rm: a.rm }, ...(n.notes || [])], seq: id + 1 });
  } else if (a.type === 'undoRemind') {
    const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return;
    const mine = (n.notes || []).find((x: any) => x.t === a.title && x.rm === a.rm);
    if (mine) await setItem('ml_notes', { ...n, notes: n.notes.filter((x: any) => x.id !== mine.id) });
  } else if (a.type === 'shop') {
    const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return;
    const lines = a.items.map((x: string) => '☐ ' + x).join('\n');
    const ex = (n.notes || []).find((x: any) => (x.t || '').trim().toLowerCase() === 'shopping list');
    if (ex) await setItem('ml_notes', { ...n, notes: n.notes.map((x: any) => (x.id === ex.id ? { ...x, s: (x.s ? x.s + '\n' : '') + lines, u: Date.now() } : x)) });
    else { const id = n.seq || 1; await setItem('ml_notes', { notes: [{ id, t: 'Shopping list', s: lines, c: 2, pin: false, u: Date.now(), r: '' }, ...(n.notes || [])], seq: id + 1 }); }
  } else if (a.type === 'undoShop') {
    const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return;
    const ex = (n.notes || []).find((x: any) => (x.t || '').trim().toLowerCase() === 'shopping list'); if (!ex) return;
    const drop = a.items.map((x: string) => '☐ ' + x); const keep = (ex.s || '').split('\n').filter((l: string) => drop.indexOf(l) < 0);
    if (!keep.join('').trim()) await setItem('ml_notes', { ...n, notes: n.notes.filter((x: any) => x.id !== ex.id) });
    else await setItem('ml_notes', { ...n, notes: n.notes.map((x: any) => (x.id === ex.id ? { ...x, s: keep.join('\n') } : x)) });
  } else if (a.type === 'note') {
    const n: any = await getItemStrict('ml_notes', { notes: [], seq: 1 }); if (n === null) return;
    const id = n.seq || 1;
    await setItem('ml_notes', { notes: [{ id, t: a.title || '', s: a.text, c: 6, pin: false, u: Date.now(), r: '' }, ...(n.notes || [])], seq: id + 1 });
  }
}
