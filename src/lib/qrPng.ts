// Turns a QR code into a picture (white square with its clear border), so it can be put on any PDF in PDF Tools > Sign or stamp.
import { qrSvg } from './qrCard';
import { makePdf, pageOne, imageOk } from './bizDocOut';

export const qrPngOk = () => imageOk();
/** The picture file of the code, or '' when the text is empty or too long. */
export async function qrToPng(text: string, color: string): Promise<string> {
  const svg = qrSvg(text, color, 95); if (!svg) return '';
  const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;width:100%;height:100%}</style></head><body>' + svg.replace('width="95mm" height="95mm"', 'width="100%" height="100%"') + '</body></html>';
  const pdf = await makePdf(html, { width: 360, height: 360 }, 'qr-source-my-life-export.pdf');
  const page = await pageOne(pdf, 1100, 'qr-source-my-life-export.png');
  return page.uri;
}
