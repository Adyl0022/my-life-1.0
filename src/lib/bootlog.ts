import { useEffect } from 'react';
import { Platform, AppState } from 'react-native';

// iPhone start-up notes. Only the iPhone build keeps them (every other platform does nothing here), so Android and the web are not touched.
// They are shown in a small box at the bottom of the screen, to find out what makes the first start slow.
export const BOOT_ON = false; // the iPhone start-up notes are switched off; set to Platform.OS === 'ios' to bring them back for a test build
const t0 = Date.now();
const lines: string[] = [];
const subs = new Set<() => void>();

export function bootMark(s: string) {
  if (!BOOT_ON) return;
  lines.push(((Date.now() - t0) / 1000).toFixed(1) + 's  ' + s);
  if (lines.length > 60) lines.shift();
  subs.forEach((f) => { try { f(); } catch (e) {} });
}
// The app's JavaScript memory in MB (undefined if the phone does not tell).
export const heapMB = (): number | undefined => { try { const m = (globalThis as any).performance && (globalThis as any).performance.memory; return m && m.usedJSHeapSize != null ? Math.round(m.usedJSHeapSize / 1048576) : undefined; } catch (e) { return undefined; } };
export const bootLines = (): string[] => lines;
export const bootSub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

if (BOOT_ON) {
  bootMark('app code loaded');
  try {
    const g: any = globalThis;
    const hm = (t: number) => { const d = new Date(t); return d.toTimeString().slice(0, 8); };
    setTimeout(() => { if (g.__ENTRY_EVAL_MS != null) bootMark('all code loaded in ' + (g.__ENTRY_EVAL_MS / 1000).toFixed(1) + 's'); }, 0);
    Promise.resolve(g.__ENTRY_PREV).then((v: any) => {
      let m = 'no earlier start noted';
      if (v) { const o = JSON.parse(v); m = o.e ? 'earlier start ' + hm(o.s) + ': code loaded in ' + ((o.e - o.s) / 1000).toFixed(1) + 's' : 'earlier start ' + hm(o.s) + ': NEVER FINISHED loading'; }
      bootMark(m);
    }).catch(() => {});
  } catch (e) { /* notes only */ }
  // Tells when the app's own code is stuck busy (no screen can draw while this happens).
  let last = Date.now();
  setInterval(() => { const n = Date.now(); if (n - last > 1500) bootMark('app busy for ' + ((n - last) / 1000).toFixed(1) + 's'); last = n; }, 500);
  // How the earlier start ended: it saves "still alive" every 2 seconds, with the app's state and the number of memory warnings, and the next start reads it.
  try {
    const AS = require('@react-native-async-storage/async-storage').default;
    const K2 = 'mylife-alive';
    const t00 = Date.now(); let st: string = String(AppState.currentState); let mem = 0;
    const hm = (t: number) => new Date(t).toTimeString().slice(0, 8);
    AppState.addEventListener('change', (n) => { st = String(n); bootMark('app state ' + n); });
    AppState.addEventListener('memoryWarning', () => { mem++; bootMark('MEMORY WARNING ' + mem + ', JS memory ' + (heapMB() == null ? '?' : heapMB() + 'MB')); });
    AS.getItem(K2).then((v: any) => {
      if (v) { const o = JSON.parse(v); bootMark('earlier start ' + hm(o.s) + ' lived ' + Math.round((o.a - o.s) / 1000) + 's, last state ' + o.st + ', memory warnings ' + o.m + ', JS memory ' + (o.h == null ? '?' : o.h + 'MB')); }
      setInterval(() => { AS.setItem(K2, JSON.stringify({ s: t00, a: Date.now(), st, m: mem, h: heapMB() })).catch(() => {}); }, 2000);
    }).catch(() => {});
  } catch (e) { /* notes only */ }
  try {
    const EU = (globalThis as any).ErrorUtils;
    const old = EU && EU.getGlobalHandler ? EU.getGlobalHandler() : null;
    if (EU && EU.setGlobalHandler) EU.setGlobalHandler((e: any, fatal: any) => { bootMark('ERROR ' + ((e && e.message) || String(e))); if (old) old(e, fatal); });
  } catch (e) { /* notes only */ }
}

// Times a function that the app calls. Logs only the slow ones: the time the call kept the app busy, and (for async ones) the time until it finished.
export function timed<F extends (...a: any[]) => any>(name: string, f: F): F {
  if (!BOOT_ON) return f;
  return ((...a: any[]) => {
    const s0 = Date.now();
    let r: any;
    try { r = f(...a); } catch (e) { bootMark(name + ' threw'); throw e; }
    const d = Date.now() - s0;
    if (d > 100) bootMark(name + ' busy ' + d + 'ms');
    if (r && typeof r.then === 'function') r.then(() => { const d2 = Date.now() - s0; if (d2 > 1500) bootMark(name + ' done after ' + d2 + 'ms'); }, () => {});
    return r;
  }) as F;
}

// TEMPORARY diagnostics: says when a runner appears on or leaves the screen.
const alive: Record<string, number> = {}; const mounts: Record<string, number> = {}; const unmounts: Record<string, number> = {}; const renders: Record<string, number> = {};
// Counts how many times a part was drawn (called inside the part's body).
export function countRender(name: string, info?: string) { if (!BOOT_ON) return; renders[name] = (renders[name] || 0) + 1; if (info != null) lastInfo[name] = info; }
const lastInfo: Record<string, string> = {};
export function useMountLog(name: string) {
  useEffect(() => {
    alive[name] = (alive[name] || 0) + 1; mounts[name] = (mounts[name] || 0) + 1;
    if (mounts[name] <= 3) bootMark('mount ' + name + ' (alive ' + alive[name] + ')');
    return () => { alive[name]--; unmounts[name] = (unmounts[name] || 0) + 1; if (unmounts[name] <= 3) bootMark('UNMOUNT ' + name + ' (alive ' + alive[name] + ')'); };
  }, []);
}
if (BOOT_ON) {
  let prev = '';
  setInterval(() => {
    const names = Object.keys(mounts);
    const a = names.map((n) => n.replace('Sync', '') + ' alive ' + (alive[n] || 0) + ' mounted ' + mounts[n] + ' unmounted ' + (unmounts[n] || 0)).join(' | ');
    const r = Object.keys(renders).map((n) => n + ' drawn ' + renders[n] + (lastInfo[n] ? ' (' + lastInfo[n] + ')' : '')).join(' | ');
    const m = a + ' || ' + r;
    if (m !== prev) { prev = m; if (a) bootMark(a); if (r) bootMark(r); }
  }, 5000);
}
