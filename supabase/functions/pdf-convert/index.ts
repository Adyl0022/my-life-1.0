// (Also Word to PDF: to = 'topdf', with the .docx file in the pdf field.)
// My Life 1.0 "PDF to Word / Excel / PowerPoint / pictures, and make a scan searchable (OCR)": a middleman between the app and Adobe PDF Services, so the Adobe keys stay on the server
// and each person has a daily limit. The file is sent to Adobe only to be converted; nothing is stored here.
// Secrets to set in Supabase (Edge Functions > Secrets):
//   ADOBE_CLIENT_ID      (required)  from developer.adobe.com/console (PDF Services API credentials)
//   ADOBE_CLIENT_SECRET  (required)
//   PDFC_USER_DAILY      (optional)  conversions per person per day. Default: 3
//   PDFC_MONTH_LIMIT     (optional)  conversions for everyone together per month. Default: 400 (the free Adobe limit is 500)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are filled in by Supabase itself.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
const API = 'https://pdf-services.adobe.io';
const MAX_BYTES = 8 * 1024 * 1024;
type Kind = { op: string; mime: string; inMime?: string; body: (o: Record<string, string>) => Record<string, string> };
const TYPES: Record<string, Kind> = {
  docx: { op: 'exportpdf', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', body: () => ({ targetFormat: 'docx' }) },
  xlsx: { op: 'exportpdf', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: () => ({ targetFormat: 'xlsx' }) },
  pptx: { op: 'exportpdf', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', body: () => ({ targetFormat: 'pptx' }) },
  jpeg: { op: 'pdftoimages', mime: 'application/zip', body: () => ({ targetFormat: 'jpeg', outputType: 'zipOfPageImages' }) },
  png: { op: 'pdftoimages', mime: 'application/zip', body: () => ({ targetFormat: 'png', outputType: 'zipOfPageImages' }) },
  topdf: { op: 'createpdf', mime: 'application/pdf', inMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', body: () => ({}) },
  ocr: { op: 'ocr', mime: 'application/pdf', body: (o) => ({ ocrLang: o.lang }) },
};
const LANGS = ['en-US', 'de-DE', 'fr-FR', 'es-ES', 'it-IT', 'pt-BR', 'nl-NL'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
function b64ToBytes(b: string): Uint8Array { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function bytesToB64(u: Uint8Array): string { let s = ''; const c = 0x8000; for (let i = 0; i < u.length; i += c) s += String.fromCharCode(...u.subarray(i, i + c)); return btoa(s); }

async function convert(id: string, secret: string, pdf: Uint8Array, kind: Kind, opts: Record<string, string>): Promise<Uint8Array> {
  const tr = await fetch(API + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: id, client_secret: secret }) });
  if (!tr.ok) throw new Error('token');
  const token = (await tr.json()).access_token as string;
  const H = { Authorization: 'Bearer ' + token, 'x-api-key': id, 'Content-Type': 'application/json' };
  const ar = await fetch(API + '/assets', { method: 'POST', headers: H, body: JSON.stringify({ mediaType: kind.inMime || 'application/pdf' }) });
  if (!ar.ok) throw new Error('asset');
  const asset = await ar.json();
  // Adobe keeps uploaded and made files for 24 hours. We delete both as soon as we are done (or the job fails), so nothing waits there.
  const gone: string[] = [asset.assetID];
  const drop = async () => { for (const a of gone) { if (!a) continue; try { await fetch(API + '/assets/' + encodeURIComponent(a), { method: 'DELETE', headers: { Authorization: 'Bearer ' + token, 'x-api-key': id } }); } catch (e) { /* Adobe removes it after 24 hours anyway */ } } };
  try {
    const up = await fetch(asset.uploadUri, { method: 'PUT', headers: { 'Content-Type': kind.inMime || 'application/pdf' }, body: pdf });
    if (!up.ok) throw new Error('upload');
    const jr = await fetch(API + '/operation/' + kind.op, { method: 'POST', headers: H, body: JSON.stringify({ assetID: asset.assetID, ...kind.body(opts) }) });
    const loc = jr.headers.get('location');
    if (!jr.ok || !loc) throw new Error('job');
    for (let i = 0; i < 55; i++) {
      await sleep(2000);
      const pr = await fetch(loc, { headers: { Authorization: 'Bearer ' + token, 'x-api-key': id } });
      if (!pr.ok) throw new Error('poll');
      const p = await pr.json();
      if (p.status === 'done') {
        const outs = p.asset ? [p.asset] : Array.isArray(p.assets) ? p.assets : []; outs.forEach((x: any) => { if (x && x.assetID) gone.push(x.assetID); });
        const uri = (p.asset && p.asset.downloadUri) || (Array.isArray(p.assets) && p.assets[0] && p.assets[0].downloadUri);
        if (!uri) throw new Error('result');
        const dr = await fetch(uri);
        if (!dr.ok) throw new Error('download');
        return new Uint8Array(await dr.arrayBuffer());
      }
      if (p.status === 'failed') throw new Error('failed');
    }
    throw new Error('slow');
  } finally { await drop(); }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out({ ok: false, why: 'method' }, 405);
  let admin: ReturnType<typeof createClient> | null = null; let uid = ''; let taken = false;
  try {
    const url = Deno.env.get('SUPABASE_URL')!; const sk = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const id = Deno.env.get('ADOBE_CLIENT_ID'); const secret = Deno.env.get('ADOBE_CLIENT_SECRET');
    if (!id || !secret) return out({ ok: false, why: 'config' });
    admin = createClient(url, sk, { auth: { persistSession: false } });

    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u || !u.user) return out({ ok: false, why: 'auth' }, 401);
    uid = u.user.id;

    const body = await req.json().catch(() => ({}));
    const ul = parseInt(Deno.env.get('PDFC_USER_DAILY') || '3', 10) || 3;
    const ml = parseInt(Deno.env.get('PDFC_MONTH_LIMIT') || '400', 10) || 400;
    const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
    const leftNow = async (): Promise<number> => {
      try { const { data: r } = await admin!.from('pdfc_usage').select('n').eq('user_id', uid).eq('day', today).maybeSingle(); return Math.max(0, ul - Number((r && (r as any).n) || 0)); } catch (_e) { return ul; }
    };
    if (body.peek) return out({ ok: true, left: await leftNow(), limit: ul });
    const kind = TYPES[String(body.to || '')];
    const b64 = String(body.pdf || '');
    if (!kind || !b64) return out({ ok: false, why: 'empty' }, 400);
    const pdf = b64ToBytes(b64);
    if (pdf.length > MAX_BYTES) return out({ ok: false, why: 'big' });
    const head = String.fromCharCode(pdf[0], pdf[1], pdf[2], pdf[3]);
    if (pdf.length < 5 || (kind.inMime ? head.slice(0, 2) !== 'PK' : head !== '%PDF')) return out({ ok: false, why: 'notpdf' });

    const { data: t, error: te } = await admin.rpc('pdfc_take', { p_user: uid, p_user_limit: ul, p_month_limit: ml });
    if (te) return out({ ok: false, why: 'busy' });
    if (t === 'user') return out({ ok: false, why: 'user_limit' });
    if (t === 'global') return out({ ok: false, why: 'global_limit' });
    taken = true;

    const lang = LANGS.includes(String(body.lang || '')) ? String(body.lang) : 'en-US';
    const res = await convert(id, secret, pdf, kind, { lang });
    return out({ ok: true, b64: bytesToB64(res), mime: kind.mime, left: await leftNow(), limit: ul });
  } catch (_e) {
    if (admin && uid && taken) { try { await admin.rpc('pdfc_refund', { p_user: uid }); } catch (_x) { /* ignore */ } }
    return out({ ok: false, why: 'busy' });
  }
});
