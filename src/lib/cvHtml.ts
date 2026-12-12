// Draws a CV as HTML for the PDF, in English. Three designs:
//  'clean'     : centred name, small icons for the contact line, thin grey lines between sections, skills in columns.
//  'sidebar'   : dark band on top with a round photo, grey side column (contact, skills, languages, references) and the main column with a line down the side.
//  'executive' : name on the left, contact on the right, a double line, and the section names in a column on the left.
// Only what the person typed is printed. Empty sections are left out. Skills and languages are plain bullet lists.
import { BASE, esc } from './bizDocHtml';
import { HEADS, designOf, linesOf, listOf, spanOf, usedEdu, usedJobs, type Cv } from './cv';

const nl = (s: string) => esc(s.trim()).replace(/\r?\n/g, '<br>');
const safe = (c: string) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#2f3b52');
const goodPhoto = (p: string) => /^(data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+|file:\/\/[^"'<>\s]+|https?:\/\/[^"'<>\s]+|blob:[^"'<>\s]+)$/.test(p || '');
const ic = (d: string, col: string, px = 13) => '<svg width="' + px + '" height="' + px + '" viewBox="0 0 24 24" fill="' + col + '" style="flex-shrink:0"><path d="' + d + '"/></svg>';
const PH = 'M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z';
const MA = 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5z';
const PN = 'M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z';
const GL = 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8 8 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8zM12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.2 5.6c.6-1.1 1.1-2.3 1.4-3.6h3a8 8 0 0 1-4.4 3.6zm1.8-5.6a16.5 16.5 0 0 0 0-4h3.4a8 8 0 0 1 0 4z';

type Contact = { k: 'ph' | 'ma' | 'pn' | 'gl'; t: string };
const contactsOf = (c: Cv): Contact[] => ([{ k: 'ph', t: c.phone }, { k: 'ma', t: c.email }, { k: 'pn', t: c.address }, { k: 'gl', t: c.link }] as Contact[]).map((x) => ({ ...x, t: x.t.trim() })).filter((x) => x.t);
const ICONS = { ph: PH, ma: MA, pn: PN, gl: GL };

const jobsOf = (c: Cv) => usedJobs(c); const eduOf = (c: Cv) => usedEdu(c);
const bullets = (a: string[], extra = '') => (a.length ? '<ul style="margin:1.4mm 0 0;padding-left:5mm;' + extra + '">' + a.map((p) => '<li style="margin-top:.7mm">' + esc(p) + '</li>').join('') + '</ul>' : '');
const head = (title: string) => '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + title + '</style></head><body>';

// ---------------------------------------------------------------- clean
function clean(c: Cv): string {
  const H = HEADS; const ink = '#1f1f1f'; const grey = '#6b6b6b'; const cts = contactsOf(c);
  const sec = (title: string, inner: string, last = false) => '<div style="margin-top:5mm;' + (last ? '' : 'border-bottom:1px solid #9a9a9a;padding-bottom:4.4mm;') + '"><div style="font-size:13px;font-weight:800;letter-spacing:2.2px;text-transform:uppercase;color:' + ink + ';break-after:avoid">' + esc(title) + '</div>' + inner + '</div>';
  const entry = (top: string, bold: string, body: string) => '<div style="margin-top:3mm;break-inside:avoid"><div style="color:' + grey + '">' + top + '</div><div style="font-weight:800;margin-top:.4mm">' + bold + '</div>' + body + '</div>';
  const jobs = jobsOf(c).map((j) => entry([j.org.trim() ? nl(j.org) : '', esc(spanOf(j.from, j.to))].filter(Boolean).join(' | ') + (j.place.trim() ? ' (' + nl(j.place) + ')' : ''), nl(j.role || j.org), bullets(linesOf(j.points)))).join('');
  const edu = eduOf(c).map((e) => entry([e.school.trim() ? nl(e.school) : '', esc(spanOf(e.from, e.to))].filter(Boolean).join(' | '), nl(e.course || e.school), e.note.trim() ? '<div style="margin-top:.6mm">' + nl(e.note) + '</div>' : '')).join('');
  const cols = (a: string[]) => '<ul style="margin:2.4mm 0 0;padding-left:5mm;columns:3;column-gap:6mm">' + a.map((x) => '<li style="margin-top:.7mm;break-inside:avoid">' + esc(x) + '</li>').join('') + '</ul>';
  const skills = listOf(c.skills), langs = listOf(c.langs), certs = linesOf(c.certs);
  const blocks: string[] = [];
  if (c.summary.trim()) blocks.push(sec(H.profile, '<div style="margin-top:2.4mm">' + nl(c.summary) + '</div>'));
  if (edu) blocks.push(sec(H.edu, edu)); if (jobs) blocks.push(sec(H.jobs, jobs));
  if (skills.length) blocks.push(sec(H.skills, cols(skills))); if (langs.length) blocks.push(sec(H.langs, cols(langs)));
  if (certs.length) blocks.push(sec(H.certs, cols(certs))); if (c.refs.trim()) blocks.push(sec(H.refs, '<div style="margin-top:2.4mm">' + nl(c.refs) + '</div>'));
  // the last block has no line under it
  const body = blocks.map((b, i) => (i === blocks.length - 1 ? b.replace('border-bottom:1px solid #9a9a9a;padding-bottom:4.4mm;', '') : b)).join('');
  return head(BASE + 'body{font-size:11px;line-height:17px;color:' + ink + '}')
    + '<div style="text-align:center"><div style="font-size:31px;line-height:36px;font-weight:800;letter-spacing:3px;text-transform:uppercase">' + nl(c.name) + '</div>'
    + (c.headline.trim() ? '<div style="font-size:15px;letter-spacing:.8px;margin-top:1.4mm">' + nl(c.headline) + '</div>' : '') + '</div>'
    + (cts.length ? '<div style="margin-top:4mm;padding-bottom:3.4mm;border-bottom:1px solid #9a9a9a;font-size:10.5px;line-height:15px;color:#3a3a3a">'
      // phone, e-mail and link sit side by side in the middle; a long address gets its own centred line under them and wraps by itself
      + (cts.some((x) => x.k !== 'pn') ? '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:1.4mm 7mm">' + cts.filter((x) => x.k !== 'pn').map((x) => '<div style="display:flex;align-items:center;gap:1.6mm;min-width:0;max-width:100%">' + ic(ICONS[x.k], ink, 12) + '<span style="overflow-wrap:anywhere">' + esc(x.t) + '</span></div>').join('') + '</div>' : '')
      + cts.filter((x) => x.k === 'pn').map((x) => '<div style="display:flex;justify-content:center;margin-top:' + (cts.length > 1 ? '1.8mm' : '0') + '"><div style="display:flex;align-items:flex-start;gap:1.6mm;max-width:140mm;text-align:center"><span style="margin-top:1.5px;display:flex">' + ic(ICONS[x.k], ink, 12) + '</span><span style="overflow-wrap:anywhere">' + esc(x.t) + '</span></div></div>').join('')
      + '</div>' : '')
    + body + '</body></html>';
}

// ---------------------------------------------------------------- sidebar
function sidebar(c: Cv): string {
  const H = HEADS; const acc = safe(c.accent); const cts = contactsOf(c); const photo = goodPhoto(c.photo) ? c.photo : '';
  const initials = c.name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('');
  const sh = (t: string) => '<div style="font-size:15px;font-weight:800;letter-spacing:2.2px;text-transform:uppercase;color:' + acc + ';border-bottom:1px solid ' + acc + ';padding-bottom:1.4mm;margin-top:7mm">' + esc(t) + '</div>';
  const side = (cts.length ? sh('Contact').replace('margin-top:7mm', 'margin-top:0') + cts.map((x) => '<div style="display:flex;gap:2.4mm;margin-top:3mm;font-size:10.5px;line-height:15px;word-break:break-word">' + ic(ICONS[x.k], acc, 13) + '<span>' + esc(x.t) + '</span></div>').join('') : '')
    + (listOf(c.skills).length ? sh(H.skills) + bullets(listOf(c.skills), 'font-size:10.5px') : '')
    + (listOf(c.langs).length ? sh(H.langs) + bullets(listOf(c.langs), 'font-size:10.5px') : '')
    + (linesOf(c.certs).length ? sh('Certificates') + bullets(linesOf(c.certs), 'font-size:10.5px') : '')
    + (c.refs.trim() ? sh('Reference') + '<div style="margin-top:2.4mm;font-size:10.5px;line-height:15px">' + nl(c.refs) + '</div>' : '');
  const msec = (title: string, inner: string) => '<div style="position:relative;margin-top:7mm;margin-left:3mm;padding-left:8mm;border-left:1.2px solid ' + acc + '"><span style="position:absolute;left:-2.6mm;top:.4mm;width:4.8mm;height:4.8mm;border-radius:50%;background:' + acc + '"></span><div style="font-size:16px;font-weight:800;letter-spacing:2.2px;text-transform:uppercase;color:' + acc + ';border-bottom:1px solid ' + acc + ';padding-bottom:1.4mm;margin-left:0;break-after:avoid">' + esc(title) + '</div>' + inner + '</div>';
  const dot = '<span style="position:absolute;left:-9.45mm;top:1.6mm;width:2.6mm;height:2.6mm;border-radius:50%;background:#fff;border:1.2px solid ' + acc + '"></span>';
  const row = (l: string, r: string) => '<div style="display:flex;justify-content:space-between;gap:4mm"><div style="flex:1">' + l + '</div><div style="white-space:nowrap;text-transform:uppercase;font-size:10px">' + r + '</div></div>';
  const jobs = jobsOf(c).map((j) => '<div style="position:relative;margin-top:4mm;break-inside:avoid">' + dot + row('<b style="font-size:12px">' + nl(j.org || j.role) + '</b>', esc(spanOf(j.from, j.to))) + (j.org.trim() && j.role.trim() ? '<div>' + nl(j.role) + (j.place.trim() ? ' <span style="color:#555">(' + nl(j.place) + ')</span>' : '') + '</div>' : '') + bullets(linesOf(j.points)) + '</div>').join('');
  const edu = eduOf(c).map((e) => '<div style="position:relative;margin-top:4mm;break-inside:avoid">' + dot + row('<b style="font-size:12px">' + nl(e.course || e.school) + '</b>', esc(spanOf(e.from, e.to))) + (e.course.trim() && e.school.trim() ? '<div>' + nl(e.school) + '</div>' : '') + (e.note.trim() ? '<div style="color:#555">' + nl(e.note) + '</div>' : '') + '</div>').join('');
  const main = (c.summary.trim() ? msec(H.profile.replace('About me', 'Profile'), '<div style="margin-top:2.6mm">' + nl(c.summary) + '</div>') : '') + (jobs ? msec(H.jobs, jobs) : '') + (edu ? msec(H.edu, edu) : '');
  const circle = photo
    ? '<img src="' + photo + '" style="width:100%;height:100%;object-fit:cover;object-position:50% 28%;display:block">'
    : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800;color:#fff;background:rgba(255,255,255,.16)">' + esc(initials) + '</div>';
  // @page margin is 0 here: the thead/tfoot rows give every page the same space at the top and bottom, and the grey column is fixed so it repeats on every page.
  const css = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}body{font-family:Helvetica,Arial,sans-serif;color:#1f2433;font-size:11px;line-height:16.5px;position:relative}table{border-collapse:collapse}td{padding:0}';
  // The coloured band grows with a long name or title (about 17 capitals fit across the name, 32 across the title).
  const wrapN = (t: string, per: number) => t.split(/\r?\n/).reduce((n, l) => n + Math.max(1, Math.ceil(l.trim().length / per)), 0);
  const textPx = wrapN(c.name || ' ', 17) * 35 + (c.headline.trim() ? 8 + wrapN(c.headline, 32) * 21 : 0);
  const band = Math.max(50, Math.round(13 + textPx / 3.78 + 7));
  return head(css)
    + '<div style="position:fixed;left:0;top:0;bottom:0;width:72mm;background:#e6e6e8"></div>'
    + '<div style="position:absolute;left:0;top:0;width:210mm;height:' + band + 'mm;background:' + acc + '"></div>'
    + '<div style="position:absolute;left:9mm;top:22mm;width:54mm;height:54mm;border-radius:50%;border:1.4mm solid #fff;overflow:hidden;background:' + acc + '">' + circle + '</div>'
    + '<div style="position:absolute;left:80mm;top:13mm;width:116mm;color:#fff"><div style="font-size:31px;line-height:35px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase">' + nl(c.name) + '</div>' + (c.headline.trim() ? '<div style="font-size:16px;letter-spacing:1.4px;text-transform:uppercase;margin-top:2mm;opacity:.95">' + nl(c.headline) + '</div>' : '') + '</div>'
    + '<div style="position:absolute;left:9mm;top:88mm;width:55mm">' + side + '</div>'
    + '<table style="margin-left:80mm;width:116mm"><thead><tr><td style="height:12mm"></td></tr></thead><tfoot><tr><td style="height:12mm"></td></tr></tfoot><tbody><tr><td><div style="height:' + (band - 6) + 'mm"></div>' + main + '</td></tr></tbody></table>'
    + '</body></html>';
}

// ---------------------------------------------------------------- executive
// One column, left aligned, one font, standard headings, one rule under each heading: the layout recruiters and applicant tracking systems read best.
function executive(c: Cv): string {
  const H = HEADS; const acc = safe(c.accent); const cts = contactsOf(c); const F = "Georgia,'Times New Roman',serif"; const ink = '#1c1c1c'; const mute = '#4d4d4d';
  const sec = (title: string, inner: string) => '<div style="margin-top:6mm"><div style="font-size:11.5px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:' + acc + ';border-bottom:.8px solid ' + acc + ';padding-bottom:1.2mm;break-after:avoid">' + esc(title) + '</div>' + inner + '</div>';
  const top = (l: string, r: string) => '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:5mm"><div style="flex:1;font-weight:700">' + l + '</div><div style="white-space:nowrap;color:' + mute + '">' + r + '</div></div>';
  const sub = (t: string) => (t ? '<div style="font-style:italic;color:' + mute + '">' + t + '</div>' : '');
  const jobs = jobsOf(c).map((j) => '<div style="margin-top:3.6mm;break-inside:avoid">' + top(nl(j.role || j.org), esc(spanOf(j.from, j.to))) + sub([j.org.trim() && j.role.trim() ? nl(j.org) : '', nl(j.place)].filter(Boolean).join(', ')) + bullets(linesOf(j.points)) + '</div>').join('');
  const edu = eduOf(c).map((e) => '<div style="margin-top:3.6mm;break-inside:avoid">' + top(nl(e.course || e.school), esc(spanOf(e.from, e.to))) + sub(e.course.trim() && e.school.trim() ? nl(e.school) : '') + (e.note.trim() ? '<div style="color:' + mute + '">' + nl(e.note) + '</div>' : '') + '</div>').join('');
  const cols = (a: string[]) => '<ul style="margin:2.6mm 0 0;padding-left:5mm;columns:3;column-gap:6mm">' + a.map((x) => '<li style="margin-top:.6mm;break-inside:avoid">' + esc(x) + '</li>').join('') + '</ul>';
  const blocks: string[] = [];
  if (c.summary.trim()) blocks.push(sec('Profile', '<div style="margin-top:2.6mm">' + nl(c.summary) + '</div>'));
  if (jobs) blocks.push(sec(H.jobs, jobs)); if (edu) blocks.push(sec(H.edu, edu));
  if (listOf(c.skills).length) blocks.push(sec(H.skills, cols(listOf(c.skills)))); if (listOf(c.langs).length) blocks.push(sec(H.langs, cols(listOf(c.langs))));
  if (linesOf(c.certs).length) blocks.push(sec(H.certs, cols(linesOf(c.certs)))); if (c.refs.trim()) blocks.push(sec(H.refs, '<div style="margin-top:2.6mm">' + nl(c.refs) + '</div>'));
  return head(BASE + 'body{font-family:' + F + ';font-size:11px;line-height:16.5px;color:' + ink + '}')
    + '<div style="font-size:27px;line-height:31px;font-weight:700;letter-spacing:.4px;color:' + ink + '">' + nl(c.name) + '</div>'
    + (c.headline.trim() ? '<div style="font-size:14px;margin-top:1mm;color:' + acc + '">' + nl(c.headline) + '</div>' : '')
    // phone, e-mail and link on one line; a long address goes on its own line so it wraps cleanly under them
    + (cts.some((x) => x.k !== 'pn') ? '<div style="margin-top:2.6mm;font-size:10.5px;line-height:15px;color:' + mute + ';overflow-wrap:anywhere">' + cts.filter((x) => x.k !== 'pn').map((x) => esc(x.t)).join('&nbsp;&nbsp;|&nbsp;&nbsp;') + '</div>' : '')
    + cts.filter((x) => x.k === 'pn').map((x) => '<div style="margin-top:' + (cts.length > 1 ? '.8mm' : '2.6mm') + ';font-size:10.5px;line-height:15px;color:' + mute + ';max-width:150mm;overflow-wrap:anywhere">' + esc(x.t) + '</div>').join('')
    + '<div style="margin-top:3.4mm;border-top:2.2px solid ' + acc + '"></div>'
    + blocks.join('') + '</body></html>';
}

export function renderCv(c: Cv): string {
  const d = designOf(c);
  return d === 'sidebar' ? sidebar(c) : d === 'executive' ? executive(c) : clean(c);
}
