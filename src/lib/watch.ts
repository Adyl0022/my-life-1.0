// Watchlist: movies and series you want to watch, are watching or have finished. Only for the owner's account.
export type WKind = 'movie' | 'tv';
/** The story, genres and people of a title, taken from TMDB when you pick it from the search. */
export type WInfo = { o: string; g: string[]; c: string[]; d: string[]; rt: string; tg: string; v: number };
export type WStatus = 'want' | 'watching' | 'done' | 'hold' | 'drop';
export type WItem = {
  id: number; kind: WKind; title: string; year: string; status: WStatus; platform: string;
  season: number; episode: number; eps?: number; sEps?: number[]; tmdb?: { id: number; path: string }; info?: WInfo; rating: number; note: string; photo?: string; fav?: boolean; added: string; updated: string;
};
// One line in the watch history: an episode (or a few) of a series, or a finished movie, on a day.
export type WLog = { id: number; itemId: number; title: string; kind: WKind; at: string; label: string; n: number };
export type WStore = { items: WItem[]; next: number; history?: WLog[] };
export const W_EMPTY: WStore = { items: [], next: 1 };

export const W_STATUS: { k: WStatus; n: string; c: string }[] = [
  { k: 'want', n: 'Want to watch', c: '#8ea8ff' },
  { k: 'watching', n: 'Watching', c: '#5ee7b5' },
  { k: 'done', n: 'Completed', c: '#ffd24a' },
  { k: 'hold', n: 'On hold', c: '#b794ff' },
  { k: 'drop', n: 'Dropped', c: '#ff8fa3' },
];
export const statusOf = (k: string) => W_STATUS.find((s) => s.k === k) || W_STATUS[0];
export const PLATFORMS = ['Netflix', 'Disney+', 'Prime Video', 'Apple TV+', 'Viu', 'iQIYI', 'YouTube', 'Cinema', 'Other'];

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const blankItem = (): WItem => ({ id: 0, kind: 'tv', title: '', year: '', status: 'want', platform: '', season: 1, episode: 0, eps: 0, rating: 0, note: '', photo: '', fav: false, added: ymd(), updated: ymd() });

/** Where you are in a series, e.g. "Season 2 · Episode 5". */
export const progressOf = (x: WItem) => (x.kind === 'tv' ? (x.episode > 0 ? 'Season ' + x.season + ' · Episode ' + x.episode + (x.eps ? ' of ' + x.eps : '') : x.status === 'want' ? 'Not started' : 'Season ' + x.season + ' · not started') : '');
/** True when you have watched the last episode of this season (only when you told us how many there are). */
export const seasonDone = (x: WItem) => x.kind === 'tv' && !!x.eps && x.episode >= x.eps;
/** Finds the whole number in a box, or null when it is empty or not a whole number. */
export const wholeNum = (s: string): number | null => { const t = String(s).trim(); return /^\d{1,4}$/.test(t) ? Number(t) : null; };
export const yearError = (y: string) => { const t = y.trim(); if (!t) return ''; if (!/^\d{4}$/.test(t)) return 'Please enter a 4 digit year, like 2019.'; const n = Number(t); return n < 1888 || n > new Date().getFullYear() + 3 ? 'Please enter a real year.' : ''; };

/** What to write in the history when a title is saved: new episodes watched, or a movie / series finished. */
export function logsFor(old: WItem | undefined, x: WItem, itemId: number, today: string): WLog[] {
  const out: WLog[] = []; const base = Date.now();
  if (x.kind === 'tv') {
    const from = old && old.season === x.season ? old.episode : 0;
    if (x.episode > from && x.status !== 'want') { const n = x.episode - from; out.push({ id: base, itemId, title: x.title, kind: 'tv', at: today, n, label: n === 1 ? 'S' + x.season + ' · E' + x.episode : 'S' + x.season + ' · E' + (from + 1) + '–E' + x.episode }); }
    else if (x.status === 'done' && (!old || old.status !== 'done')) out.push({ id: base + 1, itemId, title: x.title, kind: 'tv', at: today, n: 0, label: 'Finished' });
  } else if (x.status === 'done' && (!old || old.status !== 'done')) out.push({ id: base, itemId, title: x.title, kind: 'movie', at: today, n: 1, label: 'Watched' });
  return out;
}
/** The one-tap +1 episode. */
export const logPlus = (x: WItem, today: string): WLog => ({ id: Date.now(), itemId: x.id, title: x.title, kind: 'tv', at: today, n: 1, label: 'S' + x.season + ' · E' + (x.episode + 1) });

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Days of a month laid out in weeks, Monday first. null = empty cell. */
export function monthGrid(y: number, m: number): (number | null)[][] {
  const first = (new Date(y, m, 1).getDay() + 6) % 7; const days = new Date(y, m + 1, 0).getDate(); const cells: (number | null)[] = [];
  for (let i = 0; i < first; i++) cells.push(null); for (let d = 1; d <= days; d++) cells.push(d); while (cells.length % 7) cells.push(null);
  const rows: (number | null)[][] = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7)); return rows;
}
export const dayKey = (y: number, m: number, d: number) => y + '-' + pad(m + 1) + '-' + pad(d);
export const niceDay = (k: string) => { const d = new Date(k + 'T12:00:00'); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };

export type WStats = { titles: number; movies: number; series: number; done: number; eps: number; moviesSeen: number; avg: number; rated: number; ratingBars: number[]; platforms: [string, number][]; months: { k: string; n: string; v: number }[]; top: WItem[]; hours: number; thisMonth: number };
/** Everything the Stats page shows. Hours are an estimate: about 45 minutes an episode and 2 hours a movie. */
export function statsOf(items: WItem[], logs: WLog[], today: string): WStats {
  const rated = items.filter((x) => x.rating > 0); const bars = Array(10).fill(0); rated.forEach((x) => { bars[x.rating - 1]++; });
  const eps = logs.filter((l) => l.kind === 'tv').reduce((a, l) => a + l.n, 0); const ms = logs.filter((l) => l.kind === 'movie').length;
  const pl: Record<string, number> = {}; items.forEach((x) => { if (x.platform) pl[x.platform] = (pl[x.platform] || 0) + 1; });
  const t = new Date(today + 'T12:00:00'); const months: { k: string; n: string; v: number }[] = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(t.getFullYear(), t.getMonth() - i, 1); months.push({ k: d.getFullYear() + '-' + pad(d.getMonth() + 1), n: MONTHS[d.getMonth()].slice(0, 3), v: 0 }); }
  logs.forEach((l) => { const m = months.find((x) => l.at.startsWith(x.k)); if (m) m.v += l.kind === 'tv' ? l.n : 1; });
  return {
    titles: items.length, movies: items.filter((x) => x.kind === 'movie').length, series: items.filter((x) => x.kind === 'tv').length, done: items.filter((x) => x.status === 'done').length,
    eps, moviesSeen: ms, avg: rated.length ? rated.reduce((a, x) => a + x.rating, 0) / rated.length : 0, rated: rated.length, ratingBars: bars,
    platforms: Object.keys(pl).map((k) => [k, pl[k]] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 5), months,
    top: rated.slice().sort((a, b) => b.rating - a.rating).slice(0, 3), hours: Math.round((eps * 45 + ms * 120) / 60), thisMonth: months[5].v,
  };
}
