import { PDF_CSS, pdfFooter, escHtml as esc, deliverPdf } from './exporter';
import type { MSum, MSec } from './monthSummary';

// "Your month" as a one-file PDF report, built on this phone from the same summary shown on screen. It is laid out in numbered parts, in the same order as the screen.
const CSS = '.part{margin:30px 0 12px;page-break-after:avoid}.part .n{display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:8px;background:#e9edfb;color:#3b4ea8;font-weight:700;font-size:13px;margin-right:9px}'
  + '.part h1{display:inline;font-size:19px;color:#1b2140}.part p{margin:5px 0 0 35px;color:#667;font-size:11.5px}.part hr{border:0;border-top:1px solid #e3e6f5;margin:10px 0 0}'
  + '.card{border:1px solid #e3e6f5;border-radius:14px;padding:12px 16px;margin:10px 0;page-break-inside:avoid}.card h2{margin:0 0 6px;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:#667}'
  + '.tiles{display:flex;gap:10px;flex-wrap:wrap}.tile{flex:1 1 22%;background:#f3f5fd;border-radius:12px;padding:10px 12px}.tile span{font-size:10.5px;color:#667}.tile b{display:block;font-size:19px;margin-top:2px}.tile i{font-style:normal;font-size:10.5px;font-weight:700}'
  + '.bar{height:7px;border-radius:4px;background:#e6e9f5;margin-top:4px}.bar div{height:7px;border-radius:4px}.row{margin:9px 0;font-size:12px}.row .t{display:flex;justify-content:space-between}'
  + '.strip{display:flex;align-items:flex-end;gap:2px;height:46px;margin-top:12px}.strip div{flex:1;border-radius:2px;background:#4fc7bd}.strip div.e{height:4px;background:#d9dcec}'
  + '.cols{display:flex;gap:12px;align-items:flex-end}.cols .c{flex:1;text-align:center;font-size:11px;color:#667}.cols .c div{border-radius:6px;background:#7c9cff;margin:3px auto 0;width:70%}.cols .c b{color:#1b2140;font-size:12px}'
  + '.aw{display:flex;gap:10px;flex-wrap:wrap}.aw div{flex:1 1 44%;border:1px solid #f1dfb0;background:#fff8e6;border-radius:12px;padding:10px 12px;page-break-inside:avoid}.aw b{display:block;font-size:13px}.aw span{font-size:11px;color:#667}'
  + '.li{display:flex;gap:9px;margin:7px 0;font-size:12px;line-height:1.5;page-break-inside:avoid}.li .k{flex:none;width:20px;height:20px;line-height:20px;text-align:center;border-radius:6px;font-weight:700;font-size:11px}'
  + '.sub{margin:16px 0 4px;font-size:13px;font-weight:700}';
const G = '#1a9d6f', R = '#d6456b', A = '#d98a1f', P = '#7a50e6', T = '#2fa8c9';
const part = (n: number, t: string, sub: string, inner: string) => '<div class="part"><span class="n">' + n + '</span><h1>' + esc(t) + '</h1><p>' + esc(sub) + '</p><hr/></div>' + inner;
const card = (t: string, inner: string) => '<div class="card"><h2>' + esc(t) + '</h2>' + inner + '</div>';
const bar = (l: string, right: string, p: number, c: string) => '<div class="row"><div class="t"><span>' + esc(l) + '</span><b>' + esc(right) + '</b></div><div class="bar"><div style="width:' + Math.max(2, Math.min(100, p)) + '%;background:' + c + '"></div></div></div>';
const items = (a: string[], c: string, ic: string) => a.map((x) => '<div class="li"><span class="k" style="background:' + c + '26;color:' + c + '">' + ic + '</span><span>' + esc(x) + '</span></div>').join('');
const table = (x: MSec) => '<table><tbody>' + x.rows.map((r) => '<tr><td>' + esc(r.l) + '</td><td style="text-align:right"><b>' + esc(r.v) + '</b></td><td style="text-align:right;width:54px;color:' + (r.good ? G : R) + '">' + (r.d ? (r.d > 0 ? '+' : '') + r.d + '%' : '') + '</td></tr>').join('') + '</tbody></table>';
const sec = (x: MSec, extra = '') => '<div class="card"><h2 style="color:' + x.c + '">' + esc(x.title) + (x.pct !== undefined ? ' · ' + x.pct + ' / 100' : '') + '</h2>' + (x.pct !== undefined && x.k !== 'money' ? '<div class="bar"><div style="width:' + x.pct + '%;background:' + x.c + '"></div></div>' : '') + extra + table(x) + '</div>';

export async function monthPdf(s: MSum, name?: string): Promise<boolean> {
  let n = 0; let body = '';
  const health = s.sections.find((x) => x.k === 'health'), money = s.sections.find((x) => x.k === 'money'), others = s.sections.filter((x) => x.k !== 'health' && x.k !== 'money');
  const diff = s.score !== null && s.prevScore !== null ? s.score - s.prevScore : null;
  const strip = s.daily.length ? '<div class="strip">' + s.daily.map((x) => x > 0 ? '<div style="height:' + Math.max(5, Math.round(x * 0.46)) + 'px' + (x === 45 ? ';background:#f3b04e' : '') + '"></div>' : '<div class="e"></div>').join('') + '</div><div class="m" style="margin-top:4px">Daily activity: logged on ' + s.logged + ' of ' + s.upto + ' days</div>' : '';
  const cover = '<div class="ban"><h1>Your ' + esc(s.name) + '</h1><div class="s">' + esc(s.headline) + (s.partial ? ' (so far)' : '') + '</div>'
    + (s.score !== null ? '<span class="pill">Life score ' + s.score + ' / 100</span>' : '') + (diff !== null && diff !== 0 ? '<span class="pill">' + (diff > 0 ? '+' : '') + diff + ' vs ' + esc(s.prevName) + '</span>' : '') + '<span class="pill">Logged ' + s.logged + ' of ' + s.upto + ' days</span></div>'
    + '<p style="font-size:13px;line-height:1.6;margin:14px 0 0">' + esc(s.story) + '</p>' + strip;
  body += cover;

  if (s.weeks.length > 1 || s.trend.length) {
    n++; let inner = '';
    if (s.weeks.length > 1) inner += card('Week by week', '<div class="cols">' + s.weeks.map((w) => '<div class="c"><b>' + (w.p >= 0 ? w.p : '-') + '</b><div style="height:' + (w.p >= 0 ? Math.max(5, Math.round(w.p * 0.6)) : 4) + 'px"></div>' + esc(w.l) + (s.money && w.spent > 0 ? '<br/>' + Math.round(w.spent).toLocaleString() + ' spent' : '') + '</div>').join('') + '</div><div class="m" style="margin-top:6px">Bars show the habit score for each week.</div>');
    if (s.trend.length) inner += card('Life score, last 3 months', '<div class="cols">' + s.trend.map((t, i) => '<div class="c"><b>' + (t.s === null ? '-' : t.s) + '</b><div style="height:' + (t.s === null ? 4 : Math.max(5, Math.round(t.s * 0.6))) + 'px;background:' + (i === 2 ? '#4fc7bd' : '#a9c0ff') + '"></div>' + esc(t.l) + '</div>').join('') + '</div>');
    body += part(n, 'How the month moved', 'Week by week, and compared with the two months before.', inner);
  }
  if (health) {
    n++; const tiles = s.tiles.length ? '<div class="tiles">' + s.tiles.map((t) => '<div class="tile"><span>' + esc(t.l) + '</span><b>' + esc(t.v) + (t.u ? ' <small style="font-size:10.5px;color:#667;font-weight:400">' + esc(t.u) + '</small>' : '') + '</b>' + (t.d ? '<i style="color:' + (t.good ? G : R) + '">' + (t.d > 0 ? '▲ ' : '▼ ') + Math.abs(t.d) + '%</i>' : '') + '</div>').join('') + '</div>' : '';
    const days = (s.best || s.worst) ? '<div class="tiles" style="margin-top:10px">' + (s.best ? '<div class="tile"><span style="color:' + G + ';font-weight:700">BEST DAY</span><b>' + esc(s.best.d) + '</b><span>' + esc(s.best.line) + '</span></div>' : '') + (s.worst ? '<div class="tile"><span style="color:' + A + ';font-weight:700">QUIETEST DAY</span><b>' + esc(s.worst.d) + '</b><span>' + esc(s.worst.line) + '</span></div>' : '') + '</div>' : '';
    body += part(n, 'Body and habits', 'Steps, water, sleep and mood, and how they compare with the month before.', tiles + sec(health) + days);
  }
  if (money) {
    n++; let inner = '';
    if (s.money && s.money.income > 0) { const tot = s.money.spent + s.money.kept, sp = tot > 0 ? Math.round((s.money.spent / tot) * 100) : 0; inner += '<div class="card"><h2>Income and spending</h2><div style="display:flex;height:14px;border-radius:7px;overflow:hidden;gap:2px"><div style="flex:' + Math.max(1, sp) + ';background:#ff8fab"></div>' + (s.money.kept > 0 ? '<div style="flex:' + Math.max(1, 100 - sp) + ';background:#52d6a6"></div>' : '') + '</div><div class="m" style="margin-top:6px">' + (s.money.over > 0 ? 'You spent more than you earned.' : 'Spent ' + sp + '%, kept ' + (100 - sp) + '%.') + '</div></div>'; }
    inner += sec(money);
    if (s.cats.length) inner += card('Where the money went', s.cats.map((c) => bar(c.l, c.v + ' · ' + c.p + '%', c.p, '#f6a93b')).join(''));
    if (s.budgets.length) inner += card('Spending limits', s.budgets.map((b) => bar(b.l, b.p > 100 ? 'Over by ' + Math.round(b.spent - b.limit).toLocaleString() : b.p + '% of ' + Math.round(b.limit).toLocaleString(), b.p, b.p > 100 ? R : '#f6a93b')).join(''));
    if (s.debtList.length) inner += card('Loans and debts', s.debtList.map((d) => bar(d.l, d.p + '% paid · ' + Math.round(d.left).toLocaleString() + ' left', d.p, '#7c9cff')).join(''));
    if (s.savings.length) inner += card('Savings goals', s.savings.map((g) => bar(g.l, Math.round(g.saved).toLocaleString() + (g.target > 0 ? ' of ' + Math.round(g.target).toLocaleString() : '') + (g.added > 0 ? ' · +' + Math.round(g.added).toLocaleString() : ''), g.p, '#52d6a6')).join(''));
    body += part(n, 'Money', 'What came in, what went out, and how your limits, loans and savings stood.', inner);
  }
  if (others.length) { n++; body += part(n, others.map((x) => x.title).join(', ').replace(/, ([^,]*)$/, ' and $1'), 'Your other areas this month.', others.map((x) => sec(x)).join('')); }
  if (s.awards.length || s.patterns.length) {
    n++; let inner = '';
    if (s.awards.length) inner += '<div class="aw">' + s.awards.map((a) => '<div><b>' + a.e + ' ' + esc(a.t) + '</b><span>' + esc(a.s) + '</span></div>').join('') + '</div>';
    if (s.patterns.length) inner += '<div class="sub" style="color:' + P + '">Patterns we found</div>' + items(s.patterns, P, '•') + '<div class="m">These are links in what you logged. They do not prove a cause.</div>';
    body += part(n, 'Highlights and patterns', 'What stood out, and links between the things you logged.', inner);
  }
  n++; let rev = '';
  if (s.goalCheck) { const d = s.goalCheck.items.filter((x) => x.done).length; rev += card('Goals from ' + s.prevName + ' · ' + d + ' of ' + s.goalCheck.items.length + (s.goalCheck.final ? ' reached' : ' reached so far'), s.goalCheck.items.map((g) => '<div class="li"><span class="k" style="background:' + (g.done ? G : '#999') + '26;color:' + (g.done ? G : '#889') + '">' + (g.done ? '✓' : s.goalCheck && s.goalCheck.final ? '✗' : '…') + '</span><span>' + esc(g.text) + '<br/><span class="m">' + (s.goalCheck && s.goalCheck.final ? 'Result: ' : 'So far: ') + esc(g.got) + '</span></span></div>').join('')); }
  rev += '<div class="sub" style="color:' + G + '">What went well</div>' + items(s.wins, G, '✓') + '<div class="sub" style="color:' + A + '">What you can improve</div>' + items(s.improve, A, '!');
  body += part(n, 'Review', s.goalCheck ? 'Did you reach your goals, what went well and what to improve.' : 'What went well and what to improve.', rev);
  n++;
  body += part(n, s.partial ? 'The rest of the month' : 'Next month', 'Simple advice, and goals that the next report will check for you.', '<div class="sub" style="color:' + P + '">Tips and advice</div>' + items(s.advice, P, '•') + '<div class="sub" style="color:' + T + '">' + (s.partial ? 'Goals for the rest of the month' : 'Goals for next month') + '</div>' + items(s.focus, T, '○'));

  const html = '<html><head><meta charset="utf-8"><style>' + PDF_CSS + CSS + '</style></head><body>' + body
    + '<div class="m" style="margin-top:18px">Worked out on the phone from what you logged. It is a personal record, not medical or financial advice.</div>' + pdfFooter(name) + '</body></html>';
  return deliverPdf(html, 'Monthly-my-life-export-' + s.ym + '.pdf');
}
