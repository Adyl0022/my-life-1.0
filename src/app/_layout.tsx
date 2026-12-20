import { LiveHost } from '../components/LiveWork';
import { ShortAlertRunner } from '../components/ShortAlertRunner';
import { useDeviceNote } from '../lib/admin';
import { Stack, usePathname, useRouter } from 'expo-router';
import { DialogHost } from '../components/DialogHost';
import { OwnPhotoHost } from '../components/OwnPhotoHost';
import { useEffect, useRef, memo } from 'react';
import { bootMark, timed, heapMB, useMountLog, countRender } from '../lib/bootlog';
import { coalesced } from '../lib/coalesce';
import { BootLog } from '../components/BootLog';
import { trackModule } from '../lib/modules';
import { useRegion } from '../lib/region';
import { useHidden } from '../lib/hidden';
import { warmKey } from '../lib/secure';
warmKey();
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationBar } from 'expo-navigation-bar';
import { Platform, View, ActivityIndicator, AppState } from 'react-native';
import { Pressable } from '../components/Press';
import { useState } from 'react';
import { Text } from '../components/Txt';
import { usePrayer } from '../lib/prayer';
import { useStored, encryptExisting, warmStore } from '../lib/store';
import { useLockWatcher } from '../lib/lock';
import { SleepNowSync } from '../components/SleepNowSync';
import { LockScreen } from '../components/LockScreen';
import { AuthScreen } from '../components/AuthScreen';
import { useSession } from '../lib/auth';
import { useLicense, refreshLicense } from '../lib/license';
import { ActivationScreen } from '../components/ActivationScreen';
import { OnboardingGate } from '../components/OnboardingGate';
import { SensitiveConsent } from '../components/SensitiveConsent';
import { ModuleIntro } from '../components/ModuleIntro';
import { startSync, syncNow } from '../lib/sync';
import { DEBT_EMPTY, DebtData, syncDebtAlerts } from '../lib/debts';
import { cycleInfo } from '../lib/cycle';
import { syncTaskAlerts as _syncTaskAlerts } from '../lib/maintTasks';
import { useSubsG } from '../lib/subs';
import { expState } from '../lib/patterns';
import { healthWatch as _healthWatch } from '../lib/healthWatch';
import type { Exp } from '../lib/habit';
import { syncEventAlerts as _syncEventAlerts, syncPlannerTaskAlerts as _syncPlannerTaskAlerts, syncNoteAlerts as _syncNoteAlerts, syncZikirAlerts as _syncZikirAlerts, syncBackupAlert as _syncBackupAlert, syncRenewAlerts as _syncRenewAlerts, syncDocAlerts as _syncDocAlerts, syncSubAlerts as _syncSubAlerts, syncColAlerts as _syncColAlerts, syncWeekAlert as _syncWeekAlert, clearOldAlerts as _clearOldAlerts, syncRelaxAlert as _syncRelaxAlert, syncGentleNudge as _syncGentleNudge, syncExpAlerts as _syncExpAlerts, syncCycleAlert as _syncCycleAlert, syncHealthAlert as _syncHealthAlert, hwTarget, PEvent } from '../lib/alerts';
import { TG_DEFAULT, Toggles, allowPermissionPrompts, openPrompts, usePromptsOpen } from '../lib/adhan';
import { useFamily } from '../lib/family';
import { useFamTasks, useFamEvents } from '../lib/familyData';
import { syncFamilyAlerts as _syncFamilyAlerts } from '../lib/familyAlerts';
// TEMPORARY iPhone test: a group of reminder calls can be switched off from the test screen (to find what makes the phone close the app).
const grp = <F extends (...a: any[]) => any>(g: string, f: F): F => ((...a: any[]) => { const v = (globalThis as any).__AG; return v && v[g] === false ? Promise.resolve() : f(...a); }) as F;
const syncEventAlerts = timed('syncEventAlerts', grp('A', coalesced(_syncEventAlerts, 'syncEventAlerts')));
const syncPlannerTaskAlerts = timed('syncPlannerTaskAlerts', grp('A', coalesced(_syncPlannerTaskAlerts, 'syncPlannerTaskAlerts')));
const syncNoteAlerts = timed('syncNoteAlerts', grp('A', coalesced(_syncNoteAlerts, 'syncNoteAlerts')));
const syncZikirAlerts = timed('syncZikirAlerts', grp('A', coalesced(_syncZikirAlerts, 'syncZikirAlerts')));
const syncBackupAlert = timed('syncBackupAlert', grp('C', coalesced(_syncBackupAlert, 'syncBackupAlert')));
const syncRenewAlerts = timed('syncRenewAlerts', grp('C', coalesced(_syncRenewAlerts, 'syncRenewAlerts')));
const syncDocAlerts = timed('syncDocAlerts', grp('C', coalesced(_syncDocAlerts, 'syncDocAlerts')));
const syncTaskAlerts = timed('syncTaskAlerts', grp('C', coalesced(_syncTaskAlerts, 'syncTaskAlerts')));
const syncSubAlerts = timed('syncSubAlerts', grp('C', coalesced(_syncSubAlerts, 'syncSubAlerts')));
const syncColAlerts = timed('syncColAlerts', grp('C', coalesced(_syncColAlerts, 'syncColAlerts')));
const syncWeekAlert = timed('syncWeekAlert', grp('A', coalesced(_syncWeekAlert, 'syncWeekAlert')));
const clearOldAlerts = timed('clearOldAlerts', grp('A', coalesced(_clearOldAlerts, 'clearOldAlerts')));
const syncRelaxAlert = timed('syncRelaxAlert', grp('A', coalesced(_syncRelaxAlert, 'syncRelaxAlert')));
const syncGentleNudge = timed('syncGentleNudge', grp('A', coalesced(_syncGentleNudge, 'syncGentleNudge')));
const syncExpAlerts = timed('syncExpAlerts', grp('B', coalesced(_syncExpAlerts, 'syncExpAlerts')));
const syncCycleAlert = timed('syncCycleAlert', grp('B', coalesced(_syncCycleAlert, 'syncCycleAlert')));
const syncHealthAlert = timed('syncHealthAlert', grp('B', coalesced(_syncHealthAlert, 'syncHealthAlert')));
const healthWatch = timed('healthWatch', _healthWatch);
const syncFamilyAlerts = timed('syncFamilyAlerts', coalesced(_syncFamilyAlerts, 'syncFamilyAlerts'));

// Keeps prayer alerts scheduled after the user has opened Prayer Times once (never asks for location on first launch).
function Runner() { usePrayer(); return null; }
function PrayerSyncInner() {
  useMountLog('PrayerSync');
  const [last] = useStored<{ lat: number; lon: number; zone: string } | null>('ml_prayer_last', null);
  return Platform.OS !== 'web' && last ? <Runner /> : null;
}
// Re-plans debt due reminders whenever the app opens or the debts change.
function DebtSyncInner() {
  useMountLog('DebtSync');
  const [d, , ok] = useStored<DebtData>('ml_debts', DEBT_EMPTY);
  const hid = useHidden(); const fin = hid.on('finance');
  // The reminder text carries the currency, so wait until the chosen one is loaded and re-plan if it changes.
  const [rg, , rok] = useRegion();
  // Finance turned off: the due reminders are cleared too.
  useEffect(() => { if (ok && rok && hid.ready && Platform.OS !== 'web') syncDebtAlerts(fin ? d : { ...d, notify: false }); }, [ok, rok, rg.cur, hid.ready, fin, JSON.stringify(d)]);
  return null;
}
// Re-plans Planner event and daily zikir reminders when the app opens, or when events or the switches in Settings change.
function AlertSyncInner() {
  useMountLog('AlertSync');
  const [pl, , ok] = useStored<{ events: PEvent[]; tasks?: { id: number; name: string; due?: string; time?: string; remind?: string; status: string; doneAt?: string }[] }>('ml_planner', { events: [] });
  const [tg, , ok2] = useStored<Partial<Toggles>>('ml_toggles', {});
  const hid = useHidden();
  // A module that is turned off also stops its reminders.
  const t = { ...TG_DEFAULT, ...tg }; t.ev = t.ev && hid.on('planner'); t.zk = t.zk && hid.on('islamic');
  useEffect(() => { if (ok && ok2 && hid.ready && Platform.OS !== 'web') syncPlannerTaskAlerts(((pl && pl.tasks) || []).filter((x) => x.remind), t); }, [ok, ok2, hid.ready, JSON.stringify(((pl && pl.tasks) || []).filter((x) => x.remind).map((x) => [x.id, x.name, x.due, x.time, x.remind, x.status])), t.ev, t.qh]);
  useEffect(() => { if (ok && ok2 && hid.ready && Platform.OS !== 'web') syncEventAlerts(pl.events || [], t); }, [ok, ok2, hid.ready, JSON.stringify(pl.events || []), t.ev, t.qh]);
  useEffect(() => { if (ok2 && hid.ready && Platform.OS !== 'web') syncZikirAlerts(t); }, [ok2, hid.ready, t.zk, t.qh]);
  // Reminders written inside notes. Only the parts that matter for the alert are watched, so typing in a note does not re-plan them.
  const [nt, , okn] = useStored<{ notes?: { id: number; t: string; s: string; rm?: number; rd?: boolean; ra?: number[] }[] }>('ml_notes', { notes: [] });
  const noteRems = ((nt && nt.notes) || []).filter((n) => n.rm).map((n) => ({ id: n.id, t: n.t, s: (n.s || '').slice(0, 300), rm: n.rm, rd: n.rd, ra: n.ra }));
  useEffect(() => { if (okn && hid.ready && Platform.OS !== 'web') syncNoteAlerts(noteRems, hid.on('planner')); }, [okn, hid.ready, JSON.stringify(noteRems)]);
  useEffect(() => { if (ok2 && Platform.OS !== 'web') syncWeekAlert({ ...t, ev: tg.ev !== false }); }, [ok2, tg.ev]);
  const [hb, , okh] = useStored<{ days?: Record<string, any>; rlRem?: string; cyOn?: boolean; cyRem?: boolean; hwRem?: boolean; exps?: Exp[] }>('ml_habit', {});
  const todayK = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  useEffect(() => { clearOldAlerts(); }, []);
  useEffect(() => { if (okh && ok2 && hid.ready && Platform.OS !== 'web') syncRelaxAlert(hb && hb.rlRem, hid.on('habit')); }, [okh, ok2, hid.ready, hb && hb.rlRem]);
  const [gs, , okg] = useStored<{ rest?: string[]; nudge?: { on?: boolean; time?: string } }>('ml_gentle', {});
  useEffect(() => { if (okg && ok2 && hid.ready && Platform.OS !== 'web') syncGentleNudge(!!(gs.nudge && gs.nudge.on), (gs.nudge && gs.nudge.time) || '', gs.rest || []); }, [okg, ok2, hid.ready, gs.nudge && gs.nudge.on, gs.nudge && gs.nudge.time, JSON.stringify(gs.rest || []), todayK]);
  const expRems = ((hb && hb.exps) || []).filter((e) => e.rem && !e.ok).map((e) => { const st = expState(e, hb as any); return st && !st.done ? { id: e.id, title: st.tpl.title, day: st.dayNo, days: st.tpl.days } : null; }).filter(Boolean) as { id: string; title: string; day: number; days: number }[];
  useEffect(() => { if (okh && ok2 && hid.ready && Platform.OS !== 'web') syncExpAlerts(expRems, hid.on('habit')); }, [okh, ok2, hid.ready, JSON.stringify(expRems), todayK]);
  const cyNext = hb && hb.cyOn && hb.days ? cycleInfo(hb as any).nextOff : null;
  useEffect(() => { if (okh && ok2 && hid.ready && Platform.OS !== 'web') syncCycleAlert(cyNext, !!(hb && hb.cyOn) && hb.cyRem !== false && hid.on('habit')); }, [okh, ok2, hid.ready, cyNext, hb && hb.cyOn, hb && hb.cyRem]);
  // Health Insights reminder (off until the person turns it on in Habit and Health, Patterns). It is planned again only when the day changes or the warning appears or goes.
  const [hwLast, setHwLast, okhw] = useStored<string>('ml_hw_last', '');
  const hwImp = !!(hb && hb.hwRem && hb.days && healthWatch(hb as any, (pl && pl.tasks) || []).alerts.some((a) => a.sev === 'important'));
  const hwKey = (() => { const d = hwTarget(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
  useEffect(() => {
    if (!(okh && ok && okhw && hid.ready) || Platform.OS === 'web') return;
    if (hwImp && hid.on('habit')) { if (hwLast !== hwKey) { syncHealthAlert(true); setHwLast(hwKey); } }
    else { syncHealthAlert(false); if (hwLast) setHwLast(''); }
  }, [okh, ok, okhw, hid.ready, hwImp, hwKey, hwLast]);
  const [rc, , okr] = useStored<{ data?: Record<string, any> }>('ml_record', { data: {} });
  useEffect(() => { if (okr && ok2 && hid.ready && Platform.OS !== 'web') syncRenewAlerts(rc, { ...t, ev: tg.ev !== false }, hid.on('record')); }, [okr, ok2, hid.ready, JSON.stringify((rc && rc.data) || {}), tg.ev, t.qh]);
  const [dcs, , okd] = useStored<{ docs?: any[] }>('ml_documents', { docs: [] });
  const [drm, , okdr] = useStored<any>('ml_docrem', { on: true, days: [90, 30, 14, 7], day0: true, time: '09:00' });
  useEffect(() => { if (okd && okdr && ok2 && hid.ready && Platform.OS !== 'web') syncDocAlerts(dcs, { ...t, ev: tg.ev !== false }, hid.on('documents'), drm); }, [okd, okdr, ok2, hid.ready, JSON.stringify(((dcs && dcs.docs) || []).map((x: any) => [x.id, x.title, x.expiry, x.remind, x.lock])), JSON.stringify(drm), tg.ev, t.qh]);
  const [sbs, , oksb] = useStored<{ subs?: any[] }>('ml_subs', { subs: [] }); useSubsG();
  useEffect(() => { if (oksb && ok2 && hid.ready && Platform.OS !== 'web') syncSubAlerts(sbs, { ...t, ev: tg.ev !== false }, hid.on('finance')); }, [oksb, ok2, hid.ready, JSON.stringify(((sbs && sbs.subs) || []).map((x: any) => [x.id, x.name, x.price, x.cycle, x.next, x.remind, x.trial])), tg.ev, t.qh, new Date().toDateString()]);
  const [col, , okcol] = useStored<{ items?: any[]; loans?: any[] }>('ml_collection', { items: [], loans: [] });
  useEffect(() => { if (okcol && ok2 && hid.ready && Platform.OS !== 'web') syncColAlerts(col, { ...t, ev: tg.ev !== false }, hid.on('record')); }, [okcol, ok2, hid.ready, JSON.stringify([((col && col.loans) || []).map((x: any) => [x.id, x.due, x.done, x.who, x.title, x.amount, x.remind, (x.pays || []).length]), ((col && col.items) || []).filter((x: any) => x.cat === 'gadget').map((x: any) => [x.id, x.warranty, x.name])]), tg.ev, t.qh]);
  useEffect(() => { if (okr && ok2 && hid.ready && Platform.OS !== 'web') syncTaskAlerts(rc, { ...t, ev: tg.ev !== false }, hid.on('record')); }, [okr, ok2, hid.ready, JSON.stringify(Object.values((rc && rc.data) || {}).map((v: any) => [v && v.tasks, v && v.trem])), tg.ev, t.qh]);
  const [bk, , okb] = useStored<number>('ml_backup_last', 0);
  const [bo, , okc] = useStored<boolean>('ml_backup_rem', false);
  useEffect(() => { if (okb && okc && Platform.OS !== 'web') syncBackupAlert(!!bo, bk); }, [okb, okc, bk, bo]);
  return null;
}
// Plans reminders for family tasks and activities. It waits until the family lists are loaded, so a slow start never wipes them.
function FamilySyncInner() {
  useMountLog('FamilySync');
  const [sess] = useSession(); const lic = useLicense();
  const [tg, , ok] = useStored<Partial<Toggles>>('ml_toggles', {});
  const hid = useHidden();
  const f = useFamily();
  const fid = f.info && lic.status === 'active' ? f.info.id : undefined;
  const tk = useFamTasks(fid); const ev = useFamEvents(fid);
  const t = { ...TG_DEFAULT, ...tg }; const plannerOn = hid.on('planner');
  const had = useRef(false);
  useEffect(() => { if (sess) had.current = true; else if (had.current && Platform.OS !== 'web') { had.current = false; syncFamilyAlerts('', [], [], t as Toggles, false); } }, [!!sess]);   // signed out: no family reminders of the old account
  const key = JSON.stringify([f.info?.me, tk.rows.map((x) => [x.id, x.due_at, x.remind_min, x.done, x.assignees, x.title]), ev.rows.map((x) => [x.id, x.starts_at, x.remind_min, x.attendees, x.title])]);
  useEffect(() => {
    if (!ok || !hid.ready || Platform.OS === 'web' || !sess) return;
    if (lic.status === 'locked' || f.state === 'none' || f.state === 'locked') { syncFamilyAlerts('', [], [], t as Toggles, false); return; }
    if (!f.info || lic.status !== 'active' || !tk.ready || !ev.ready) return;
    syncFamilyAlerts(f.info.me, tk.rows, ev.rows, t as Toggles, plannerOn);
  }, [ok, hid.ready, sess?.user?.id, lic.status, f.state, tk.ready, ev.ready, plannerOn, t.ev, t.qh, key]);
  return null;
}
// Starts syncing as soon as the user is signed in, and again when the app comes back to the front.
function SyncRunner() {
  const [sess] = useSession(); const lic = useLicense(); useDeviceNote();
  useEffect(() => { if (sess && lic.status === 'active') { startSync(); syncNow(); } }, [sess?.user?.id, lic.status]);
  return null;
}
// Shown while the account is being checked. It never stays silent: after a few seconds it offers a retry.
function Checking() {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, []);
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#0a0f2c', zIndex: 54, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <ActivityIndicator color="#8fe9e2" />
      {slow ? <>
        <Text style={{ color: 'rgba(255,255,255,.75)', fontSize: 13 }}>Taking longer than usual…</Text>
        <Pressable onPress={() => { setSlow(false); refreshLicense(); setTimeout(() => setSlow(true), 6000); }} style={{ paddingVertical: 10, paddingHorizontal: 22, borderRadius: 16, backgroundColor: 'rgba(255,255,255,.16)' }}><Text style={{ color: '#fff', fontWeight: '700' }}>Try again</Text></Pressable>
      </> : null}
    </View>
  );
}
export { ErrorBoundary } from 'expo-router';
// Opening any screen except Home, Stats, Insights and Settings counts as entering a module, which is when the notification popup may show.
const NOT_MODULE = ['/', '/index', '/stats', '/insights', '/settings'];
function Tracker() { const p = usePathname(); useEffect(() => { bootMark('open ' + p); trackModule(p); if (NOT_MODULE.indexOf(p) < 0) openPrompts(); }, [p]); return null; }
type On = Record<string, boolean>;
// iPhone only: the runners must only ever have ONE working copy. The phone was seen creating a new copy at every redraw without removing the old ones (39 copies after 40 seconds), which made the app busy until it was closed. Extra copies here do nothing at all.
const taken: Record<string, boolean> = {};
function single(name: string, Inner: () => any): () => any {
  if (Platform.OS !== 'ios') return Inner;
  return function Single() {
    useMountLog(name + ' copy');
    const [mine, setMine] = useState(false);
    useEffect(() => { if (taken[name]) return; taken[name] = true; setMine(true); return () => { taken[name] = false; }; }, []);
    return mine ? <Inner /> : null;
  };
}
const PrayerSync = single('PrayerSync', PrayerSyncInner);
const DebtSync = single('DebtSync', DebtSyncInner);
const AlertSync = single('AlertSync', AlertSyncInner);
const FamilySync = single('FamilySync', FamilySyncInner);

function AppRoot({ on }: { on: On }) {
  // TEMPORARY iPhone test: parts of the app can be switched off (the switches never change while the app runs).
  const nop = (): any => null;
  (globalThis as any).__AG = { A: on.ga !== false, B: on.gb !== false, C: on.gc !== false };
  (on.region ? useRegion : nop)(); // keeps the chosen currency ready for every screen and notification
  (on.lockw ? useLockWatcher : nop)();
  const [sess, authReady] = on.session ? useSession() : [null as any, false]; const lic: any = on.session ? useLicense() : { status: 'unknown' };
  // Signing out from Settings leaves the app standing on the Settings tab. Whoever signs in next (or registers) must start on Home, not on that old screen.
  const rt = useRouter(); const lastUid = useRef<string | null | undefined>(undefined); const nowUid = sess ? sess.user.id : '';
  useEffect(() => {
    if (!on.session || !authReady) return;
    if (lastUid.current === undefined) { lastUid.current = nowUid; return; }
    if (!lastUid.current && nowUid) setTimeout(() => { try { rt.navigate('/' as any); } catch (e) { /* stays where it is */ } }, 0);
    lastUid.current = nowUid;
  }, [nowUid, authReady]);
  useEffect(() => { if (!on.session) return; bootMark('encrypt pass start'); Promise.resolve(encryptExisting()).then(() => bootMark('encrypt pass done')); }, []);
  useEffect(() => { if (authReady) bootMark('account check done'); }, [authReady]);
  useEffect(() => { bootMark('licence ' + String((lic as any).status)); }, [(lic as any).status]);
  // Shortly after Home is up, read every module's saved data into memory once, so opening any module draws it at once with no empty flash.
  useEffect(() => { if (!on.session || !sess || lic.status !== 'active') return; const t = setTimeout(() => { bootMark('warm store start'); Promise.resolve(warmStore()).then(() => bootMark('warm store done')); }, 1500); return () => clearTimeout(t); }, [sess?.user?.id, lic.status]);
  // iPhone only: the family reminders runner is only started once someone is signed in (starting it earlier, with the other runners, got the app closed). When the person signs out, the old account's family reminders are still cleared here.
  const hadSess = useRef(false);
  useEffect(() => { if (Platform.OS !== 'ios') return; if (sess) hadSess.current = true; else if (hadSess.current) { hadSess.current = false; syncFamilyAlerts('', [], [], TG_DEFAULT as Toggles, false); } }, [!!sess]);
  // iPhone only: the notification runners start one by one (every 4 s) so the phone's notification system and memory are not hit all at once.
  const [stage, setStage] = useState(Platform.OS === 'ios' ? 0 : 99);
  useEffect(() => { if (Platform.OS !== 'ios') return; const t = setInterval(() => setStage((n) => { if (n >= 9) { clearInterval(t); return n; } bootMark('start runner ' + (n + 1)); return n + 1; }), 4000); return () => clearInterval(t); }, []);
  const popOpen = usePromptsOpen(); const gate = !!sess && lic.status === 'active' && popOpen; allowPermissionPrompts(gate);
  countRender('AppRoot', 'stage ' + stage + ', gate ' + gate + ', session ' + !!sess);
  useEffect(() => { bootMark('gate ' + gate + ' (session ' + !!sess + ', licence ' + String((lic as any).status) + ', popup ' + popOpen + ')'); }, [gate]);
  return (<><Tracker /><StatusBar style="light" />{Platform.OS === 'android' ? <NavigationBar hidden style="light" /> : null}{on.sync && stage >= 6 ? <SyncRunner /> : null}{on.live && stage >= 7 ? <LiveHost /> : null}{on.short && stage >= 5 ? <ShortAlertRunner /> : null}{on.prayer && stage >= 1 ? <PrayerSync key={gate ? 'on' : 'off'} /> : null}{on.debt && stage >= 2 ? <DebtSync key={gate ? 'on' : 'off'} /> : null}{on.alert && stage >= 3 ? <AlertSync key={gate ? 'on' : 'off'} /> : null}{on.family && stage >= 4 && (Platform.OS !== 'ios' || !!sess) ? <FamilySync key={gate ? 'on' : 'off'} /> : null}{on.sleep && stage >= 8 ? <SleepNowSync key={gate ? 'on' : 'off'} /> : null}{on.dialog ? <DialogHost /> : null}{on.photo ? <OwnPhotoHost /> : null}<View style={{ flex: 1, backgroundColor: '#0a0f2c', alignItems: 'center' }}><View style={{ flex: 1, width: '100%', maxWidth: 520, overflow: 'hidden' }}>{on.stack ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0a0f2c' }, animation: 'slide_from_right' }} /> : null}{on.onb ? <OnboardingGate /> : null}{on.consent ? <SensitiveConsent /> : null}{on.intro ? <ModuleIntro /> : null}{on.lock ? <LockScreen /> : null}{on.login && sess && lic.status === 'locked' ? <ActivationScreen email={sess.user.email || ''} expired={!!lic.expires} /> : null}{on.login && sess && lic.status === 'unknown' ? <Checking /> : null}{on.login && authReady && !sess ? <AuthScreen /> : null}</View><BootLog /></View></>);
}

// TEMPORARY iPhone test: a start screen. Each button starts the app with only one part switched on, to find which part makes the iPhone close it.
const ITEMS: [string, string][] = [
  ['region', 'Account: currency (useRegion)'], ['lockw', 'Account: lock watcher'], ['session', 'Account: sign-in, licence, saved data'],
  ['sync', 'Runner: SyncRunner'], ['live', 'Runner: LiveHost'], ['short', 'Runner: ShortAlertRunner'], ['prayer', 'Runner: PrayerSync'],
  ['debt', 'Runner: DebtSync'], ['alert', 'Runner: AlertSync'], ['family', 'Runner: FamilySync'], ['sleep', 'Runner: SleepNowSync'],
  ['ga', 'AlertSync calls A: planner, events, zikir, notes, week, relax, gentle'], ['gb', 'AlertSync calls B: experiments, cycle, health'], ['gc', 'AlertSync calls C: renewals, documents, subscriptions, collection, tasks, backup'],
  ['dialog', 'Host: DialogHost'], ['photo', 'Host: OwnPhotoHost'], ['onb', 'Gate: OnboardingGate'], ['consent', 'Gate: SensitiveConsent'],
  ['intro', 'Gate: ModuleIntro'], ['lock', 'Gate: LockScreen'], ['stack', 'Screens: Home and the tabs'], ['login', 'Login screen overlay'],
];
// The test screen's seconds counter re-draws the test screen every second; the app below it must not be re-drawn with it (that was a side effect of the test itself).
const AppRootOnce = memo(AppRoot);
const KEY = 'mylife-bisect';
export default function Root() {
  const [on, setOn] = useState<On | null>(null);
  const [pick, setPick] = useState<On>(() => { const o: On = {}; ITEMS.forEach(([k]) => { o[k] = true; }); return o; });
  const [s, setS] = useState(0);
  const t0 = useState(() => new Date().toTimeString().slice(0, 8))[0];
  useEffect(() => { const id = setInterval(() => setS((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { try { SplashScreen.hideAsync(); } catch (e) { /* test screen only */ } }, []);
  useEffect(() => { try { const AS = require('@react-native-async-storage/async-storage').default; AS.getItem(KEY).then((v: any) => { if (v) setPick((p) => ({ ...p, ...JSON.parse(v) })); }).catch(() => {}); } catch (e) { /* test screen only */ } }, []);
  const counter = <View pointerEvents="none" style={{ position: 'absolute', top: 54, right: 10, zIndex: 9999 }}><Text style={{ color: '#ffd24a', fontSize: 16, fontWeight: '700' }}>{s}s {heapMB() == null ? '' : heapMB() + 'MB'}</Text></View>;
  const setAll = (v: boolean) => { const o: On = {}; ITEMS.forEach(([k]) => { o[k] = v; }); setPick(o); };
  const start = () => { try { const AS = require('@react-native-async-storage/async-storage').default; AS.setItem(KEY, JSON.stringify(pick)).catch(() => {}); } catch (e) { /* test screen only */ } setOn(pick); };
  const count = ITEMS.filter(([k]) => pick[k]).length;
  if (!on) {
    return (
      <View style={{ flex: 1, backgroundColor: '#1a1aa0', paddingTop: 64, paddingHorizontal: 12 }}>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center' }}>ML Test 4</Text>
        <Text style={{ color: '#fff', fontSize: 12, textAlign: 'center', marginBottom: 6 }}>Opened at {t0}. Tap a line to switch it on or off. Your choice is remembered. Press Start, wait 40 seconds.</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
          <Pressable onPress={() => setAll(true)} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,.22)', borderRadius: 10, padding: 9 }}><Text style={{ color: '#fff', fontSize: 13, textAlign: 'center' }}>All on</Text></Pressable>
          <Pressable onPress={() => setAll(false)} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,.22)', borderRadius: 10, padding: 9 }}><Text style={{ color: '#fff', fontSize: 13, textAlign: 'center' }}>All off</Text></Pressable>
          <Pressable onPress={start} style={{ flex: 1.4, backgroundColor: 'rgba(120,255,160,.4)', borderRadius: 10, padding: 9 }}><Text style={{ color: '#fff', fontSize: 14, fontWeight: '700', textAlign: 'center' }}>Start ({count} on)</Text></Pressable>
        </View>
        {ITEMS.map(([k, t]) => (
          <Pressable key={k} onPress={() => setPick((p) => ({ ...p, [k]: !p[k] }))} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5 }}>
            <Text style={{ color: pick[k] ? '#7dffb0' : '#ff9a9a', fontSize: 14, width: 52 }}>{pick[k] ? 'ON' : 'off'}</Text>
            <Text style={{ color: '#fff', fontSize: 13 }}>{t}</Text>
          </Pressable>
        ))}
        {counter}
      </View>
    );
  }
  return <><AppRootOnce on={on} />{counter}</>;
}
