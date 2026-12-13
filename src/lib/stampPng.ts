// Turns a company stamp into a see-through PNG picture, so it can be put on any PDF in PDF Tools > Sign or stamp.
// The stamp is drawn on a plain page, the page is turned into a picture, and the white paper is cleared (the same way a photo of a signature is cleaned).
import { stampDims, stampUri, type StampDef } from './stamp';
import { makePdf, pageOne, imageOk } from './bizDocOut';
import { clearBackground } from './sigImage';

export const stampPngOk = () => imageOk();
export async function stampToPng(d: StampDef): Promise<string> {
  const FS: any = await import('expo-file-system/legacy'); const dm = stampDims(d); const w = 360; const h = Math.max(60, Math.round((w * dm.h) / dm.w));
  const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:100%;height:auto}</style></head><body><img src="' + stampUri(d, 720) + '"></body></html>';
  const pdf = await makePdf(html, { width: w, height: h }, 'stamp-source-my-life-export.pdf');
  const page = await pageOne(pdf, 1100, 'stamp-source-my-life-export.png');
  const b64 = await FS.readAsStringAsync(page.uri, { encoding: 'base64' }); const clean = clearBackground(b64);
  const to = (FS.cacheDirectory || '') + 'stamp-' + Date.now() + '.png'; await FS.writeAsStringAsync(to, clean, { encoding: 'base64' });
  return to;
}
