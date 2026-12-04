// Tax relief tracker: groups receipts by relief group and tax year and compares each group with its limit.
// It only adds up receipts you saved in Tax Records. It is a record for you, not tax advice.
import { regionCountry, curCode } from './region';
import type { Doc } from './documents';

export type RGroup = { k: string; limit?: number; note?: string };

// Malaysia (LHDN), limits for year of assessment 2025. They can change each year, so the person can edit them.
const MY: RGroup[] = [
  { k: 'Medical and health', limit: 10000, note: 'Check-ups and vaccinations count up to RM1,000 each' },
  { k: 'Education', limit: 7000, note: 'Courses and self-development count up to RM2,000' },
  { k: 'Lifestyle', limit: 2500, note: 'Books, phone, computer, internet, courses' },
  { k: 'Sports', limit: 1000, note: 'Equipment, facilities, gym and competitions' },
  { k: 'Parents care and medical', limit: 8000 },
  { k: 'Childcare and kindergarten', limit: 3000, note: 'For children aged six and below' },
  { k: 'Breastfeeding equipment', limit: 1000 },
  { k: 'Life insurance and EPF', limit: 7000 },
  { k: 'Education and medical insurance', limit: 4000 },
  { k: 'Private retirement (PRS)', limit: 3000 },
  { k: 'SSPN savings', limit: 8000, note: 'Deposits minus withdrawals of the year' },
  { k: 'SOCSO and EIS', limit: 350 },
  { k: 'Housing loan interest', limit: 7000, note: 'RM5,000 for homes above RM500,000' },
  { k: 'Disabled person equipment', limit: 6000 },
  { k: 'EV charging and composting', limit: 2500 },
  { k: 'Donation', note: 'No fixed amount. Check the rule for approved donations' },
  { k: 'Zakat', note: 'Counts as a rebate. Check the rule for the year' },
  { k: 'Other' },
];
// Every other country: simple groups with no limit until the person sets their own.
const GEN: RGroup[] = [
  { k: 'Medical' }, { k: 'Education' }, { k: 'Insurance' }, { k: 'Retirement savings' }, { k: 'Home' }, { k: 'Donation' }, { k: 'Work expense' }, { k: 'Other' },
];

export const isMy = () => regionCountry().cc === 'MY';
export const reliefGroups = (): RGroup[] => (isMy() ? MY : GEN);
export const reliefOptions = (): string[] => reliefGroups().map((g) => g.k);

// Receipts saved with the older group names still land in the right group.
const OLD: Record<string, string> = { Medical: 'Medical and health', 'Individual and dependant': 'Other', 'Insurance or Takaful': 'Life insurance and EPF', 'EPF or retirement': 'Life insurance and EPF' };
export const normGroup = (v: string) => { const t = (v || '').trim(); return isMy() && OLD[t] ? OLD[t] : t; };

export const docYear = (d: Doc): string => {
  const fx = d.fx || {}; const y = (fx.year || '').trim();
  if (/^\d{4}$/.test(y)) return y;
  if (fx.pdate && /^\d{4}/.test(fx.pdate)) return fx.pdate.slice(0, 4);
  if (fx.docDate && /^\d{4}/.test(fx.docDate)) return fx.docDate.slice(0, 4);
  return '';
};
const amt = (v: string | undefined) => { const n = parseFloat(String(v || '').replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : NaN; };

export type Line = { k: string; total: number; n: number; limit?: number; note?: string };
export type Sum = { year: string; lines: Line[]; total: number; counted: number; noGroup: number; noAmount: number; otherCur: number; notQual: number };

export function summarise(receipts: Doc[], year: string, limits: Record<string, number>): Sum {
  const groups = reliefGroups(); const cur = curCode();
  const by: Record<string, Line> = {}; let counted = 0, noGroup = 0, noAmount = 0, otherCur = 0, notQual = 0, total = 0;
  receipts.filter((d) => docYear(d) === year).forEach((d) => {
    const fx = d.fx || {};
    if (fx.elig === 'I checked, it does not qualify') { notQual++; return; }
    const a = amt(fx.amount); if (isNaN(a)) { noAmount++; return; }
    if (fx.cur && fx.cur !== cur) { otherCur++; return; }
    const g = normGroup(fx.relief || ''); if (!g) { noGroup++; return; }
    const def = groups.find((x) => x.k === g);
    const l = by[g] || (by[g] = { k: g, total: 0, n: 0, limit: limits[g] != null ? limits[g] : def ? def.limit : undefined, note: def ? def.note : undefined });
    l.total += a; l.n++; counted++; total += a;
  });
  const order = groups.map((g) => g.k);
  const lines = Object.keys(by).map((k) => by[k]).sort((a, b) => (order.indexOf(a.k) < 0 ? 99 : order.indexOf(a.k)) - (order.indexOf(b.k) < 0 ? 99 : order.indexOf(b.k)));
  return { year, lines, total, counted, noGroup, noAmount, otherCur, notQual };
}

// Reads a scanned receipt: shop name (first clear line), purchase date and total. Reading can be wrong, so the person checks it.
const MON: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogos: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12 };
const p2 = (n: number) => (n < 10 ? '0' : '') + n;
const okDate = (y: number, m: number, d: number) => { if (y < 100) y += 2000; if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return ''; const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getFullYear() === y ? y + '-' + p2(m) + '-' + p2(d) : ''; };
export function readReceipt(text: string): { merchant: string; pdate: string; amount: string } {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let merchant = '';
  for (const l of lines.slice(0, 6)) { if (/[A-Za-z]{3,}/.test(l) && !/receipt|invoice|tax|cash|bill|resit|tel|phone|www\.|http|@|\d{5,}/i.test(l) && l.length <= 40) { merchant = l.replace(/\s+/g, ' '); break; } }
  let pdate = '';
  for (const l of lines) {
    let m = l.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})\b/); if (m) { pdate = okDate(+m[3], +m[2], +m[1]); if (pdate) break; }
    m = l.match(/\b(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/); if (m) { pdate = okDate(+m[1], +m[2], +m[3]); if (pdate) break; }
    m = l.match(/\b(\d{1,2})\s*([A-Za-z]{3,4})[a-z]*\.?,?\s*(\d{2,4})\b/); if (m && MON[m[2].toLowerCase()]) { pdate = okDate(+m[3], MON[m[2].toLowerCase()], +m[1]); if (pdate) break; }
  }
  // Total: the amount on a line with a total word, else the biggest amount on the receipt.
  const num = (s: string) => { const m = s.replace(/(\d)\s*[,.]\s*(\d{2})\b(?!\d)/g, (_x, a, b) => a + '.' + b).match(/\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2}/g); return m ? m.map((x) => parseFloat(x.replace(/,/g, ''))) : []; };
  let amount = ''; const key = /(grand\s*total|total\s*due|amount\s*due|total\s*amount|jumlah|total|net\s*amount|amt\s*paid|paid)/i;
  for (let i = lines.length - 1; i >= 0 && !amount; i--) {
    if (!key.test(lines[i]) || /sub\s*total|tax|gst|sst|service|discount|change|baki/i.test(lines[i])) continue;
    let n = num(lines[i]); if (!n.length && lines[i + 1]) n = num(lines[i + 1]);
    if (n.length) amount = String(Math.max(...n));
  }
  if (!amount) { const all = lines.flatMap(num); if (all.length) amount = String(Math.max(...all)); }
  if (amount) amount = parseFloat(amount).toFixed(2);
  return { merchant, pdate, amount };
}

// Suggests a relief group from the shop name and the words on the receipt. Only a suggestion: the person can change it.
const RULES: [RegExp, string, string][] = [
  [/pharmac|farmasi|clinic|klinik|hospital|dental|dentist|optic|vaccin|medical|guardian|watsons|caring|doctor|lab/i, 'Medical and health', 'Medical'],
  [/book|popular|mph|kinokuniya|bookstore|stationer|computer|laptop|smartphone|internet|broadband|unifi|maxis|celcom|digi|courses?|tuition|university|college|school/i, 'Lifestyle', 'Education'],
  [/gym|fitness|sport|decathlon|badminton|futsal|yoga|swim/i, 'Sports', 'Other'],
  [/insurance|takaful|aia|prudential|great eastern|allianz|etiqa/i, 'Life insurance and EPF', 'Insurance'],
  [/prs|private retirement|ssp?n|epf|kwsp/i, 'Private retirement (PRS)', 'Retirement savings'],
  [/zakat/i, 'Zakat', 'Donation'],
  [/donat|derma|charity|foundation|yayasan|wakaf/i, 'Donation', 'Donation'],
  [/kindergarten|tadika|nursery|taska|childcare/i, 'Childcare and kindergarten', 'Education'],
  [/charging|chargepoint|gentari|\bev\b/i, 'EV charging and composting', 'Other'],
];
export function suggestGroup(shop: string, text = ''): string {
  const hay = (shop + ' ' + text).slice(0, 600); const have = reliefGroups().map((g) => g.k);
  for (const [re, my, gen] of RULES) { if (re.test(hay)) { const g = isMy() ? my : gen; if (have.indexOf(g) >= 0) return g; } }
  return '';
}
