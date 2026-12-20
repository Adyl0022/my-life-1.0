// One place that turns a paper (HTML) into a PDF file, for every export in the app.
import { Platform } from 'react-native';
import { calmWhile } from './liveGate';

// iPhone only. The iPhone prints a page at 1 CSS pixel = 1 point and ignores the page margin written in the paper's own style (@page), while Android
// prints at 96 pixels to the inch and keeps the margin. So on the iPhone the page is made 96/72 bigger, the margin is given to the printer as a number,
// and afterwards the finished PDF is shrunk back to the real size. The paper then looks the same as on Android. Other phones are not touched.
const IOS_K = 96 / 72;
const toPx = (v: string): number => {
  const m = /^(-?[\d.]+)\s*(mm|cm|in|pt|px)?$/.exec(v.trim()); if (!m) return 0; const n = parseFloat(m[1]);
  return m[2] === 'mm' ? (n * 96) / 25.4 : m[2] === 'cm' ? (n * 96) / 2.54 : m[2] === 'in' ? n * 96 : m[2] === 'pt' ? (n * 96) / 72 : n;
};
// Measured from a real PDF made on an iPhone: top and bottom came out as asked, but the left and right came out about 27.5 pixels wider than asked.
// So that much is taken off the sides (never below 0), and the paper ends up with the margin its own style says.
const IOS_SIDE_EXTRA = 27.5;
function pageMargins(html: string): { top: number; right: number; bottom: number; left: number } {
  // A paper can have more than one @page rule (the shared one first, its own after it). Like a browser, the last one that has a margin wins.
  let mg: RegExpExecArray | null = null; const re = /@page\s*\{([^}]*)\}/g; let m: RegExpExecArray | null;
  while ((m = re.exec(html))) { const x = /(?:^|;)\s*margin\s*:\s*([^;}]+)/.exec(m[1]); if (x) mg = x; }
  if (!mg) return { top: 0, right: 0, bottom: 0, left: 0 };
  const v = mg[1].trim().split(/\s+/).map(toPx);
  const top = v[0] || 0; const right = v.length > 1 ? v[1] : top; const bottom = v.length > 2 ? v[2] : top; const left = v.length > 3 ? v[3] : right;
  return { top, right: Math.max(0, right - IOS_SIDE_EXTRA), bottom, left: Math.max(0, left - IOS_SIDE_EXTRA) };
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

/** Makes a PDF file from HTML. `size` is the paper in points (A4 = 595 x 842); left out, it is US Letter on both phones. Gives the file's address like expo-print does. */
export async function printFile(html: string, size?: { width: number; height: number }): Promise<{ uri: string }> {
  const Print = await import('expo-print');
  if (Platform.OS !== 'ios') return calmWhile(() => Print.printToFileAsync({ html, ...(size || {}) }));
  const sz = size || { width: 612, height: 792 }; const w = Math.round(sz.width * IOS_K); const h = Math.round(sz.height * IOS_K);
  const r = await calmWhile(() => Print.printToFileAsync({ html, width: w, height: h, margins: pageMargins(html) } as any));
  await shrinkPages(r.uri, sz.width / w, sz.height / h);
  return r;
}
