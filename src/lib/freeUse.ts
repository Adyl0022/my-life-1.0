// AI Studio in the Play edition: people without a subscription get 3 free uses a month, shared by all the tools.
// The count lives on the server (table tool_free_usage, see sql/free_tools.sql) so it follows the account, not the phone.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { usePro, isProNow } from './pro';
import { showAlert } from './dialog';

export const FREE_PER_MONTH = 3;
type Res = { ok: true; left: number } | { ok: false; why: 'none' | 'login' | 'offline' | 'error' };
const why = (e: any): 'login' | 'offline' | 'error' => { const m = String((e && (e.message || e)) || ''); return /login|JWT|not authenticated/i.test(m) ? 'login' : /network|fetch|timeout|offline/i.test(m) ? 'offline' : 'error'; };

export async function freeLeft(): Promise<Res> {
  try { const { data, error } = await supabase.rpc('free_tool_left'); if (error) return { ok: false, why: why(error) }; return { ok: true, left: Math.max(0, Number(data) || 0) }; } catch (e) { return { ok: false, why: why(e) }; }
}
/** Takes one free use. Nothing is taken when there are none left. */
export async function takeFree(): Promise<Res> {
  try { const { data, error } = await supabase.rpc('free_tool_take'); if (error) return { ok: false, why: why(error) }; const n = Number(data); return n < 0 ? { ok: false, why: 'none' } : { ok: true, left: n }; } catch (e) { return { ok: false, why: why(e) }; }
}
export async function refundFree(): Promise<void> { try { await supabase.rpc('free_tool_refund'); } catch (e) { /* best effort */ } }
/** Call when a tool failed AFTER `freeUse()` / `use()` took a free try, so the person does not lose it for nothing. Pro people never took one. */
export async function freeBack(): Promise<void> { if (isProNow()) return; await refundFree(); }

const MSG = {
  login: ['Log in to use your free tries', 'You get 3 free tries a month in AI Studio. Log in to see and use them.'],
  offline: ['No internet', 'Your free tries are counted online. Connect to the internet and try again, or go Pro to use every tool without a limit.'],
  error: ['Could not check your free tries', 'Please try again in a moment.'],
} as const;

/** For a tool's "make it / export it" button: `if (!(await gate.use())) return;` Pro people pass straight away. */
export function useFreeGate(openPaywall: () => void) {
  const pro = usePro(); const [left, setLeft] = useState<number | null>(null);
  const refresh = useCallback(async () => { if (pro) return; const r = await freeLeft(); setLeft(r.ok ? r.left : null); }, [pro]);
  useEffect(() => { refresh(); }, [refresh]);
  const use = useCallback(async (): Promise<boolean> => {
    if (pro) return true;
    const r = await takeFree();
    if (r.ok) { setLeft(r.left); return true; }
    if (r.why === 'none') { setLeft(0); showAlert('Free tries used up', 'They start again on the 1st of next month.', [{ text: 'Not now', style: 'cancel' }, { text: 'See Pro', tone: 'teal', onPress: openPaywall }], { lock: true, pill: '0 of 3 left this month', more: 'Or go Pro and use every tool with no limit.' }); return false; }
    showAlert(MSG[r.why][0], MSG[r.why][1]); return false;
  }, [pro, openPaywall]);
  const note = pro ? '' : left == null ? '' : left === 0 ? 'No free tries left' : left === 1 ? 'Last free try' : left + ' of ' + FREE_PER_MONTH + ' free tries left';
  return { pro, left, note, use, refresh };
}

/** For a button handler that is not inside a component's hooks: `if (!(await freeUse())) return;`. Pro people pass straight away; others spend one of their 3 free tries. */
export async function freeUse(): Promise<boolean> {
  if (isProNow()) return true;
  const r = await takeFree(); if (r.ok) return true;
  if (r.why === 'none') { const { openPaywall } = await import('../components/Paywall'); showAlert('Free tries used up', 'They start again on the 1st of next month.', [{ text: 'Not now', style: 'cancel' }, { text: 'See Pro', tone: 'teal', onPress: openPaywall }], { lock: true, pill: '0 of 3 left this month', more: 'Or go Pro and use every tool with no limit.' }); }
  else showAlert(MSG[r.why][0], MSG[r.why][1]);
  return false;
}
