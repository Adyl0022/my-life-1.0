import { Platform } from 'react-native';
import { supabase } from './supabase';
import { getSession } from './auth';
import { onlineOn } from './onlineAi';

// "Read with AI": the person taps a button and the photo is sent over the internet, through our own server, to an AI that can see pictures.
// It reads handwriting far better than the reader on the phone. Nothing is sent unless the person taps the button and Online AI is on.
export type AiReadResult = { text: string; left?: number } | { why: 'off' | 'login' | 'user_limit' | 'global_limit' | 'busy' | 'offline' | 'web'; dbg?: string };

export async function readWithAi(uri: string): Promise<AiReadResult> {
  if (Platform.OS === 'web') return { why: 'web' };
  if (!onlineOn()) return { why: 'off' };
  if (!getSession()) return { why: 'login' };
  try {
    const M = await import('expo-image-manipulator');
    const ref = await M.ImageManipulator.manipulate(uri).resize({ width: 1400 }).renderAsync();
    const o = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: 0.72, base64: true });
    if (!o.base64) return { why: 'busy', dbg: 'no-image' };
    const { data, error } = await supabase.functions.invoke('ai-read', { body: { img: o.base64 } });
    if (error || !data) return { why: 'offline' };
    if (data.ok && data.text) return { text: String(data.text), left: typeof data.left === 'number' ? data.left : undefined };
    const w = String(data.why || '');
    if (w === 'user_limit' || w === 'global_limit') return { why: w };
    return { why: 'busy', dbg: String(data.dbg || '') };
  } catch (e) { return { why: 'offline', dbg: 'app-error' }; }
}

export function aiReadNote(why: string, dbg?: string): string {
  if (why === 'off') return 'Online AI is off. Turn it on in Settings, Language and AI, then try again.';
  if (why === 'login') return 'Sign in first to use Read with AI.';
  if (why === 'user_limit') return 'Your daily limit for Online AI is used up. You can use it again tomorrow.';
  if (why === 'global_limit') return 'Online AI is busy today (the daily quota is full). Try again tomorrow.';
  if (why === 'web') return 'Read with AI works in the phone app.';
  if (why === 'offline') return 'Could not reach Online AI. Check your internet and try again.';
  return 'Online AI could not read this photo. Try again in a moment.' + (dbg ? ' (Code: ' + dbg + ')' : '');
}

/** How many Read with AI uses this person still has today (null when it cannot be found out). */
export async function aiLeftToday(): Promise<{ left: number; limit: number } | null> {
  if (Platform.OS === 'web' || !onlineOn() || !getSession()) return null;
  try { const { data, error } = await supabase.functions.invoke('ai-read', { body: { peek: true } }); if (error || !data || !data.ok || typeof data.left !== 'number') return null; return { left: data.left, limit: Number(data.limit) || 0 }; } catch (e) { return null; }
}
