// Phone side of Receipts & Invoices: pictures into the page, PDF, picture of page one, sharing and saving to Files.
import { Platform } from 'react-native';
import { renderDoc, slipHeight, PAPER, type Design, type Pics } from './bizDocHtml';
import { DOC_META, type BizDoc, type BizProfile } from './bizDocs';
import { pdfRenderAvailable, pdfPageCount, pdfRenderPage } from '../../modules/pdf-render';
import { keepFile, removeFromPhone, type FileRec, type FileStore } from './files';
import { calmWhile, holdAnim } from './liveGate';

export const fileNameFor = (d: BizDoc, ext: string) => DOC_META[d.kind].n + '-' + (d.no.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'document') + '-my-life-export' + ext;
const noFile = (u: string) => decodeURIComponent(u.replace(/^file:\/\//, ''));
export const imageOk = () => pdfRenderAvailable;
/** What a page says when it cannot show the picture of a paper. The iPhone has no picture maker at all, so it says so plainly. */
/** The text in the empty preview box. On the iPhone nothing will ever be drawn there, so it says so instead of waiting for ever. */
export const waitMsg = () => (Platform.OS === 'ios' ? 'No preview on iPhone. You can still make the PDF and share it.' : 'Making the preview...');
export const noPicMsg = () => (Platform.OS === 'ios' ? 'Preview is not available on iPhone. Please share the PDF.' : 'Pictures need a newer build of the app. Please share the PDF.');

/** Turns picture files into data addresses so the PDF always shows them. */
export async function picsOf(p: BizProfile): Promise<Pics> {
  if (Platform.OS === 'web') return { logo: p.logo || undefined, qr: p.qr || undefined, sign: p.sign || undefined };
  const FS: any = await import('expo-file-system/legacy');
  const one = async (u: string) => { if (!u) return undefined; try { const b = await FS.readAsStringAsync(u, { encoding: 'base64' }); return 'data:' + (/\.png$/i.test(u) ? 'image/png' : 'image/jpeg') + ';base64,' + b; } catch (e) { return undefined; } };
  return { logo: await one(p.logo), qr: await one(p.qr), sign: await one(p.sign) };
}
export const htmlFor = (d: BizDoc, p: BizProfile, design: Design, accent: string, pics: Pics, my: boolean) => renderDoc(d, p, { design, accent, pics, useSign: !!d.useSign, logoTile: !!d.logoTile });
export const sizeFor = (d: BizDoc, p: BizProfile, design: Design) => (design === 'slip' ? { width: PAPER.slipWidth, height: slipHeight(d, p) } : PAPER.a4);

// iPhone only. The iPhone prints a page at 1 CSS pixel = 1 point and ignores the page margin written in the paper's own style (@page), while Android
// prints at 96 pixels to the inch and keeps the margin. So on the iPhone the page is made 96/72 bigger, the margin is given to the printer as a number,
// and afterwards the finished PDF is shrunk back to the real size. The paper then looks the same as on Android. Other phones are not touched.
const IOS_K = 96 / 72;
const toPx = (v: string): number => {
  const m = /^(-?[\d.]+)\s*(mm|cm|in|pt|px)?$/.exec(v.trim()); if (!m) return 0; const n = parseFloat(m[1]);
  return m[2] === 'mm' ? (n * 96) / 25.4 : m[2] === 'cm' ? (n * 96) / 2.54 : m[2] === 'in' ? n * 96 : m[2] === 'pt' ? (n * 96) / 72 : n;
};
function pageMargins(html: string): { top: number; right: number; bottom: number; left: number } {
  const pg = /@page\s*\{([^}]*)\}/.exec(html); const mg = pg ? /(?:^|;)\s*margin\s*:\s*([^;}]+)/.exec(pg[1]) : null;
  if (!mg) return { top: 0, right: 0, bottom: 0, left: 0 };
  const v = mg[1].trim().split(/\s+/).map(toPx);
  const top = v[0] || 0; const right = v.length > 1 ? v[1] : top; const bottom = v.length > 2 ? v[2] : top; const left = v.length > 3 ? v[3] : right;
  return { top, right, bottom, left };
}
/** Shrinks every page of a PDF made at the bigger iPhone size back to its real size. If anything goes wrong the PDF is left as it is. */
async function shrinkPages(uri: string, sx: number, sy: number): Promise<void> {
  try {
    const FS: any = await import('expo-file-system/legacy'); const L: any = await import('pdf-lib');
    const b64: string = await FS.readAsStringAsync(uri, { encoding: 'base64' });
    const doc = await L.PDFDocument.load(b64); doc.getPages().forEach((pg: any) => pg.scale(sx, sy));
    await FS.writeAsStringAsync(uri, await doc.saveAsBase64(), { encoding: 'base64' });
  } catch (e) { /* keep the PDF as it is */ }
}

/** Makes the PDF and gives it the document's own name. */
export async function makePdf(html: string, size: { width: number; height: number }, name: string): Promise<string> {
  const Print = await import('expo-print'); const FS: any = await import('expo-file-system/legacy');
  const ios = Platform.OS === 'ios'; const w = ios ? Math.round(size.width * IOS_K) : size.width; const h = ios ? Math.round(size.height * IOS_K) : size.height;
  const opts: any = ios ? { html, width: w, height: h, margins: pageMargins(html) } : { html, ...size };
  const r = await calmWhile(() => Print.printToFileAsync(opts));
  if (ios) await shrinkPages(r.uri, size.width / w, size.height / h);
  const to = (FS.cacheDirectory || '') + name; await FS.deleteAsync(to, { idempotent: true }).catch(() => {}); await FS.copyAsync({ from: r.uri, to });
  return to;
}
/** A picture of page one (or of every page's count). Returns the picture and how many pages the PDF has. */
export async function pageOne(pdfUri: string, width: number, outName: string): Promise<{ uri: string; pages: number }> {
  const FS: any = await import('expo-file-system/legacy'); const pages = await pdfPageCount(noFile(pdfUri));
  const out = (FS.cacheDirectory || '') + outName; await FS.deleteAsync(out, { idempotent: true }).catch(() => {});
  await pdfRenderPage(noFile(pdfUri), 0, width, true, noFile(out));
  return { uri: out, pages };
}
let pseq = 0;
/** A picture of page one of an existing PDF, handed over as the picture itself (base64) so the screen can never show an older one. The temporary file is removed at once. */
export async function pictureOf(pdfUri: string, width: number, key: string): Promise<string> {
  const FS: any = await import('expo-file-system/legacy'); let png = '';
  try {
    const r = await pageOne(pdfUri, width, key + '-' + Date.now().toString(36) + (pseq++).toString(36) + '.png'); png = r.uri;
    return 'data:image/png;base64,' + (await FS.readAsStringAsync(png, { encoding: FS.EncodingType ? FS.EncodingType.Base64 : 'base64' }));
  } finally { if (png) await FS.deleteAsync(png, { idempotent: true }).catch(() => {}); }
}
/** The picture of page one for the preview on screen. It is handed to the screen as the picture itself (base64) and not as a file address, so the phone has no address to
 *  remember: it can never show an older picture. The PDF and picture files get names that were never used before and are removed at once. */
export async function previewPage(html: string, size: { width: number; height: number }, key: string, width: number): Promise<{ uri: string; pages: number }> {
  const FS: any = await import('expo-file-system/legacy');
  const t = Date.now().toString(36) + (pseq++).toString(36);
  const pdf = await makePdf(html, size, key + '-' + t + '.pdf'); let png = '';
  try {
    const r = await pageOne(pdf, width, key + '-' + t + '.png'); png = r.uri;
    const b64: string = await FS.readAsStringAsync(png, { encoding: FS.EncodingType ? FS.EncodingType.Base64 : 'base64' });
    return { uri: 'data:image/png;base64,' + b64, pages: r.pages };
  } finally { await FS.deleteAsync(pdf, { idempotent: true }).catch(() => {}); if (png) await FS.deleteAsync(png, { idempotent: true }).catch(() => {}); }
}
export async function shareUri(uri: string, mime: string, title: string): Promise<boolean> {
  const Sh = await import('expo-sharing'); if (!(await Sh.isAvailableAsync())) return false;
  await holdAnim(); await Sh.shareAsync(uri, { mimeType: mime, dialogTitle: title, UTI: mime === 'application/pdf' ? 'com.adobe.pdf' : 'public.png' }); return true;
}
/** Keeps the PDF in Files once. Making the same document again replaces the old copy. */
export async function keepInFiles(pdfUri: string, name: string, store: FileStore): Promise<FileStore> {
  const FS: any = await import('expo-file-system/legacy'); const info: any = await FS.getInfoAsync(pdfUri);
  const rec: FileRec = { ...(await keepFile({ uri: pdfUri, name, size: Number(info && info.size) || 0, mime: 'application/pdf' }, store.next)), src: 'ai' };
  const old = store.files.filter((f) => f.src === 'ai' && f.name === name); for (const o of old) await removeFromPhone(o);
  return { ...store, files: [rec, ...store.files.filter((f) => !old.includes(f))], next: store.next + 1 };
}
/** Keeps a signature as it is (PNG with a see-through background), in the same folder the other kept pictures use. */
export async function keepPng(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const FS: any = await import('expo-file-system/legacy'); const dir = (FS.documentDirectory || '') + 'scans/';
  await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const to = dir + 'sign-' + Date.now() + '-' + Math.floor(Math.random() * 1e4) + '.png'; await FS.copyAsync({ from: uri, to }); return to;
}

/** Removes the temporary PDFs and pictures this tool made earlier (they hold customer details). */
export async function cleanBizCache() {
  if (Platform.OS === 'web') return;
  try { const FS: any = await import('expo-file-system/legacy'); const d = FS.cacheDirectory || ''; const names: string[] = await FS.readDirectoryAsync(d);
    for (const n of names) if (/my-life-export\.(pdf|png|zip|csv)$/.test(n) && /^(Receipt|Invoice|Quotation|Payslip|Payslips|Staff|Letter)-/.test(n) || /^stamp-source-/.test(n) || /^(bizdoc|payslip|letter|qr|cv|agreement)-preview/.test(n)) await FS.deleteAsync(d + n, { idempotent: true }).catch(() => {});
  } catch (e) { /* nothing to clean */ }
}

/** Picks a picture from the gallery without cropping it, and keeps it as PNG so see-through parts stay see-through. */
export async function pickPicture(maxPx: number): Promise<string | null> {
  const IP = await import('expo-image-picker');
  const r = await IP.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
  if (r.canceled || !r.assets || !r.assets[0]) return null;
  const a: any = r.assets[0]; if (Platform.OS === 'web') return String(a.uri);
  const M = await import('expo-image-manipulator'); let ctx = M.ImageManipulator.manipulate(a.uri);
  const w = Number(a.width) || 0, h = Number(a.height) || 0;
  if (Math.max(w, h) > maxPx) ctx = h > w ? ctx.resize({ height: maxPx }) : ctx.resize({ width: maxPx });
  const out = await (await ctx.renderAsync()).saveAsync({ format: M.SaveFormat.PNG });
  const FS: any = await import('expo-file-system/legacy'); const dir = (FS.documentDirectory || '') + 'scans/';
  await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const to = dir + 'biz-' + Date.now() + '-' + Math.floor(Math.random() * 1e4) + '.png'; await FS.copyAsync({ from: out.uri, to }); return to;
}
