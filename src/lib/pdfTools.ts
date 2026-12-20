import { calmWhile } from './liveGate';
import { printFile } from './printPdf';
import { Platform } from 'react-native';
// pdf-lib is loaded only when a PDF tool is used, so a problem with it can never stop the rest of Documents from opening.
const pl = async () => import('pdf-lib');
const lib = async () => (await pl()).PDFDocument;
import { fileStamp } from './exporter';

// AI Studio, part 4: PDF tools. Everything is made on the phone with pdf-lib (plain JavaScript). Nothing is uploaded.
export const MAX_PDF_MB = 25;
export const MAX_PAGES = 300;
export type PdfPick = { uri: string; name: string; size: number };
export type PdfOut = { uri: string; pages: number; bytes: number; mime?: string; label?: string };

// ---- Pure PDF work on base64 text (also easy to test) ----
const kb = (n: number) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
export const sizeText = kb;
export async function pageCountB64(b64: string): Promise<number> { const PDFDocument = await lib(); return (await PDFDocument.load(b64)).getPageCount(); }
export async function mergeB64(list: string[]): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib();
  const out = await PDFDocument.create();
  for (const b of list) { const d = await PDFDocument.load(b); const pg = await out.copyPages(d, d.getPageIndices()); pg.forEach((p) => out.addPage(p)); }
  if (out.getPageCount() > MAX_PAGES) throw new Error('pages');
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}
/** "1-3, 5" gives [1,2,3,5]. Returns a message instead when the text is not valid for a PDF with `n` pages. */
export function parseRanges(text: string, n: number): number[] | string {
  const t = text.trim(); if (!t) return 'Type the pages you want, for example 1-3, 5.';
  const out: number[] = [];
  for (const part of t.split(',')) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (!m) return 'Not valid. Use page numbers like 1-3, 5.';
    const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b < 1 || a > n || b > n) return 'This PDF has ' + n + (n === 1 ? ' page' : ' pages') + '. Use numbers from 1 to ' + n + '.';
    if (b < a) return 'Not valid. A range must go up, like 2-4.';
    for (let i = a; i <= b; i++) if (!out.includes(i)) out.push(i);
  }
  return out;
}
export async function extractB64(b64: string, pages: number[]): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib();
  const d = await PDFDocument.load(b64); const out = await PDFDocument.create();
  const cp = await out.copyPages(d, pages.map((p) => p - 1)); cp.forEach((p) => out.addPage(p));
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}
/** Saves the PDF again in a tidier way. Pictures inside are not shrunk, so a PDF that is mostly pictures may stay about the same size. */
export async function tidyB64(b64: string): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib();
  const d = await PDFDocument.load(b64); d.setTitle(''); d.setAuthor(''); d.setSubject(''); d.setKeywords([]); d.setProducer(''); d.setCreator('');
  return { b64: await d.saveAsBase64({ useObjectStreams: true }), pages: d.getPageCount() };
}
/** One page per JPEG picture, sized to the picture. */
export async function jpegsToPdfB64(jpgs: { b64: string; w: number; h: number }[]): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib();
  const out = await PDFDocument.create();
  for (const j of jpgs) { const img = await out.embedJpg(j.b64); const w = 595, h = Math.max(120, Math.round((595 * j.h) / Math.max(1, j.w))); const p = out.addPage([w, h]); p.drawImage(img, { x: 0, y: 0, width: w, height: h }); }
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}

/** The pages that stay when `drop` is taken out. */
export function keepPages(drop: number[], n: number): number[] { const out: number[] = []; for (let i = 1; i <= n; i++) if (!drop.includes(i)) out.push(i); return out; }
export async function rotateB64(b64: string, deg: 90 | 180 | 270, pages: number[] | 'all'): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, degrees } = await pl(); const d = await PDFDocument.load(b64);
  d.getPages().forEach((p, i) => { if (pages === 'all' || pages.includes(i + 1)) p.setRotation(degrees((p.getRotation().angle + deg) % 360)); });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
export type NumPos = 'left' | 'center' | 'right';
export async function numbersB64(b64: string, o: { pos: NumPos; start: number; ofTotal: boolean; c?: { x: number; y: number } }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, StandardFonts, rgb } = await pl(); const d = await PDFDocument.load(b64); const f = await d.embedFont(StandardFonts.Helvetica); const tot = d.getPageCount();
  d.getPages().forEach((p, i) => { const t = (o.start + i) + (o.ofTotal ? ' / ' + (o.start + tot - 1) : ''); const w = f.widthOfTextAtSize(t, 11); const { width, height } = p.getSize(); const x = o.c ? Math.max(4, Math.min(width - w - 4, o.c.x * width - w / 2)) : o.pos === 'left' ? 28 : o.pos === 'right' ? width - 28 - w : (width - w) / 2; p.drawText(t, { x, y: o.c ? Math.max(4, Math.min(height - 15, height - o.c.y * height - 4)) : 20, size: 11, font: f, color: rgb(0.25, 0.25, 0.25) }); });
  return { b64: await d.saveAsBase64(), pages: tot };
}
/** Text across every page. Standard PDF fonts only hold Latin letters, so other writing is refused with a message. */
export async function watermarkB64(b64: string, text: string, opacity: number, c?: { x: number; y: number }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await pl(); const d = await PDFDocument.load(b64); const f = await d.embedFont(StandardFonts.HelveticaBold);
  try { f.widthOfTextAtSize(text, 10); } catch (e) { throw new Error('latin'); }
  d.getPages().forEach((p) => { const { width, height } = p.getSize(); const size = Math.max(24, Math.min(80, (Math.min(width, height) * 1.1) / Math.max(4, text.length) * 1.6)); const tw = f.widthOfTextAtSize(text, size); const a = Math.PI / 4;
    const cx = c ? c.x * width : width / 2; const cy = c ? height - c.y * height : height / 2; p.drawText(text, { x: cx - (tw / 2) * Math.cos(a) + (size / 3) * Math.sin(a), y: cy - (tw / 2) * Math.sin(a) - (size / 3) * Math.cos(a), size, font: f, color: rgb(0.5, 0.5, 0.5), opacity, rotate: degrees(45) }); });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
/** Trims the same margin (a percent of the page) off every side. The pictures and words stay in the file, they are just hidden. */
export async function cropB64(b64: string, pct: number | { l: number; t: number; r: number; b: number }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument } = await pl(); const d = await PDFDocument.load(b64);
  d.getPages().forEach((p) => { const m = p.getMediaBox(); if (typeof pct === 'number') { const mx = (m.width * pct) / 100, my = (m.height * pct) / 100; p.setCropBox(m.x + mx, m.y + my, m.width - 2 * mx, m.height - 2 * my); } else { const l = m.width * pct.l, r = m.width * pct.r, t = m.height * pct.t, bt = m.height * pct.b; p.setCropBox(m.x + l, m.y + bt, Math.max(20, m.width - l - r), Math.max(20, m.height - t - bt)); } });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
export type Corner = 'tl' | 'tr' | 'bl' | 'br';
/** Puts a picture (a signature, a stamp or a logo) on one page. */
export async function stampB64(b64: string, img: { b64: string; png: boolean }, o: { page: number; corner: Corner; widthPct: number; at?: { x: number; y: number } }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument } = await pl(); const d = await PDFDocument.load(b64); const pic = img.png ? await d.embedPng(img.b64) : await d.embedJpg(img.b64);
  const pg = d.getPage(o.page - 1); const { width, height } = pg.getSize(); const w = (width * o.widthPct) / 100; const h = (w * pic.height) / pic.width; const m = 24;
  if (o.at) { pg.drawImage(pic, { x: Math.max(0, Math.min(width - w, o.at.x * width)), y: Math.max(0, Math.min(height - h, height - o.at.y * height - h)), width: w, height: h }); return { b64: await d.saveAsBase64(), pages: d.getPageCount() }; }
  pg.drawImage(pic, { x: o.corner === 'tl' || o.corner === 'bl' ? m : width - m - w, y: o.corner === 'tl' || o.corner === 'tr' ? height - m - h : m, width: w, height: h });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
export type Meta = { title: string; author: string; subject: string; keywords: string };
export async function readMetaB64(b64: string): Promise<Meta> { const PDFDocument = await lib(); const d = await PDFDocument.load(b64, { updateMetadata: false }); return { title: d.getTitle() || '', author: d.getAuthor() || '', subject: d.getSubject() || '', keywords: d.getKeywords() || '' }; }
/** Everything worth knowing about a PDF, read on the phone: pages, size, dates, the app that made it, form boxes. */
export type PdfInfo = { pages: number; sizeName: string; sizeMm: string; orient: string; version: string; created: string; changed: string; creator: string; producer: string; formBoxes: number;
  kind: 'text' | 'scan' | 'mixed' | 'empty'; images: number; imgBytes: number; fonts: { name: string; embedded: boolean }[]; links: number; attachments: number; bookmarks: boolean; signed: boolean; lang: string; tagged: boolean;
  perPage: { size: string; orient: string; turned: number; imgBytes: number }[] };
const B64CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const headOf = (b64: string) => { let o = ''; const c = b64.slice(0, 16); for (let i = 0; i + 3 < c.length; i += 4) { const n = (B64CH.indexOf(c[i]) << 18) | (B64CH.indexOf(c[i + 1]) << 12) | (Math.max(0, B64CH.indexOf(c[i + 2])) << 6) | Math.max(0, B64CH.indexOf(c[i + 3])); o += String.fromCharCode((n >> 16) & 255, (n >> 8) & 255, n & 255); } return o; };
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dText = (d?: Date) => { if (!d || isNaN(d.getTime())) return ''; const h = d.getHours(); return d.getDate() + ' ' + MON3[d.getMonth()] + ' ' + d.getFullYear() + ', ' + ((h % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); };
export async function readInfoB64(b64: string): Promise<PdfInfo> {
  const PDFDocument = await lib(); const d = await PDFDocument.load(b64, { updateMetadata: false });
  const pg = d.getPages().map((x: any) => x.getSize()); const n = pg.length;
  const near = (a: number, b: number) => Math.abs(a - b) <= 3;
  const nameOf = (w: number, h: number) => { const a = Math.min(w, h), b = Math.max(w, h); const f = SIZES.find((z) => near(a, Math.min(z.w, z.h)) && near(b, Math.max(z.w, z.h))); return f ? f.name : 'Custom'; };
  const names = pg.map((q: any) => nameOf(q.width, q.height)); const uniq = Array.from(new Set(names));
  const first = pg[0] || { width: 0, height: 0 };
  const mm = (v: number) => Math.round((v / 72) * 25.4);
  const ori = Array.from(new Set(pg.map((q: any) => (q.width > q.height + 1 ? 'Landscape' : 'Portrait'))));
  let boxes = 0; try { boxes = d.getForm().getFields().length; } catch (e) { boxes = 0; }
  const m = /%PDF-(\d\.\d)/.exec(headOf(b64));
  const X = await pl(); const { PDFName, PDFDict, PDFArray, PDFStream, PDFRef, PDFString, PDFHexString, PDFNumber, PDFBool } = X as any;
  const ctx = d.context; const look = (o: any) => (o instanceof PDFRef ? ctx.lookup(o) : o);
  const nameStr = (o: any) => { try { return o && o.decodeText ? o.decodeText() : o && o.asString ? o.asString() : ''; } catch (e) { return ''; } };
  let images = 0, imgBytes = 0; const fonts = new Map<string, boolean>(); const imgSize = new Map<any, number>(); const masks = new Set<any>();
  try {
    ctx.enumerateIndirectObjects().forEach(([ref, obj]: any) => {
      const dict = obj instanceof PDFStream ? obj.dict : obj instanceof PDFDict ? obj : null; if (!dict) return;
      const sub = dict.get(PDFName.of('Subtype')); const typ = dict.get(PDFName.of('Type'));
      if (obj instanceof PDFStream && sub === PDFName.of('Image')) { images++; let len = 0; try { len = (obj as any).getContentsSize ? (obj as any).getContentsSize() : (obj as any).contents.length; } catch (e) { len = 0; } imgBytes += len; imgSize.set(ref, len); const sm = dict.get(PDFName.of('SMask')); if (sm instanceof PDFRef) masks.add(sm); }
      // Phones often write words as "Type 3" fonts (drawn letter shapes). They are real words, so they count as text.
      if ((typ === PDFName.of('Font') || dict.get(PDFName.of('CharProcs'))) && sub === PDFName.of('Type3')) { fonts.set('Type 3 font', true); return; }
      if ((typ === PDFName.of('Font') || sub === PDFName.of('Type0') || sub === PDFName.of('TrueType') || sub === PDFName.of('Type1')) && sub !== PDFName.of('Type3') && dict.get(PDFName.of('BaseFont'))) {
        const bf = String(dict.get(PDFName.of('BaseFont')).toString()).replace(/^\//, '').replace(/^[A-Z]{6}\+/, '');
        const fd = look(dict.get(PDFName.of('FontDescriptor'))); let emb = false;
        if (fd instanceof PDFDict) emb = !!(fd.get(PDFName.of('FontFile')) || fd.get(PDFName.of('FontFile2')) || fd.get(PDFName.of('FontFile3')));
        const kids = look(dict.get(PDFName.of('DescendantFonts'))); if (kids instanceof PDFArray && kids.size()) { const k0 = look(kids.get(0)); if (k0 instanceof PDFDict) { const fd2 = look(k0.get(PDFName.of('FontDescriptor'))); if (fd2 instanceof PDFDict) emb = emb || !!(fd2.get(PDFName.of('FontFile')) || fd2.get(PDFName.of('FontFile2')) || fd2.get(PDFName.of('FontFile3'))); } }
        fonts.set(bf, (fonts.get(bf) || false) || emb);
      }
    });
  } catch (e) { /* a strange file: show what was found */ }
  masks.forEach((m: any) => { if (imgSize.has(m)) images--; });
  let links = 0; const perPage: PdfInfo['perPage'] = [];
  d.getPages().forEach((page: any, i: number) => {
    let ib = 0;
    try { const res = look(page.node.get(PDFName.of('Resources'))); const xo = res instanceof PDFDict ? look(res.get(PDFName.of('XObject'))) : null; if (xo instanceof PDFDict) xo.entries().forEach(([, v]: any) => { ib += imgSize.get(v) || 0; }); } catch (e) { ib = 0; }
    try { const an = look(page.node.get(PDFName.of('Annots'))); if (an instanceof PDFArray) for (let k = 0; k < an.size(); k++) { const a = look(an.get(k)); if (a instanceof PDFDict && a.get(PDFName.of('Subtype')) === PDFName.of('Link')) links++; } } catch (e) { /* skip */ }
    const q = pg[i]; perPage.push({ size: nameOf(q.width, q.height), orient: q.width > q.height + 1 ? 'Landscape' : 'Portrait', turned: ((page.getRotation().angle % 360) + 360) % 360, imgBytes: ib });
  });
  const cat = d.catalog; let attachments = 0, bookmarks = false, lang = '', tagged = false, signed = false;
  try { const nm = look(cat.get(PDFName.of('Names'))); if (nm instanceof PDFDict) { const ef = look(nm.get(PDFName.of('EmbeddedFiles'))); if (ef instanceof PDFDict) { const nms = look(ef.get(PDFName.of('Names'))); attachments = nms instanceof PDFArray ? Math.floor(nms.size() / 2) : 0; } } } catch (e) { attachments = 0; }
  try { bookmarks = !!cat.get(PDFName.of('Outlines')); } catch (e) { bookmarks = false; }
  try { const l = look(cat.get(PDFName.of('Lang'))); lang = nameStr(l); } catch (e) { lang = ''; }
  try { const mi = look(cat.get(PDFName.of('MarkInfo'))); tagged = mi instanceof PDFDict && look(mi.get(PDFName.of('Marked'))) === PDFBool.True; } catch (e) { tagged = false; }
  try { signed = d.getForm().getFields().some((f: any) => f.constructor && f.constructor.name === 'PDFSignature'); } catch (e) { signed = false; }
  const kind: PdfInfo['kind'] = fonts.size === 0 && images === 0 ? 'empty' : fonts.size === 0 ? 'scan' : images >= n && fonts.size <= 2 && imgBytes > 0 && images >= n * 0.9 && ((): boolean => perPage.every((q) => q.imgBytes > 0))() ? 'mixed' : 'text';
  return { kind, images, imgBytes, fonts: Array.from(fonts.entries()).map(([name, embedded]) => ({ name, embedded })).sort((a, b) => a.name.localeCompare(b.name)), links, attachments, bookmarks, signed, lang, tagged, perPage, pages: n, sizeName: uniq.length === 1 ? uniq[0] : 'Mixed (' + uniq.join(', ') + ')', sizeMm: uniq.length === 1 ? mm(first.width) + ' × ' + mm(first.height) + ' mm' : 'Pages differ', orient: ori.length === 1 ? ori[0] : 'Mixed', version: m ? m[1] : '', created: dText(d.getCreationDate()), changed: dText(d.getModificationDate()), creator: d.getCreator() || '', producer: d.getProducer() || '', formBoxes: boxes };
}
export async function writeMetaB64(b64: string, m: Meta): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib(); const d = await PDFDocument.load(b64); d.setTitle(m.title); d.setAuthor(m.author); d.setSubject(m.subject); d.setKeywords(m.keywords ? m.keywords.split(',').map((x) => x.trim()).filter(Boolean) : []);
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}

/** Split: each group of pages becomes its own file. `every` makes groups of that many pages. */
export const MAX_PARTS = 30;
export function groupsEvery(n: number, k: number): number[][] { const out: number[][] = []; for (let i = 1; i <= n; i += k) { const g: number[] = []; for (let j = i; j < i + k && j <= n; j++) g.push(j); out.push(g); } return out; }
export function groupsFromText(text: string, n: number): number[][] | string {
  const parts = text.split(',').map((x) => x.trim()).filter(Boolean); if (!parts.length) return 'Type the pages for each file, e.g. 1-3, 4-6.';
  const out: number[][] = []; for (const q of parts) { const r = parseRanges(q, n); if (typeof r === 'string') return r; out.push(r); } return out;
}
export async function splitB64(b64: string, groups: number[][]): Promise<{ b64: string; pages: number }[]> {
  if (groups.length > MAX_PARTS) throw new Error('parts');
  const PDFDocument = await lib(); const d = await PDFDocument.load(b64); const res: { b64: string; pages: number }[] = [];
  for (const g of groups) { const out = await PDFDocument.create(); const cp = await out.copyPages(d, g.map((p) => p - 1)); cp.forEach((p) => out.addPage(p)); res.push({ b64: await out.saveAsBase64(), pages: out.getPageCount() }); }
  return res;
}
/** Organize: a new page order. 0 means a blank page. */
export type OrgOp = 'reverse' | 'move' | 'copy' | 'blank';
export function orderFor(op: OrgOp, n: number, a: number, b: number): number[] {
  const all = Array.from({ length: n }, (_, i) => i + 1);
  if (op === 'reverse') return all.reverse();
  if (op === 'move') { const r = all.filter((x) => x !== a); r.splice(b - 1, 0, a); return r; }
  if (op === 'copy') { const r = [...all]; r.splice(a, 0, a); return r; }
  const r = [...all]; r.splice(a, 0, 0); return r;
}
export async function arrangeB64(b64: string, order: number[]): Promise<{ b64: string; pages: number }> {
  if (order.length > MAX_PAGES) throw new Error('pages');
  const PDFDocument = await lib(); const d = await PDFDocument.load(b64); const out = await PDFDocument.create(); const first = d.getPage(0).getSize();
  for (const o of order) { if (o === 0) out.addPage([first.width, first.height]); else { const [p] = await out.copyPages(d, [o - 1]); out.addPage(p); } }
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}
/** Page size: every page is placed, whole and centred, on a new page of the chosen size. */
export type PageSize = 'a4' | 'letter' | 'legal' | 'a5';
export const SIZES: { k: PageSize; name: string; w: number; h: number }[] = [{ k: 'a4', name: 'A4', w: 595.28, h: 841.89 }, { k: 'letter', name: 'Letter', w: 612, h: 792 }, { k: 'legal', name: 'Legal', w: 612, h: 1008 }, { k: 'a5', name: 'A5', w: 419.53, h: 595.28 }];
export async function resizeB64(b64: string, size: PageSize, margin: number): Promise<{ b64: string; pages: number }> {
  const PDFDocument = await lib(); const spec = SIZES.find((x) => x.k === size) || SIZES[0];
  const src = await PDFDocument.load(b64); const out = await PDFDocument.create();
  for (const sp of src.getPages()) {
    const { width, height } = sp.getSize(); const land = width > height; const W = land ? spec.h : spec.w; const H = land ? spec.w : spec.h; const pg = out.addPage([W, H]);
    if (!(sp as any).node.Contents()) continue; // a page with nothing on it stays an empty page
    const e = await out.embedPage(sp);
    const k = Math.min((W - 2 * margin) / e.width, (H - 2 * margin) / e.height); const w = e.width * k, h = e.height * k;
    pg.drawPage(e, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
  }
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}
/** Header and footer: a line of text at the top and/or bottom of every page. Latin letters only (standard PDF font). */
export async function headFootB64(b64: string, o: { header: string; footer: string; pos: NumPos; hc?: { x: number; y: number }; fc?: { x: number; y: number } }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, StandardFonts, rgb } = await pl(); const d = await PDFDocument.load(b64); const f = await d.embedFont(StandardFonts.Helvetica);
  for (const t of [o.header, o.footer]) { try { f.widthOfTextAtSize(t, 10); } catch (e) { throw new Error('latin'); } }
  d.getPages().forEach((p) => { const { width, height } = p.getSize();
    const put = (t: string, y: number, c?: { x: number; y: number }) => { if (!t) return; const w = f.widthOfTextAtSize(t, 10); const x = c ? Math.max(4, Math.min(width - w - 4, c.x * width - w / 2)) : o.pos === 'left' ? 36 : o.pos === 'right' ? width - 36 - w : (width - w) / 2; const yy = c ? Math.max(4, Math.min(height - 14, height - c.y * height - 4)) : y; p.drawText(t, { x, y: yy, size: 10, font: f, color: rgb(0.3, 0.3, 0.3) }); };
    put(o.header, height - 30, o.hc); put(o.footer, 40, o.fc); });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
/** Fill form: the fill-in boxes of a PDF form. */
export type FormField = { name: string; kind: 'text' | 'check' | 'choice'; options: string[]; value: string };
export const MAX_FIELDS = 60;
export async function formFieldsB64(b64: string): Promise<FormField[]> {
  const L = await pl(); const d = await L.PDFDocument.load(b64); const out: FormField[] = [];
  for (const f of d.getForm().getFields()) {
    if (out.length >= MAX_FIELDS) break; const name = f.getName();
    if (f instanceof L.PDFTextField) out.push({ name, kind: 'text', options: [], value: f.getText() || '' });
    else if (f instanceof L.PDFCheckBox) out.push({ name, kind: 'check', options: ['No', 'Yes'], value: f.isChecked() ? 'Yes' : 'No' });
    else if (f instanceof L.PDFDropdown) out.push({ name, kind: 'choice', options: f.getOptions(), value: (f.getSelected()[0] || '') });
    else if (f instanceof L.PDFRadioGroup) out.push({ name, kind: 'choice', options: f.getOptions(), value: f.getSelected() || '' });
  }
  return out;
}
export async function fillFormB64(b64: string, values: Record<string, string>): Promise<{ b64: string; pages: number }> {
  const L = await pl(); const d = await L.PDFDocument.load(b64); const form = d.getForm();
  for (const f of form.getFields()) {
    const v = values[f.getName()]; if (v === undefined) continue;
    if (f instanceof L.PDFTextField) f.setText(v); else if (f instanceof L.PDFCheckBox) { if (v === 'Yes') f.check(); else f.uncheck(); }
    else if (f instanceof L.PDFDropdown) { if (v) f.select(v); } else if (f instanceof L.PDFRadioGroup) { if (v) f.select(v); }
  }
  try { return { b64: await d.saveAsBase64(), pages: d.getPageCount() }; } catch (e) { throw new Error('latin'); }
}

/** Lock and unlock use a second copy of pdf-lib that can write and read password protection. It is loaded only when these tools are used. */
const cl = async () => import('@cantoo/pdf-lib');
export async function isLockedB64(b64: string): Promise<boolean> {
  const { PDFDocument } = await cl();
  try { await PDFDocument.load(b64); return false; } catch (e: any) { return /is encrypted|EncryptedPDF/i.test(String(e && e.message) + String(e && e.name)); }
}
/** The same pages, protected with a password. Anyone who has the password can open it in any PDF app. */
export async function lockB64(b64: string, password: string): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, PDFName } = await cl(); const d = await PDFDocument.load(b64);
  // The PDF library needs secure random numbers to lock a file, and the phone does not have them built in, so they come from expo-crypto.
  const g: any = globalThis; if (!g.crypto || typeof g.crypto.getRandomValues !== 'function') { const C: any = await import('expo-crypto'); const poly = { getRandomValues: (a: any) => C.getRandomValues(a) }; try { g.crypto = poly; } catch (e) { Object.defineProperty(g, 'crypto', { value: poly, configurable: true }); } }
  try { d.catalog.delete(PDFName.of('Metadata')); } catch (e) { /* a PDF/A claim blocks a password, so it is dropped */ }
  d.encrypt({ userPassword: password, ownerPassword: password, permissions: { printing: 'highResolution', copying: true, modifying: false } as any });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
/** Needs the right password. The result is a copy of the pages with no password. */
export async function unlockB64(b64: string, password: string): Promise<{ b64: string; pages: number }> {
  const { PDFDocument } = await cl(); let d: any;
  try { d = await PDFDocument.load(b64, { password }); } catch (e: any) { throw new Error(/password/i.test(String(e && e.message)) ? 'password' : 'open'); }
  const out = await PDFDocument.create(); const cp = await out.copyPages(d, d.getPageIndices()); cp.forEach((p: any) => out.addPage(p));
  return { b64: await out.saveAsBase64(), pages: out.getPageCount() };
}
/** ZIP: several files in one. Built in plain JavaScript on the phone. */
export const MAX_ZIP_MB = 50;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function b64ToU8(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, ''); const n = Math.floor((clean.length * 3) / 4); const out = new Uint8Array(n); let o = 0;
  for (let i = 0; i < clean.length; i += 4) { const a = B64.indexOf(clean[i]), b = B64.indexOf(clean[i + 1]), c = i + 2 < clean.length ? B64.indexOf(clean[i + 2]) : -1, d = i + 3 < clean.length ? B64.indexOf(clean[i + 3]) : -1;
    if (o < n) out[o++] = (a << 2) | (b >> 4); if (c >= 0 && o < n) out[o++] = ((b & 15) << 4) | (c >> 2); if (d >= 0 && o < n) out[o++] = ((c & 3) << 6) | d; }
  return out;
}
export function u8ToB64(u: Uint8Array): string {
  let s = ''; for (let i = 0; i < u.length; i += 3) { const a = u[i], b = i + 1 < u.length ? u[i + 1] : 0, c = i + 2 < u.length ? u[i + 2] : 0;
    s += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < u.length ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < u.length ? B64[c & 63] : '='); }
  return s;
}
export async function zipB64(items: { name: string; b64: string }[]): Promise<string> {
  const F = await import('fflate'); const files: Record<string, Uint8Array> = {}; const used: Record<string, number> = {};
  for (const it of items) { let name = it.name.replace(/[\\/:*?"<>|]/g, '_') || 'file'; const k = name.toLowerCase();
    if (used[k]) { const dot = name.lastIndexOf('.'); const stem = dot > 0 ? name.slice(0, dot) : name; const ext = dot > 0 ? name.slice(dot) : ''; name = stem + ' (' + used[k] + ')' + ext; used[k]++; } else used[k] = 1;
    files[name] = b64ToU8(it.b64); }
  return u8ToB64(F.zipSync(files, { level: 6 }));
}

// ---- Phone side: choosing files, shrinking pictures, saving and sharing ----
export async function pickPdfs(multiple: boolean): Promise<PdfPick[]> {
  const DP = await import('expo-document-picker');
  const r: any = await DP.getDocumentAsync({ type: 'application/pdf', multiple, copyToCacheDirectory: true });
  if (r.canceled || !r.assets) return [];
  return r.assets.map((a: any) => ({ uri: String(a.uri), name: String(a.name || 'PDF'), size: Number(a.size) || 0 }));
}
export async function readB64(uri: string): Promise<string> {
  const FS = await import('expo-file-system/legacy'); return FS.readAsStringAsync(uri, { encoding: 'base64' as any });
}
/** Checks a picked PDF is not too big and not locked. Returns '' when it is fine, or the message to show. */
export async function pdfProblem(p: PdfPick): Promise<string> {
  if (p.size > MAX_PDF_MB * 1048576) return p.name + ' is bigger than ' + MAX_PDF_MB + ' MB.';
  // A picture or Word file picked by mistake: say what it is, instead of calling it damaged.
  try {
    const FS = await import('expo-file-system/legacy'); const h = await FS.readAsStringAsync(p.uri, { encoding: 'base64' as any, position: 0, length: 16 }); const u = b64ToU8(h);
    const at = (t: string, o = 0) => t.split('').every((c, i) => u[o + i] === c.charCodeAt(0));
    if (u.length >= 4 && !at('%PDF')) {
      if ((u[0] === 0xff && u[1] === 0xd8) || (u[0] === 0x89 && at('PNG', 1)) || at('GIF8') || at('RIFF') || at('ftyp', 4)) return p.name + ' is a picture, not a PDF. Use "Pictures to PDF" to make it a PDF, or open it in File info to see what is inside it.';
      if (at('PK')) return p.name + ' is not a PDF (it looks like a Word, Excel, PowerPoint or ZIP file). Open it in File info to see what is inside it and check it.';
      return p.name + ' is not a PDF file. Open it in File info to see what it is.';
    }
  } catch (e) { /* the normal check below decides */ }
  try { const n = await pageCountB64(await readB64(p.uri)); if (n > MAX_PAGES) return p.name + ' has more than ' + MAX_PAGES + ' pages.'; return ''; }
  catch (e: any) { return /encrypt/i.test(String(e && e.message)) ? '' : p.name + ' could not be opened. It may be damaged.'; } // a locked file is accepted here, each tool says what to do
}
export type Q = 'small' | 'medium' | 'high';
export const QUALITY: { k: Q; name: string; px: number; q: number }[] = [{ k: 'small', name: 'Small file', px: 1000, q: 0.5 }, { k: 'medium', name: 'Balanced', px: 1500, q: 0.7 }, { k: 'high', name: 'Sharp', px: 2200, q: 0.88 }];
/** Shrinks each picture to the chosen size and quality and turns them into one PDF. */
export async function picturesToPdf(uris: string[], q: Q): Promise<{ b64: string; pages: number }> {
  const M = await import('expo-image-manipulator'); const FS = await import('expo-file-system/legacy'); const spec = QUALITY.find((x) => x.k === q) || QUALITY[1];
  const jpgs: { b64: string; w: number; h: number }[] = [];
  for (const u of uris) {
    const RN = await import('react-native');
    const size: { w: number; h: number } = await new Promise((res, rej) => RN.Image.getSize(u, (w, h) => res({ w, h }), rej));
    let ctx = M.ImageManipulator.manipulate(u); const long = Math.max(size.w, size.h);
    if (long > spec.px) ctx = size.h >= size.w ? ctx.resize({ height: spec.px }) : ctx.resize({ width: spec.px });
    const ref = await ctx.renderAsync(); const out = await ref.saveAsync({ format: M.SaveFormat.JPEG, compress: spec.q });
    jpgs.push({ b64: await FS.readAsStringAsync(out.uri, { encoding: 'base64' as any }), w: out.width, h: out.height });
  }
  return jpgs.length ? jpegsToPdfB64(jpgs) : { b64: '', pages: 0 };
}
/** Saves the PDF in the app's cache with the module's file name. */
export async function savePdf(b64: string, pages: number, suffix = ''): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const FS = await import('expo-file-system/legacy'); const uri = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + suffix + '.pdf';
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' as any });
  const info: any = await FS.getInfoAsync(uri); return { uri, pages, bytes: Number(info && info.size) || Math.round((b64.length * 3) / 4) };
}
export async function sharePdf(o: PdfOut): Promise<boolean> {
  try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) return false; await SH.shareAsync(o.uri, { mimeType: o.mime || 'application/pdf', dialogTitle: 'Document-my-life-export', UTI: o.mime === 'application/zip' ? 'public.zip-archive' : o.mime && o.mime.indexOf('wordprocessingml') > 0 ? 'org.openxmlformats.wordprocessingml.document' : o.mime && o.mime.indexOf('spreadsheetml') > 0 ? 'org.openxmlformats.spreadsheetml.sheet' : o.mime && o.mime.indexOf('presentationml') > 0 ? 'org.openxmlformats.presentationml.presentation' : o.mime === 'text/plain' ? 'public.plain-text' : o.mime === 'application/msword' ? 'com.microsoft.word.doc' : 'com.adobe.pdf' }); return true; } catch (e) { return false; }
}
/** Saves any bytes in the app's cache with the module's file name and shares them. Used for ZIP files. */
export async function saveFile(b64: string, ext: string, mime: string, label: string): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const FS = await import('expo-file-system/legacy'); const uri = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + ext;
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' as any });
  const info: any = await FS.getInfoAsync(uri); return { uri, pages: 0, bytes: Number(info && info.size) || Math.round((b64.length * 3) / 4), mime, label };
}
/** The words of a paper as a text file or a Word file. The Word file is a simple page that Word and Google Docs open. */
let textSeq = 0;
export async function saveText(title: string, text: string, fmt: 'txt' | 'doc', prefix = 'Document-my-life-export-'): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = fmt === 'txt' ? title + '\n\n' + text : '<html><head><meta charset="utf-8"><title>' + esc(title) + '</title></head><body><h2>' + esc(title) + '</h2><p style="white-space:pre-wrap">' + esc(text) + '</p></body></html>';
  const FS = await import('expo-file-system/legacy'); const uri = (FS.cacheDirectory || '') + prefix + fileStamp() + '-' + (++textSeq) + '.' + fmt;
  await FS.writeAsStringAsync(uri, body);
  const info: any = await FS.getInfoAsync(uri); return { uri, pages: 0, bytes: Number(info && info.size) || body.length, mime: fmt === 'txt' ? 'text/plain' : 'application/msword', label: fmt === 'txt' ? 'Text file' : 'Word file' };
}
/** Files of any kind for the ZIP tool. */
export async function pickAnyFiles(): Promise<PdfPick[]> {
  const DP = await import('expo-document-picker');
  const r: any = await DP.getDocumentAsync({ type: '*/*', multiple: true, copyToCacheDirectory: true });
  if (r.canceled || !r.assets) return [];
  return r.assets.map((a: any) => ({ uri: String(a.uri), name: String(a.name || 'File'), size: Number(a.size) || 0 }));
}
/** The saved words of a paper as a plain PDF. */
export async function wordsToPdf(title: string, text: string): Promise<PdfOut> {
  const PR = await import('expo-print'); const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const r = await printFile('<html><body style="font-family:sans-serif;padding:28px"><h2>' + esc(title) + '</h2><pre style="white-space:pre-wrap;font-family:inherit;font-size:14px;line-height:1.5">' + esc(text) + '</pre></body></html>');
  const FS = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + '.pdf';
  await FS.deleteAsync(to, { idempotent: true }).catch(() => {}); await FS.copyAsync({ from: r.uri, to });
  const info: any = await FS.getInfoAsync(to); return { uri: to, pages: 1, bytes: Number(info && info.size) || 0 };
}

// ---- PDF to Word / Excel: the only tools that send the file out. It goes through our own server to Adobe PDF Services and is not kept. ----
export const MAX_CONVERT_MB = 8;
export const MAX_PHONE_PDF_MB = 12;
export type ConvertTo = 'docx' | 'xlsx' | 'pptx' | 'jpeg' | 'png' | 'ocr' | 'topdf';
export const OCR_LANGS: { k: string; name: string }[] = [{ k: 'en-US', name: 'English' }, { k: 'de-DE', name: 'German' }, { k: 'fr-FR', name: 'French' }, { k: 'es-ES', name: 'Spanish' }, { k: 'it-IT', name: 'Italian' }, { k: 'pt-BR', name: 'Portuguese' }, { k: 'nl-NL', name: 'Dutch' }];
const OUT: Record<ConvertTo, { ext: string; label: string }> = { topdf: { ext: '.pdf', label: 'PDF made from your Word file' }, docx: { ext: '.docx', label: 'Word file' }, xlsx: { ext: '.xlsx', label: 'Excel file' }, pptx: { ext: '.pptx', label: 'PowerPoint file' }, jpeg: { ext: '.zip', label: 'JPG pictures in a ZIP' }, png: { ext: '.zip', label: 'PNG pictures in a ZIP' }, ocr: { ext: '.pdf', label: 'Searchable PDF' } };
export async function convertOnline(b64: string, to: ConvertTo, lang = 'en-US'): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const { supabase } = await import('./supabase'); const { getSession } = await import('./auth');
  if (!getSession()) throw new Error('login');
  let data: any = null;
  try { const r = await supabase.functions.invoke('pdf-convert', { body: { pdf: b64, to, lang } }); if (r.error) throw new Error('offline'); data = r.data; } catch (e) { throw new Error('offline'); }
  if (!data || !data.ok || !data.b64) { const w = String((data && data.why) || ''); throw new Error(w === 'user_limit' || w === 'global_limit' || w === 'big' || w === 'notpdf' ? w : 'busy'); }
  return saveFile(String(data.b64), OUT[to].ext, String(data.mime || ''), OUT[to].label);
}

/** A fingerprint of the file (SHA-256). Two files with the same fingerprint are exactly the same file. */
export async function fingerprintB64(b64: string): Promise<string> {
  const Crypto = await import('expo-crypto');
  const ch = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0; const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0; for (let i = 0; i < clean.length; i += 4) { const a = ch.indexOf(clean[i]), b = ch.indexOf(clean[i + 1]), c = i + 2 < clean.length ? ch.indexOf(clean[i + 2]) : 0, d = i + 3 < clean.length ? ch.indexOf(clean[i + 3]) : 0; const n = (a << 18) | (b << 12) | (c << 6) | d; out[o++] = (n >> 16) & 255; if (i + 2 < clean.length) out[o++] = (n >> 8) & 255; if (i + 3 < clean.length) out[o++] = n & 255; }
  void pad;
  const h = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, out.subarray(0, o));
  return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, '0')).join('');
}


/** The width and height of one page of a PDF (1 is the first page). */
export async function pageSizeB64(b64: string, page: number): Promise<{ w: number; h: number }> {
  const { PDFDocument } = await pl(); const d = await PDFDocument.load(b64, { updateMetadata: false }); const pg = d.getPage(Math.max(0, Math.min(d.getPageCount() - 1, page - 1))); const { width, height } = pg.getSize(); return { w: width, h: height };
}

/** Your own text, put anywhere on one page. c is the middle of the text as a share of the page. */
export async function addTextB64(b64: string, o: { page: number; text: string; size: number; c: { x: number; y: number } }): Promise<{ b64: string; pages: number }> {
  const { PDFDocument, StandardFonts, rgb } = await pl(); const d = await PDFDocument.load(b64); const f = await d.embedFont(StandardFonts.Helvetica);
  try { f.widthOfTextAtSize(o.text, 10); } catch (e) { throw new Error('latin'); }
  const pg = d.getPage(o.page - 1); const { width, height } = pg.getSize(); const w = f.widthOfTextAtSize(o.text, o.size);
  pg.drawText(o.text, { x: Math.max(4, Math.min(width - w - 4, o.c.x * width - w / 2)), y: Math.max(4, Math.min(height - o.size - 4, height - o.c.y * height - o.size * 0.35)), size: o.size, font: f, color: rgb(0.05, 0.05, 0.15) });
  return { b64: await d.saveAsBase64(), pages: d.getPageCount() };
}
