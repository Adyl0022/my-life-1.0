import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { showAlert } from './dialog';
import { supabase } from './supabase';
import { getSession } from './auth';
import { onlineOn } from './onlineAi';

// "Read with AI": the person taps a button and the photo is sent over the internet, through our own server, to an AI that can see pictures.
// It reads handwriting far better than the reader on the phone. Nothing is sent unless the person taps the button and Online AI is on.
export type AiReadResult = { text: string } | { why: 'off' | 'login' | 'user_limit' | 'global_limit' | 'busy' | 'offline' | 'web'; dbg?: string };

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
    if (data.ok && data.text) return { text: String(data.text) };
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


// The AI behind Read with AI is Google Gemini on its free service. Google may use what is sent to improve its products and
// people at Google may read it, so the person is told once, plainly, before the first use and can say no.
const NOTICE_KEY = 'ai_read_notice_v1';
export async function askAiNotice(): Promise<boolean> {
  try { if ((await AsyncStorage.getItem(NOTICE_KEY)) === '1') return true; } catch (e) { /* ask again */ }
  return new Promise<boolean>((resolve) => {
    showAlert('Before you use Read with AI', 'The photo is sent over the internet to Google Gemini, through our server. We use Google\'s free service, so Google may use what is sent to improve its products, and people at Google may read it.\n\nDo not use it on pictures with sensitive details such as ID numbers, bank details or medical records.', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'I understand, continue', onPress: () => { AsyncStorage.setItem(NOTICE_KEY, '1').catch(() => {}); resolve(true); } },
    ], { stack: true });
  });
}
