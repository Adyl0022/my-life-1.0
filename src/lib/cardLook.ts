import type { Doc } from './documents';
import { DECKS, deckOf } from './cardDesigns';

// How cards look in the Documents wallet. These are plain designs made for My Life 1.0: colours, a chip, a name and a number.
// What real cards have in common is followed (credit card size 85.6 x 54 mm, chip on the left, number in groups, name and "valid thru" at the bottom),
// but no bank or network logo is copied. A network is shown as plain text.
export type WalletKind = 'bank' | 'member' | 'id';

/** Which Documents kinds show as a card in the wallet. */
export function walletKind(cat: string, kind: string): WalletKind | null {
  if (cat === 'financial') return kind === 'Debit card' || kind === 'Credit card' ? 'bank' : null;
  if (cat === 'members') return 'member';
  if (cat === 'idcard' || cat === 'driving') return 'id';
  if (cat === 'education') return ['CIDB Green Card', 'Competency card', 'Student card'].indexOf(kind) >= 0 ? 'id' : null;
  if (cat === 'insurance') return kind === 'Insurance card' ? 'id' : null;
  if (cat === 'medical') return kind === 'Health card' ? 'id' : null;
  if (cat === 'employment') return kind === 'Employee ID card' ? 'id' : null;
  if (cat === 'visa') return ['Residence permit', 'Permanent residence', 'Work permit', 'Employment pass', 'Dependant pass'].indexOf(kind) >= 0 ? 'id' : null;
  return null;
}

export type Theme = { k: string; n: string; g: [string, string, string]; ink: string; soft: string; pat: string };
const light = (k: string, n: string, g: [string, string, string], pat: string): Theme => ({ k, n, g, ink: '#1c2030', soft: 'rgba(28,32,48,.62)', pat });
const dark = (k: string, n: string, g: [string, string, string], pat: string): Theme => ({ k, n, g, ink: '#ffffff', soft: 'rgba(255,255,255,.72)', pat });
export const THEMES: Theme[] = [
  dark('midnight', 'Midnight', ['#0b1230', '#18266b', '#2f4fd1'], 'guilloche'),
  dark('ocean', 'Ocean', ['#0a3d62', '#1565a8', '#38b6ff'], 'waves'),
  dark('emerald', 'Emerald', ['#06352b', '#0d6b52', '#2fd3a0'], 'lines'),
  dark('forest', 'Green card', ['#0b4d22', '#1f8a3d', '#7ed957'], 'rings'),
  dark('sunset', 'Sunset', ['#5a1330', '#c2412d', '#ffb35c'], 'rays'),
  dark('rose', 'Rose', ['#4a1535', '#b83a7a', '#ff9ccb'], 'dots'),
  dark('violet', 'Violet', ['#241047', '#5a35c8', '#a98bff'], 'mesh'),
  dark('aurora', 'Aurora', ['#07303f', '#2a7a8f', '#9b6cff'], 'arcs'),
  dark('graphite', 'Graphite', ['#101114', '#2a2d34', '#555b68'], 'weave'),
  light('gold', 'Gold', ['#b98a2e', '#e3bf6c', '#f8e8b4'], 'lattice'),
  light('platinum', 'Platinum', ['#8a919d', '#c7ccd4', '#f2f4f7'], 'brushed'),
];

/** Card networks you can pick. Number length and the way the number is grouped follow each network. */
export const NETWORKS = ['Visa', 'Mastercard', 'Amex', 'Discover', 'UnionPay', 'JCB', 'Diners Club', 'RuPay', 'Mir', 'Troy', 'Maestro', 'MyDebit'];
type Net = { theme: string; mark: string; groups: number[] };
const NET: Record<string, Net> = {
  Visa: { theme: 'midnight', mark: 'VISA', groups: [4, 4, 4, 4] },
  Mastercard: { theme: 'sunset', mark: 'mastercard', groups: [4, 4, 4, 4] },
  Amex: { theme: 'emerald', mark: 'AMEX', groups: [4, 6, 5] },
  Discover: { theme: 'gold', mark: 'DISCOVER', groups: [4, 4, 4, 4] },
  UnionPay: { theme: 'rose', mark: 'UnionPay', groups: [4, 4, 4, 4] },
  JCB: { theme: 'ocean', mark: 'JCB', groups: [4, 4, 4, 4] },
  'Diners Club': { theme: 'platinum', mark: 'DINERS CLUB', groups: [4, 6, 4] },
  RuPay: { theme: 'violet', mark: 'RuPay', groups: [4, 4, 4, 4] },
  Mir: { theme: 'forest', mark: 'MIR', groups: [4, 4, 4, 4] },
  Troy: { theme: 'graphite', mark: 'TROY', groups: [4, 4, 4, 4] },
  Maestro: { theme: 'aurora', mark: 'maestro', groups: [4, 4, 4, 4] },
  MyDebit: { theme: 'aurora', mark: 'MyDebit', groups: [4, 4, 4, 4] },
};
export const netOf = (d: Doc): Net => NET[(d.fx && d.fx.ctype) || ''] || { theme: 'violet', mark: '', groups: [4, 4, 4, 4] };

/** Which set of designs a card uses: bank cards, member cards, or the category it was saved in. */
export const deckKey = (wk: WalletKind, cat?: string): string => (wk === 'bank' ? 'financial' : wk === 'member' ? 'members' : cat && DECKS[cat] ? cat : 'idcard');
export const designsFor = (wk: WalletKind, cat?: string): Theme[] => deckOf(deckKey(wk, cat)) as Theme[];
/** Any design by id: the new per category designs first, the first 11 looks after. */
export const themeById = (k?: string): Theme | undefined => {
  if (!k) return undefined;
  const dot = k.indexOf('.'); if (dot > 0) return (DECKS[k.slice(0, dot)] || []).find((t) => t.k === k) as Theme | undefined;
  return THEMES.find((t) => t.k === k);
};

const NET_LOOK: Record<string, string> = { Visa: 'Classic Blue', Mastercard: 'Sunset Cashback', Amex: 'Signature Green', Discover: 'Gold', UnionPay: 'Crimson', JCB: 'Ocean Travel', 'Diners Club': 'Platinum', RuPay: 'Infinite Violet', Mir: 'Teal Everyday', Troy: 'Graphite', Maestro: 'Midnight Glass', MyDebit: 'Mint Digital' };
const KIND_LOOK: Record<string, string> = { 'CIDB Green Card': 'Green Card', 'Student card': 'Campus Blue', 'Competency card': 'Builder Orange', 'Insurance card': 'Shield Blue', 'Health card': 'Clinic Teal', 'Employee ID card': 'Corporate Blue' };
const slug = (cat: string, n: string) => cat + '.' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** What a card looks like when nothing was picked. */
export function defaultTheme(wk: WalletKind, d: Pick<Doc, 'fx' | 'kind' | 'cat'>): string {
  const fx = d.fx || {}; const deck = deckKey(wk, d.cat);
  if (wk === 'bank') return slug(deck, NET_LOOK[fx.ctype || ''] || 'Classic Blue');
  if (wk === 'member') return slug(deck, 'Fresh Mart');
  const n = KIND_LOOK[d.kind || ''];
  return n && DECKS[deck].some((t) => t.n === n) ? slug(deck, n) : DECKS[deck][0].k;
}
export const lookOf = (wk: WalletKind, d: Doc): Theme => themeById(d.fx && d.fx.theme) || themeById(defaultTheme(wk, d)) || THEMES[0];

export const lastFour = (n?: string) => { const m = (n || '').match(/(\d{4})\s*$/); return m ? m[1] : ''; };
export const mmyy = (s?: string) => (s && /^\d{4}-\d{2}/.test(s) ? s.slice(5, 7) + '/' + s.slice(2, 4) : '');
export const holderOf = (d: Doc) => ((d.fx && (d.fx.holder || d.fx.name || d.fx.person || d.fx.insured || d.fx.patient || d.fx.employee || d.fx.owner)) || '').trim();
export const initials = (s: string) => { const p = s.split(/\s+/).filter(Boolean); return ((p[0] || '').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase(); };

/** The number written the way the network groups it: dots, with the last 4 digits only when asked. */
export function groupedNumber(groups: number[], tail: string, show: boolean): string {
  const total = groups.reduce((a, b) => a + b, 0); const dots = Array.from({ length: total }, () => '•');
  if (show && tail) for (let i = 0; i < 4; i++) dots[total - 4 + i] = tail.charAt(i);
  let i = 0; return groups.map((g) => { const s = dots.slice(i, i + g).join(''); i += g; return s; }).join('  ');
}
