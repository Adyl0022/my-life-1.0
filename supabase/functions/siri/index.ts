// My Life 1.0 Siri: the Apple Shortcut on the owner's iPhone calls this to add things (spend, task, note, water, sleep, workout) and to ask questions.
// Deploy WITHOUT the sign-in check, because the caller is a Shortcut (it proves itself with SIRI_KEY):
//   supabase functions deploy siri --no-verify-jwt
// Secrets to set in Supabase (Edge Functions > Secrets):
//   SIRI_KEY      a long random text; the Shortcut sends the same text in the x-siri-key header. Change it to lock out an old Shortcut.
//   SIRI_USER_ID  the owner's user id (Authentication > Users). Everything is saved for this one account only.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are filled in by Supabase itself.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const J = { 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: J });
const KINDS = ['spend', 'task', 'note', 'water', 'sleep', 'workout'];
const TOPICS: Record<string, string[]> = { spend: ['spend'], money: ['spend', 'money'], due: ['due'], tasks: ['tasks'], health: ['health'], all: ['spend', 'money', 'due', 'tasks', 'health'] };
const MAX_WAITING = 200;

// Compares two texts without stopping at the first different letter.
function same(a: string, b: string): boolean { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function ago(iso: string): string { const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 2 ? 'just now' : m < 90 ? m + ' minutes ago' : m < 2880 ? Math.round(m / 60) + ' hours ago' : Math.round(m / 1440) + ' days ago'; }

Deno.serve(async (req) => {
  if (req.method !== 'POST') return out({ ok: false, text: 'Wrong method.' }, 405);
  const key = Deno.env.get('SIRI_KEY'); const uid = Deno.env.get('SIRI_USER_ID');
  if (!key || !uid) return out({ ok: false, text: 'Siri is not set up yet.' }, 500);
  if (!same(req.headers.get('x-siri-key') || '', key)) return out({ ok: false, text: 'Not allowed.' }, 401);
  let b: any; try { b = await req.json(); } catch { return out({ ok: false, text: 'I could not read that.' }, 400); }
  if (!b || typeof b !== 'object') return out({ ok: false, text: 'I could not read that.' }, 400);
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    if (b.action === 'add') {
      if (!KINDS.includes(b.kind)) return out({ ok: false, text: 'I do not know that one.' }, 400);
      const { kind, action, ...payload } = b; if (JSON.stringify(payload).length > 4000) return out({ ok: false, text: 'That is too long.' }, 400);
      const { count } = await admin.from('siri_inbox').select('id', { count: 'exact', head: true }).eq('user_id', uid);
      if ((count || 0) >= MAX_WAITING) return out({ ok: false, text: 'Too many things are waiting. Open My Life 1.0 first.' }, 429);
      const { error } = await admin.from('siri_inbox').insert({ user_id: uid, kind, payload });
      if (error) return out({ ok: false, text: 'I could not save that.' }, 500);
      return out({ ok: true, text: 'Done. It will show in My Life 1.0 when you open the app.' });
    }
    if (b.action === 'ask') {
      const want = TOPICS[String(b.topic || 'all').toLowerCase()] || TOPICS.all;
      const { data } = await admin.from('siri_snapshot').select('body,updated_at').eq('user_id', uid).maybeSingle();
      if (!data) return out({ ok: true, text: 'Open My Life 1.0 once so I can learn your latest details.' });
      const parts = want.map((k) => (data.body || {})[k]).filter((x: unknown) => typeof x === 'string' && x);
      if (!parts.length) return out({ ok: true, text: 'I have nothing to report on that yet.' });
      return out({ ok: true, text: parts.join(' ') + ' This was last updated ' + ago(data.updated_at) + '.' });
    }
    return out({ ok: false, text: 'I do not know that action.' }, 400);
  } catch { return out({ ok: false, text: 'Something went wrong.' }, 500); }
});
