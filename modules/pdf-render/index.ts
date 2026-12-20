import { requireOptionalNativeModule } from 'expo-modules-core';

// Draws the pages of a PDF as pictures on the phone (Android system PDF renderer, iPhone PDFKit). The native part is missing in older builds and on the web, so every call is safe to make.
const M: any = requireOptionalNativeModule('PdfRender');
export const pdfRenderAvailable = !!M;
export async function pdfPageCount(path: string): Promise<number> { if (!M) throw new Error('no module'); return Number(await M.pageCount(path)); }
export async function pdfRenderPage(path: string, page: number, width: number, png: boolean, outPath: string): Promise<string> { if (!M) throw new Error('no module'); return String(await M.render(path, page, width, png, outPath)); }
