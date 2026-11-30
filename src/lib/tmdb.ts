// Watchlist search on TMDB. The key never leaves the server: the app asks the "tmdb" function in Supabase, which only answers the owner's account.
import { supabase } from './supabase';
import type { WItem, WKind, WInfo } from './watch';

export type TmdbHit = { id: number; kind: WKind; title: string; year: string; path: string };
export const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
/** The picture to show for a title: your own photo first, otherwise the TMDB poster. */
export const posterOf = (x: Pick<WItem, 'photo' | 'tmdb'>): string => (x.photo ? x.photo : x.tmdb && x.tmdb.path ? TMDB_IMG + x.tmdb.path : '');

const why = (w: string) => (w === 'config' ? 'Online search is not set up yet. You can still type the title yourself.' : w === 'owner' || w === 'auth' ? 'Online search is only for the owner account.' : 'Online search is busy. Please try again, or type the title yourself.');
export async function searchTmdb(q: string): Promise<{ ok: true; results: TmdbHit[] } | { ok: false; msg: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('tmdb', { body: { q } });
    if (error || !data) return { ok: false, msg: 'No internet or the search is not reachable. You can still type the title yourself.' };
    if (!data.ok) return { ok: false, msg: why(String(data.why || '')) };
    return { ok: true, results: Array.isArray(data.results) ? data.results : [] };
  } catch (e) { return { ok: false, msg: 'No internet or the search is not reachable. You can still type the title yourself.' }; }
}
/** Episodes in each season of a series, so "Episode 4 of 10" and Start season 2 can work by themselves. */
export async function seasonsOf(id: number): Promise<number[]> {
  try {
    const { data } = await supabase.functions.invoke('tmdb', { body: { tv: id } });
    if (!data || !data.ok || !Array.isArray(data.seasons)) return [];
    const out: number[] = []; data.seasons.forEach((s: any) => { if (s && s.n > 0 && s.n < 100) out[s.n - 1] = Number(s.eps) || 0; });
    return out.map((v) => v || 0);
  } catch (e) { return []; }
}
/** The story, genres, cast and director of one title. Returns null when it cannot be reached. */
export async function infoOf(id: number, kind: WKind): Promise<WInfo | null> {
  try {
    const { data } = await supabase.functions.invoke('tmdb', { body: { info: id, kind } });
    if (!data || !data.ok) return null;
    const arr = (v: any) => (Array.isArray(v) ? v.map((z: any) => String(z).slice(0, 60)).slice(0, 8) : []);
    return { o: String(data.o || '').slice(0, 900), g: arr(data.g), c: arr(data.c), d: arr(data.d), rt: String(data.rt || '').slice(0, 30), tg: String(data.tg || '').slice(0, 140), v: Number(data.v) || 0 };
  } catch (e) { return null; }
}
