// Reading a PDF thoroughly for Ask Documents, on the phone only. The words saved inside the PDF are used when they are good.
// A page whose saved words are missing or look misread (a scan with a poor built-in text layer, or a slide made of pictures) is drawn
// and read by the phone (ML Kit), and the better of the two is kept. Nothing is sent online.
import { Platform } from 'react-native';
import { pdfRenderAvailable, pdfPageCount, pdfRenderPage } from '../../modules/pdf-render';
import { textQuality } from './docAi';

export const DEEP_PAGES = 30;
const solid = (t: string) => t.replace(/\s/g, '').length;
/** The words of every page, one page after another with a blank line between. `done` reports the page being read. */
export async function deepPdfText(uri: string, b64: string, onPage?: (done: number, total: number) => void): Promise<string> {
  const { pdfTextLayer } = await import('./pdfWords'); const pages: string[] = [];
  try { await pdfTextLayer(b64, 40, pages); } catch (e) { /* the pictures are tried below */ }
  const canDraw = Platform.OS === 'android' && pdfRenderAvailable; const path = decodeURIComponent(uri.replace(/^file:\/\//, ''));
  let total = pages.length; if (canDraw) { try { total = Math.max(total, await pdfPageCount(path)); } catch (e) { /* keep the count of the saved words */ } }
  if (canDraw) {
    const FS: any = await import('expo-file-system/legacy'); const { scanPhoto } = await import('./documents'); const stamp = Date.now();
    for (let i = 0; i < Math.min(total, DEEP_PAGES); i++) {
      const t = pages[i] || ''; const q = textQuality(t);
      if (onPage) onPage(i, Math.min(total, DEEP_PAGES));
      if (solid(t) >= 30 && q >= 0.85) continue;
      const out = (FS.cacheDirectory || '') + 'askpg-' + stamp + '-' + i + '.jpg';
      try {
        await pdfRenderPage(path, i, 1500, false, decodeURIComponent(out.replace(/^file:\/\//, '')));
        const x = await scanPhoto(out, undefined, true);
        if (x && x.trim() && (solid(t) < 30 ? solid(x) > solid(t) : textQuality(x) >= q)) pages[i] = x.trim() + '\n';
      } catch (e) { /* keep the saved words of this page */ }
      try { await FS.deleteAsync(out, { idempotent: true }); } catch (e) { /* ignore */ }
    }
  }
  return pages.map((p) => p.trim()).filter(Boolean).join('\n\f\n');
}
