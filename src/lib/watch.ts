// Watchlist: movies and series you want to watch, are watching or have finished. Only for the owner's account.
export type WKind = 'movie' | 'tv';
export type WStatus = 'want' | 'watching' | 'done' | 'hold' | 'drop';
export type WItem = {
  id: number; kind: WKind; title: string; year: string; status: WStatus; platform: string;
  season: number; episode: number; rating: number; note: string; photo?: string; fav?: boolean; added: string; updated: string;
};
export type WStore = { items: WItem[]; next: number };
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
export const blankItem = (): WItem => ({ id: 0, kind: 'tv', title: '', year: '', status: 'want', platform: '', season: 1, episode: 0, rating: 0, note: '', photo: '', fav: false, added: ymd(), updated: ymd() });

/** Where you are in a series, e.g. "Season 2 · Episode 5". */
export const progressOf = (x: WItem) => (x.kind === 'tv' ? (x.episode > 0 ? 'Season ' + x.season + ' · Episode ' + x.episode : x.status === 'want' ? 'Not started' : 'Season ' + x.season + ' · not started') : '');
/** Finds the whole number in a box, or null when it is empty or not a whole number. */
export const wholeNum = (s: string): number | null => { const t = String(s).trim(); return /^\d{1,4}$/.test(t) ? Number(t) : null; };
export const yearError = (y: string) => { const t = y.trim(); if (!t) return ''; if (!/^\d{4}$/.test(t)) return 'Please enter a 4 digit year, like 2019.'; const n = Number(t); return n < 1888 || n > new Date().getFullYear() + 3 ? 'Please enter a real year.' : ''; };
