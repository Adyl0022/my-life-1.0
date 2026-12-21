// Phone side of Receipts & Invoices: pictures into the page, PDF, picture of page one, sharing and saving to Files.
import { Platform } from 'react-native';
import { renderDoc, slipHeight, PAPER, type Design, type Pics } from './bizDocHtml';
import { DOC_META, type BizDoc, type BizProfile } from './bizDocs';
import { pdfRenderAvailable, pdfPageCount, pdfRenderPage } from '../../modules/pdf-render';
import { keepFile, removeFromPhone, type FileRec, type FileStore } from './files';
import { calmWhile, holdAnim } from './liveGate';

export const fileNameFor = (d: BizDoc, ext: string) => DOC_META[d.kind].n + '-' + (d.no.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'document') + '-my-life-export' + ext;
const noFile = (u: string) => decodeURIComponent(u.replace(/^file:\/\//, ''));
export const imageOk = () => Platform.OS === 'android' && pdfRenderAvailable;

/** Turns picture files into data addresses so the PDF always shows them. */
export async function picsOf(p: BizProfile): Promise<Pics> {
  if (Platform.OS === 'web') return { logo: p.logo || undefined, qr: p.qr || undefined, sign: p.sign || undefined };
  const FS: any = await import('expo-file-system/legacy');
  const one = async (u: string) => { if (!u) return undefined; try { const b = await FS.readAsStringAsync(u, { encoding: 'base64' }); return 'data:' + (/\.png$/i.test(u) ? 'image/png' : 'image/jpeg') + ';base64,' + b; } catch (e) { return undefined; } };
  return { logo: await one(p.logo), qr: await one(p.qr), sign: await one(p.sign) };
}
export const htmlFor = (d: BizDoc, p: BizProfile, design: Design, accent: string, pics: Pics, my: boolean) => renderDoc(d, p, { design, accent, pics, useSign: !!d.useSign, logoTile: !!d.logoTile });
export const sizeFor = (d: BizDoc, p: BizProfile, design: Design) => (design === 'slip' ? { width: PAPER.slipWidth, height: slipHeight(d, p) } : PAPER.a4);

/** Makes the PDF and gives it the document's own name. */
export async function makePdf(html: string, size: { width: number; height: number }, name: string): Promise<string> {
  const Print = await import('expo-print'); const FS: any = await import('expo-file-system/legacy');
  const r = await calmWhile(() => Print.printToFileAsync({ html, ...size }));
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
const lastPreview = new Map<string, string>();
export async function previewPage(html: string, size: { width: number; height: number }, key: string, width: number): Promise<{ uri: string; pages: number }> {
  const FS: any = await import('expo-file-system/legacy');
  const t = Date.now().toString(36) + (pseq++).toString(36);
  const pdf = await makePdf(html, size, key + '-' + t + '.pdf'); let png = ''; let kept = false;
  try {
    const r = await pageOne(pdf, width, key + '-' + t + '.png'); png = r.uri;
    // On the phone the picture is handed over as a file with a new name each time (so an older one can never show). The old file is removed a few seconds later.
    // A long base64 text was slow to pass to the screen, which made scrolling heavy on fast screens.
    if (Platform.OS !== 'web') {
      const old = lastPreview.get(key); lastPreview.set(key, png); kept = true;
      if (old) setTimeout(() => { FS.deleteAsync(old, { idempotent: true }).catch(() => {}); }, 6000);
      return { uri: png, pages: r.pages };
    }
    const b64: string = await FS.readAsStringAsync(png, { encoding: FS.EncodingType ? FS.EncodingType.Base64 : 'base64' });
    return { uri: 'data:image/png;base64,' + b64, pages: r.pages };
  } finally { await FS.deleteAsync(pdf, { idempotent: true }).catch(() => {}); if (png && !kept) await FS.deleteAsync(png, { idempotent: true }).catch(() => {}); }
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
