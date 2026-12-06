// My Life 1.0 Watchlist: a middleman between the app and TMDB, so the TMDB key stays on the server and only the owner's account can use it.
// Secrets to set in Supabase (Edge Functions > Secrets):
//   TMDB_TOKEN   (required)  your TMDB "API Read Access Token" (the long one that starts with eyJ). A short v3 API key also works.
//   OWNER_EMAIL  (optional)  the only account allowed to search. Default: adlisyahmi324@gmail.com
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are filled in by Supabase itself.
// This product uses the TMDB API but is not endorsed or certified by TMDB.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out({ ok: false, why: 'method' }, 405);
  try {
    const token = Deno.env.get('TMDB_TOKEN');
    if (!token) return out({ ok: false, why: 'config' });
    const owner = (Deno.env.get('OWNER_EMAIL') || 'adlisyahmi324@gmail.com').toLowerCase();
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(jwt);
    if (!u || !u.user) return out({ ok: false, why: 'auth' }, 401);
    if ((u.user.email || '').toLowerCase() !== owner) return out({ ok: false, why: 'owner' }, 403);

    const body = await req.json().catch(() => ({}));
    const get = async (path: string, params: Record<string, string>) => {
      const p = new URLSearchParams({ ...params, language: 'en-US' });
      const bearer = token.startsWith('eyJ'); if (!bearer) p.set('api_key', token);
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 15000);
      try {
        const r = await fetch('https://api.themoviedb.org/3' + path + '?' + p.toString(), { signal: ctl.signal, headers: bearer ? { Authorization: 'Bearer ' + token, accept: 'application/json' } : { accept: 'application/json' } });
        clearTimeout(to); if (!r.ok) return null; return await r.json();
      } catch (_e) { clearTimeout(to); return null; }
    };

    // The story, genres, cast and director of one title.
    if (body.info) {
      const id = parseInt(body.info, 10) || 0; const tv = body.kind === 'tv';
      const j = await get('/' + (tv ? 'tv' : 'movie') + '/' + id, { append_to_response: 'credits' });
      if (!j) return out({ ok: false, why: 'busy' });
      const names = (a: any, n: number) => (Array.isArray(a) ? a : []).slice(0, n).map((p: any) => String(p && p.name || '').slice(0, 60)).filter(Boolean);
      const cast = names(j.credits && j.credits.cast, 6);
      const dir = tv ? names(j.created_by, 2) : names((j.credits && Array.isArray(j.credits.crew) ? j.credits.crew : []).filter((c: any) => c.job === 'Director'), 2);
      const mins = tv ? 0 : (j.runtime || 0);
      const rt = tv ? ((j.number_of_seasons || 0) ? j.number_of_seasons + (j.number_of_seasons === 1 ? ' season' : ' seasons') : '') : (mins ? (Math.floor(mins / 60) ? Math.floor(mins / 60) + 'h ' : '') + (mins % 60) + 'm' : '');
      return out({ ok: true, o: String(j.overview || '').slice(0, 900), g: names(j.genres, 4), c: cast, d: dir, rt, tg: String(j.tagline || '').slice(0, 140), v: Math.round((Number(j.vote_average) || 0) * 10) / 10 });
    }

    // Seasons of one series: how many episodes each season has.
    if (body.tv) {
      const j = await get('/tv/' + encodeURIComponent(String(parseInt(body.tv, 10) || 0)), {});
      if (!j) return out({ ok: false, why: 'busy' });
      const seasons = (Array.isArray(j.seasons) ? j.seasons : []).filter((s: any) => s.season_number > 0).map((s: any) => ({ n: s.season_number, eps: s.episode_count || 0 }));
      return out({ ok: true, seasons });
    }

    const q = String(body.q || '').trim().slice(0, 100);
    if (!q) return out({ ok: false, why: 'empty' }, 400);
    const j = await get('/search/multi', { query: q, include_adult: 'false' });
    if (!j) return out({ ok: false, why: 'busy' });
    const results = (Array.isArray(j.results) ? j.results : []).filter((x: any) => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 8).map((x: any) => ({
      id: x.id, kind: x.media_type === 'tv' ? 'tv' : 'movie', title: String(x.title || x.name || '').slice(0, 120),
      year: String((x.release_date || x.first_air_date || '').slice(0, 4)), path: x.poster_path || '',
    }));
    return out({ ok: true, results });
  } catch (_e) {
    return out({ ok: false, why: 'busy' });
  }
});
