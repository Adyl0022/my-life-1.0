// My Life 1.0 iPhone notifications: runs every minute (see supabase/push/cron.sql), sends every reminder whose time has come, and removes it from the list.
// Deploy WITHOUT the sign-in check, because the caller is the cron job (it proves itself with PUSH_SECRET):
//   supabase functions deploy push-send --no-verify-jwt
// Secrets to set in Supabase (Edge Functions > Secrets):
//   PUSH_SECRET         (required) a long random text; the cron job sends the same text in the x-push-secret header
//   VAPID_PRIVATE_KEY   (required) the private key that pairs with the public key in src/lib/webPushKey.ts
//   VAPID_PUBLIC_KEY    (required) the public key in src/lib/webPushKey.ts
//   VAPID_SUBJECT       (optional) a contact address for the push services. Default: mailto:mylifeapp.support@gmail.com
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are filled in by Supabase itself.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const J = { 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: J });
const STALE_MIN = 30; // a reminder missed by more than this is dropped instead of ringing late
const BATCH = 500;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return out({ ok: false, why: 'method' }, 405);
  const secret = Deno.env.get('PUSH_SECRET'); const priv = Deno.env.get('VAPID_PRIVATE_KEY'); const pub = Deno.env.get('VAPID_PUBLIC_KEY');
  if (!secret || !priv || !pub) return out({ ok: false, why: 'config' }, 500);
  if (req.headers.get('x-push-secret') !== secret) return out({ ok: false, why: 'auth' }, 401);
  try {
    webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:mylifeapp.support@gmail.com', pub, priv);
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const now = Date.now(); const nowIso = new Date(now).toISOString(); const staleIso = new Date(now - STALE_MIN * 60000).toISOString();

    await admin.from('push_queue').delete().lt('at', staleIso); // too late to ring

    const { data: due, error } = await admin.from('push_queue').select('user_id,id,title,body').lte('at', nowIso).gte('at', staleIso).order('at').limit(BATCH);
    if (error) return out({ ok: false, why: 'read' }, 500);
    if (!due || !due.length) return out({ ok: true, sent: 0 });

    // Take the rows off the list first, so a slow run can never send the same reminder twice.
    const ids = new Map<string, string[]>(); for (const r of due) { const a = ids.get(r.user_id) || []; a.push(r.id); ids.set(r.user_id, a); }
    for (const [uid, list] of ids) await admin.from('push_queue').delete().eq('user_id', uid).in('id', list);

    const users = [...new Set(due.map((r) => r.user_id))];
    const { data: subs } = await admin.from('push_subs').select('endpoint,user_id,p256dh,auth').in('user_id', users);
    const by = new Map<string, any[]>(); for (const s of subs || []) { const a = by.get(s.user_id) || []; a.push(s); by.set(s.user_id, a); }

    const jobs: Promise<void>[] = []; let sent = 0; const dead = new Set<string>();
    for (const r of due) for (const s of by.get(r.user_id) || []) {
      jobs.push(webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ id: r.id, title: r.title, body: r.body }), { TTL: 600, urgency: 'high' })
        .then(() => { sent++; }).catch((e: any) => { if (e && (e.statusCode === 404 || e.statusCode === 410)) dead.add(s.endpoint); }));
      if (jobs.length >= 25) await Promise.allSettled(jobs.splice(0));
    }
    await Promise.allSettled(jobs);
    if (dead.size) await admin.from('push_subs').delete().in('endpoint', [...dead]); // the phone removed the app or turned notifications off
    return out({ ok: true, due: due.length, sent, removed: dead.size });
  } catch (e) { return out({ ok: false, why: 'error' }, 500); }
});
