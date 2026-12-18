import { Platform } from 'react-native';

// iPhone start-up notes. Only the iPhone build keeps them (every other platform does nothing here), so Android and the web are not touched.
// They are shown in a small box at the bottom of the screen, to find out what makes the first start slow.
export const BOOT_ON = Platform.OS === 'ios';
const t0 = Date.now();
const lines: string[] = [];
const subs = new Set<() => void>();
// The notes are also kept in a small file, so a start that gets stuck (and is closed by the phone) can still be read on the next start.
let prev: string[] = [];
let fileRef: any = null;
let saveT: any = null;
function save() {
  if (!fileRef || saveT) return;
  saveT = setTimeout(() => { saveT = null; try { fileRef.write(lines.join('\n')); } catch (e) {} }, 250);
}

export function bootMark(s: string) {
  if (!BOOT_ON) return;
  lines.push(((Date.now() - t0) / 1000).toFixed(1) + 's  ' + s);
  if (lines.length > 60) lines.shift();
  save();
  subs.forEach((f) => { try { f(); } catch (e) {} });
}
export const bootLines = (): string[] => lines;
export const bootPrev = (): string[] => prev;
export const bootSub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

if (BOOT_ON) {
  try {
    const FS = require('expo-file-system');
    fileRef = new FS.File(FS.Paths.document, 'bootlog.txt');
    if (fileRef.exists) prev = String(fileRef.textSync() || '').split('\n').filter(Boolean);
    else fileRef.create();
  } catch (e) { fileRef = null; }
  bootMark('app code loaded ' + new Date().toTimeString().slice(0, 8));
  // Tells when the app's own code is stuck busy (no screen can draw while this happens).
  let last = Date.now();
  setInterval(() => { const n = Date.now(); if (n - last > 1500) bootMark('app busy for ' + ((n - last) / 1000).toFixed(1) + 's'); last = n; }, 500);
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
