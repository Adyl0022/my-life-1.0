import { Platform } from 'react-native';
import { cs } from './region';
import * as Notifications from 'expo-notifications';
import { setup, cancelPrefix, inQuiet, afterQuiet, Toggles } from './adhan';
import { remParse, taskRem } from './taskRemind';
import { nudgeDates } from './gentleDay';

export type PEvent = { id: number; name: string; date: string; remind: string; done: boolean; time?: string };

// One reminder per Planner event, at 9 am on the day it is due (On the day), the day before, or a week before.
export async function syncEventAlerts(events: PEvent[], tg: Toggles): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('event-');
    if (!tg.ev) return;
    const now = Date.now(); const todo: { e: PEvent; at: Date; when: string }[] = [];
    for (const e of events || []) {
      if (e.done || !e.date || !e.remind || e.remind === 'None') continue;
      const [y, m, d] = e.date.split('-').map(Number); if (!y || !m || !d) continue;
      const rp = remParse(e.remind); if (!rp) continue;
      const tm = /^(\d{1,2}):(\d{2})$/.exec(e.time || '');
      let at = new Date(y, m - 1, d, tm && !rp.nine ? +tm[1] : 9, tm && !rp.nine ? +tm[2] : 0, 0);
      if (rp.day > 0) at.setDate(at.getDate() - rp.day); else if (tm && !rp.nine && rp.min > 0) at.setMinutes(at.getMinutes() - rp.min);
      at = afterQuiet(at, tg); if (at.getTime() <= now + 5000) continue;
      todo.push({ e, at, when: rp.day >= 7 ? 'in ' + (rp.day === 7 ? '1 week' : rp.day + ' days') : rp.day > 0 ? (rp.day === 1 ? 'tomorrow' : 'in ' + rp.day + ' days') : tm && !rp.nine && rp.min > 0 ? 'in ' + (rp.min % 60 === 0 ? (rp.min / 60) + (rp.min === 60 ? ' hour' : ' hours') : rp.min + ' minutes') : tm && !rp.nine ? 'now' : 'today' });
    }
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('events', { name: 'Event reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#6a4df0' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 50)) {
      await Notifications.scheduleNotificationAsync({
        identifier: 'event-' + t.e.id + '-' + t.at.getTime(),
        content: { title: t.e.name, body: 'Event ' + t.when + '. Open Planner for details.', sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'events', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

export type PTask = { id: number; name: string; due?: string; time?: string; remind?: string; status?: string; auto?: string };

// One reminder per Planner task that has a date (unless None was chosen): at the time, 10 minutes or 1 hour before, or the day before. Without a time it is 9 am.
export async function syncPlannerTaskAlerts(tasks: PTask[], tg: Toggles): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('ptask-');
    if (!tg.ev) return;
    const now = Date.now(); const todo: { e: PTask; at: Date; label: string }[] = [];
    for (const e of tasks || []) {
      const want = taskRem(e); if (e.status === 'done' || !e.due || want === 'None') continue;
      const [y, m, d] = e.due.split('-').map(Number); if (!y || !m || !d) continue;
      const tm = /^(\d{1,2}):(\d{2})$/.exec(e.time || ''); const hh = tm ? +tm[1] : 9; const mm = tm ? +tm[2] : 0;
      let at = new Date(y, m - 1, d, hh, mm, 0);
      const rp = remParse(want); if (!rp) continue;
      if (rp.day > 0) at.setDate(at.getDate() - rp.day); else if (tm && rp.min > 0) at.setMinutes(at.getMinutes() - rp.min);
      at = afterQuiet(at, tg); if (at.getTime() <= now + 5000) continue;
      todo.push({ e, at, label: rp.day > 0 ? (rp.day === 1 ? 'Due tomorrow' : 'Due in ' + rp.day + ' days') : tm && rp.min > 0 ? 'Due in ' + (rp.min % 60 === 0 ? (rp.min / 60) + (rp.min === 60 ? ' hour' : ' hours') : rp.min + (rp.min === 1 ? ' minute' : ' minutes')) : tm ? 'Due now' : 'Due today' });
    }
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('ptasks', { name: 'Task reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#6a4df0' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 40)) {
      await Notifications.scheduleNotificationAsync({
        identifier: 'ptask-' + t.e.id + '-' + t.at.getTime(),
        content: { title: t.e.name, body: t.label + '. Open Planner to tick it off.', sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'ptasks', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

// Al-Ma'thurat reminders, every morning and every evening. Only scheduled when notifications are already allowed.
export async function syncZikirAlerts(tg: Toggles): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('zikir-');
    if (!tg.zk) return;
    const p = await Notifications.getPermissionsAsync(); if (p.status !== 'granted') return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('zikir', { name: 'Daily zikir', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#6a4df0' });
    const slots: [string, number, number, string][] = [['morning', 6, 30, 'Morning Al-Ma\'thurat'], ['evening', 17, 30, 'Evening Al-Ma\'thurat']];
    for (const [k, h, m, title] of slots) {
      if (inQuiet(new Date(2000, 0, 1, h, m), tg)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: 'zikir-' + k,
        content: { title, body: 'Time for your ' + (k === 'morning' ? 'morning' : 'evening') + ' zikir. Open Islamic Hub.', sound: false },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: h, minute: m, channelId: 'zikir', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

// One reminder to back up, 30 days after the last backup (or 30 days from now if there has never been one).
export async function syncBackupAlert(on: boolean, last: number): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('backup-');
    if (!on) return;
    const p = await Notifications.getPermissionsAsync(); if (p.status !== 'granted') return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('backup', { name: 'Backup reminder', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#6a4df0' });
    const base = new Date(last || Date.now()); base.setDate(base.getDate() + 30); base.setHours(10, 0, 0, 0);
    let at = base;
    if (at.getTime() <= Date.now() + 5000) { at = new Date(); at.setDate(at.getDate() + 1); at.setHours(10, 0, 0, 0); }
    await Notifications.scheduleNotificationAsync({
      identifier: 'backup-next',
      content: { title: 'Time for a backup', body: 'It has been a while. Save a copy of your data from Settings, Export.', sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'backup', delivery: 'alarmClock' } as any,
    });
  } catch (e) { /* ignore */ }
}

type RenData = { data?: Record<string, { renew?: { roadtax?: string; insurance?: string; licence?: string } }> };
// Road tax, insurance and driving licence: a reminder 30 days before, 7 days before and on the day, at 9 am.
export async function syncRenewAlerts(rec: RenData, tg: Toggles, on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('renew-');
    if (!on || !tg.ev) return;
    const now = Date.now(); const todo: { id: string; at: Date; title: string; body: string }[] = [];
    const L: [string, string][] = [['roadtax', 'Road tax'], ['insurance', 'Insurance'], ['licence', 'Driving licence']];
    Object.entries((rec && rec.data) || {}).forEach(([veh, v], vi) => {
      const rn = (v && v.renew) || {};
      L.forEach(([k, lab]) => {
        const s = (rn as any)[k] as string | undefined; if (!s) return;
        const [y, m, d] = s.split('-').map(Number); if (!y || !m || !d) return;
        ([[30, 'in 30 days'], [7, 'in 7 days'], [0, 'today']] as [number, string][]).forEach(([back, when]) => {
          const at = new Date(y, m - 1, d - back, 9, 0, 0);
          if (at.getTime() <= now + 5000 || inQuiet(at, tg)) return;
          todo.push({ id: 'renew-' + vi + '-' + k + '-' + back, at, title: lab + ' ' + (back === 0 ? 'expires today' : 'expires ' + when), body: (veh ? veh + '. ' : '') + 'Open My Record to see the date.' });
        });
      });
    });
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('renewals', { name: 'Renewal reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ff8fab' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 30)) {
      await Notifications.scheduleNotificationAsync({
        identifier: t.id,
        content: { title: t.title, body: t.body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'renewals', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

// Documents: reminders chosen in Documents > Settings (for example 90, 30, 14 and 7 days before, and on the day), at the time chosen there.
// A paper whose own reminder is None is left out. A paper's own earlier reminder (1 week to 6 months) is added on top.
export async function syncDocAlerts(store: { docs?: { id: string; title: string; expiry?: string; remind?: string; lock?: boolean }[] }, tg: Toggles, on: boolean, rem?: { on: boolean; days: number[]; day0: boolean; time: string }): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('doc-');
    const r = rem || { on: true, days: [90, 30, 14, 7], day0: true, time: '09:00' };
    if (!on || !tg.ev || !r.on) return;
    const OWN: Record<string, number> = { '1w': 7, '1m': 30, '3m': 90, '6m': 180 };
    const tm = /^(\d{1,2}):(\d{2})$/.exec(r.time || ''); const hh = tm ? Math.min(23, +tm[1]) : 9, mm = tm ? Math.min(59, +tm[2]) : 0;
    const now = Date.now(); const todo: { id: string; at: Date; title: string; body: string }[] = [];
    const words = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n >= 60 && n % 30 === 0 ? 'in ' + n / 30 + ' months' : n === 30 ? 'in 1 month' : n === 7 ? 'in 1 week' : 'in ' + n + ' days');
    ((store && store.docs) || []).forEach((dc) => {
      const s = dc.expiry; if (!s || dc.remind === 'off') return;
      const [y, m, d] = s.split('-').map(Number); if (!y || !m || !d) return;
      const own = OWN[dc.remind || ''];
      const set = new Set<number>(r.days || []); if (own) set.add(own); if (r.day0) set.add(0);
      set.forEach((back) => {
        const at = new Date(y, m - 1, d - back, hh, mm, 0);
        if (at.getTime() <= now + 5000 || inQuiet(at, tg)) return;
        // A locked paper keeps its name out of the notification.
        const nm = dc.lock ? 'A locked paper' : dc.title;
        todo.push({ id: 'doc-' + dc.id + '-' + back, at, title: back === 0 ? nm + ' expires today' : nm + ' expires ' + words(back), body: 'Open Documents to see it.' });
      });
    });
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('renewals', { name: 'Renewal reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ff8fab' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 60)) {
      await Notifications.scheduleNotificationAsync({
        identifier: t.id,
        content: { title: t.title, body: t.body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'renewals', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

// Subscriptions: a 9 am reminder before each coming charge (and on the day), for the next 3 charges of each one. A free trial warns before it turns into a payment.
export async function syncSubAlerts(store: { subs?: any[] }, tg: Toggles, on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('sub-');
    if (!on || !tg.ev) return;
    const { nextCharge, addCycle, ymd, num, rm } = await import('./subs');
    const now = Date.now(); const today = ymd(new Date()); const todo: { id: string; at: Date; title: string; body: string }[] = [];
    ((store && store.subs) || []).forEach((s: any) => {
      if (s.status === 'paused' || s.status === 'cancelled') return;
      let d = nextCharge(s, today); if (!d) return;
      for (let k = 0; k < 3; k++, d = addCycle(d, s.cycle)) {
        const [y, m, dd] = d.split('-').map(Number); const trial = !!s.trial && k === 0; const p = rm(num(s.price));
        const list: [number, string][] = [[0, 'today']]; if (s.remind > 0) list.unshift([s.remind, s.remind === 1 ? 'tomorrow' : 'in ' + s.remind + (s.remind === 7 ? ' days' : ' days')]);
        list.forEach(([back, when]) => {
          const at = new Date(y, m - 1, dd - back, 9, 0, 0); if (at.getTime() <= now + 5000 || inQuiet(at, tg)) return;
          todo.push({ id: 'sub-' + s.id + '-' + d + '-' + back, at, title: trial ? s.name + ' free trial ends ' + when : s.name + ' charges ' + when, body: trial ? 'Cancel it now if you do not want to pay ' + p + '. Open Subscriptions.' : p + '. Open Subscriptions to see it.' });
        });
      }
    });
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('subs', { name: 'Subscription reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#7c9cff' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 30)) {
      await Notifications.scheduleNotificationAsync({ identifier: t.id, content: { title: t.title, body: t.body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'subs', delivery: 'alarmClock' } as any });
    }
  } catch (e) { /* ignore */ }
}

// Personal Collection: a 9 am reminder on the due date of money or things you lent or borrowed, and 30 days before a gadget's warranty ends.
export async function syncColAlerts(col: { items?: any[]; loans?: any[] }, tg: Toggles, on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('col-');
    if (!on || !tg.ev) return;
    const now = Date.now(); const todo: { id: string; at: Date; title: string; body: string }[] = [];
    const at9 = (s: string, back: number) => { const [y, m, d] = String(s || '').split('-').map(Number); if (!y || !m || !d) return null; const t = new Date(y, m - 1, d - back, 9, 0, 0); return t.getTime() <= now + 5000 || inQuiet(t, tg) ? null : t; };
    ((col && col.loans) || []).forEach((l) => {
      if (l.done || !l.due || l.remind === 'off') return;
      const what = l.what === 'money' ? cs() + Math.max(0, (parseFloat(String(l.amount).replace(',', '.')) || 0) - (l.pays || []).reduce((t: number, p: any) => t + (p.a > 0 ? p.a : 0), 0)) : l.title;
      const lead = l.remind === '3d' ? 3 : 0; const t = at9(l.due, lead); if (!t) return;
      const when = lead ? 'Due in 3 days' : 'Due today';
      todo.push({ id: 'col-loan-' + l.id, at: t, title: l.dir === 'lent' ? when + ': ' + l.who + ' should return ' + what : when + ': return ' + what + ' to ' + l.who, body: 'Open Lent & Borrowed to mark it returned.' });
    });
    ((col && col.items) || []).forEach((x) => {
      if (x.cat !== 'gadget' || !x.warranty) return; const t = at9(x.warranty, 30); if (!t) return;
      todo.push({ id: 'col-warr-' + x.id, at: t, title: x.name + ' warranty ends in 30 days', body: 'Check it now if anything needs fixing.' });
    });
    if (!todo.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('renewals', { name: 'Renewal reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ff8fab' });
    for (const t of todo.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 30)) {
      await Notifications.scheduleNotificationAsync({ identifier: t.id, content: { title: t.title, body: t.body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: t.at, channelId: 'renewals', delivery: 'alarmClock' } as any });
    }
  } catch (e) { /* ignore */ }
}

// Every Sunday at 8 pm: a nudge to look at the weekly review in Insights. Only when notifications are already allowed.
export async function syncWeekAlert(tg: Toggles): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('week-');
    if (!tg.ev) return;
    const p = await Notifications.getPermissionsAsync(); if (p.status !== 'granted') return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('week', { name: 'Weekly review', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#7c9cff' });
    await Notifications.scheduleNotificationAsync({
      identifier: 'week-review',
      content: { title: 'Your week in My Life 1.0', body: 'See how your week went. Open Insights and tap Week.', sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 20, minute: 0, channelId: 'week', delivery: 'alarmClock' } as any,
    });
  } catch (e) { /* ignore */ }
}

// Older versions could schedule reminders that this version no longer has. Clear any that are still waiting on the phone.
export async function clearOldAlerts(): Promise<void> {
  if (Platform.OS === 'web') return;
  try { await cancelPrefix('med-'); } catch (e) { /* ignore */ }
}

// Optional daily Relax reminder at a time the person sets.
export async function syncRelaxAlert(time: string | undefined, on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('rlx-rem');
    const t = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    if (!on || !t) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('relax', { name: 'Relax reminder', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#8fe9e2' });
    await Notifications.scheduleNotificationAsync({
      identifier: 'rlx-rem',
      content: { title: 'Time to relax', body: 'A few quiet minutes: breathe or meditate in Habit & Health.', sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: +t[1], minute: +t[2], channelId: 'relax', delivery: 'alarmClock' } as any,
    });
  } catch (e) { /* ignore */ }
}
// A daily nudge at 8:30 pm for each running experiment that has its reminder on, so a day is not forgotten.
export async function syncExpAlerts(list: { id: string; title: string; day: number; days: number }[], on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('exp-rem');
    if (!on || !list.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('experiments', { name: 'Experiment reminders', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#7df0c6' });
    for (const x of list) {
      await Notifications.scheduleNotificationAsync({
        identifier: 'exp-rem-' + x.id,
        content: { title: 'Experiment: ' + x.title, body: 'Day ' + x.day + ' of ' + x.days + '. Log today in Habit & Health so it counts.', sound: false },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 30, channelId: 'experiments' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}
// A soft bell when a meditation ends, in case the screen has locked.
export async function scheduleRelaxEnd(seconds: number): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('rlx-end');
    if (!(await setup())) return;
    // Own channel with higher importance so the bell sounds and shows on a locked screen.
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('relax-end', { name: 'Relax timer finished', importance: Notifications.AndroidImportance.HIGH, lightColor: '#8fe9e2', vibrationPattern: [0, 250, 150, 250] });
    await Notifications.scheduleNotificationAsync({
      identifier: 'rlx-end',
      content: { title: 'Session complete', body: 'Well done. Take a moment before you carry on.', sound: true },
      // alarmClock delivery: the phone cannot hold the notification back while the screen is off (same as the other reminders).
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + Math.max(5, Math.round(seconds)) * 1000), channelId: 'relax-end', delivery: 'alarmClock' } as any,
    });
  } catch (e) { /* ignore */ }
}
export async function cancelRelaxEnd(): Promise<void> {
  if (Platform.OS === 'web') return;
  try { await cancelPrefix('rlx-end'); } catch (e) { /* ignore */ }
}

// Two days before the estimated period, at 9 am. The text is deliberately plain so nothing private shows on the lock screen.
export async function syncCycleAlert(daysTo: number | null, on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('cyc-');
    if (!on || daysTo == null) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('cycle', { name: 'Personal reminder', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#ff8fab' });
    const at = new Date(); at.setDate(at.getDate() + daysTo - 2); at.setHours(9, 0, 0, 0);
    if (at.getTime() <= Date.now() + 5000) return;
    await Notifications.scheduleNotificationAsync({
      identifier: 'cyc-next',
      content: { title: 'Reminder from My Life 1.0', body: 'Open My Life 1.0 to see your reminder.', sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'cycle', delivery: 'alarmClock' } as any,
    });
  } catch (e) { /* ignore */ }
}

// Health Insights: one gentle reminder, at 6 pm today (or tomorrow when it is already late), only while a warning marked Important is showing. The text is plain so nothing private shows on a lock screen.
export const hwTarget = () => { const at = new Date(); at.setHours(18, 0, 0, 0); if (at.getTime() <= Date.now() + 60000) at.setDate(at.getDate() + 1); return at; };
export async function syncHealthAlert(on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('hw-');
    if (!on) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('health', { name: 'Health Insights', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#ff8fab' });
    await Notifications.scheduleNotificationAsync({
      identifier: 'hw-important',
      content: { title: 'Health check from My Life 1.0', body: 'Open My Life 1.0 to see your health check.', sound: false },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: hwTarget(), channelId: 'health' } as any,
    });
  } catch (e) { /* ignore */ }
}

// A reminder set inside a note (Notes & Reminders). It rings at the exact time the person chose, so quiet hours and the Planner switch do not hold it back.
export type NoteRem = { id: number; t: string; s: string; rm?: number; rd?: boolean; ra?: number[] };
const AHEAD = (m: number) => (m >= 1440 ? (m / 1440 === 1 ? 'tomorrow' : 'in ' + m / 1440 + ' days') : m >= 60 ? 'in ' + (m / 60 === 1 ? '1 hour' : m / 60 + ' hours') : 'in ' + m + ' minutes');
export async function syncNoteAlerts(notes: NoteRem[], on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('note-');
    if (!on) return;
    const now = Date.now();
    const todo: { id: string; at: number; title: string; body: string }[] = [];
    for (const n of (notes || []).filter((x) => x.rm && !x.rd)) {
      const line = (n.s || '').split('\n').map((x) => x.replace(/^\s*([☐☑]|•|\d+\.)\s*/, '').trim()).find(Boolean) || '';
      const title = (n.t || '').trim() || 'Reminder';
      todo.push({ id: 'note-' + n.id + '-' + n.rm, at: n.rm as number, title, body: line.slice(0, 120) || 'Open Notes & Reminders for your note.' });
      for (const m of (n.ra || []).filter((v) => v > 0 && v <= 10080).slice(0, 5)) todo.push({ id: 'note-' + n.id + '-' + n.rm + '-b' + m, at: (n.rm as number) - m * 60000, title, body: 'Coming up ' + AHEAD(m) + (line ? ' · ' + line.slice(0, 80) : '') });
    }
    const list = todo.filter((x) => x.at > now + 5000).sort((a, b) => a.at - b.at).slice(0, 60);
    if (!list.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('notes', { name: 'Note reminders', importance: Notifications.AndroidImportance.HIGH, lightColor: '#ffc46b' });
    for (const n of list) {
      await Notifications.scheduleNotificationAsync({
        identifier: n.id,
        content: { title: n.title, body: n.body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at), channelId: 'notes', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}

// Gentle Day nudge: one quiet reminder a day at the time the person chose, for the next 14 days, never on a rest day.
// It is set again each time the app opens, so it keeps going while the app is used.
export async function syncGentleNudge(on: boolean, time: string, rest: string[]): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await cancelPrefix('gentle-');
    if (!on) return;
    const dates = nudgeDates(time, rest, new Date(), 14); if (!dates.length) return;
    if (!(await setup())) return;
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('gentle', { name: 'Gentle Day', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#ffc46b' });
    for (const d of dates) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      await Notifications.scheduleNotificationAsync({
        identifier: 'gentle-' + k,
        content: { title: 'A few small things for today', body: 'Open Gentle Day when you are ready. No pressure.', sound: false },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d, channelId: 'gentle', delivery: 'alarmClock' } as any,
      });
    }
  } catch (e) { /* ignore */ }
}
