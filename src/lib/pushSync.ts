import { supabase } from './supabase';
import { Queue, prune, toRows, signature } from './pushQueue';
import { webPushOn } from './pushFlag';

// The list of reminders the iPhone web version wants to ring. Kept on this phone so a part that has not run yet is not lost,
// and sent online (one atomic replace) a moment after it changes.
const KEY = 'ml_pushq';
let q: Queue | null = null; let timer: any = null; let lastSig = '';
const ls = (): Storage | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { return null; } };

export function getQueue(): Queue {
  if (q) return q;
  try { const s = ls()?.getItem(KEY); q = s ? JSON.parse(s) : {}; } catch (e) { q = {}; }
  return q as Queue;
}
export function setQueue(n: Queue) {
  q = prune(n, Date.now());
  try { ls()?.setItem(KEY, JSON.stringify(q)); } catch (e) { /* ignore */ }
  arm(0);
}
// Sends a moment after the last change. If it could not (no sign-in yet, no internet), tries again a few times.
function arm(tries: number) {
  clearTimeout(timer);
  timer = setTimeout(async () => { if (!(await pushFlushNow()) && webPushOn() && tries < 3) arm(tries + 1); }, tries === 0 ? 2500 : 6000);
}
export async function pushFlushNow(): Promise<boolean> {
  try {
    if (!webPushOn()) return false;
    const { data } = await supabase.auth.getSession(); if (!data.session) return false;
    const rows = toRows(getQueue(), Date.now()); const sig = signature(rows);
    if (sig === lastSig) return true;
    const { error } = await supabase.rpc('push_replace', { rows });
    if (error) return false;
    lastSig = sig; return true;
  } catch (e) { return false; }
}
export function resetPushQueue() { q = {}; lastSig = ''; try { ls()?.removeItem(KEY); } catch (e) { /* ignore */ } }
