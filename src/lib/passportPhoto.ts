// Passport and visa photos: cut a photo to the size an office asks for, then put as many copies as fit on a 4R or A4 sheet to print.
// The photo is never saved by the app and never sent anywhere. The background is NOT changed: take the photo against a plain light wall.
export type PhotoSize = { k: string; n: string; w: number; h: number; note: string };
export const PHOTO_SIZES: PhotoSize[] = [
  { k: 'my', n: 'Malaysia passport and visa', w: 35, h: 50, note: '35 × 50 mm, plain white background' },
  { k: 'std', n: 'UK, Europe, Australia', w: 35, h: 45, note: '35 × 45 mm, the most common size in the world' },
  { k: 'us', n: 'USA and India visa', w: 51, h: 51, note: '2 × 2 inch, square' },
  { k: 'ca', n: 'Canada passport', w: 50, h: 70, note: '50 × 70 mm, tall' },
  { k: 'cn', n: 'China', w: 33, h: 48, note: '33 × 48 mm' },
  { k: 'id', n: 'ID and school 3 × 4', w: 30, h: 40, note: '30 × 40 mm' },
  { k: 'sm', n: 'Small 25 × 35', w: 25, h: 35, note: '25 × 35 mm, for some cards and forms' },
];
export const CUSTOM_KEY = 'custom';
export const sizeOfKey = (k: string, cw: number, ch: number): { w: number; h: number } => { const s = PHOTO_SIZES.find((x) => x.k === k); return s ? { w: s.w, h: s.h } : { w: clampMm(cw), h: clampMm(ch) }; };
export const clampMm = (n: number) => (isFinite(n) ? Math.min(120, Math.max(15, Math.round(n))) : 35);
export const DPI = 300;
export const pxOf = (mm: number) => Math.round((mm / 25.4) * DPI);

/** The part of the picture that shows inside the frame, in picture pixels.
 *  zoom 1 shows as much as fits the frame shape; a bigger zoom shows less. cx and cy are the middle of the shown part, as a share (0 to 1) of the picture. */
export function cropRect(imgW: number, imgH: number, aspect: number, zoom: number, cx: number, cy: number): { x: number; y: number; w: number; h: number } {
  const z = Math.min(6, Math.max(1, zoom || 1)); let w: number, h: number;
  if (imgW / imgH > aspect) { h = imgH; w = h * aspect; } else { w = imgW; h = w / aspect; }
  w /= z; h /= z;
  const mx = Math.min(Math.max(cx, w / 2 / imgW), 1 - w / 2 / imgW), my = Math.min(Math.max(cy, h / 2 / imgH), 1 - h / 2 / imgH);
  return { x: Math.round(mx * imgW - w / 2), y: Math.round(my * imgH - h / 2), w: Math.round(w), h: Math.round(h) };
}
/** Keeps the middle inside the picture for the zoom chosen. */
export function clampCenter(imgW: number, imgH: number, aspect: number, zoom: number, cx: number, cy: number): { cx: number; cy: number } {
  const r = cropRect(imgW, imgH, aspect, zoom, cx, cy); return { cx: (r.x + r.w / 2) / imgW, cy: (r.y + r.h / 2) / imgH };
}

export type Paper = { k: string; n: string; w: number; h: number };
export const PAPERS: Paper[] = [{ k: '4r', n: '4R photo paper', w: 102, h: 152 }, { k: 'a4', n: 'A4', w: 210, h: 297 }];
export const paperOf = (k: string) => PAPERS.find((p) => p.k === k) || PAPERS[0];
const GAP = 2, EDGE = 4;
export type Place = { x: number; y: number };
export type Layout = { pw: number; ph: number; cols: number; rows: number; max: number; places: Place[] };
/** How the copies sit on the sheet. The sheet turns sideways when that fits more copies. `copies` 0 means as many as fit. */
export function layoutSheet(paper: Paper, w: number, h: number, copies = 0): Layout {
  const fit = (pw: number, ph: number) => { const cols = Math.max(0, Math.floor((pw - 2 * EDGE + GAP) / (w + GAP))), rows = Math.max(0, Math.floor((ph - 2 * EDGE + GAP) / (h + GAP))); return { pw, ph, cols, rows }; };
  const a = fit(paper.w, paper.h), b = fit(paper.h, paper.w); const f = b.cols * b.rows > a.cols * a.rows ? b : a;
  const max = f.cols * f.rows; const n = copies > 0 ? Math.min(copies, max) : max;
  const usedCols = Math.min(f.cols, n), usedRows = Math.ceil(n / Math.max(1, f.cols));
  const ox = (f.pw - (usedCols * w + (usedCols - 1) * GAP)) / 2, oy = (f.ph - (usedRows * h + (usedRows - 1) * GAP)) / 2;
  const places: Place[] = []; for (let i = 0; i < n; i++) places.push({ x: round(ox + (i % f.cols) * (w + GAP)), y: round(oy + Math.floor(i / f.cols) * (h + GAP)) });
  return { pw: f.pw, ph: f.ph, cols: f.cols, rows: f.rows, max, places };
}
const round = (n: number) => Math.round(n * 100) / 100;
export const mmToPt = (mm: number) => Math.round((mm * 72) / 25.4);

/** The printable sheet: every copy at its exact size in millimetres, with a thin grey line around each to cut along. */
export function renderSheet(imgSrc: string, w: number, h: number, l: Layout): string {
  const css = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:' + l.pw + 'mm ' + l.ph + 'mm;margin:0}html,body{margin:0;padding:0;background:#fff}body{width:' + l.pw + 'mm;height:' + (l.ph - 0.5) + 'mm;position:relative;overflow:hidden}img{position:absolute;display:block;width:' + w + 'mm;height:' + h + 'mm;outline:.2mm solid #b9b9b9}';
  const safe = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(imgSrc) || /^file:\/\/[^"'<>\s]+$/.test(imgSrc) ? imgSrc : '';
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' + css + '</style></head><body>' + (safe ? l.places.map((p) => '<img src="' + safe + '" style="left:' + p.x + 'mm;top:' + p.y + 'mm">').join('') : '') + '</body></html>';
}
export const photoFileName = (ext: string) => 'Passport-photo-my-life-export' + ext;
