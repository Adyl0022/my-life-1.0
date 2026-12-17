import { Platform } from 'react-native';

// iPhone start-up notes. Only the iPhone build keeps them (every other platform does nothing here), so Android and the web are not touched.
// They are shown in a small box at the bottom of the screen, to find out what makes the first start slow.
export const BOOT_ON = Platform.OS === 'ios';
const t0 = Date.now();
const lines: string[] = [];
const subs = new Set<() => void>();

export function bootMark(s: string) {
  if (!BOOT_ON) return;
  lines.push(((Date.now() - t0) / 1000).toFixed(1) + 's  ' + s);
  if (lines.length > 60) lines.shift();
  subs.forEach((f) => { try { f(); } catch (e) {} });
}
export const bootLines = (): string[] => lines;
export const bootSub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

if (BOOT_ON) {
  bootMark('app code loaded');
  // Tells when the app's own code is stuck busy (no screen can draw while this happens).
  let last = Date.now();
  setInterval(() => { const n = Date.now(); if (n - last > 1500) bootMark('app busy for ' + ((n - last) / 1000).toFixed(1) + 's'); last = n; }, 500);
  try {
    const EU = (globalThis as any).ErrorUtils;
    const old = EU && EU.getGlobalHandler ? EU.getGlobalHandler() : null;
    if (EU && EU.setGlobalHandler) EU.setGlobalHandler((e: any, fatal: any) => { bootMark('ERROR ' + ((e && e.message) || String(e))); if (old) old(e, fatal); });
  } catch (e) { /* notes only */ }
}
