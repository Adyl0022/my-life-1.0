import { escHtml as esc, deliverPdf } from './exporter';
import { scoreTone, MIN_HEALTH, MIN_SPEND_DAYS, MIN_HABIT_DAYS, MIN_PLAN_ITEMS, MIN_PARTS, type MSum, type MSec, type MRow } from './monthSummary';
import { cs, curCode } from './region';
import { numLoc } from './numLoc';

// "Your month" as a formal PDF report, built on this phone from the same summary shown on screen.
//
// How the pages are made: Android prints the page without running any script, so page numbers in the contents cannot be worked out
// by the page itself. Instead this file lays the report out into fixed A4 pages here, in code. Every block (a paragraph, a table row,
// a chart) has a height worked out from its text with a little to spare, and blocks are placed on a page only while they fit.
// So nothing is cut between two pages, every page is filled to near the bottom, and the contents page can show real page numbers.
// The estimates are on the safe side: a page may end with a small gap, never with text running over.

// ---------- Page geometry (CSS px at 96 per inch). A4 with 14 mm margins leaves 688 x 1016 px; each page box is 1000 px tall. ----------
const PAGE_H = 1000, FOOT_H = 30, CAP = 952, CAP_MAX = 962; // estimate budget for one page. Estimates run high on purpose, so this still leaves a small gap above the footer
const W = 680; // text width used for the estimates (the real width is 688 px)
const CW = 0.5; // average character width as a share of the font size (Roboto is about 0.47; kept a little wider on purpose)
const lines = (t: string, fs: number, w: number) => Math.max(1, Math.ceil((String(t).length * fs * CW) / (w * 0.97)));

const CSS = '*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}@page{size:A4;margin:14mm}'
  + 'body{margin:0;font-family:Roboto,"Helvetica Neue",Helvetica,Arial,sans-serif;color:#1b2140;font-size:11.5px}'
  + '.pg{position:relative;height:' + PAGE_H + 'px;overflow:hidden;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto;break-after:auto}'
  + '.pf{position:absolute;left:0;right:0;bottom:0;height:' + (FOOT_H - 8) + 'px;border-top:1px solid #e3e6f5;padding-top:6px;display:flex;justify-content:space-between;font-size:8.5px;color:#7a829c}'
  + '.pf b{color:#26337a;font-weight:700}'
  // Headings
  + 'h1.s{margin:18px 0 10px;font-size:18px;line-height:1.25;color:#26337a;border-bottom:2px solid #26337a;padding-bottom:6px}h1.s i{font-style:normal;color:#4b3bb8;margin-right:8px}'
  + 'h2.u{margin:14px 0 6px;font-size:13.5px;line-height:1.3;color:#1b2140}h2.u i{font-style:normal;color:#4b3bb8;margin-right:6px}'
  + '.pg>:first-child{margin-top:0}'
  // Text
  + 'p.tx{margin:8px 0;font-size:11.5px;line-height:1.6;color:#232a4d}'
  + '.li{display:flex;gap:9px;margin:5px 0;font-size:11.5px;line-height:1.55;color:#232a4d}.li .k{flex:none;width:18px;height:18px;line-height:18px;text-align:center;border-radius:5px;font-weight:700;font-size:10px;margin-top:1px}'
  + '.note{border-left:3px solid #4b3bb8;background:#f3f5fd;padding:8px 12px;font-size:10.5px;line-height:1.55;color:#232a4d;margin:8px 0}'
  + '.m{font-size:10px;line-height:1.5;color:#667}'
  // Tables
  + '.cap{font-size:10.5px;color:#26337a;margin:10px 0 4px;font-weight:700;line-height:1.3}.cap i{font-style:normal;color:#4b3bb8}'
  + 'table.tb{width:100%;border-collapse:collapse;table-layout:fixed;font-size:10.5px;margin:0 0 6px}.tb th{background:#26337a;color:#fff;text-align:left;padding:6px 7px;font-weight:600;font-size:10px;line-height:1.3}'
  + '.tb td{padding:6px 7px;line-height:1.45;border-bottom:1px solid #e3e6f5;vertical-align:top;word-wrap:break-word}.tb tr:nth-child(even) td{background:#f6f7fd}.tb .r{text-align:right}'
  // Bars, charts and tiles (fixed heights so they can be measured)
  + '.card{border:1px solid #e3e6f5;border-radius:10px;padding:10px 14px;margin:8px 0}.card h3{margin:0 0 4px;font-size:10px;letter-spacing:.6px;text-transform:uppercase;color:#667;line-height:14px;height:14px}'
  + '.rw{height:34px;padding-top:6px}.rw .rt{display:flex;justify-content:space-between;font-size:11px;line-height:14px;height:14px;white-space:nowrap}.rw .rt span{overflow:hidden;text-overflow:ellipsis;margin-right:10px}'
  + '.bar{height:7px;border-radius:4px;background:#e6e9f5;margin-top:5px;overflow:hidden}.bar div{height:7px;border-radius:4px}'
  + '.tiles{display:flex;gap:8px;margin:8px 0}.tile{flex:1 1 0;min-width:0;background:#f3f5fd;border-radius:10px;padding:9px 11px;height:72px;overflow:hidden}'
  + '.tile span{display:block;font-size:9.5px;line-height:13px;color:#667;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tile b{display:block;font-size:17px;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '.cols{display:flex;gap:12px;align-items:flex-end;height:118px;padding:0 4px}.cols .cl{flex:1;text-align:center;font-size:10px;line-height:13px;color:#667}.cols .cl div{border-radius:5px;margin:4px auto;width:58%}.cols .cl b{color:#1b2140;font-size:12px}'
  + '.strip{display:flex;align-items:flex-end;gap:2px;height:52px}.strip div{flex:1;border-radius:2px;background:#4fc7bd}.strip .e{height:4px;background:#d9dcec}.strip .s{height:4px;background:#f3b04e}'
  + '.chip{display:inline-block;font-style:normal;padding:3px 10px;border-radius:999px;background:#eef1fb;color:#26337a;font-size:10.5px;font-weight:700;margin:0 6px 6px 0}'
  // Cover
  + '.cv{display:flex;flex-direction:column;justify-content:space-between;height:' + PAGE_H + 'px}'
  + '.cv-top{position:relative;overflow:hidden;background:linear-gradient(120deg,#26337a,#4b3bb8 60%,#2a8fb0);color:#fff;border-radius:16px;padding:30px 30px 28px;height:300px}'
  + '.cv-top small,.cv-top h1,.cv-top .p,.cv-top .tg,.cv-top .st{position:relative}.cv-top small{letter-spacing:3px;font-size:10.5px;opacity:.85}.cv-top h1{margin:44px 0 8px;font-size:36px;letter-spacing:-.6px;line-height:1.1}'
  + '.cv-top .p{font-size:20px;opacity:.95}.cv-top .tg{margin-top:14px;font-size:12px;line-height:1.5;color:#e7ddb8;max-width:62%}.cv-top .st{display:inline-block;margin-top:16px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.18);font-size:11px;font-weight:700}'
  + '.sc{display:flex;align-items:center;gap:22px}.sc .t{flex:1;font-size:18px;font-weight:700;line-height:1.3}.sc .t span{display:block;font-size:11px;font-weight:400;color:#667;margin-top:4px;line-height:1.45}'
  + '.meta{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed}.meta td{padding:7px 0;border-bottom:1px solid #e3e6f5;line-height:1.35}.meta td:first-child{color:#667;width:32%}'
  // Contents
  + '.toc .e{display:flex;align-items:baseline;gap:8px;padding:7px 0;font-size:12.5px;line-height:16px}.toc .e.sub{padding:4px 0 4px 26px;font-size:11px;color:#445}'
  + '.toc .e b{width:22px;color:#4b3bb8;flex:none}.toc .e .d{flex:1;border-bottom:1px dotted #b9bfdc;margin:0 4px 3px}.toc .e .n{flex:none;color:#1b2140;font-weight:700}';

const G = '#1a9d6f', R = '#d6456b', P = '#7a50e6', T = '#2fa8c9', N = '#26337a';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fm = (n: number) => (n < 0 ? '-' : '') + cs() + Math.abs(n).toLocaleString(numLoc(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const list = (a: string[]) => (a.length <= 1 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const pct = (d: number) => (d > 0 ? '+' : '') + d + '%';
const col = (txt: string, good: boolean | null) => '<span style="color:' + (good === null ? '#667' : good ? G : R) + ';font-weight:700">' + esc(txt) + '</span>';

// ---------- Blocks ----------
type Row = { h: number; html: string };
type Blk =
  | { k: 'h'; h: number; html: string; keep?: boolean; mark?: string }
  | { k: 't'; capH: number; headH: number; open: (first: boolean) => string; close: string; rows: Row[]; keep?: boolean; mark?: string };
const B = (h: number, html: string, keep?: boolean, mark?: string): Blk => ({ k: 'h', h, html, keep, mark });

const h1 = (n: string | number, t: string, mark: string): Blk => B(60, '<h1 class="s"><i>' + n + '</i>' + esc(t) + '</h1>', true, mark);
const h2 = (n: string, t: string, mark?: string): Blk => B(36, '<h2 class="u"><i>' + n + '</i>' + esc(t) + '</h2>', true, mark);
const p = (t: string): Blk => B(12 + lines(t, 11.5, W) * 18.4, '<p class="tx">' + esc(t) + '</p>');
const note = (t: string): Blk => B(30 + lines(t, 10.5, W - 30) * 16.3, '<div class="note">' + esc(t) + '</div>');
const small = (t: string): Blk => B(8 + lines(t, 10, W) * 15, '<div class="m">' + esc(t) + '</div>');
const item = (t: string, c: string, ic: string): Blk => B(8 + lines(t, 11.5, W - 32) * 17.9, '<div class="li"><span class="k" style="background:' + c + '22;color:' + c + '">' + ic + '</span><span>' + esc(t) + '</span></div>');
// A short list stays together on one page; a long one may continue on the next page, but never leaves one item on its own.
const items = (a: string[], c: string, ic: string): Blk[] => {
  const bs = a.map((x) => item(x, c, ic)) as { k: 'h'; h: number; html: string }[];
  const tot = bs.reduce((t, b) => t + b.h, 0);
  if (tot <= 330 || bs.length <= 3) return bs.length ? [B(tot, bs.map((b) => b.html).join(''))] : [];
  const out: Blk[] = []; for (let i = 0; i < bs.length; i += 2) out.push(B(bs[i].h + (bs[i + 1] ? bs[i + 1].h : 0), bs[i].html + (bs[i + 1] ? bs[i + 1].html : '')));
  return out;
};

let tabN = 0;
/** A numbered table. `w` = column widths in percent. Columns from `right` onward are right aligned. Cells are plain text unless they start with § (trusted html). */
function tbl(cap: string, head: string[], w: number[], rows: string[][], right = 99, mark?: string): Blk {
  const n = ++tabN; const al = (i: number) => (i >= right ? ' class="r"' : '');
  const plain = (c: string) => (c.charAt(0) === '§' ? c.slice(1).replace(/<[^>]+>/g, '') : c);
  const cell = (c: string) => (c.charAt(0) === '§' ? c.slice(1) : esc(c));
  const hH = 12 + Math.max(...head.map((h, i) => lines(h, 10, (W * w[i]) / 100 - 14))) * 13;
  const capHtml = '<div class="cap"><i>Table ' + n + '.</i> ' + esc(cap);
  const head0 = '<thead><tr>' + head.map((h, i) => '<th' + al(i) + '>' + esc(h) + '</th>').join('') + '</tr></thead>';
  const colg = '<colgroup>' + w.map((x) => '<col style="width:' + x + '%">').join('') + '</colgroup>';
  return {
    k: 't', mark, capH: 30, headH: hH, close: '</tbody></table>',
    open: (first: boolean) => capHtml + (first ? '' : ' (continued)') + '</div><table class="tb">' + colg + head0 + '<tbody>',
    rows: rows.map((r) => ({ h: 14 + Math.max(...r.map((c, i) => lines(plain(c), 10.5, (W * w[i]) / 100 - 14))) * 15.3, html: '<tr>' + r.map((c, i) => '<td' + al(i) + '>' + cell(c) + '</td>').join('') + '</tr>' })),
  };
}
const bar = (l: string, right: string, v: number, c: string) => '<div class="rw"><div class="rt"><span>' + esc(l) + '</span><b>' + esc(right) + '</b></div><div class="bar"><div style="width:' + Math.max(2, Math.min(100, v)) + '%;background:' + c + '"></div></div></div>';
const card = (t: string, inner: string, innerH: number): Blk => B(58 + innerH, '<div class="card"><h3>' + esc(t) + '</h3>' + inner + '</div>');
const barCard = (t: string, bars: string[]): Blk => ({ k: 't', capH: 0, headH: 58, close: '</div>', open: (first: boolean) => '<div class="card"><h3>' + esc(t) + (first ? '' : ' (continued)') + '</h3>', rows: bars.map((x) => ({ h: 34, html: x })) });
const tv = (v: string, n: number) => '<b' + (v.length > (n >= 4 ? 10 : 14) ? ' style="font-size:' + (v.length > (n >= 4 ? 13 : 18) ? 12 : 14) + 'px"' : '') + '>' + esc(v) + '</b>';
const tiles = (a: { l: string; v: string; s?: string }[]) => B(90, '<div class="tiles">' + a.map((x) => '<div class="tile"><span>' + esc(x.l) + '</span>' + tv(x.v, a.length) + (x.s ? '<span>' + esc(x.s) + '</span>' : '') + '</div>').join('') + '</div>');
const sectionTable = (x: MSec, cap: string, cmp: string, mark?: string) => {
  const anyD = x.rows.some((r) => r.d !== undefined && r.d !== null && r.d !== 0);
  const cells = (r: MRow) => [r.l, r.v].concat(anyD ? ['§' + (r.d ? col(pct(r.d), !!r.good) : '<span style="color:#99a">-</span>')] : []);
  return tbl(cap, anyD ? ['Item', 'This period', 'vs ' + cmp] : ['Item', 'This period'], anyD ? [50, 34, 16] : [58, 42], x.rows.map(cells), 1, mark);
};

// ---------- Paginator: places blocks on pages while they fit ----------
function paginate(blocks: Blk[], cap = CAP): { pages: string[]; marks: Record<string, number>; last: number } {
  const pages: string[] = []; const marks: Record<string, number> = {};
  let cur = '', used = 0;
  const flush = () => { if (cur) { pages.push(cur); cur = ''; used = 0; } };
  // The least room a block needs to start on a page: all of it, or for a table or card its head and 2 rows.
  const minH = (b: Blk | undefined): number => (!b ? 0 : b.k === 'h' ? b.h : b.capH + b.headH + b.rows.slice(0, 2).reduce((t, r) => t + r.h, 0));
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    // A heading stays with what follows it; a short intro under a heading stays with what follows it too.
    let need = minH(b), j = i;
    while (blocks[j + 1] && j - i < 3) {
      const c = blocks[j];
      const chain = (c.k === 'h' && c.keep) || (j > i && c.k === 'h' && c.h < 90 && (blocks[j - 1] as any).keep);
      if (!chain) break;
      need += minH(blocks[j + 1]); j++;
    }
    if (used > 0 && used + need > cap) flush();
    if (b.mark && marks[b.mark] === undefined) marks[b.mark] = pages.length + 1;
    if (b.k === 'h') { cur += b.html; used += b.h; continue; }
    const all = b.capH + b.headH + b.rows.reduce((t, r) => t + r.h, 0);
    // A table that does not fit moves whole to the next page when the gap it leaves is small (or the table is short); otherwise it carries on over the page.
    if (used > 0 && used + all > cap && (b.rows.length < 4 || cap - used < cap * 0.12)) flush();
    let k = 0; let first = true;
    while (k < b.rows.length) {
      const start = k;
      let h = b.capH + b.headH, html = '';
      while (k < b.rows.length && (used + h + b.rows[k].h <= cap || html === '')) { h += b.rows[k].h; html += b.rows[k].html; k++; }
      const left = b.rows.length - k;
      // Never leave one row on its own: on the next page, or on this one.
      if (left === 1) {
        if (k - start >= 3) { k--; h -= b.rows[k].h; html = html.slice(0, html.length - b.rows[k].html.length); }
        else if (used > 0) { k = start; flush(); continue; }
      } else if (left > 0 && k - start < 2 && used > 0) { k = start; flush(); continue; }
      cur += b.open(first) + html + b.close;
      used += h + 6; first = false;
      if (k < b.rows.length) flush();
    }
  }
  const last = used;
  flush();
  return { pages, marks, last };
}

// The score as a ring: a pale track, and an arc that fills the share of the circle that matches the score.
function scoreRing(score: number): string {
  const Rr = 50, C = 2 * Math.PI * Rr, q = Math.max(0, Math.min(100, score)) / 100;
  const tn = scoreTone(score, true);
  return '<svg width="120" height="120" viewBox="0 0 120 120" style="flex:none"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + tn.a + '"/><stop offset="1" stop-color="' + tn.b + '"/></linearGradient></defs>'
    + '<circle cx="60" cy="60" r="' + Rr + '" fill="none" stroke="#e6ebf5" stroke-width="10"/>'
    + (q > 0 ? '<circle cx="60" cy="60" r="' + Rr + '" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (C * q).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 60 60)"/>' : '')
    + '<text x="60" y="68" text-anchor="middle" font-size="36" font-weight="700" fill="#1b2140" font-family="sans-serif">' + Math.round(score) + '</text>'
    + '<text x="60" y="84" text-anchor="middle" font-size="10" fill="#8a93ab" font-family="sans-serif">out of 100</text></svg>';
}
const coverArt = () => '<svg viewBox="0 0 600 300" preserveAspectRatio="xMaxYMid slice" style="position:absolute;left:0;top:0;width:100%;height:100%"><circle cx="560" cy="30" r="200" fill="#fff" fill-opacity=".06"/><circle cx="560" cy="30" r="140" fill="#fff" fill-opacity=".07"/><circle cx="560" cy="30" r="80" fill="#fff" fill-opacity=".08"/><circle cx="560" cy="30" r="200" fill="none" stroke="#fff" stroke-opacity=".2"/><circle cx="560" cy="30" r="140" fill="none" stroke="#fff" stroke-opacity=".18"/><path d="M30 262H230" stroke="#ecd49a" stroke-opacity=".7" stroke-width="1.2"/></svg>';

export async function monthPdf(s: MSum, name?: string): Promise<boolean> {
  tabN = 0;
  const y = Number(s.ym.slice(0, 4)), m0 = Number(s.ym.slice(5, 7)) - 1;
  const MN = MON[m0], short = MN.slice(0, 3);
  const period = '1 ' + short + ' ' + y + ' to ' + s.upto + ' ' + short + ' ' + y;
  const now0 = new Date(); const made = now0.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const ref = 'MLR-' + s.ym.replace('-', '') + '-' + String(now0.getDate()).padStart(2, '0') + String(now0.getMonth() + 1).padStart(2, '0');
  const diff = s.score !== null && s.prevScore !== null ? s.score - s.prevScore : null;
  const grade = s.score === null ? '' : s.score >= 80 ? 'A strong month' : s.score >= 60 ? 'A steady, solid month' : 'A building month';
  const sec = (k: MSec['k']) => s.sections.find((x) => x.k === k);
  const health = sec('health'), money = sec('money'), accounts = sec('accounts'), tasks = sec('tasks'), habits = sec('habits');
  const life = s.sections.filter((x) => x.k === 'faith' || x.k === 'vehicle' || x.k === 'documents' || x.k === 'tax');
  const pos = s.position; const gc = s.goalCheck; const gDone = gc ? gc.items.filter((x) => x.done).length : 0;
  const mo = s.money; const cmp = s.cmpLabel || s.prevName;
  const row = (x: MSec | undefined, l: string) => (x ? x.rows.find((r) => r.l === l) : undefined);
  const ind: string[][] = [];
  s.sections.forEach((sc) => sc.rows.forEach((r) => { if (r.d !== undefined && r.d !== null && r.d !== 0) ind.push([sc.title, r.l, r.v, '§' + col(pct(r.d), !!r.good), '§' + col(r.good ? 'Better' : 'Worse', !!r.good)]); }));
  const hasMoney = !!(money || accounts || s.budgets.length || s.debtList.length || s.savings.length);
  const blocks: Blk[] = []; const toc: { t: string; mark: string; sub?: boolean }[] = [];
  let sn = 0;
  const chapter = (t: string) => { sn++; const mark = 'c' + sn; toc.push({ t, mark }); blocks.push(h1(sn, t, mark)); return sn; };
  let subN = 0;
  const sub = (t: string, inToc = false) => { subN++; const mark = 's' + sn + '.' + subN; if (inToc) toc.push({ t, mark, sub: true }); blocks.push(h2(sn + '.' + subN, t, mark)); };
  const startChapter = (t: string) => { subN = 0; return chapter(t); };

  if (!s.hasData) {
    startChapter('Summary');
    blocks.push(p('Nothing was logged in ' + MN + ' ' + y + ' in the areas that are turned on, so there is nothing to report for this period.'));
  } else {
    // ----- 1 Executive summary -----
    startChapter('Executive summary');
    if (s.story) blocks.push(p(s.story));
    const left = mo && mo.income > 0 ? mo.income - mo.spent - mo.bills : null;
    const ex: string[][] = [];
    ex.push(['Month Score', s.score !== null ? s.score + ' out of 100 (' + grade.toLowerCase() + ')' : 'Not given', s.score !== null ? 'Average of ' + list(s.parts.map((x) => x.l + ' ' + x.v)) : 'Fewer than ' + MIN_PARTS + ' areas had enough data']);
    if (diff !== null) ex.push(['Change in score', diff === 0 ? 'No change' : (diff > 0 ? 'Up ' : 'Down ') + Math.abs(diff) + (Math.abs(diff) === 1 ? ' point' : ' points'), 'Against ' + cmp + (s.partial ? ', the same days of the month' : '')]);
    ex.push(['Days logged', s.logged + ' of ' + s.upto, Math.round((s.logged / Math.max(1, s.upto)) * 100) + '% of the days in the period. Steps counted by the phone are not included']);
    const spentR = row(money, 'Spent');
    if (mo) ex.push(['Spending recorded', fm(mo.spent), (spentR && spentR.d ? pct(spentR.d) + ' against ' + cmp + '. ' : '') + (row(money, 'Days with spending recorded') ? 'Recorded on ' + row(money, 'Days with spending recorded')!.v + ' days' : '')]);
    if (left !== null) ex.push([left >= 0 ? 'Left after spending and bills' : 'Over income by', fm(Math.abs(left)), 'From ' + fm(mo!.income) + ' income' + (mo!.income > 0 ? ' (' + Math.round((Math.abs(left) / mo!.income) * 100) + '% of income)' : '')]);
    const billsR = row(money, 'Bills and loans paid');
    if (billsR) ex.push(['Bills and loans paid', billsR.v, mo && mo.due ? fm(mo.due) + ' not marked paid' : 'All bills due were marked paid']);
    if (pos) { const net = pos.rows[pos.rows.length - 1]; ex.push(['Net position', fm(net.now), net.prev !== null ? (net.now - net.prev >= 0 ? 'Up ' : 'Down ') + fm(Math.abs(net.now - net.prev)) + ' since the end of ' + s.prevName : 'No earlier figure to compare with']); }
    if (gc) ex.push(['Goals from ' + s.prevName, gDone + ' of ' + gc.items.length + (gc.final ? ' reached' : ' on track'), gc.final ? 'Checked against the whole month' : 'The month is still running']);
    blocks.push(tbl('The month in numbers', ['Measure', 'Result', 'Context'], [26, 26, 48], ex));
    blocks.push(h2('', 'Needs attention'));
    blocks.push(...items(s.improve, '#d98a1f', '!'));

    // ----- 2 Achievements -----
    startChapter('Achievements');
    if (gc) {
      blocks.push(p('The ' + s.prevName + ' report set ' + gc.items.length + (gc.items.length === 1 ? ' goal' : ' goals') + '. ' + (gc.final ? 'You reached ' : 'So far you are on track for ') + gDone + ' of them.'));
      blocks.push(tbl('Goals set last month', ['Goal', gc.final ? 'Result' : 'So far', 'Status'], [50, 34, 16], gc.items.map((g) => [g.text, g.got, '§' + col(g.done ? (gc.final ? 'Reached' : 'On track') : gc.final ? 'Not reached' : 'Not yet', g.done ? true : gc.final ? false : null)]), 2));
    }
    blocks.push(h2('', 'Highlights'));
    blocks.push(...items(s.wins, G, '✓'));
    if (s.awards.length) blocks.push(tbl('Best of the month', ['Record', 'Detail'], [40, 60], s.awards.map((a) => [a.t, a.s])));

    // ----- 3 Money -----
    if (hasMoney) {
      startChapter('Money');
      blocks.push(p('Income, spending recorded, bills paid and still to pay, savings and what you owe. Changes are against ' + cmp + '. Savings put into goals are not counted as spending.'));
      if (money) blocks.push(sectionTable(money, 'Money in and out', cmp));
      if (mo && mo.income > 0) {
        const out = mo.spent + mo.bills, tot = out + mo.kept, sp = tot > 0 ? Math.round((out / tot) * 100) : 0;
        blocks.push(card('Share of income', '<div style="display:flex;height:12px;border-radius:6px;overflow:hidden;gap:2px;margin-top:6px"><div style="flex:' + Math.max(1, sp) + ';background:#ff8fab"></div>' + (mo.kept > 0 ? '<div style="flex:' + Math.max(1, 100 - sp) + ';background:#52d6a6"></div>' : '') + '</div><div class="m" style="margin-top:6px">' + (mo.over > 0 ? 'Spending and bills paid came to more than income.' : 'Spending and bills paid: ' + sp + '% of income. Left: ' + (100 - sp) + '%.') + '</div>', 36));
      }
      if (s.cats.length) blocks.push(barCard('Where the money went', s.cats.map((c) => bar(c.l, c.v + ' · ' + c.p + '%', c.p, '#f6a93b'))));
      if (s.budgets.length) blocks.push(barCard(s.partial ? 'Spending limits' : 'Spending limits (your current limits)', s.budgets.map((b) => bar(b.l, b.p > 100 ? 'Over by ' + Math.round(b.spent - b.limit).toLocaleString() : b.p + '% of ' + Math.round(b.limit).toLocaleString(), b.p, b.p > 100 ? R : '#f6a93b'))));
      if (s.debtList.length) blocks.push(barCard('Loans and debts', s.debtList.map((d) => bar(d.l, d.p + '% paid · ' + Math.round(d.left).toLocaleString() + ' left', d.p, '#7c9cff'))));
      if (s.savings.length) blocks.push(barCard('Savings goals', s.savings.map((g) => bar(g.l, Math.round(g.saved).toLocaleString() + (g.target > 0 ? ' of ' + Math.round(g.target).toLocaleString() : '') + (g.added > 0 ? ' · +' + Math.round(g.added).toLocaleString() + ' this month' : ''), g.p, '#52d6a6'))));
      if (pos) {
        const chg = (r: { now: number; prev: number | null; liab?: boolean }, info: boolean) => (r.prev === null ? '§<span style="color:#99a">n/a</span>' : '§' + col((r.now - r.prev >= 0 ? '+' : '') + fm(r.now - r.prev), info || r.now === r.prev ? null : r.liab ? r.now < r.prev : r.now > r.prev));
        blocks.push(tbl('Statement of position', ['Item', pos.prevLabel, pos.nowLabel, 'Change'], [37, 21, 21, 21], pos.rows.map((r) => [r.l, r.prev === null ? 'n/a' : fm(r.prev), fm(r.now), chg(r, /not added/.test(r.l))]), 1));
        blocks.push(small('Net position uses the same rule as Net worth in My Accounts: money in your accounts, less what you owe on cards, loan accounts and Commitments. Savings goals are shown but not added, because that money is already in your accounts.'));
        if (pos.accs.length) blocks.push(tbl('Accounts', ['Account', 'Type', pos.prevLabel, pos.nowLabel], [34, 20, 23, 23], pos.accs.map((a) => [a.l, a.g, a.prev === null ? 'new' : fm(a.prev), fm(a.now)]), 2));
      }
    }

    // ----- 4 Health -----
    if (health) {
      startChapter('Health');
      blocks.push(p('Averages use only the days each measure was recorded; a day without a measure is not counted as zero. Changes are against ' + cmp + '.'));
      if (s.tiles.length) blocks.push(tiles(s.tiles.map((t) => ({ l: t.l, v: t.v + (t.u && /^(h|of)/.test(t.u) ? ' ' + t.u.split(' · ')[0] : ''), s: (t.u && t.u.indexOf(' · ') >= 0 ? t.u.split(' · ')[1] : t.u && !/^(h|of)/.test(t.u) ? t.u : '') + (t.d ? ' · ' + pct(t.d) : '') }))));
      blocks.push(sectionTable(health, 'Health details', cmp));
      if (s.best || s.worst) blocks.push(tiles([s.best ? { l: 'Best day', v: s.best.d, s: s.best.line } : null, s.worst ? { l: 'Quietest day', v: s.worst.d, s: s.worst.line } : null].filter(Boolean) as any));
    }

    // ----- 5 Productivity -----
    if (tasks || habits) {
      startChapter('Productivity');
      if (tasks) blocks.push(sectionTable(tasks, 'Planner', cmp));
      if (habits) blocks.push(sectionTable(habits, 'My Habits and workouts', cmp));
    }

    // ----- 6 Life records -----
    if (life.length) {
      startChapter('Life records');
      life.forEach((x) => blocks.push(sectionTable(x, x.title, cmp)));
      if (life.some((x) => x.k === 'documents')) blocks.push(small('Documents are reported here but are not part of the Month Score: they show how your papers stand, not what you did this month.'));
    }

    // ----- 7 Trends -----
    const moved = s.weeks.length > 1 || s.trend.length > 0 || ind.length > 0 || s.patterns.length > 0;
    if (moved) {
      startChapter('Trends and comparisons');
      if (s.weeks.length > 1) {
        const per = (w: typeof s.weeks[0]) => w.spent / Math.max(1, w.n || 7);
        blocks.push(card('Health score in blocks of 7 days' + (mo ? ', with spending recorded a day' : ''), '<div class="cols">' + s.weeks.map((w) => '<div class="cl"><b>' + (w.p >= 0 ? w.p : '-') + '</b><div style="height:' + (w.p >= 0 ? Math.max(4, Math.round(w.p * 0.62)) : 4) + 'px;background:' + (w.p >= 0 ? '#7c9cff' : '#d9dcec') + '"></div>' + esc(w.l) + (mo ? '<br/>' + Math.round(per(w)).toLocaleString() + ' a day' : '') + '</div>').join('') + '</div>', 118));
      }
      if (s.trend.length) {
        blocks.push(card('Month Score, last 3 months', '<div class="cols">' + s.trend.map((t, i) => '<div class="cl"><b>' + (t.s === null ? '-' : t.s) + '</b><div style="height:' + (t.s === null ? 4 : Math.max(4, Math.round(t.s * 0.62))) + 'px;background:' + (i === 2 ? '#4fc7bd' : '#a9c0ff') + '"></div>' + esc(t.l) + (t.s !== null && t.n ? '<br/>' + t.n + (t.n === 1 ? ' area' : ' areas') : '') + '</div>').join('') + '</div>', 118));
        if (s.partial) blocks.push(small(short + ' is the month so far; the months before are complete.'));
      }
      if (ind.length) blocks.push(tbl('Indicators compared with ' + cmp, ['Area', 'Indicator', 'This period', 'Change', 'Direction'], [20, 32, 20, 13, 15], ind, 2));
      if (s.patterns.length) { blocks.push(h2('', 'Links in what you logged')); blocks.push(...items(s.patterns, P, '•')); blocks.push(small('These show that two things tended to happen together in your entries. They do not show that one caused the other.')); }
    }

    // ----- 8 Recommendations -----
    startChapter('Recommendations');
    blocks.push(p('Each tip below comes from something this report found. The goals are written so the next report can check them against what happens.'));
    if (s.advice.length) { blocks.push(h2('', 'Advice')); blocks.push(...items(s.advice, P, '•')); }
    blocks.push(h2('', s.partial ? 'Goals for the rest of the month' : 'Goals for next month'));
    blocks.push(...items(s.focus, T, '○'));

    // ----- 9 Conclusion -----
    startChapter('Conclusion');
    const concl: string[] = [];
    concl.push(s.score !== null ? MN + ' ' + (s.partial ? 'so far has been ' : 'was ') + grade.toLowerCase() + ', with a Month Score of ' + s.score + ' out of 100 from ' + list(s.parts.map((x) => x.l)) + '.' : MN + ' did not have enough data in at least ' + MIN_PARTS + ' areas for a Month Score.');
    if (s.wins.length && !/^(Nothing|Not enough)/.test(s.wins[0])) concl.push('The clearest strength: ' + s.wins[0].charAt(0).toLowerCase() + s.wins[0].slice(1));
    if (s.improve.length && !/^(No clear|Not enough)/.test(s.improve[0])) concl.push('The first thing to work on: ' + s.improve[0].charAt(0).toLowerCase() + s.improve[0].slice(1));
    concl.forEach((x) => blocks.push(p(x)));
    blocks.push(note(s.logged < s.upto * 0.5 ? 'Entries were made on ' + s.logged + ' of ' + s.upto + ' days, fewer than half, so this report is a partial picture. Logging on more days will make the next report more complete.' : 'Entries were made on ' + s.logged + ' of ' + s.upto + ' days, so this report reflects most of the period.'));
  }

  // ----- Appendices -----
  subN = 0; sn++; const ap = (t: string, letter: string) => { const mark = 'a' + letter; toc.push({ t: 'Appendix ' + letter + ': ' + t, mark }); blocks.push(h1(letter, t, mark)); };
  ap('Method and formulas', 'A');
  blocks.push(p('Everything in this report is worked out on your phone from the entries you made in My Life 1.0. No AI is used and nothing is sent to a server.'));
  blocks.push(tbl('How the Month Score is worked out', ['Area', 'Score out of 100', 'Counted only when'], [16, 46, 38], [
    ['Health', 'For each day, the share of your goals reached for the measures recorded that day (steps, water, sleep), then the average over those days. A measure not recorded is left out, not counted as zero', 'Steps, water or sleep were recorded on at least ' + MIN_HEALTH(s.upto) + ' days (7, or a third of the days, whichever is more)'],
    ['Money', '70% from what was left of income after spending and bills paid (0% left = 50, 20% or more = 100, spending 20% over income = 0), 30% from the share of bills and loans marked paid', 'The month is complete, income was recorded, and spending was recorded on at least ' + MIN_SPEND_DAYS(s.upto) + ' days'],
    ['My Habits', 'Days ticked divided by days planned', 'At least ' + MIN_HABIT_DAYS + ' planned days'],
    ['Planner', 'Tasks and events done divided by those due in the period', 'At least ' + MIN_PLAN_ITEMS + ' tasks and events'],
    ['Month Score', 'The plain average of the areas above that are counted, each with the same weight', 'At least ' + MIN_PARTS + ' areas are counted. Otherwise no score is given'],
  ]));
  if (s.parts.length) blocks.push(tbl('Areas counted this month', ['Area', 'Score', 'Based on'], [22, 14, 64], s.parts.map((x) => [x.l, String(x.v), x.basis]), 1));
  blocks.push(tbl('Definitions', ['Term', 'Meaning'], [26, 74], [
    ['Days logged', 'Days with something you entered yourself: water, sleep, mood, a note, relax time, a habit tick or a workout. Steps counted by the phone are shown separately'],
    ['Days with no spending recorded', 'Days with no spending entry. Shown only when spending was recorded on enough days, because a missing entry does not prove nothing was spent'],
    ['Left over', 'Income less spending recorded and bills and loans paid. Money put into savings goals is part of what is left'],
    ['Bills not marked paid', 'Bills and loans due in the period that have no payment recorded. In a running month, bills not yet due are not counted'],
    ['Comparison', s.partial ? 'While the month is running, it is compared with the same days of the month before (' + cmp + ')' : 'A complete month is compared with the whole month before'],
    ['Better / Worse', 'Whether a change is in the helpful direction. Less spending is better; less sleep is worse'],
  ]));
  ap('Data sources and coverage', 'B');
  blocks.push(p('The figures come from the My Life 1.0 modules that are turned on: Habit & Health, My Finance (spending, income, limits, Commitments, savings goals, My Accounts, Subscriptions), Daily Planner, Islamic Hub (fasting), My Record (vehicle, documents, Tax Records, collection) and Notes. Modules that are turned off are left out.'));
  if (s.coverage.length) blocks.push(tbl('Coverage in the period', ['Area', 'Data available'], [30, 70], s.coverage.map((c) => [c.l, c.v])));
  if (s.notes.length) { blocks.push(h2('', 'Notes on this period')); blocks.push(...items(s.notes, N, 'i')); }
  ap('Limitations', 'C');
  blocks.push(...items([
    'The figures are only as complete as the entries made. Days without entries are not estimated or filled in.',
    'Account balances and debts come from what was recorded in My Life 1.0, not from bank statements.',
    'Subscriptions, spending limits and collection items are as saved today, not as they were during the period.',
    'Links between things you logged show patterns, not causes.',
    'This is an automatic personal report. It has not been checked or approved by a doctor, accountant, financial adviser or any other professional, and it is not medical, financial or legal advice.',
  ], '#667', '•'));
  blocks.push(note('Prepared for ' + (name || 'the account holder') + ' on ' + made + '. Reference ' + ref + '. Made privately on this phone. Keep this file safe, it may contain personal details.'));

  // ----- Contents: laid out with the rest, so the report can carry on below it. Laid out twice: once to learn the page numbers, then with them. -----
  const mains = toc.filter((z) => !z.sub && !/^Appendix/.test(z.t));
  const tocB = (mk: Record<string, number>): Blk[] => [
    B(60, '<h1 class="s">Contents</h1>', true),
    B(8 + toc.reduce((t, x) => t + (x.sub ? 24 : 30), 0), '<div class="toc">' + toc.map((x) => { const m = x.t.match(/^Appendix (\w): (.*)$/); return '<div class="e' + (x.sub ? ' sub' : '') + '"><b>' + (m ? m[1] : x.sub ? '' : mains.indexOf(x) + 1) + '</b><span>' + esc(x.t) + '</span><span class="d"></span><span class="n">' + (mk[x.mark] ? mk[x.mark] + 1 : '') + '</span></div>'; }).join('') + '</div>'),
    B(36, '<h2 class="u">How to read this report</h2>', true),
    B(3 * 27 + 4, '<div class="li"><span class="k" style="background:#1a9d6f22;color:#1a9d6f">+</span><span>Green figures moved in a helpful direction and red ones in an unhelpful direction, compared with ' + esc(cmp) + '.</span></div>'
      + '<div class="li"><span class="k" style="background:#26337a22;color:#26337a">#</span><span>Every figure comes from your own entries. Days with no entry are not guessed; how much data each area had is in Appendix B.</span></div>'
      + '<div class="li"><span class="k" style="background:#7a50e622;color:#7a50e6">?</span><span>The Month Score and its rules are explained in Appendix A. An area without enough data is shown but not scored.</span></div>'),
  ].concat(s.partial ? [note('This is an interim report. ' + MN + ' is still running, so totals cover ' + s.upto + ' of ' + s.daysIn + ' days and will change.')] : []);
  let cap = CAP; let first = paginate(tocB({}).concat(blocks), cap);
  if (first.last < 220 && first.pages.length > 1) { const t = paginate(tocB({}).concat(blocks), CAP_MAX); if (t.pages.length < first.pages.length) { cap = CAP_MAX; first = t; } }
  const { pages } = paginate(tocB(first.marks).concat(blocks), cap);
  const total = pages.length + 1;
  const foot = (n: number) => '<div class="pf"><span><b>My Life 1.0</b> · Monthly Life Report · ' + esc(MN + ' ' + y) + ' · ' + esc(ref) + '</span><span>Page ' + n + ' of ' + total + '</span></div>';

  const glance: { l: string; v: string; s?: string }[] = [];
  glance.push({ l: 'Days logged', v: s.logged + ' of ' + s.upto, s: 'days in the period' });
  if (s.money) glance.push({ l: 'Spending recorded', v: fm(s.money.spent), s: s.money.income > 0 ? 'income ' + fm(s.money.income) : 'no income recorded' });
  if (s.money && s.money.income > 0) { const lf = s.money.income - s.money.spent - s.money.bills; glance.push({ l: lf >= 0 ? 'Left after bills' : 'Over income by', v: fm(Math.abs(lf)), s: 'after spending and bills paid' }); }
  if (s.goalCheck) glance.push({ l: 'Goals from ' + s.prevName, v: gDone + ' of ' + s.goalCheck.items.length, s: s.goalCheck.final ? 'reached' : 'on track so far' });
  const areas = s.sections.map((x) => x.title);
  const cover = '<div class="pg"><div class="cv"><div class="cv-top">' + coverArt() + '<small>MY LIFE 1.0 · PERSONAL REPORT</small><h1>Monthly Life Report</h1><div class="p">' + esc(MN + ' ' + y) + '</div><div class="tg">' + esc(period) + '. A plain look at how the month went, worked out from your own entries.</div><div class="st">' + (s.partial ? 'Interim report · month still running' : 'Final report · complete month') + '</div></div>'
    + '<div class="sc">' + (s.score !== null ? scoreRing(s.score) : '') + '<div class="t">' + esc(s.score !== null ? grade : 'No Month Score this month') + '<span>' + esc(s.score !== null ? 'Month Score, out of 100' + (diff !== null && diff !== 0 ? '. ' + (diff > 0 ? 'Up ' : 'Down ') + Math.abs(diff) + ' on ' + cmp + '.' : '.') : 'Fewer than ' + MIN_PARTS + ' areas had enough data for a fair score.') + '</span>'
    + (s.parts.length ? '<div style="margin-top:10px">' + s.parts.map((x) => '<i class="chip">' + esc(x.l + ' ' + x.v) + '</i>').join('') + '</div>' : '') + '</div></div>'
    + '<div class="tiles">' + glance.slice(0, 4).map((x) => '<div class="tile"><span>' + esc(x.l) + '</span>' + tv(x.v, Math.min(4, glance.length)) + '<span>' + esc(x.s || '') + '</span></div>').join('') + '</div>'
    + '<table class="meta"><tbody>' + [['Prepared for', name || 'Personal report'], ['Reporting period', period + (s.partial ? ' (so far)' : '')], ['Areas covered', areas.length ? list(areas) : 'None'], ['Compared with', cmp], ['Currency', curCode()], ['Date prepared', made], ['Reference', ref], ['Prepared by', 'My Life 1.0, automatically on this phone']].map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table>'
    + '<div class="m">An automatic personal report made from the entries in My Life 1.0. It has not been checked by any professional and is not medical, financial or legal advice. Nothing was sent anywhere to make it. Personal and confidential.</div></div></div>';
  const body = cover + pages.map((pg, i) => '<div class="pg">' + pg + foot(i + 2) + '</div>').join('');
  const html = '<html><head><meta charset="utf-8"><style>' + CSS + '</style></head><body>' + body + '</body></html>';
  return deliverPdf(html, 'Monthly-my-life-export-' + s.ym + '.pdf', { width: 595, height: 842 });
}
