// Make a scanned PDF searchable on this phone, with nothing sent online. Most scans keep one JPEG picture per page inside the PDF.
// That picture is taken out, its words are read by the phone (ML Kit, Latin letters: English, Malay and many others), and the words
// are put back on the page where they were found, in invisible text. The page looks the same, but its words can be searched and copied.
import { Platform } from 'react-native';
import { u8ToB64, savePdf, type PdfOut } from './pdfTools';

export const MAX_OCR_PAGES = 40;
// A page that has fonts but no picture was made from text (by an app or a word processor), so it is not a scan.
const hasFonts = (page: any, PL: any): boolean => { try { const res = page.node.Resources(); const f = res && res.lookupMaybe(PL.PDFName.of('Font'), PL.PDFDict); return !!f && f.entries().length > 0; } catch (e) { return false; } };

export async function ocrOnPhone(b64: string, onProgress: (done: number, total: number) => void): Promise<PdfOut> {
  if (Platform.OS === 'web') throw new Error('web');
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFRawStream, PDFDict, StandardFonts } = PL;
  const FS: any = await import('expo-file-system/legacy'); const M: any = await import('@react-native-ml-kit/text-recognition'); const rec = (M.default || M);
  const doc = await PDFDocument.load(b64); const pages = doc.getPages(); const total = pages.length;
  if (total > MAX_OCR_PAGES) throw new Error('pages');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const clean = (t: string) => t.replace(/[^\x20-\x7E -ÿ]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  let done = 0, skipped = 0, empty = 0, texty = 0; let k = 0;
  for (const page of pages) {
    k++; onProgress(k - 1, total);
    try {
      if (page.getRotation().angle !== 0) { skipped++; continue; }
      const res = page.node.Resources(); const xo = res && res.lookupMaybe(PDFName.of('XObject'), PDFDict);
      let best: any = null;
      if (xo) for (const [, ref] of xo.entries()) {
        const o = doc.context.lookup(ref);
        if (!(o instanceof PDFRawStream)) continue;
        const sub = o.dict.get(PDFName.of('Subtype')); const fl = o.dict.get(PDFName.of('Filter'));
        if (!sub || String(sub) !== '/Image' || !fl || String(fl).indexOf('DCTDecode') < 0 || String(fl).indexOf('FlateDecode') >= 0) continue;
        const w = Number(o.dict.lookup(PDFName.of('Width')).asNumber()); const h = Number(o.dict.lookup(PDFName.of('Height')).asNumber());
        if (!best || w * h > best.w * best.h) best = { bytes: o.contents as Uint8Array, w, h };
      }
      if (!best) { skipped++; if (hasFonts(page, PL)) texty++; continue; }
      const uri = (FS.cacheDirectory || '') + 'ocr-page-' + k + '.jpg';
      await FS.writeAsStringAsync(uri, u8ToB64(best.bytes), { encoding: 'base64' });
      const r = await rec.recognize(uri, 'Latin'); try { await FS.deleteAsync(uri, { idempotent: true }); } catch (e) { /* ignore */ }
      const { width: pw, height: ph } = page.getSize(); const sx = pw / best.w; const sy = ph / best.h; let n = 0;
      for (const b of (r && r.blocks) || []) for (const ln of b.lines || []) {
        const t = clean(String(ln.text || '')); const f = ln.frame; if (!t || !f) continue;
        let size = Math.max(3, f.height * sy * 0.85); const w1 = font.widthOfTextAtSize(t, 1); if (w1 > 0) size = Math.min(size, (f.width * sx) / w1);
        page.drawText(t, { x: f.left * sx, y: ph - (f.top + f.height) * sy + f.height * sy * 0.15, size, font, opacity: 0 }); n++;
      }
      if (n) done++; else empty++;
    } catch (e) { skipped++; }
  }
  onProgress(total, total);
  if (!done) throw new Error(skipped >= total ? (texty ? 'hastext' : 'notscan') : 'nowords');
  const out = await doc.saveAsBase64();
  const o = await savePdf(out, total, '-searchable');
  return { ...o, label: done + (done === 1 ? ' page' : ' pages') + ' made searchable' + (skipped + empty ? '. ' + (skipped + empty) + ' could not be read.' : '') };
}

/** The picture of each page of a scanned PDF (one JPEG per page), saved as files, so a page can be painted over and put back into a new PDF. */
export async function pagePictures(b64: string, max = 12): Promise<string[]> {
  if (Platform.OS === 'web') throw new Error('web');
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFRawStream, PDFDict } = PL; const FS: any = await import('expo-file-system/legacy');
  const doc = await PDFDocument.load(b64); const pages = doc.getPages(); if (pages.length > max) { const er: any = new Error('pages'); er.n = pages.length; throw er; }
  const out: string[] = []; let k = 0; const stamp = Date.now();
  for (const page of pages) {
    k++; const res = page.node.Resources(); const xo = res && res.lookupMaybe(PDFName.of('XObject'), PDFDict); let best: any = null;
    if (xo) for (const [, ref] of xo.entries()) {
      const o = doc.context.lookup(ref); if (!(o instanceof PDFRawStream)) continue;
      const sub = o.dict.get(PDFName.of('Subtype')); const fl = o.dict.get(PDFName.of('Filter'));
      if (!sub || String(sub) !== '/Image' || !fl || String(fl).indexOf('DCTDecode') < 0 || String(fl).indexOf('FlateDecode') >= 0) continue;
      const w = Number(o.dict.lookup(PDFName.of('Width')).asNumber()); const h = Number(o.dict.lookup(PDFName.of('Height')).asNumber());
      if (!best || w * h > best.w * best.h) best = { bytes: o.contents as Uint8Array, w, h };
    }
    if (!best) throw new Error(hasFonts(page, PL) ? 'hastext' : 'notscan');
    const uri = (FS.cacheDirectory || '') + 'hide-page-' + stamp + '-' + k + '.jpg'; await FS.writeAsStringAsync(uri, u8ToB64(best.bytes), { encoding: 'base64' }); out.push(uri);
  }
  return out;
}

/** The words of chosen pages of a scanned PDF, read by the phone (ML Kit), with their place on the page. Used to make Word, Excel and PowerPoint from a scan.
 *  `want` holds the page numbers (from 0) to read. A page with no picture, or that cannot be read, gives an empty list. */
export async function scanItems(b64: string, want: number[], onProgress?: (done: number, total: number) => void): Promise<{ w: number; h: number; items: { x: number; y: number; size: number; w: number; text: string; bold: boolean; italic: boolean }[] }[]> {
  if (Platform.OS === 'web') throw new Error('web');
  const PL: any = await import('pdf-lib'); const { PDFDocument, PDFName, PDFRawStream, PDFDict } = PL;
  const FS: any = await import('expo-file-system/legacy'); const M: any = await import('@react-native-ml-kit/text-recognition'); const rec = (M.default || M);
  const doc = await PDFDocument.load(b64); const pages = doc.getPages(); if (pages.length > MAX_OCR_PAGES) throw new Error('pages');
  const clean = (t: string) => t.replace(/[^\x20-\x7E -ÿ]/g, ' ').replace(/\s{2,}/g, ' ').trim();
  const out: any[] = []; let k = 0; const todo = want.length; let did = 0;
  for (const page of pages) {
    const { width: pw, height: ph } = page.getSize(); const res0 = { w: pw, h: ph, items: [] as any[] };
    if (!want.includes(k)) { out.push(res0); k++; continue; }
    if (onProgress) onProgress(did, todo);
    try {
      const res = page.node.Resources(); const xo = res && res.lookupMaybe(PDFName.of('XObject'), PDFDict); let best: any = null;
      if (xo) for (const [, ref] of xo.entries()) {
        const o = doc.context.lookup(ref); if (!(o instanceof PDFRawStream)) continue;
        const sub = o.dict.get(PDFName.of('Subtype')); const fl = o.dict.get(PDFName.of('Filter'));
        if (!sub || String(sub) !== '/Image' || !fl || String(fl).indexOf('DCTDecode') < 0 || String(fl).indexOf('FlateDecode') >= 0) continue;
        const w = Number(o.dict.lookup(PDFName.of('Width')).asNumber()); const h = Number(o.dict.lookup(PDFName.of('Height')).asNumber());
        if (!best || w * h > best.w * best.h) best = { bytes: o.contents as Uint8Array, w, h };
      }
      if (best && page.getRotation().angle === 0) {
        const uri = (FS.cacheDirectory || '') + 'conv-page-' + (k + 1) + '.jpg'; await FS.writeAsStringAsync(uri, u8ToB64(best.bytes), { encoding: 'base64' });
        const r = await rec.recognize(uri, 'Latin'); try { await FS.deleteAsync(uri, { idempotent: true }); } catch (e) { /* ignore */ }
        const sx = pw / best.w; const sy = ph / best.h;
        for (const b of (r && r.blocks) || []) for (const ln of b.lines || []) {
          const t = clean(String(ln.text || '')); const f = ln.frame; if (!t || !f) continue;
          res0.items.push({ x: f.left * sx, y: ph - (f.top + f.height) * sy + f.height * sy * 0.2, size: Math.max(6, f.height * sy * 0.8), w: f.width * sx, text: t, bold: false, italic: false });
        }
      }
    } catch (e) { /* this page stays empty */ }
    did++; out.push(res0); k++;
  }
  if (onProgress) onProgress(todo, todo);
  return out;
}
