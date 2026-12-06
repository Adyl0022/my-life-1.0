// PDF to pictures, made on the phone with the system PDF renderer. Nothing is sent online.
import { Platform } from 'react-native';
import { pdfRenderAvailable, pdfPageCount, pdfRenderPage } from '../../modules/pdf-render';
import { saveFile, zipB64, type PdfOut } from './pdfTools';

export const MAX_PICTURE_PAGES = 40;
/** True when this build can draw PDF pages on the phone. Older builds and the web cannot. */
export const picturesOnPhoneOk = () => Platform.OS === 'android' && pdfRenderAvailable;

/** One picture for each page, packed in one ZIP. `fmt` is jpeg or png. Reports the page being drawn, counted from 0. */
export async function picturesOnPhone(uri: string, fmt: 'jpeg' | 'png', onProgress?: (done: number, total: number) => void): Promise<PdfOut> {
  if (!picturesOnPhoneOk()) throw new Error('nophone');
  const FS: any = await import('expo-file-system/legacy');
  const path = decodeURIComponent(uri.replace(/^file:\/\//, ''));
  let total = 0;
  try { total = await pdfPageCount(path); } catch (e: any) { throw new Error(e && /E_PASSWORD/.test(String(e.code || e.message || '')) ? 'password' : 'notpdf'); }
  if (total > MAX_PICTURE_PAGES) { const er: any = new Error('pages'); er.n = total; throw er; }
  const ext = fmt === 'png' ? '.png' : '.jpg'; const stamp = Date.now(); const items: { name: string; b64: string }[] = []; const pad = String(total).length;
  for (let i = 0; i < total; i++) {
    if (onProgress) onProgress(i, total);
    const out = (FS.cacheDirectory || '') + 'pdfpic-' + stamp + '-' + i + ext;
    const wrote = await pdfRenderPage(path, i, fmt === 'png' ? 1600 : 1800, fmt === 'png', decodeURIComponent(out.replace(/^file:\/\//, '')));
    void wrote;
    const b64 = await FS.readAsStringAsync(out, { encoding: 'base64' });
    try { await FS.deleteAsync(out, { idempotent: true }); } catch (e) { /* ignore */ }
    items.push({ name: 'Page-' + String(i + 1).padStart(pad, '0') + ext, b64 });
  }
  if (onProgress) onProgress(total, total);
  return saveFile(await zipB64(items), '.zip', 'application/zip', total + (total === 1 ? ' picture' : ' pictures') + ' in one ZIP');
}
