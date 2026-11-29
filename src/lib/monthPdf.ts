import { PDF_CSS, pdfFooter, escHtml as esc, deliverPdf } from './exporter';
import type { MSum } from './monthSummary';

// "Your month" as a one-file PDF report, built on this phone from the same summary shown on screen.
const list = (items: string[], c: string) => items.map((x) => '<div style="display:flex;gap:8px;margin:6px 0;font-size:12px;line-height:1.5"><span style="color:' + c + ';font-weight:700">●</span><span>' + esc(x) + '</span></div>').join('');
export async function monthPdf(s: MSum, name?: string): Promise<boolean> {
  const tiles = s.tiles.map((t) => '<div class="t" style="background:#f1f3fc"><span>' + esc(t.l) + '</span><b>' + esc(t.v) + (t.u ? ' <small style="font-size:11px;color:#667;font-weight:400">' + esc(t.u) + '</small>' : '') + '</b>' + (t.d ? '<span style="color:' + (t.good ? '#1a9d6f' : '#d6456b') + ';font-weight:700">' + (t.d > 0 ? '+' : '') + t.d + '% on ' + esc(s.prevName) + '</span>' : '') + '</div>').join('');
  const secs = s.sections.map((x) => '<div class="blk"><h2 style="color:' + x.c + '">' + esc(x.title) + (x.pct !== undefined ? ' · ' + x.pct + ' / 100' : '') + '</h2><table><tbody>' + x.rows.map((r) => '<tr><td>' + esc(r.l) + '</td><td style="text-align:right"><b>' + esc(r.v) + '</b></td><td style="text-align:right;width:56px;color:' + (r.good ? '#1a9d6f' : '#d6456b') + '">' + (r.d ? (r.d > 0 ? '+' : '') + r.d + '%' : '') + '</td></tr>').join('') + '</tbody></table></div>').join('');
  const cats = s.cats.length ? '<div class="blk"><h2>Where the money went</h2>' + s.cats.map((c) => '<div style="margin:6px 0;font-size:12px"><div style="display:flex;justify-content:space-between"><span>' + esc(c.l) + '</span><b>' + esc(c.v) + ' · ' + c.p + '%</b></div><div style="height:7px;border-radius:4px;background:#e6e9f5"><div style="height:7px;border-radius:4px;background:#f6a93b;width:' + c.p + '%"></div></div></div>').join('') + '</div>' : '';
  const aw = s.awards.length ? '<div class="blk"><h2>Highlights of the month</h2><div class="g">' + s.awards.map((a) => '<div class="t" style="background:#f1f3fc"><b style="font-size:15px">' + a.e + ' ' + esc(a.t) + '</b><span>' + esc(a.s) + '</span></div>').join('') + '</div></div>' : '';
  const html = '<html><head><meta charset="utf-8"><style>' + PDF_CSS + '</style></head><body><div class="ban"><h1>Your ' + esc(s.name) + '</h1><div class="s">' + esc(s.headline) + (s.partial ? ' (so far)' : '') + '</div>'
    + (s.score !== null ? '<span class="pill">Life score ' + s.score + ' / 100</span>' : '') + (s.prevScore !== null && s.score !== null ? '<span class="pill">' + (s.score >= s.prevScore ? '+' : '') + (s.score - s.prevScore) + ' vs ' + esc(s.prevName) + '</span>' : '') + '<span class="pill">Logged ' + s.logged + ' of ' + s.upto + ' days</span></div>'
    + '<p style="font-size:13px;line-height:1.6;margin:16px 0">' + esc(s.story) + '</p>'
    + (tiles ? '<div class="g">' + tiles + '</div>' : '') + secs + cats + aw
    + (s.best ? '<div class="blk"><h2>Best day</h2><div class="m" style="font-size:12px">' + esc(s.best.d) + ' · ' + s.best.p + ' / 100. ' + esc(s.best.line) + '</div></div>' : '')
    + '<div class="blk"><h2 style="color:#1a9d6f">What went well</h2>' + list(s.wins, '#1a9d6f') + '</div>'
    + '<div class="blk"><h2 style="color:#d98a1f">What you can improve</h2>' + list(s.improve, '#d98a1f') + '</div>'
    + '<div class="blk"><h2 style="color:#7a50e6">Tips and advice</h2>' + list(s.advice, '#7a50e6') + '</div>'
    + '<div class="blk"><h2>' + (s.partial ? 'Goals for the rest of the month' : 'Goals for next month') + '</h2>' + list(s.focus, '#2fa8c9') + '</div>'
    + '<div class="m" style="margin-top:16px">Worked out on the phone from what you logged. It is a personal record, not medical or financial advice.</div>' + pdfFooter(name) + '</body></html>';
  return deliverPdf(html, 'Monthly-my-life-export-' + s.ym + '.pdf');
}
