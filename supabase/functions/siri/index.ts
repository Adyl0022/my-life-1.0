// My Life 1.0 Siri: the Apple Shortcut on the owner's iPhone calls this to add things (spend, task, note, water, sleep, workout), to cancel the last thing added, and to ask questions.
// Deploy WITHOUT the sign-in check, because the caller is a Shortcut (it proves itself with SIRI_KEY):
//   supabase functions deploy siri --no-verify-jwt
// Secrets to set in Supabase (Edge Functions > Secrets):
//   SIRI_KEY      a long random text; the Shortcut sends the same text in the x-siri-key header. Change it to lock out an old Shortcut.
//   SIRI_USER_ID  the owner's user id (Authentication > Users). Everything is saved for this one account only.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are filled in by Supabase itself.
// Answers come back as "text" (one point per line) and "lines" (the same points as a list).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const J = { 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: J });
const KINDS = ['spend', 'task', 'note', 'water', 'sleep', 'workout'];
// all = the short everyday summary; full = everything, to read on the screen.
const TOPICS: Record<string, string[]> = {
  spend: ['spend'], money: ['spend', 'money'], due: ['due'], tasks: ['tasks'], health: ['health', 'healthDay'], accounts: ['accounts'], week: ['week', 'healthWeek'],
  prayer: ['prayer'], solat: ['prayer'],
  all: ['due', 'tasks', 'prayer', 'spend', 'money', 'healthShort'],
  full: ['due', 'tasks', 'prayer', 'spend', 'money', 'topCat', 'health', 'healthDay', 'week', 'healthWeek', 'accounts'],
};
// Names that are easier for Siri to hear. The old names (all, full) still work.
TOPICS['today summary'] = TOPICS.all; TOPICS['today'] = TOPICS.all; TOPICS['summary'] = TOPICS.all;
TOPICS['full report summary'] = TOPICS.full; TOPICS['full report'] = TOPICS.full; TOPICS['report'] = TOPICS.full;
const MAX_WAITING = 200;
const STALE_MS = 24 * 60 * 60 * 1000; // a summary older than a day gets a warning first

// Compares two texts without stopping at the first different letter.
function same(a: string, b: string): boolean { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function ago(iso: string): string { const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 2 ? 'just now' : m < 90 ? m + ' minutes ago' : m < 2880 ? Math.round(m / 60) + ' hours ago' : Math.round(m / 1440) + ' days ago'; }
// A topic is a list of lines. A summary saved by an older version of the app has one text, so that is accepted too.
const asLines = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x) : typeof v === 'string' && v ? [v] : []);
// The next prayer, worked out when Siri is asked (Malaysia time, UTC+8, the same clock the app uses). The app only keeps today's and tomorrow's times,
// so if the saved day is not today, nothing is said about prayer rather than something wrong.
const inMins = (n: number) => (n < 60 ? 'in ' + n + (n === 1 ? ' minute' : ' minutes') : 'in ' + Math.floor(n / 60) + (n < 120 ? ' hour' : ' hours') + (n % 60 ? ' and ' + (n % 60) + (n % 60 === 1 ? ' minute' : ' minutes') : ''));
const okP = (p: any) => p && typeof p.m === 'number' && typeof p.n === 'string' && typeof p.t === 'string';
function nextPrayer(pt: any, nowMs = Date.now()): string[] {
  if (!pt || typeof pt.date !== 'string' || !Array.isArray(pt.today)) return [];
  const now = new Date(nowMs + 8 * 3600000); if (pt.date !== now.toISOString().slice(0, 10)) return [];
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const nx = pt.today.find((p: any) => okP(p) && p.m > mins);
  if (nx) return ['Next prayer: ' + nx.n + ' at ' + nx.t + ', ' + inMins(nx.m - mins) + '.'];
  const f = Array.isArray(pt.tomorrow) ? pt.tomorrow.find(okP) : null;
  return f ? ['Next prayer: ' + f.n + ' tomorrow at ' + f.t + '.'] : [];
}
// What was heard, said back in plain words, so a wrong word or number is noticed straight away. Straight from what the Shortcut sent, shortened.
const t40 = (v: unknown) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40);
function heard(kind: string, p: any): string {
  p = p && typeof p === 'object' ? p : {};
  if (kind === 'spend') return 'spending ' + (t40(p.amt) || '?') + (t40(p.cat) ? ' on ' + t40(p.cat) : '') + (t40(p.name) ? ', ' + t40(p.name) : '');
  if (kind === 'task') return 'task ' + (t40(p.name) || '?') + (t40(p.due) ? ', due ' + t40(p.due) : '');
  if (kind === 'note') return 'note ' + (t40(p.title) || t40(p.text) || '?');
  if (kind === 'water') return (t40(p.cups) || '1') + ' cups of water';
  if (kind === 'sleep') return (t40(p.hours) || '?') + ' hours of sleep';
  return (t40(p.type) || 'workout') + ' for ' + (t40(p.minutes) || '?') + ' minutes';
}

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
      const lines = ['Added ' + heard(kind, payload) + '.', 'It will show in My Life 1.0 when you open the app.'];
      return out({ ok: true, text: lines.join('\n'), lines });
    }
    if (b.action === 'cancel') {
      // Takes back the last thing added, as long as the app has not saved it yet.
      const { data: row } = await admin.from('siri_inbox').select('id,kind,payload').eq('user_id', uid).order('id', { ascending: false }).limit(1).maybeSingle();
      if (!row) return out({ ok: true, text: 'Nothing is waiting to cancel. If it already shows in My Life 1.0, delete it there.' });
      const { error } = await admin.from('siri_inbox').delete().eq('id', row.id).eq('user_id', uid);
      if (error) return out({ ok: false, text: 'I could not cancel that.' }, 500);
      return out({ ok: true, text: 'Cancelled ' + heard(row.kind, row.payload) + '.' });
    }
    if (b.action === 'ask') {
      const want = TOPICS[String(b.topic || 'all').toLowerCase().replace(/\s+/g, ' ').trim()] || TOPICS.all;
      const { data } = await admin.from('siri_snapshot').select('body,updated_at').eq('user_id', uid).maybeSingle();
      if (!data) return out({ ok: true, text: 'Open My Life 1.0 once so I can learn your latest details.' });
      const body = data.body || {}; const parts = want.flatMap((k) => (k === 'prayer' ? nextPrayer(body.prayerTimes) : asLines(body[k])));
      if (!parts.length) return out({ ok: true, text: 'I have nothing to report on that yet.' });
      const old = Date.now() - new Date(data.updated_at).getTime() > STALE_MS;
      const lines = [...(old ? ['Careful, this information is old. Open My Life 1.0 to refresh it.'] : []), ...parts, 'This was last updated ' + ago(data.updated_at) + '.'];
      return out({ ok: true, text: lines.join('\n'), lines });
    }
    return out({ ok: false, text: 'I do not know that action.' }, 400);
  } catch { return out({ ok: false, text: 'Something went wrong.' }, 500); }
});
