import { Platform } from 'react-native';
// pdf-lib is loaded only when a PDF tool is used, so a problem with it can never stop the rest of Documents from opening.
const lib = async () => (await import('pdf-lib')).PDFDocument;
import { fileStamp } from './exporter';

// AI Studio, part 4: PDF tools. Everything is made on the phone with pdf-lib (plain JavaScript). Nothing is uploaded.
export const MAX_PDF_MB = 25;
export const MAX_PAGES = 300;
export type PdfPick = { uri: string; name: string; size: number };
export type PdfOut = { uri: string; pages: number; bytes: number };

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
  try { const n = await pageCountB64(await readB64(p.uri)); if (n > MAX_PAGES) return p.name + ' has more than ' + MAX_PAGES + ' pages.'; return ''; }
  catch (e: any) { return /encrypt/i.test(String(e && e.message)) ? p.name + ' is locked with a password. Remove the lock first.' : p.name + ' could not be opened. It may be damaged.'; }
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
export async function savePdf(b64: string, pages: number): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const FS = await import('expo-file-system/legacy'); const uri = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + '.pdf';
  await FS.writeAsStringAsync(uri, b64, { encoding: 'base64' as any });
  const info: any = await FS.getInfoAsync(uri); return { uri, pages, bytes: Number(info && info.size) || Math.round((b64.length * 3) / 4) };
}
export async function sharePdf(o: PdfOut): Promise<boolean> {
  try { const SH = await import('expo-sharing'); if (!(await SH.isAvailableAsync())) return false; await SH.shareAsync(o.uri, { mimeType: 'application/pdf', dialogTitle: 'Document-my-life-export', UTI: 'com.adobe.pdf' }); return true; } catch (e) { return false; }
}
/** The saved words of a paper as a plain PDF. */
export async function wordsToPdf(title: string, text: string): Promise<PdfOut> {
  const PR = await import('expo-print'); const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const r = await PR.printToFileAsync({ html: '<html><body style="font-family:sans-serif;padding:28px"><h2>' + esc(title) + '</h2><pre style="white-space:pre-wrap;font-family:inherit;font-size:14px;line-height:1.5">' + esc(text) + '</pre></body></html>' });
  const FS = await import('expo-file-system/legacy'); const to = (FS.cacheDirectory || '') + 'Document-my-life-export-' + fileStamp() + '.pdf';
  await FS.deleteAsync(to, { idempotent: true }).catch(() => {}); await FS.copyAsync({ from: r.uri, to });
  const info: any = await FS.getInfoAsync(to); return { uri: to, pages: 1, bytes: Number(info && info.size) || 0 };
}
