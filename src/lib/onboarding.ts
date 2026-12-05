import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { getItem, setItem, getText, readPlain } from './store';

// First-time "Getting Started" screen.
// Where it is kept: on the Supabase account itself (the user's own metadata, which only that signed-in user can read or change), so it follows the
// person to another phone and needs no new table. A copy stays on this phone (ml_onboard, not synced) so a failed network never shows it twice.
// Accounts made before this update are never asked.
export const OB_KEY = 'ml_onboard';
export const ONBOARD_SINCE = Date.parse('2026-12-04T00:00:00Z');
export type ObPick = 'planner' | 'finance' | 'habit' | 'documents' | 'islamic' | 'all';
export type ObRec = { uid: string; done: boolean; picks: ObPick[]; at: string; synced?: boolean };

export const OB_CARDS: { k: ObPick; name: string; sub: string; c: string }[] = [
  { k: 'planner', name: 'Daily Planner', sub: 'Organise your daily tasks, schedules and activities.', c: '#7c9cff' },
  { k: 'finance', name: 'My Finance', sub: 'Track your income, expenses and financial activities.', c: '#ffc46b' },
  { k: 'habit', name: 'Habit & Health', sub: 'Build better habits and manage your personal wellbeing.', c: '#b794ff' },
  { k: 'documents', name: 'Documents & Records', sub: 'Keep your important documents and personal records organised.', c: '#56b0ff' },
  { k: 'islamic', name: 'Islamic Hub', sub: 'Explore Islamic tools and daily spiritual resources.', c: '#34d399' },
  { k: 'all', name: 'Explore All Features', sub: 'Discover everything My Life has to offer.', c: '#5ee7df' },
];

// Data the person only has after using the app. If any of it is already on this phone for this account, they are not new.
const USED_KEYS = ['ml_planner', 'ml_finance', 'ml_habit', 'ml_documents', 'ml_notes', 'ml_islamic', 'ml_record', 'ml_savings', 'ml_subs', 'ml_collection'];

async function writeMeta(rec: ObRec): Promise<boolean> {
  try {
    const { error } = await supabase.auth.updateUser({ data: { onboarding: { done: true, picks: rec.picks, at: rec.at } } });
    return !error;
  } catch (e) { return false; }
}

/** True when this account may be new enough to need the screen. Checked first, so the app can cover Home at once and not flash it. */
// The account itself already says "done" when this person finished Getting Started before (even after Clear all data), so no cover is drawn and no network check is needed.
export const maybeNew = (u: User | null | undefined) => !!u && Date.parse(u.created_at || '') >= ONBOARD_SINCE && !((u.user_metadata as any)?.onboarding?.done);

/** Decides whether to show the screen. Any doubt (no network, unreadable data) means "no", so nobody is asked twice or blocked. */
export async function shouldShow(user: User): Promise<boolean> {
  try {
    if (!maybeNew(user)) return false;
    const rec = await getItem<ObRec | null>(OB_KEY, null);
    if (rec && rec.uid === user.id && rec.done) {
      if (!rec.synced) { const ok = await writeMeta(rec); if (ok) await setItem(OB_KEY, { ...rec, synced: true }); }
      return false;
    }
    // Fresh copy from the server, so a login on another phone sees what was already done.
    const { data, error } = await supabase.auth.getUser();
    if (error || !data || !data.user || data.user.id !== user.id) return false;
    const u = data.user; const m = (u.user_metadata as any)?.onboarding;
    if (m && m.done) { await setItem(OB_KEY, { uid: u.id, done: true, picks: Array.isArray(m.picks) ? m.picks : [], at: m.at || '', synced: true }); return false; }
    // Only the very first login counts: the account was made and signed in within two days of each other.
    const gap = Date.parse(u.last_sign_in_at || '') - Date.parse(u.created_at || '');
    if (!isFinite(gap) || gap > 2 * 86400000) return false;
    // Data on this phone that belongs to this account means they already use the app. Data from another account is ignored.
    let prev: string | null = null; try { prev = await readPlain('ml_sync_uid'); } catch (e) { return false; }
    if (!prev || prev === u.id) { for (const k of USED_KEYS) { if ((await getText(k)) != null) return false; } }
    return true;
  } catch (e) { return false; }
}

// What the Dashboard shows for a brand new account: five modules, the ones they picked first. A sixth can be added in Settings, Modules.
const DASH_MODS: string[] = ['planner', 'finance', 'habit', 'documents', 'islamic'];            // the order picked modules are listed in
const FILL: string[] = ['planner', 'finance', 'habit', 'documents', 'record'];                  // fills the empty places. Islamic Hub is only ever shown when it was picked
const SMALL = ['planner', 'islamic', 'finance', 'record', 'family'];                             // the small cards; Habit & Health and Documents sit together above or below them
export function dashboardFor(picks: ObPick[]): { hidden: string[]; order: string[]; habitTop: boolean } {
  const chosen = picks.includes('all') ? DASH_MODS : DASH_MODS.filter((m) => (picks as string[]).indexOf(m) >= 0);
  const show = [...chosen, ...FILL.filter((m) => chosen.indexOf(m) < 0)].slice(0, 5);
  const hidden = ['planner', 'islamic', 'finance', 'record', 'habit', 'documents'].filter((m) => show.indexOf(m) < 0);
  const smallPicked = chosen.filter((m) => SMALL.indexOf(m) >= 0);
  const big = chosen.filter((m) => m === 'habit' || m === 'documents').length;
  return { hidden, order: [...smallPicked, ...SMALL.filter((m) => smallPicked.indexOf(m) < 0)], habitTop: big > smallPicked.length };
}
async function applyDashboard(picks: ObPick[]) {
  try { const d = dashboardFor(picks); await setItem('ml_hidden', d.hidden); await setItem('ml_morder', { order: d.order, habitTop: d.habitTop }); } catch (e) { /* the Dashboard keeps its usual modules */ }
}

/** Saves the answer on this phone first, then on the account in the background. */
export async function finishOnboarding(user: User, picks: ObPick[]): Promise<void> {
  const rec: ObRec = { uid: user.id, done: true, picks, at: new Date().toISOString() };
  await setItem(OB_KEY, rec);
  await applyDashboard(picks);
  // Not awaited: the person never waits for the network. If it fails, shouldShow sends it again at the next start.
  writeMeta(rec).then((ok) => { if (ok) setItem(OB_KEY, { ...rec, synced: true }); }).catch(() => {});
}
