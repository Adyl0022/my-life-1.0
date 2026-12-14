// Surah search that forgives how people type names: "surah al mulk", "almulk", "Al-Mulk" and "al–mulk" all find Surah Al-Mulk.
// Dashes, spaces, apostrophes and case are ignored; a number must match the surah number exactly.

const squash = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export function matchSurah(query: string, s: { num: number; title: string; sub?: string }): boolean {
  const q = squash(query);
  if (!q) return true;
  const bare = q.replace(/^(surah|surat|sura)/, '');
  if (/^\d+$/.test(bare)) return String(s.num) === bare;
  const title = squash(s.title), sub = squash(s.sub || '');
  return title.includes(q) || (!!bare && (title.includes(bare) || sub.includes(bare))) || sub.includes(q);
}
