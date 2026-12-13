import { useEffect, useState } from 'react';
import { Platform, AppState } from 'react-native';
import * as LocalAuth from 'expo-local-authentication';

// Lock one paper. A locked paper asks for the phone's own fingerprint, face or PIN before it opens.
// Once opened it stays open until you leave the app, then it locks again.
const open = new Set<number>();
const subs = new Set<() => void>(); const emit = () => subs.forEach((f) => f());
export const canLockPaper = async () => { if (Platform.OS === 'web') return false; try { return (await LocalAuth.hasHardwareAsync()) && (await LocalAuth.isEnrolledAsync()); } catch (e) { return false; } };
export const isOpen = (id: number) => open.has(id);
export async function askPaper(id: number, title = 'Open this paper'): Promise<boolean> {
  if (open.has(id)) return true;
  if (Platform.OS === 'web') { open.add(id); emit(); return true; }
  try { const r = await LocalAuth.authenticateAsync({ promptMessage: title, cancelLabel: 'Cancel' }); if (r.success) { open.add(id); emit(); } return !!r.success; } catch (e) { return false; }
}
/** Locking a paper needs the phone's own lock to be set, and one check to prove it is you. */
export async function allowLockingPaper(): Promise<'ok' | 'nolock' | 'cancel'> {
  if (!(await canLockPaper())) return 'nolock';
  try { const r = await LocalAuth.authenticateAsync({ promptMessage: 'Lock this paper', cancelLabel: 'Cancel' }); return r.success ? 'ok' : 'cancel'; } catch (e) { return 'cancel'; }
}
export const markOpen = (id: number) => { open.add(id); emit(); };
export const relockPapers = () => { open.clear(); emit(); };
export function usePaperLock() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1); subs.add(f);
    const s = AppState.addEventListener('change', (n) => { if (n === 'background') relockPapers(); });
    return () => { subs.delete(f); s.remove(); };
  }, []);
}
