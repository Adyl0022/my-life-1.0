import { PDF_CSS, pdfFooter, escHtml as esc, deliverPdf } from './exporter';
import type { MSum, MSec } from './monthSummary';

// "Your month" as a formal one-file PDF report, built on this phone from the same summary shown on screen:
// cover page, contents, introduction, executive summary, findings, review of goals, conclusion, recommendations and a method note.
const CSS = '.cover{height:250mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always}'
  + '.cv-top{position:relative;overflow:hidden;background:linear-gradient(120deg,#26337a,#4b3bb8 60%,#2a8fb0);color:#fff;border-radius:18px;padding:34px 30px}.cv-top small,.cv-top h1,.cv-top .p{position:relative}.cv-top small{letter-spacing:3px;font-size:11px;opacity:.85}.cv-top h1{margin:26px 0 6px;font-size:36px;letter-spacing:-.6px}.cv-top .p{font-size:19px;opacity:.95}.cv-top .tg{position:relative;margin-top:18px;font-size:12.5px;line-height:1.5;color:#e7ddb8;max-width:60%}'
  + '.cv-score{display:flex;align-items:center;gap:22px;margin:34px 0}.cv-score .b{width:120px;height:120px;flex:none}.cv-score .t{font-size:18px;font-weight:700}.cv-score .t span{display:block;font-size:12px;font-weight:400;color:#667;margin-top:4px}'
  + '.meta{width:100%;border-collapse:collapse;font-size:12.5px}.meta td{padding:9px 0;border-bottom:1px solid #e3e6f5}.meta td:first-child{color:#667;width:38%}'
  + '.toc{page-break-after:always}.toc h1{font-size:22px;color:#26337a;margin:0 0 14px}.toc div{display:flex;gap:10px;padding:9px 0;border-bottom:1px dotted #c8cde6;font-size:13.5px}.toc b{width:34px;color:#4b3bb8}.toc .s{padding-left:34px;font-size:12px;color:#556}'
  + 'h1.sec{margin:30px 0 8px;font-size:20px;color:#26337a;border-bottom:2px solid #26337a;padding-bottom:6px;page-break-after:avoid}h1.sec i{font-style:normal;color:#4b3bb8;margin-right:8px}'
  + 'h2.sub{margin:20px 0 8px;font-size:14px;color:#1b2140;page-break-after:avoid}h2.sub i{font-style:normal;color:#4b3bb8;margin-right:6px}'
  + 'p.tx{font-size:12.5px;line-height:1.65;margin:8px 0;color:#232a4d}ul.k{margin:8px 0 8px 18px;padding:0;font-size:12.5px;line-height:1.65;color:#232a4d}ul.k li{margin:4px 0}'
  + '.card{border:1px solid #e3e6f5;border-radius:12px;padding:12px 16px;margin:10px 0;page-break-inside:avoid}.card h3{margin:0 0 6px;font-size:11.5px;letter-spacing:.6px;text-transform:uppercase;color:#667}'
  + '.tiles{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}.tile{flex:1 1 22%;background:#f3f5fd;border-radius:12px;padding:10px 12px;page-break-inside:avoid}.tile span{font-size:10.5px;color:#667}.tile b{display:block;font-size:19px;margin:3px 0 3px}.tile span{line-height:1.5}.tile i{font-style:normal;font-size:10.5px;font-weight:700}'
  + '.bar{height:9px;border-radius:5px;background:#e6e9f5}.bar div{height:9px;border-radius:5px}.rw{margin:14px 0;font-size:12.5px}.rw .rt{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}.rw .rt span{font-size:12.5px;color:#334}.rw .rt b{font-size:12.5px;color:#1b2140}'
  + '.strip{display:flex;align-items:flex-end;gap:2px;height:64px;margin-top:20px}.strip div{flex:1;border-radius:2px;background:#4fc7bd}.strip div.e{height:4px;background:#d9dcec}'
  + '.cols{display:flex;gap:16px;align-items:flex-end;padding:8px 6px 4px}.cols .cl{flex:1;text-align:center;font-size:11.5px;line-height:1.6;color:#667}.cols .cl div{border-radius:6px;background:#7c9cff;margin:8px auto 8px;width:60%}.cols .cl b{color:#1b2140;font-size:13px}'
  + '.aw{display:flex;gap:12px;flex-wrap:wrap;margin:10px 0}.aw div{flex:1 1 44%;border:1px solid #f1dfb0;background:#fff8e6;border-radius:12px;padding:14px 16px;page-break-inside:avoid}.aw .e{display:block;font-size:20px;line-height:1.2;margin-bottom:8px}.aw b{display:block;font-size:13px;line-height:1.35;margin-bottom:4px;color:#1b2140}.aw span.d{display:block;font-size:11.5px;line-height:1.5;color:#667}'
  + '.li{display:flex;gap:9px;margin:7px 0;font-size:12.5px;line-height:1.55;page-break-inside:avoid}.li .k{flex:none;width:20px;height:20px;line-height:20px;text-align:center;border-radius:6px;font-weight:700;font-size:11px}'
  + '.kt{page-break-inside:avoid;break-inside:avoid}.note{border-left:3px solid #4b3bb8;background:#f3f5fd;padding:10px 14px;font-size:12px;line-height:1.6;color:#232a4d;margin:12px 0;page-break-inside:avoid}';
const G = '#1a9d6f', R = '#d6456b', A = '#d98a1f', P = '#7a50e6', T = '#2fa8c9';
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ul = (a: string[]) => '<ul class="k">' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
const tx = (x: string) => '<p class="tx">' + esc(x) + '</p>';
const card = (t: string, inner: string) => '<div class="card"><h3>' + esc(t) + '</h3>' + inner + '</div>';

// Cover pattern: an "asanoha" lattice (tiny stars drawn with fine lines, the same pattern as My Record) that fades out toward the text, with a few gold sparkles.
function coverArt(): string {
  const SZ = 24, H3 = (Math.sqrt(3) / 2) * SZ, n = (x: number) => x.toFixed(1);
  let d = '';
  for (let c = 4; c < 17; c++) for (let r = -1; r < 6; r++) {
    const cx = c * SZ * 1.5, cy = r * H3 * 2 + (c % 2 ? H3 : 0);
    const v = Array.from({ length: 6 }, (_, i) => [cx + SZ * Math.cos((Math.PI / 3) * i), cy + SZ * Math.sin((Math.PI / 3) * i)]);
    for (let i = 0; i < 6; i++) {
      const p = v[i], q = v[(i + 1) % 6], m = [(cx + p[0] + q[0]) / 3, (cy + p[1] + q[1]) / 3];
      d += 'M' + n(p[0]) + ' ' + n(p[1]) + 'L' + n(q[0]) + ' ' + n(q[1]) + 'M' + n(cx) + ' ' + n(cy) + 'L' + n(p[0]) + ' ' + n(p[1]) + 'M' + n(m[0]) + ' ' + n(m[1]) + 'L' + n(cx) + ' ' + n(cy) + 'M' + n(m[0]) + ' ' + n(m[1]) + 'L' + n(p[0]) + ' ' + n(p[1]) + 'M' + n(m[0]) + ' ' + n(m[1]) + 'L' + n(q[0]) + ' ' + n(q[1]);
    }
  }
  const spark = [[560, 38], [470, 112], [390, 20], [585, 150]].map((q) => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.4" fill="#fff3d0"/><path d="M' + (q[0] - 8) + ' ' + q[1] + 'H' + (q[0] + 8) + 'M' + q[0] + ' ' + (q[1] - 8) + 'V' + (q[1] + 8) + '" stroke="#fff3d0" stroke-width=".8"/>').join('');
  return '<svg viewBox="0 0 600 190" preserveAspectRatio="xMaxYMid slice" style="position:absolute;left:0;top:0;width:100%;height:100%"><defs><linearGradient id="cf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3590" stop-opacity="1"/><stop offset=".4" stop-color="#3a3aa6" stop-opacity=".92"/><stop offset=".75" stop-color="#4b3bb8" stop-opacity="0"/></linearGradient></defs><path d="' + d + '" fill="none" stroke="#ecd49a" stroke-opacity=".55" stroke-width=".7"/><rect width="600" height="190" fill="url(#cf)"/>' + spark + '</svg>';
}

// Cover pattern option: "seigaiha", layered waves made of neat concentric arcs, fading out toward the text.
function coverWaves(): string {
  const R = 30, n = (x: number) => x.toFixed(1);
  let g = '';
  for (let r = 0; r < 14; r++) for (let k = -1; k < 11; k++) {
    const cx = k * 2 * R + (r % 2 ? R : 0), cy = 10 + r * R * 0.5;
    const op = Math.max(0, Math.min(1, (cx - 150) / 250)) * 0.6;
    if (op <= 0.02) continue;
    for (const f of [1, 0.74, 0.48, 0.22]) g += '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(R * f) + '" fill="url(#cb)" stroke="#fff" stroke-width=".8" stroke-opacity="' + n(op) + '"/>';
  }
  return '<svg viewBox="0 0 600 190" preserveAspectRatio="xMaxYMid slice" style="position:absolute;left:0;top:0;width:100%;height:100%"><defs><linearGradient id="cb" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="600" y2="190"><stop offset="0" stop-color="#26337a"/><stop offset=".6" stop-color="#4b3bb8"/><stop offset="1" stop-color="#2a8fb0"/></linearGradient></defs><rect width="600" height="190" fill="url(#cb)"/>' + g + '</svg>';
}

// Cover pattern, formal style: a few large soft circles in the top right corner and one thin gold line under the title.
function coverFormal(): string {
  return '<svg viewBox="0 0 600 190" preserveAspectRatio="xMaxYMid slice" style="position:absolute;left:0;top:0;width:100%;height:100%"><circle cx="560" cy="20" r="170" fill="#fff" fill-opacity=".07"/><circle cx="560" cy="20" r="118" fill="#fff" fill-opacity=".07"/><circle cx="560" cy="20" r="68" fill="#fff" fill-opacity=".08"/><circle cx="560" cy="20" r="170" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1"/><circle cx="560" cy="20" r="118" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1"/></svg>';
}
const bar = (l: string, right: string, p: number, c: string) => '<div class="rw"><div class="rt"><span>' + esc(l) + '</span><b>' + esc(right) + '</b></div><div class="bar"><div style="width:' + Math.max(2, Math.min(100, p)) + '%;background:' + c + '"></div></div></div>';
const items = (a: string[], c: string, ic: string) => a.map((x) => '<div class="li"><span class="k" style="background:' + c + '26;color:' + c + '">' + ic + '</span><span>' + esc(x) + '</span></div>').join('');
const table = (x: MSec) => { const anyD = x.rows.some((r) => !!r.d); return '<table><tbody>' + x.rows.map((r) => '<tr><td>' + esc(r.l) + '</td><td style="text-align:right"><b>' + esc(r.v) + '</b></td>' + (anyD ? '<td style="text-align:right;width:54px;color:' + (r.good ? G : R) + '">' + (r.d ? (r.d > 0 ? '+' : '') + r.d + '%' : '') + '</td>' : '') + '</tr>').join('') + '</tbody></table>'; };
const sec = (x: MSec) => '<div class="card"><h3 style="color:' + x.c + '">' + esc(x.title) + (x.pct !== undefined ? ' · ' + x.pct + ' / 100' : '') + '</h3>' + (x.pct !== undefined && x.k !== 'money' ? '<div class="bar" style="margin-bottom:6px"><div style="width:' + x.pct + '%;background:' + x.c + '"></div></div>' : '') + table(x) + '</div>';
const list = (a: string[]) => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// The score as a real ring: a pale track, and an arc that fills the share of the circle that matches the score (83 fills 83%), with rounded ends.
function scoreRing(score: number): string {
  const R = 50, C = 2 * Math.PI * R, p = Math.max(0, Math.min(100, score)) / 100;
  const a = score >= 80 ? ['#34d1c3', '#5b8cf0'] : score >= 60 ? ['#5b8cf0', '#8d7cf0'] : ['#f3b04e', '#f07c7c'];
  return '<svg width="120" height="120" viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a[0] + '"/><stop offset="1" stop-color="' + a[1] + '"/></linearGradient></defs>'
    + '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="#e6ebf5" stroke-width="10"/>'
    + (p > 0 ? '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (C * p).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(-90 60 60)"/>' : '')
    + '<text x="60" y="68" text-anchor="middle" font-size="36" font-weight="700" fill="#1b2140" font-family="sans-serif">' + Math.round(score) + '</text>'
    + '<text x="60" y="84" text-anchor="middle" font-size="10" fill="#8a93ab" font-family="sans-serif">out of 100</text></svg>';
}

export async function monthPdf(s: MSum, name?: string): Promise<boolean> {
  const y = Number(s.ym.slice(0, 4)), m0 = Number(s.ym.slice(5, 7)) - 1;
  const short = MON[m0].slice(0, 3);
  const period = '1 ' + short + ' ' + y + ' to ' + s.upto + ' ' + short + ' ' + y + (s.partial ? ' (month still running)' : '');
  const made = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const diff = s.score !== null && s.prevScore !== null ? s.score - s.prevScore : null;
  const grade = s.score === null ? '' : s.score >= 80 ? 'A strong month' : s.score >= 60 ? 'A steady, solid month' : 'A building month';
  const health = s.sections.find((x) => x.k === 'health'), money = s.sections.find((x) => x.k === 'money'), others = s.sections.filter((x) => x.k !== 'health' && x.k !== 'money');
  const areas = s.sections.map((x) => x.title);
  const scored = s.sections.filter((x) => x.pct !== undefined).sort((a, b) => (b.pct as number) - (a.pct as number));
  const gc = s.goalCheck; const gDone = gc ? gc.items.filter((x) => x.done).length : 0;

  // ----- Plan the sections so the contents page and the numbers always agree -----
  const find: { t: string; subs: string[] }[] = [];
  const moved = s.weeks.length > 1 || s.trend.length > 0, hl = s.awards.length > 0 || s.patterns.length > 0;
  const findings: string[] = [];
  if (moved) findings.push('How the month moved'); if (health) findings.push('Body and habits'); if (money) findings.push('Money'); if (others.length) findings.push(list(others.map((x) => x.title))); if (hl) findings.push('Highlights and patterns');
  find.push({ t: 'Introduction', subs: [] }, { t: 'Executive summary', subs: [] }, { t: 'Findings', subs: findings });
  if (gc) find.push({ t: 'Review of last month\'s goals', subs: [] });
  find.push({ t: 'Conclusion', subs: [] }, { t: 'Recommendations', subs: [] });
  const num = (t: string) => find.findIndex((x) => x.t === t) + 1;

  // ----- Cover and contents -----
  let body = '<div class="cover"><div><div class="cv-top">' + coverFormal() + '<small>MY LIFE 1.0</small><h1>Monthly Life Report</h1><div class="p">' + esc(MON[m0] + ' ' + y) + (s.partial ? ' · month so far' : '') + '</div><div class="tg">A clear look at how your month went, and what to do next.</div></div>'
    + (s.score !== null ? '<div class="cv-score"><div class="b">' + scoreRing(s.score) + '</div><div class="t">' + esc(grade) + '<span>Overall life score, out of 100' + (diff !== null && diff !== 0 ? '. ' + (diff > 0 ? 'Up ' : 'Down ') + Math.abs(diff) + ' on ' + esc(s.prevName) + '.' : '.') + '</span></div></div>' : '<div style="height:30px"></div>')
    + '<table class="meta"><tbody><tr><td>Prepared for</td><td>' + esc(name || 'Personal report') + '</td></tr><tr><td>Reporting period</td><td>' + esc(period) + '</td></tr><tr><td>Areas covered</td><td>' + esc(list(areas)) + '</td></tr><tr><td>Days with entries</td><td>' + s.logged + ' of ' + s.upto + '</td></tr><tr><td>Date prepared</td><td>' + esc(made) + '</td></tr><tr><td>Status</td><td>' + (s.partial ? 'Interim report (the month is not finished)' : 'Final report') + '</td></tr></tbody></table></div>'
    + '<div class="m" style="font-size:10.5px">Prepared privately on the phone from the entries you made in My Life 1.0. Nothing was sent anywhere. Keep this file safe, it may contain personal details.</div></div>';
  body += '<div class="toc"><h1>Contents</h1>' + find.map((x, i) => '<div><b>' + (i + 1) + '</b><span>' + esc(x.t) + '</span></div>' + x.subs.map((z, k) => '<div class="s"><b>' + (i + 1) + '.' + (k + 1) + '</b><span>' + esc(z) + '</span></div>').join('')).join('') + '<div><b></b><span>Appendix A: how this report is worked out</span></div></div>';

  // ----- 1 Introduction -----
  body += '<div class="kt"><h1 class="sec"><i>' + num('Introduction') + '</i>Introduction</h1>'
    + tx('This report looks back at ' + MON[m0] + ' ' + y + ' ' + (s.partial ? '(so far) ' : '') + 'using what you entered in My Life 1.0. Its purpose is to show clearly how the month went, what worked, what did not, and what to focus on next.')
    + tx('It covers the following areas, because these are the modules that are turned on and have entries: ' + list(areas) + '. You made entries on ' + s.logged + ' of the ' + s.upto + ' days in the period.')
    + tx('The report is arranged so it can be read from top to bottom: first a summary, then the detailed findings for each area, then a review of your goals, a conclusion, and finally recommendations for the next month.') + '</div>';

  // ----- 2 Executive summary -----
  const key: string[] = [];
  if (s.score !== null) key.push('Your overall life score was ' + s.score + ' out of 100' + (diff !== null && diff !== 0 ? ', ' + (diff > 0 ? 'up ' : 'down ') + Math.abs(diff) + (Math.abs(diff) === 1 ? ' point' : ' points') + ' compared with ' + s.prevName : '') + '.');
  if (scored.length >= 2) key.push('Your strongest area was ' + scored[0].title + ' (' + scored[0].pct + ' out of 100). The area with most room to grow was ' + scored[scored.length - 1].title + ' (' + scored[scored.length - 1].pct + ' out of 100).');
  if (health) { const st = s.tiles.filter((t) => t.l !== 'Average mood').slice(0, 3).map((t) => t.l.toLowerCase() + ' ' + t.v + (t.u && t.u[0] !== 'o' ? ' ' + t.u : '')); if (st.length) key.push('Habits: ' + list(st) + '.'); }
  if (money) { const r = money.rows.filter((x) => ['Income', 'Spent', 'Bills and loans', 'Left over', 'Over income by'].indexOf(x.l) >= 0).map((x) => x.l.toLowerCase() + ' ' + x.v); if (r.length) key.push('Money: ' + list(r) + '.'); }
  if (gc) key.push('You reached ' + gDone + ' of ' + gc.items.length + ' goals set by the ' + s.prevName + ' report' + (gc.final ? '.' : ' so far.'));
  key.push('You made entries on ' + s.logged + ' of ' + s.upto + ' days' + (s.logged < s.upto * 0.5 ? ', so some figures may not show the whole month.' : '.'));
  body += '<div class="kt"><h1 class="sec"><i>' + num('Executive summary') + '</i>Executive summary</h1>' + tx(s.story) + '<h2 class="sub">Key findings</h2>' + ul(key);
  if (s.stats.length) body += '<div class="tiles">' + s.stats.map((t) => '<div class="tile"><span>' + esc(t.l) + '</span><b>' + esc(t.v) + '</b></div>').join('') + '<div class="tile"><span>Days with entries</span><b>' + s.logged + ' of ' + s.upto + '</b></div></div>';
  if (s.daily.length) body += '<div class="strip">' + s.daily.map((x) => x > 0 ? '<div style="height:' + Math.max(5, Math.round(x * 0.46)) + 'px' + (x === 45 ? ';background:#f3b04e' : '') + '"></div>' : '<div class="e"></div>').join('') + '</div><div class="m" style="margin-top:4px">Daily activity across the month. A short grey dash means nothing was entered that day.</div>';
  body += '</div>';

  // ----- 3 Findings -----
  const fn = num('Findings'); let k = 0;
  let fh = '<h1 class="sec"><i>' + fn + '</i>Findings</h1>';
  const subh = (t: string) => { const h = fh; fh = ''; return h + '<h2 class="sub"><i>' + fn + '.' + (++k) + '</i>' + esc(t) + '</h2>'; };
  if (moved) {
    body += '<div class="kt">' + subh('How the month moved');
    if (s.weeks.length > 1) body += card('Week by week', '<div class="cols">' + s.weeks.map((w) => '<div class="cl"><b>' + (w.p >= 0 ? w.p : '-') + '</b><div style="height:' + (w.p >= 0 ? Math.max(5, Math.round(w.p * 0.9)) : 4) + 'px"></div>' + esc(w.l) + (s.money && w.spent > 0 ? '<br/>' + Math.round(w.spent).toLocaleString() + ' spent' : '') + '</div>').join('') + '</div><div class="m" style="margin-top:6px">Bars show the habit score for each week, out of 100.</div>');
    if (s.trend.length) body += card('Life score, last 3 months', '<div class="cols">' + s.trend.map((t, i) => '<div class="cl"><b>' + (t.s === null ? '-' : t.s) + '</b><div style="height:' + (t.s === null ? 4 : Math.max(5, Math.round(t.s * 0.9))) + 'px;background:' + (i === 2 ? '#4fc7bd' : '#a9c0ff') + '"></div>' + esc(t.l) + '</div>').join('') + '</div>');
    body += '</div>';
  }
  if (health) {
    body += '<div class="kt">' + subh('Body and habits');
    if (s.tiles.length) body += '<div class="tiles">' + s.tiles.map((t) => '<div class="tile"><span>' + esc(t.l) + '</span><b>' + esc(t.v) + (t.u ? ' <small style="font-size:10.5px;color:#667;font-weight:400">' + esc(t.u) + '</small>' : '') + '</b>' + (t.d ? '<i style="color:' + (t.good ? G : R) + '">' + (t.d > 0 ? '▲ ' : '▼ ') + Math.abs(t.d) + '% on ' + esc(s.prevName) + '</i>' : '') + '</div>').join('') + '</div><div class="m" style="margin:-2px 0 8px">Each average uses only the days you logged an entry. Average mood is worked out from the moods you picked.</div>';
    body += sec(health);
    if (s.best || s.worst) body += '<div class="tiles">' + (s.best ? '<div class="tile"><span style="color:' + G + ';font-weight:700">BEST DAY</span><b>' + esc(s.best.d) + '</b><span>' + esc(s.best.line) + '</span></div>' : '') + (s.worst ? '<div class="tile"><span style="color:' + A + ';font-weight:700">QUIETEST DAY</span><b>' + esc(s.worst.d) + '</b><span>' + esc(s.worst.line) + '</span></div>' : '') + '</div>';
    body += '</div>';
  }
  if (money) {
    body += '<div class="kt">' + subh('Money');
    if (s.money && s.money.income > 0) { const tot = s.money.spent + s.money.bills + s.money.kept, sp = tot > 0 ? Math.round(((s.money.spent + s.money.bills) / tot) * 100) : 0; body += card('Income and spending', '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;gap:2px"><div style="flex:' + Math.max(1, sp) + ';background:#ff8fab"></div>' + (s.money.kept > 0 ? '<div style="flex:' + Math.max(1, 100 - sp) + ';background:#52d6a6"></div>' : '') + '</div><div class="m" style="margin-top:6px">' + (s.money.over > 0 ? 'Spending and bills were higher than income.' : 'Spent and paid bills ' + sp + '% of income and kept ' + (100 - sp) + '%.') + '</div>'); }
    body += sec(money) + '</div>';
    if (s.cats.length) body += card('Where the money went', s.cats.map((c) => bar(c.l, c.v + ' · ' + c.p + '%', c.p, '#f6a93b')).join(''));
    if (s.budgets.length) body += card('Spending limits', s.budgets.map((b) => bar(b.l, b.p > 100 ? 'Over by ' + Math.round(b.spent - b.limit).toLocaleString() : b.p + '% of ' + Math.round(b.limit).toLocaleString(), b.p, b.p > 100 ? R : '#f6a93b')).join(''));
    if (s.debtList.length) body += card('Loans and debts', s.debtList.map((d) => bar(d.l, d.p + '% paid · ' + Math.round(d.left).toLocaleString() + ' left', d.p, '#7c9cff')).join(''));
    if (s.savings.length) body += card('Savings goals', s.savings.map((g) => bar(g.l, Math.round(g.saved).toLocaleString() + (g.target > 0 ? ' of ' + Math.round(g.target).toLocaleString() : '') + (g.added > 0 ? ' · +' + Math.round(g.added).toLocaleString() : ''), g.p, '#52d6a6')).join(''));
  }
  if (others.length) { body += '<div class="kt">' + subh(list(others.map((x) => x.title))) + others.map((x) => sec(x)).join('') + '</div>'; }
  if (hl) {
    body += '<div class="kt">' + subh('Highlights and patterns');
    if (s.awards.length) body += '<div class="aw">' + s.awards.map((a) => '<div><span class="e">' + a.e + '</span><b>' + esc(a.t) + '</b><span class="d">' + esc(a.s) + '</span></div>').join('') + '</div>';
    if (s.patterns.length) body += '<p class="tx" style="font-weight:700;margin-top:14px">Patterns found</p>' + items(s.patterns, P, '•') + '<div class="m">These are links in what you entered. They do not prove a cause.</div>';
    body += '</div>';
  }

  // ----- 4 Review of goals -----
  if (gc) {
    body += '<div class="kt"><h1 class="sec"><i>' + num('Review of last month\'s goals') + '</i>Review of last month\'s goals</h1>' + tx('The ' + s.prevName + ' report set ' + gc.items.length + (gc.items.length === 1 ? ' goal' : ' goals') + ' for this period. ' + (gc.final ? 'You reached ' : 'So far you have reached ') + gDone + ' of ' + gc.items.length + '.')
      + gc.items.map((g) => '<div class="li"><span class="k" style="background:' + (g.done ? G : '#999') + '26;color:' + (g.done ? G : '#889') + '">' + (g.done ? '✓' : gc.final ? '✗' : '…') + '</span><span>' + esc(g.text) + '<br/><span class="m">' + (gc.final ? 'Result: ' : 'So far: ') + esc(g.got) + '</span></span></div>').join('') + '</div>';
  }

  // ----- 5 Conclusion -----
  const concl: string[] = [];
  concl.push(s.score !== null ? 'Overall, ' + MON[m0] + ' was ' + grade.toLowerCase() + ', with a life score of ' + s.score + ' out of 100' + (diff !== null && diff !== 0 ? ' (' + (diff > 0 ? 'up ' : 'down ') + Math.abs(diff) + ' on ' + s.prevName + ')' : '') + '.' : 'Overall, ' + MON[m0] + ' had too few entries to give a score.');
  if (s.wins.length) concl.push('The main strength was this: ' + s.wins[0].charAt(0).toLowerCase() + s.wins[0].slice(1));
  if (s.improve.length) concl.push('The main area to improve: ' + s.improve[0].charAt(0).toLowerCase() + s.improve[0].slice(1));
  if (gc) concl.push('Of the goals set last time, ' + gDone + ' of ' + gc.items.length + (gc.final ? ' were reached.' : ' are reached so far.'));
  body += '<div class="kt"><h1 class="sec"><i>' + num('Conclusion') + '</i>Conclusion</h1>' + concl.map(tx).join('') + '<div class="note">' + esc(s.logged < s.upto * 0.5 ? 'Because entries were made on fewer than half of the days, the results above are a partial picture. More regular entries will make the next report more accurate.' : 'Entries were made on most days, so this report is a fair picture of the period.') + '</div></div>';

  // ----- 6 Recommendations -----
  body += '<div class="kt"><h1 class="sec"><i>' + num('Recommendations') + '</i>Recommendations</h1><h2 class="sub">Advice</h2>' + items(s.advice, P, '•') + '</div><div class="kt"><h2 class="sub">' + (s.partial ? 'Goals for the rest of the month' : 'Goals for next month') + '</h2>' + tx('These goals are written so the next report can check them against what happens.') + items(s.focus, T, '○') + '</div>';

  // ----- Appendix -----
  body += '<div class="kt"><h1 class="sec">Appendix A: how this report is worked out</h1>'
    + ul(['Everything here is calculated on your phone from the entries you made. No AI is used and nothing is sent to any server.', 'The overall life score is the average of the scores for each area that has entries: habits (average of water, sleep and steps against your goals), money (savings rate and bills paid) the planner (tasks and events finished) and documents (the share of your dated papers that had not expired by the end of the month). Subscriptions, notes, your collection and open loans are shown for information and are not scored.', 'Percentages compared with the previous month are shown only when the previous month had entries.', 'Patterns are links between things you entered. They show that two things tended to happen together, not that one caused the other.', 'Areas you turned off in My Life 1.0 are left out.'])
    + '<div class="note">This is a personal record. It is not medical, financial or professional advice.</div>' + pdfFooter(name) + '</div>';

  const html = '<html><head><meta charset="utf-8"><style>' + PDF_CSS + CSS + '</style></head><body>' + body + '</body></html>';
  return deliverPdf(html, 'Monthly-my-life-export-' + s.ym + '.pdf');
}
